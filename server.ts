import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { and, asc, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  brandVoices,
  creditBalances,
  creditTransactions,
  feedback,
  generationLogs,
  payments,
  plans,
  profiles,
  projects,
  subscriptions,
  supportTickets,
  systemSettings,
  webhookEvents,
} from './src/db/schema.ts';
import {
  ensureDefaultPlansAndSettings,
  getSystemGenerationConfig,
  getUserWorkspaceSummary,
  syncAuthenticatedUser,
} from './src/db/service.ts';
import {
  generateContentPackage,
  isGeminiConfigured,
  regeneratePackageSection,
} from './src/lib/gemini.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  brandVoiceInputSchema,
  feedbackSchema,
  generateInputSchema,
  regenerateSectionSchema,
  supportTicketSchema,
} from './src/shared/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

function isRazorpayConfigured(): boolean {
  const id = process.env.RAZORPAY_KEY_ID?.trim();
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return Boolean(id && secret);
}

function isTtsConfigured(): boolean {
  return Boolean(process.env.TTS_PROVIDER_API_KEY?.trim());
}

function razorpayMode(): 'live' | 'test' {
  return process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') ? 'live' : 'test';
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxPerMinute: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= maxPerMinute) return false;
  bucket.count += 1;
  return true;
}

async function resolveProfileId(uid: string): Promise<string | null> {
  const [row] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.uid, uid))
    .limit(1);
  return row?.id ?? null;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Capture raw body for Razorpay webhook HMAC verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
        if (req.originalUrl === '/api/webhooks/razorpay') {
          req.rawBody = buf;
        }
      },
    }),
  );

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public health & safe capability flags (never expose keys)
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'ncreate',
      geminiConfigured: isGeminiConfigured(),
      razorpayConfigured: isRazorpayConfigured(),
      razorpayMode: isRazorpayConfigured() ? razorpayMode() : null,
      ttsConfigured: isTtsConfigured(),
    });
  });

  // Public plans listing
  app.get('/api/plans', async (_req, res) => {
    try {
      await ensureDefaultPlansAndSettings();
      const activePlans = await db
        .select()
        .from(plans)
        .where(eq(plans.isActive, true))
        .orderBy(asc(plans.sortOrder));
      res.json({ plans: activePlans });
    } catch (error) {
      console.error('Failed to list plans:', error);
      res.status(500).json({ error: 'Unable to load pricing plans right now.' });
    }
  });

  // Auth sync: upsert profile + free plan + starter credits atomically
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const u = req.user!;
      const profile = await syncAuthenticatedUser({
        uid: u.uid,
        email: u.email ?? '',
        name: u.name,
        picture: u.picture,
      });
      const summary = await getUserWorkspaceSummary(profile.id);
      res.json(summary);
    } catch (error) {
      console.error('Auth sync error:', error);
      res.status(500).json({ error: 'Could not initialize your workspace. Please try again.' });
    }
  });

  // Current workspace summary
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const u = req.user!;
      let profileId = await resolveProfileId(u.uid);
      if (!profileId) {
        const synced = await syncAuthenticatedUser({
          uid: u.uid,
          email: u.email ?? '',
          name: u.name,
          picture: u.picture,
        });
        profileId = synced.id;
      }
      const summary = await getUserWorkspaceSummary(profileId);
      const genConfig = await getSystemGenerationConfig();
      res.json({ ...summary, generationConfig: genConfig });
    } catch (error) {
      console.error('GET /api/me failed:', error);
      res.status(500).json({ error: 'Could not load your account details.' });
    }
  });

  // Update profile name and preferences only (never role, credits, or plan)
  app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(100).optional(),
      preferences: z
        .object({
          defaultLanguage: z.string().max(60).optional(),
          defaultDialect: z.string().max(100).optional(),
          defaultDuration: z.number().int().min(15).max(60).optional(),
          defaultTone: z.string().max(80).optional(),
          defaultPlatform: z.string().max(60).optional(),
          theme: z.enum(['dark', 'light']).optional(),
        })
        .optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please check your profile details and try again.' });
      return;
    }

    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [current] = await db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1);
      const [updated] = await db
        .update(profiles)
        .set({
          fullName: parsed.data.fullName ?? current.fullName,
          preferences: {
            ...(current.preferences ?? {}),
            ...(parsed.data.preferences ?? {}),
          },
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, profileId))
        .returning();

      res.json({ profile: updated });
    } catch (error) {
      console.error('PATCH /api/me failed:', error);
      res.status(500).json({ error: 'Could not save profile updates.' });
    }
  });

  // Export account data as JSON
  app.get('/api/me/export', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const summary = await getUserWorkspaceSummary(profileId);
      const userProjects = await db
        .select()
        .from(projects)
        .where(and(eq(projects.userId, profileId), isNull(projects.deletedAt)));
      const voices = await db.select().from(brandVoices).where(eq(brandVoices.userId, profileId));
      const txns = await db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.userId, profileId));
      res.setHeader('Content-Disposition', 'attachment; filename="ncreate-account-export.json"');
      res.json({ exportedAt: new Date().toISOString(), ...summary, projects: userProjects, brandVoices: voices, creditTransactions: txns });
    } catch (error) {
      console.error('GET /api/me/export failed:', error);
      res.status(500).json({ error: 'Failed to export account data.' });
    }
  });

  // Delete account and cascade user data
  app.delete('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      await db.delete(profiles).where(eq(profiles.id, profileId));
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE /api/me failed:', error);
      res.status(500).json({ error: 'Could not delete your account right now.' });
    }
  });

  // Credit transaction ledger
  app.get('/api/credits/transactions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const rows = await db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.userId, profileId))
        .orderBy(desc(creditTransactions.createdAt))
        .limit(50);
      res.json({ transactions: rows });
    } catch (error) {
      console.error('GET /api/credits/transactions failed:', error);
      res.status(500).json({ error: 'Could not load credit transactions.' });
    }
  });

  // AI Content Generation — secure server-side Gemini call + atomic credit deduction
  app.post('/api/generate', requireAuth, async (req: AuthRequest, res) => {
    const parsed = generateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid generator input.';
      res.status(400).json({ error: firstIssue, issues: parsed.error.issues });
      return;
    }

    const input = parsed.data;
    const u = req.user!;

    try {
      let profileId = await resolveProfileId(u.uid);
      if (!profileId) {
        const synced = await syncAuthenticatedUser({
          uid: u.uid,
          email: u.email ?? '',
          name: u.name,
          picture: u.picture,
        });
        profileId = synced.id;
      }

      const genConfig = await getSystemGenerationConfig();
      if (genConfig.maintenanceMode) {
        res.status(503).json({
          error: 'Generation is temporarily paused for maintenance. Please try again shortly.',
        });
        return;
      }

      if (!checkRateLimit(`gen:${profileId}`, genConfig.rateLimitPerMinute)) {
        res.status(429).json({
          error: 'You are generating too quickly. Please wait a moment and try again.',
        });
        return;
      }

      if (!isGeminiConfigured()) {
        res.status(503).json({
          error: 'AI generation is not configured yet. Please check GEMINI_API_KEY in server settings.',
        });
        return;
      }

      const [balanceRow] = await db
        .select()
        .from(creditBalances)
        .where(eq(creditBalances.userId, profileId))
        .limit(1);

      const requiredCredits = genConfig.fullPackageCost;
      if (!balanceRow || balanceRow.availableCredits < requiredCredits) {
        res.status(402).json({
          error: "You've used your available credits. Upgrade your plan or wait until your next credit reset.",
          code: 'INSUFFICIENT_CREDITS',
        });
        return;
      }

      let selectedBrandVoice = null;
      if (input.brandVoiceId) {
        const [voice] = await db
          .select()
          .from(brandVoices)
          .where(and(eq(brandVoices.id, input.brandVoiceId), eq(brandVoices.userId, profileId)))
          .limit(1);
        selectedBrandVoice = voice?.settings ?? null;
      }

      // Generate package via Gemini (no credit charged if this fails)
      let generated;
      try {
        generated = await generateContentPackage(input, selectedBrandVoice);
      } catch (aiError) {
        console.error('AI generation failed (no credit deducted):', aiError);
        await db.insert(generationLogs).values({
          userId: profileId,
          action: 'full_package',
          status: 'failed',
          language: input.language,
          durationSeconds: input.durationSeconds,
          errorMessage: aiError instanceof Error ? aiError.message.slice(0, 400) : 'Generation error',
        });
        res.status(502).json({
          error: "We couldn't generate your content this time. Please try again. No credit was charged for this failed attempt.",
        });
        return;
      }

      // Atomically deduct credit, insert project, record transaction & log
      const result = await db.transaction(async (tx) => {
        const updatedBalance = await tx
          .update(creditBalances)
          .set({
            availableCredits: sql`${creditBalances.availableCredits} - ${requiredCredits}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(creditBalances.userId, profileId!),
              sql`${creditBalances.availableCredits} >= ${requiredCredits}`,
            ),
          )
          .returning();

        if (updatedBalance.length === 0) {
          throw new Error('INSUFFICIENT_CREDITS_RACE');
        }

        const [project] = await tx
          .insert(projects)
          .values({
            userId: profileId!,
            title: generated.projectTitle.slice(0, 160),
            topic: input.topic,
            category: input.category,
            language: input.language,
            dialect: input.language.includes('Telugu') ? input.dialect : null,
            durationSeconds: input.durationSeconds,
            tone: input.tone,
            audience: input.audience,
            hookStyle: input.hookStyle,
            visualStyle: input.visualStyle,
            platform: input.platform,
            status: 'ready',
            inputSettings: input,
            generatedContent: generated,
            isFavorite: false,
          })
          .returning();

        await tx.insert(creditTransactions).values({
          userId: profileId!,
          projectId: project.id,
          amount: -requiredCredits,
          transactionType: 'usage',
          description: `Generated content package: ${project.title.slice(0, 60)}`,
          idempotencyKey: `gen_${project.id}`,
        });

        await tx.insert(generationLogs).values({
          userId: profileId!,
          action: 'full_package',
          status: 'success',
          language: input.language,
          durationSeconds: input.durationSeconds,
        });

        return { project, availableCredits: updatedBalance[0].availableCredits };
      });

      res.status(201).json(result);
    } catch (error) {
      if (error instanceof Error && error.message === 'INSUFFICIENT_CREDITS_RACE') {
        res.status(402).json({
          error: "You've used your available credits. Upgrade your plan or wait until your next credit reset.",
          code: 'INSUFFICIENT_CREDITS',
        });
        return;
      }
      console.error('POST /api/generate unexpected failure:', error);
      res.status(500).json({
        error: "We couldn't generate your content this time. Please try again. No credit was charged for this failed attempt.",
      });
    }
  });

  // Regenerate a single section on an existing project
  app.post('/api/projects/:id/regenerate-section', requireAuth, async (req: AuthRequest, res) => {
    const parsed = regenerateSectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid regeneration request.' });
      return;
    }

    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }

      const [project] = await db
        .select()
        .from(projects)
        .where(
          and(
            eq(projects.id, req.params.id),
            eq(projects.userId, profileId),
            isNull(projects.deletedAt),
          ),
        )
        .limit(1);

      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      if (!isGeminiConfigured()) {
        res.status(503).json({ error: 'AI generation is not configured on this server.' });
        return;
      }

      const genConfig = await getSystemGenerationConfig();
      const cost = genConfig.partialRegenCost;

      if (cost > 0) {
        const [balance] = await db
          .select()
          .from(creditBalances)
          .where(eq(creditBalances.userId, profileId))
          .limit(1);
        if (!balance || balance.availableCredits < cost) {
          res.status(402).json({
            error: "You've used your available credits. Upgrade your plan to regenerate this section.",
          });
          return;
        }
      }

      const patch = await regeneratePackageSection(
        parsed.data.section,
        project.topic,
        project.language,
        project.dialect ?? 'Natural standard Telugu',
        project.durationSeconds,
        project.tone,
        project.generatedContent,
        parsed.data.instruction,
      );

      const merged = {
        ...project.generatedContent,
        ...patch,
      };

      const updatedResult = await db.transaction(async (tx) => {
        let creditsLeft: number | undefined;
        if (cost > 0) {
          const [bal] = await tx
            .update(creditBalances)
            .set({
              availableCredits: sql`${creditBalances.availableCredits} - ${cost}`,
              updatedAt: new Date(),
            })
            .where(and(eq(creditBalances.userId, profileId), sql`${creditBalances.availableCredits} >= ${cost}`))
            .returning();
          if (!bal) throw new Error('INSUFFICIENT_CREDITS');
          creditsLeft = bal.availableCredits;
          await tx.insert(creditTransactions).values({
            userId: profileId,
            projectId: project.id,
            amount: -cost,
            transactionType: 'usage',
            description: `Regenerated ${parsed.data.section} section`,
          });
        }

        const [updated] = await tx
          .update(projects)
          .set({ generatedContent: merged, updatedAt: new Date() })
          .where(and(eq(projects.id, project.id), eq(projects.userId, profileId)))
          .returning();

        await tx.insert(generationLogs).values({
          userId: profileId,
          action: `regen_${parsed.data.section}`,
          status: 'success',
          language: project.language,
          durationSeconds: project.durationSeconds,
        });

        return { project: updated, availableCredits: creditsLeft };
      });

      res.json(updatedResult);
    } catch (error) {
      console.error('Section regeneration failed:', error);
      res.status(502).json({
        error: "We couldn't regenerate that section. Please try again. No credit was charged.",
      });
    }
  });

  // List projects with search, language/category filter, favorites, sort, pagination
  app.get('/api/projects', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }

      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      const language = typeof req.query.language === 'string' ? req.query.language.trim() : '';
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const favoritesOnly = req.query.favorites === 'true';
      const sort = req.query.sort === 'oldest' ? 'oldest' : 'newest';
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
      const offset = (page - 1) * limit;

      const conditions = [eq(projects.userId, profileId), isNull(projects.deletedAt)];
      if (language && language !== 'all') conditions.push(eq(projects.language, language));
      if (category && category !== 'all') conditions.push(eq(projects.category, category));
      if (favoritesOnly) conditions.push(eq(projects.isFavorite, true));
      if (search) {
        const pattern = `%${search}%`;
        conditions.push(or(ilike(projects.title, pattern), ilike(projects.topic, pattern))!);
      }

      const whereClause = and(...conditions);

      const [{ total }] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(projects)
        .where(whereClause);

      const rows = await db
        .select()
        .from(projects)
        .where(whereClause)
        .orderBy(sort === 'oldest' ? asc(projects.createdAt) : desc(projects.createdAt))
        .limit(limit)
        .offset(offset);

      res.json({
        projects: rows,
        pagination: {
          page,
          limit,
          total: Number(total ?? 0),
          totalPages: Math.max(1, Math.ceil(Number(total ?? 0) / limit)),
        },
      });
    } catch (error) {
      console.error('GET /api/projects failed:', error);
      res.status(500).json({ error: 'Could not load your projects.' });
    }
  });

  // Get single project (ownership strictly enforced)
  app.get('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [project] = await db
        .select()
        .from(projects)
        .where(
          and(
            eq(projects.id, req.params.id),
            eq(projects.userId, profileId),
            isNull(projects.deletedAt),
          ),
        )
        .limit(1);

      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ project });
    } catch (error) {
      console.error('GET /api/projects/:id failed:', error);
      res.status(500).json({ error: 'Could not load this project.' });
    }
  });

  // Update project (rename, favorite, edited generatedContent)
  app.patch('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    const schema = z.object({
      title: z.string().trim().min(1).max(160).optional(),
      isFavorite: z.boolean().optional(),
      generatedContent: z.any().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project update data.' });
      return;
    }

    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(projects)
        .where(
          and(
            eq(projects.id, req.params.id),
            eq(projects.userId, profileId),
            isNull(projects.deletedAt),
          ),
        )
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      const [updated] = await db
        .update(projects)
        .set({
          title: parsed.data.title ?? existing.title,
          isFavorite: parsed.data.isFavorite ?? existing.isFavorite,
          generatedContent: parsed.data.generatedContent ?? existing.generatedContent,
          updatedAt: new Date(),
        })
        .where(and(eq(projects.id, existing.id), eq(projects.userId, profileId)))
        .returning();

      res.json({ project: updated });
    } catch (error) {
      console.error('PATCH /api/projects/:id failed:', error);
      res.status(500).json({ error: 'Could not save your changes.' });
    }
  });

  // Duplicate project
  app.post('/api/projects/:id/duplicate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [existing] = await db
        .select()
        .from(projects)
        .where(
          and(
            eq(projects.id, req.params.id),
            eq(projects.userId, profileId),
            isNull(projects.deletedAt),
          ),
        )
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      const copyTitle = `${existing.title} (Copy)`.slice(0, 160);
      const [duplicate] = await db
        .insert(projects)
        .values({
          userId: profileId,
          title: copyTitle,
          topic: existing.topic,
          category: existing.category,
          language: existing.language,
          dialect: existing.dialect,
          durationSeconds: existing.durationSeconds,
          tone: existing.tone,
          audience: existing.audience,
          hookStyle: existing.hookStyle,
          visualStyle: existing.visualStyle,
          platform: existing.platform,
          status: existing.status,
          inputSettings: existing.inputSettings,
          generatedContent: { ...existing.generatedContent, projectTitle: copyTitle },
          isFavorite: false,
        })
        .returning();

      res.status(201).json({ project: duplicate });
    } catch (error) {
      console.error('POST /api/projects/:id/duplicate failed:', error);
      res.status(500).json({ error: 'Could not duplicate project.' });
    }
  });

  // Soft delete project
  app.delete('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [deleted] = await db
        .update(projects)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(projects.id, req.params.id), eq(projects.userId, profileId)))
        .returning();

      if (!deleted) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE /api/projects/:id failed:', error);
      res.status(500).json({ error: 'Could not delete project.' });
    }
  });

  // Brand Voices CRUD
  app.get('/api/brand-voices', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const rows = await db
        .select()
        .from(brandVoices)
        .where(eq(brandVoices.userId, profileId))
        .orderBy(desc(brandVoices.createdAt));
      res.json({ brandVoices: rows });
    } catch (error) {
      console.error('GET /api/brand-voices failed:', error);
      res.status(500).json({ error: 'Could not load brand voices.' });
    }
  });

  app.post('/api/brand-voices', requireAuth, async (req: AuthRequest, res) => {
    const parsed = brandVoiceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete the brand voice fields.' });
      return;
    }

    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }

      const summary = await getUserWorkspaceSummary(profileId);
      const maxAllowed = summary.plan?.maxBrandVoices ?? 1;
      const existing = await db
        .select({ id: brandVoices.id })
        .from(brandVoices)
        .where(eq(brandVoices.userId, profileId));

      if (existing.length >= maxAllowed) {
        res.status(403).json({
          error: `Your ${summary.plan?.name ?? 'Free'} plan supports up to ${maxAllowed} brand voice profile${maxAllowed === 1 ? '' : 's'}. Upgrade to add more.`,
        });
        return;
      }

      const [created] = await db
        .insert(brandVoices)
        .values({
          userId: profileId,
          name: parsed.data.name,
          settings: parsed.data.settings,
        })
        .returning();

      res.status(201).json({ brandVoice: created });
    } catch (error) {
      console.error('POST /api/brand-voices failed:', error);
      res.status(500).json({ error: 'Could not create brand voice.' });
    }
  });

  app.patch('/api/brand-voices/:id', requireAuth, async (req: AuthRequest, res) => {
    const parsed = brandVoiceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid brand voice data.' });
      return;
    }
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [updated] = await db
        .update(brandVoices)
        .set({
          name: parsed.data.name,
          settings: parsed.data.settings,
          updatedAt: new Date(),
        })
        .where(and(eq(brandVoices.id, req.params.id), eq(brandVoices.userId, profileId)))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Brand voice not found.' });
        return;
      }
      res.json({ brandVoice: updated });
    } catch (error) {
      console.error('PATCH /api/brand-voices/:id failed:', error);
      res.status(500).json({ error: 'Could not update brand voice.' });
    }
  });

  app.delete('/api/brand-voices/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      await db
        .delete(brandVoices)
        .where(and(eq(brandVoices.id, req.params.id), eq(brandVoices.userId, profileId)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE /api/brand-voices/:id failed:', error);
      res.status(500).json({ error: 'Could not delete brand voice.' });
    }
  });

  // Feedback & Support Tickets
  app.post('/api/feedback', requireAuth, async (req: AuthRequest, res) => {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a rating between 1 and 5.' });
      return;
    }
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [created] = await db
        .insert(feedback)
        .values({
          userId: profileId,
          projectId: parsed.data.projectId ?? null,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        })
        .returning();
      res.status(201).json({ feedback: created });
    } catch (error) {
      console.error('POST /api/feedback failed:', error);
      res.status(500).json({ error: 'Could not submit feedback.' });
    }
  });

  app.get('/api/support-tickets', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const rows = await db
        .select()
        .from(supportTickets)
        .where(eq(supportTickets.userId, profileId))
        .orderBy(desc(supportTickets.createdAt));
      res.json({ tickets: rows });
    } catch (error) {
      console.error('GET /api/support-tickets failed:', error);
      res.status(500).json({ error: 'Could not load support tickets.' });
    }
  });

  app.post('/api/support-tickets', requireAuth, async (req: AuthRequest, res) => {
    const parsed = supportTicketSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a clear subject and message.' });
      return;
    }
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const [ticket] = await db
        .insert(supportTickets)
        .values({
          userId: profileId,
          subject: parsed.data.subject,
          message: parsed.data.message,
          status: 'open',
        })
        .returning();
      res.status(201).json({ ticket });
    } catch (error) {
      console.error('POST /api/support-tickets failed:', error);
      res.status(500).json({ error: 'Could not submit support ticket.' });
    }
  });

  // Payment history
  app.get('/api/payments/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
      const rows = await db
        .select()
        .from(payments)
        .where(eq(payments.userId, profileId))
        .orderBy(desc(payments.createdAt));
      res.json({ payments: rows, configured: isRazorpayConfigured(), mode: isRazorpayConfigured() ? razorpayMode() : null });
    } catch (error) {
      console.error('GET /api/payments/history failed:', error);
      res.status(500).json({ error: 'Could not load payment history.' });
    }
  });

  // Razorpay Subscription routes (honest configuration check, real HMAC verification & idempotency)
  app.post('/api/payments/create-subscription', requireAuth, async (req: AuthRequest, res) => {
    if (!isRazorpayConfigured()) {
      res.status(503).json({
        error: 'Razorpay billing is not configured on this server yet. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in your environment to enable paid checkouts.',
        code: 'PAYMENT_NOT_CONFIGURED',
      });
      return;
    }

    const schema = z.object({ planId: z.string().uuid() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a valid plan.' });
      return;
    }

    try {
      const [plan] = await db.select().from(plans).where(eq(plans.id, parsed.data.planId)).limit(1);
      if (!plan || !plan.isActive || Number(plan.monthlyPriceInr) <= 0) {
        res.status(400).json({ error: 'This plan cannot be purchased via checkout.' });
        return;
      }
      if (!plan.razorpayPlanId) {
        res.status(503).json({
          error: `The ${plan.name} plan does not have a Razorpay Plan ID configured yet. Add it in Admin > Plans.`,
          code: 'PLAN_ID_MISSING',
        });
        return;
      }

      const authHeader = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
      ).toString('base64');

      const rzpResponse = await fetch('https://api.razorpay.com/v1/subscriptions', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan_id: plan.razorpayPlanId,
          total_count: 12,
          quantity: 1,
          customer_notify: 1,
          notes: {
            plan_slug: plan.slug,
            user_uid: req.user!.uid,
          },
        }),
      });

      const rzpData = (await rzpResponse.json()) as Record<string, unknown>;
      if (!rzpResponse.ok || !rzpData.id) {
        console.error('Razorpay subscription creation failed:', rzpData);
        res.status(502).json({ error: 'Unable to initiate payment checkout with Razorpay.' });
        return;
      }

      res.json({
        subscriptionId: rzpData.id,
        keyId: process.env.RAZORPAY_KEY_ID,
        mode: razorpayMode(),
        plan: {
          id: plan.id,
          name: plan.name,
          monthlyPriceInr: plan.monthlyPriceInr,
          monthlyCredits: plan.monthlyCredits,
        },
      });
    } catch (error) {
      console.error('POST /api/payments/create-subscription failed:', error);
      res.status(500).json({ error: 'Could not start subscription checkout.' });
    }
  });

  app.post('/api/payments/verify', requireAuth, async (req: AuthRequest, res) => {
    if (!isRazorpayConfigured()) {
      res.status(503).json({ error: 'Razorpay billing is not configured on this server.' });
      return;
    }

    const schema = z.object({
      razorpay_payment_id: z.string().min(1),
      razorpay_subscription_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
      planId: z.string().uuid(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Missing payment verification details.' });
      return;
    }

    try {
      const secret = process.env.RAZORPAY_KEY_SECRET!;
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${parsed.data.razorpay_payment_id}|${parsed.data.razorpay_subscription_id}`)
        .digest('hex');

      const valid = crypto.timingSafeEqual(
        Buffer.from(expected, 'utf8'),
        Buffer.from(parsed.data.razorpay_signature, 'utf8'),
      );

      if (!valid) {
        res.status(400).json({ error: 'Payment signature verification failed.' });
        return;
      }

      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }

      const [plan] = await db.select().from(plans).where(eq(plans.id, parsed.data.planId)).limit(1);
      if (!plan) {
        res.status(404).json({ error: 'Selected plan not found.' });
        return;
      }

      await db.transaction(async (tx) => {
        const insertedPayment = await tx
          .insert(payments)
          .values({
            userId: profileId,
            planId: plan.id,
            providerPaymentId: parsed.data.razorpay_payment_id,
            providerSubscriptionId: parsed.data.razorpay_subscription_id,
            amountInr: plan.monthlyPriceInr,
            currency: 'INR',
            status: 'captured',
            mode: razorpayMode(),
          })
          .onConflictDoNothing({ target: payments.providerPaymentId })
          .returning();

        if (insertedPayment.length === 0) return;

        await tx
          .update(subscriptions)
          .set({
            planId: plan.id,
            providerSubscriptionId: parsed.data.razorpay_subscription_id,
            status: 'active',
            cancelAtPeriodEnd: false,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.userId, profileId));

        await tx
          .update(creditBalances)
          .set({
            availableCredits: plan.monthlyCredits,
            updatedAt: new Date(),
          })
          .where(eq(creditBalances.userId, profileId));

        await tx
          .insert(creditTransactions)
          .values({
            userId: profileId,
            amount: plan.monthlyCredits,
            transactionType: 'grant',
            description: `${plan.name} subscription activated (${plan.monthlyCredits} credits)`,
            idempotencyKey: `rzp_pay_${parsed.data.razorpay_payment_id}`,
          })
          .onConflictDoNothing({ target: creditTransactions.idempotencyKey });
      });

      res.json({ verified: true, mode: razorpayMode() });
    } catch (error) {
      console.error('POST /api/payments/verify failed:', error);
      res.status(500).json({ error: 'Could not verify payment right now.' });
    }
  });

  app.post('/api/payments/cancel', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profileId = await resolveProfileId(req.user!.uid);
      if (!profileId) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }

      const [sub] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, profileId))
        .limit(1);

      if (!sub) {
        res.status(404).json({ error: 'No active subscription found.' });
        return;
      }

      if (sub.providerSubscriptionId && isRazorpayConfigured()) {
        const authHeader = Buffer.from(
          `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
        ).toString('base64');
        await fetch(`https://api.razorpay.com/v1/subscriptions/${sub.providerSubscriptionId}/cancel`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ cancel_at_cycle_end: 1 }),
        });
      }

      await db
        .update(subscriptions)
        .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
        .where(eq(subscriptions.id, sub.id));

      res.json({ cancelledAtPeriodEnd: true });
    } catch (error) {
      console.error('POST /api/payments/cancel failed:', error);
      res.status(500).json({ error: 'Could not schedule cancellation.' });
    }
  });

  app.post('/api/webhooks/razorpay', async (req: Request & { rawBody?: Buffer }, res: Response) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook secret is not configured.' });
      return;
    }

    const signature = req.header('x-razorpay-signature') ?? '';
    const raw = req.rawBody ?? Buffer.from(JSON.stringify(req.body));
    const expected = crypto.createHmac('sha256', webhookSecret).update(raw).digest('hex');

    if (
      signature.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
    ) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const eventId = req.header('x-razorpay-event-id') ?? `${req.body?.event ?? 'evt'}_${Date.now()}`;
    const eventType = String(req.body?.event ?? 'unknown');

    try {
      const inserted = await db
        .insert(webhookEvents)
        .values({ providerEventId: eventId, eventType })
        .onConflictDoNothing({ target: webhookEvents.providerEventId })
        .returning();

      if (inserted.length === 0) {
        res.json({ status: 'duplicate_ignored' });
        return;
      }

      res.json({ status: 'processed', eventType });
    } catch (error) {
      console.error('Razorpay webhook error:', error);
      res.status(500).json({ error: 'Webhook processing error.' });
    }
  });

  // =========================================================
  // ADMIN API ROUTES (server-side role === 'admin' enforced)
  // =========================================================

  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const [{ totalUsers }] = await db.select({ totalUsers: sql<number>`count(*)::int` }).from(profiles);
      const [{ newUsers }] = await db
        .select({ newUsers: sql<number>`count(*)::int` })
        .from(profiles)
        .where(sql`created_at >= now() - interval '7 days'`);
      const [{ activeSubs }] = await db
        .select({ activeSubs: sql<number>`count(*)::int` })
        .from(subscriptions)
        .innerJoin(plans, eq(subscriptions.planId, plans.id))
        .where(sql`${subscriptions.status} = 'active' AND ${plans.monthlyPriceInr} > 0`);
      const [{ totalSuccess }] = await db
        .select({ totalSuccess: sql<number>`count(*)::int` })
        .from(generationLogs)
        .where(eq(generationLogs.status, 'success'));
      const [{ totalFailed }] = await db
        .select({ totalFailed: sql<number>`count(*)::int` })
        .from(generationLogs)
        .where(eq(generationLogs.status, 'failed'));
      const [{ creditsConsumed }] = await db
        .select({ creditsConsumed: sql<number>`COALESCE(SUM(ABS(amount)), 0)::int` })
        .from(creditTransactions)
        .where(eq(creditTransactions.transactionType, 'usage'));
      const [{ totalRevenue }] = await db
        .select({ totalRevenue: sql<string>`COALESCE(SUM(amount_inr), 0)::text` })
        .from(payments)
        .where(eq(payments.status, 'captured'));

      res.json({
        kpis: {
          totalUsers: Number(totalUsers ?? 0),
          newUsersLast7Days: Number(newUsers ?? 0),
          activePaidSubscriptions: Number(activeSubs ?? 0),
          successfulGenerations: Number(totalSuccess ?? 0),
          failedGenerations: Number(totalFailed ?? 0),
          creditsConsumed: Number(creditsConsumed ?? 0),
          recordedRevenueInr: Number(totalRevenue ?? 0),
        },
        health: {
          database: 'connected',
          geminiConfigured: isGeminiConfigured(),
          razorpayConfigured: isRazorpayConfigured(),
          ttsConfigured: isTtsConfigured(),
        },
      });
    } catch (error) {
      console.error('GET /api/admin/overview failed:', error);
      res.status(500).json({ error: 'Could not load admin metrics.' });
    }
  });

  app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      const rows = await db
        .select({
          id: profiles.id,
          fullName: profiles.fullName,
          email: profiles.email,
          role: profiles.role,
          createdAt: profiles.createdAt,
          planName: plans.name,
          planId: plans.id,
          subscriptionStatus: subscriptions.status,
          availableCredits: creditBalances.availableCredits,
        })
        .from(profiles)
        .leftJoin(subscriptions, eq(subscriptions.userId, profiles.id))
        .leftJoin(plans, eq(subscriptions.planId, plans.id))
        .leftJoin(creditBalances, eq(creditBalances.userId, profiles.id))
        .where(
          search
            ? or(ilike(profiles.email, `%${search}%`), ilike(profiles.fullName, `%${search}%`))
            : undefined,
        )
        .orderBy(desc(profiles.createdAt))
        .limit(100);
      res.json({ users: rows });
    } catch (error) {
      console.error('GET /api/admin/users failed:', error);
      res.status(500).json({ error: 'Could not load users.' });
    }
  });

  app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
    const schema = z.object({
      planId: z.string().uuid().optional(),
      availableCredits: z.number().int().min(0).max(100000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid user adjustment values.' });
      return;
    }
    try {
      const targetUserId = req.params.id;
      if (parsed.data.planId) {
        await db
          .update(subscriptions)
          .set({ planId: parsed.data.planId, status: 'active', updatedAt: new Date() })
          .where(eq(subscriptions.userId, targetUserId));
      }
      if (typeof parsed.data.availableCredits === 'number') {
        await db
          .update(creditBalances)
          .set({ availableCredits: parsed.data.availableCredits, updatedAt: new Date() })
          .where(eq(creditBalances.userId, targetUserId));
        await db.insert(creditTransactions).values({
          userId: targetUserId,
          amount: parsed.data.availableCredits,
          transactionType: 'admin_adjustment',
          description: 'Credits adjusted by administrator',
        });
      }
      res.json({ updated: true });
    } catch (error) {
      console.error('PATCH /api/admin/users/:id failed:', error);
      res.status(500).json({ error: 'Could not update user plan or credits.' });
    }
  });

  app.get('/api/admin/projects', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: projects.id,
          title: projects.title,
          language: projects.language,
          category: projects.category,
          durationSeconds: projects.durationSeconds,
          createdAt: projects.createdAt,
          userEmail: profiles.email,
        })
        .from(projects)
        .innerJoin(profiles, eq(projects.userId, profiles.id))
        .where(isNull(projects.deletedAt))
        .orderBy(desc(projects.createdAt))
        .limit(100);
      res.json({ projects: rows });
    } catch (error) {
      console.error('GET /api/admin/projects failed:', error);
      res.status(500).json({ error: 'Could not load projects.' });
    }
  });

  app.get('/api/admin/plans', requireAuth, requireAdmin, async (_req, res) => {
    try {
      await ensureDefaultPlansAndSettings();
      const rows = await db.select().from(plans).orderBy(asc(plans.sortOrder));
      res.json({ plans: rows });
    } catch (error) {
      console.error('GET /api/admin/plans failed:', error);
      res.status(500).json({ error: 'Could not load plans.' });
    }
  });

  app.patch('/api/admin/plans/:id', requireAuth, requireAdmin, async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(1).max(60).optional(),
      monthlyPriceInr: z.union([z.number(), z.string()]).optional(),
      monthlyCredits: z.number().int().min(0).max(100000).optional(),
      maxBrandVoices: z.number().int().min(1).max(100).optional(),
      razorpayPlanId: z.string().trim().max(120).nullable().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid plan configuration.' });
      return;
    }
    try {
      const [existing] = await db.select().from(plans).where(eq(plans.id, req.params.id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Plan not found.' });
        return;
      }
      const [updated] = await db
        .update(plans)
        .set({
          name: parsed.data.name ?? existing.name,
          monthlyPriceInr:
            parsed.data.monthlyPriceInr !== undefined
              ? String(Number(parsed.data.monthlyPriceInr).toFixed(2))
              : existing.monthlyPriceInr,
          monthlyCredits: parsed.data.monthlyCredits ?? existing.monthlyCredits,
          maxBrandVoices: parsed.data.maxBrandVoices ?? existing.maxBrandVoices,
          razorpayPlanId:
            parsed.data.razorpayPlanId !== undefined ? parsed.data.razorpayPlanId : existing.razorpayPlanId,
          isActive: parsed.data.isActive ?? existing.isActive,
          updatedAt: new Date(),
        })
        .where(eq(plans.id, existing.id))
        .returning();
      res.json({ plan: updated });
    } catch (error) {
      console.error('PATCH /api/admin/plans/:id failed:', error);
      res.status(500).json({ error: 'Could not update plan.' });
    }
  });

  app.get('/api/admin/payments', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: payments.id,
          amountInr: payments.amountInr,
          currency: payments.currency,
          status: payments.status,
          mode: payments.mode,
          providerPaymentId: payments.providerPaymentId,
          createdAt: payments.createdAt,
          userEmail: profiles.email,
        })
        .from(payments)
        .innerJoin(profiles, eq(payments.userId, profiles.id))
        .orderBy(desc(payments.createdAt))
        .limit(100);
      res.json({ payments: rows });
    } catch (error) {
      console.error('GET /api/admin/payments failed:', error);
      res.status(500).json({ error: 'Could not load payments.' });
    }
  });

  app.get('/api/admin/usage', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: generationLogs.id,
          action: generationLogs.action,
          status: generationLogs.status,
          language: generationLogs.language,
          durationSeconds: generationLogs.durationSeconds,
          errorMessage: generationLogs.errorMessage,
          createdAt: generationLogs.createdAt,
          userEmail: profiles.email,
        })
        .from(generationLogs)
        .innerJoin(profiles, eq(generationLogs.userId, profiles.id))
        .orderBy(desc(generationLogs.createdAt))
        .limit(100);
      res.json({ logs: rows });
    } catch (error) {
      console.error('GET /api/admin/usage failed:', error);
      res.status(500).json({ error: 'Could not load usage logs.' });
    }
  });

  app.get('/api/admin/feedback', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: feedback.id,
          rating: feedback.rating,
          comment: feedback.comment,
          createdAt: feedback.createdAt,
          userEmail: profiles.email,
        })
        .from(feedback)
        .innerJoin(profiles, eq(feedback.userId, profiles.id))
        .orderBy(desc(feedback.createdAt))
        .limit(100);
      res.json({ feedback: rows });
    } catch (error) {
      console.error('GET /api/admin/feedback failed:', error);
      res.status(500).json({ error: 'Could not load feedback.' });
    }
  });

  app.get('/api/admin/tickets', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: supportTickets.id,
          subject: supportTickets.subject,
          message: supportTickets.message,
          status: supportTickets.status,
          adminNote: supportTickets.adminNote,
          createdAt: supportTickets.createdAt,
          userEmail: profiles.email,
        })
        .from(supportTickets)
        .innerJoin(profiles, eq(supportTickets.userId, profiles.id))
        .orderBy(desc(supportTickets.createdAt))
        .limit(100);
      res.json({ tickets: rows });
    } catch (error) {
      console.error('GET /api/admin/tickets failed:', error);
      res.status(500).json({ error: 'Could not load tickets.' });
    }
  });

  app.patch('/api/admin/tickets/:id', requireAuth, requireAdmin, async (req, res) => {
    const schema = z.object({
      status: z.enum(['open', 'in_progress', 'resolved']).optional(),
      adminNote: z.string().trim().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ticket update.' });
      return;
    }
    try {
      const [existing] = await db
        .select()
        .from(supportTickets)
        .where(eq(supportTickets.id, req.params.id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Ticket not found.' });
        return;
      }
      const [updated] = await db
        .update(supportTickets)
        .set({
          status: parsed.data.status ?? existing.status,
          adminNote: parsed.data.adminNote ?? existing.adminNote,
          updatedAt: new Date(),
        })
        .where(eq(supportTickets.id, existing.id))
        .returning();
      res.json({ ticket: updated });
    } catch (error) {
      console.error('PATCH /api/admin/tickets/:id failed:', error);
      res.status(500).json({ error: 'Could not update ticket.' });
    }
  });

  app.get('/api/admin/settings', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const config = await getSystemGenerationConfig();
      res.json({ settings: config });
    } catch (error) {
      console.error('GET /api/admin/settings failed:', error);
      res.status(500).json({ error: 'Could not load settings.' });
    }
  });

  app.patch('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
    const schema = z.object({
      fullPackageCost: z.number().int().min(1).max(20).optional(),
      partialRegenCost: z.number().int().min(0).max(10).optional(),
      rateLimitPerMinute: z.number().int().min(1).max(120).optional(),
      maintenanceMode: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid system settings.' });
      return;
    }
    try {
      const current = await getSystemGenerationConfig();
      const nextValue = { ...current, ...parsed.data };
      await db
        .insert(systemSettings)
        .values({ key: 'generation', value: nextValue, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: { value: nextValue, updatedAt: new Date() },
        });
      res.json({ settings: nextValue });
    } catch (error) {
      console.error('PATCH /api/admin/settings failed:', error);
      res.status(500).json({ error: 'Could not save system settings.' });
    }
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev middleware or production static files
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ncreate server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ncreate server:', err);
  process.exit(1);
});
