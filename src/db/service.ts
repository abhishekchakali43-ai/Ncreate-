import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  creditBalances,
  creditTransactions,
  plans,
  profiles,
  subscriptions,
  systemSettings,
} from './schema.ts';
import { DEFAULT_PLANS } from '../shared/constants.ts';

let plansSeeded = false;

export async function ensureDefaultPlansAndSettings(): Promise<void> {
  if (plansSeeded) return;
  try {
    for (const plan of DEFAULT_PLANS) {
      await db
        .insert(plans)
        .values({
          slug: plan.slug,
          name: plan.name,
          audienceLabel: plan.audienceLabel,
          monthlyPriceInr: plan.monthlyPriceInr,
          monthlyCredits: plan.monthlyCredits,
          maxBrandVoices: plan.maxBrandVoices,
          features: [...plan.features],
          isPopular: plan.isPopular,
          sortOrder: plan.sortOrder,
          isActive: plan.isActive,
        })
        .onConflictDoNothing({ target: plans.slug });
    }

    await db
      .insert(systemSettings)
      .values({
        key: 'generation',
        value: {
          fullPackageCost: 1,
          partialRegenCost: 0,
          rateLimitPerMinute: 10,
          maintenanceMode: false,
        },
      })
      .onConflictDoNothing({ target: systemSettings.key });

    plansSeeded = true;
  } catch (error) {
    console.error('Failed to ensure default plans:', error);
    throw new Error('Database initialization failed. Please try again shortly.', { cause: error });
  }
}

export async function getSystemGenerationConfig(): Promise<{
  fullPackageCost: number;
  partialRegenCost: number;
  rateLimitPerMinute: number;
  maintenanceMode: boolean;
}> {
  await ensureDefaultPlansAndSettings();
  const [row] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, 'generation'))
    .limit(1);
  const v = (row?.value ?? {}) as Record<string, unknown>;
  return {
    fullPackageCost: typeof v.fullPackageCost === 'number' ? Math.max(1, v.fullPackageCost) : 1,
    partialRegenCost: typeof v.partialRegenCost === 'number' ? Math.max(0, v.partialRegenCost) : 0,
    rateLimitPerMinute: typeof v.rateLimitPerMinute === 'number' ? Math.max(1, v.rateLimitPerMinute) : 10,
    maintenanceMode: Boolean(v.maintenanceMode),
  };
}

export async function syncAuthenticatedUser(params: {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
}) {
  await ensureDefaultPlansAndSettings();

  const normalizedEmail = params.email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const shouldGrantAdmin = Boolean(adminEmail && normalizedEmail && normalizedEmail === adminEmail);

  const [existing] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.uid, params.uid))
    .limit(1);

  const displayName =
    params.name?.trim() || existing?.fullName || normalizedEmail.split('@')[0] || 'Creator';

  let profile = existing;

  if (!existing) {
    const inserted = await db
      .insert(profiles)
      .values({
        uid: params.uid,
        email: normalizedEmail,
        fullName: displayName,
        avatarUrl: params.picture ?? null,
        role: shouldGrantAdmin ? 'admin' : 'user',
        preferences: {
          defaultLanguage: 'Telugu',
          defaultDialect: 'Telangana conversational Telugu',
          defaultDuration: 45,
          defaultTone: 'Emotional',
          defaultPlatform: 'YouTube Shorts',
          theme: 'dark',
        },
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: normalizedEmail,
          avatarUrl: params.picture ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();
    profile = inserted[0];
  } else if (shouldGrantAdmin && existing.role !== 'admin') {
    const updated = await db
      .update(profiles)
      .set({ role: 'admin', updatedAt: new Date() })
      .where(eq(profiles.id, existing.id))
      .returning();
    profile = updated[0];
  } else if (params.picture && params.picture !== existing.avatarUrl) {
    const updated = await db
      .update(profiles)
      .set({ avatarUrl: params.picture, updatedAt: new Date() })
      .where(eq(profiles.id, existing.id))
      .returning();
    profile = updated[0];
  }

  const [freePlan] = await db.select().from(plans).where(eq(plans.slug, 'free')).limit(1);
  if (!freePlan) {
    throw new Error('Default free plan is unavailable.');
  }

  await db
    .insert(subscriptions)
    .values({
      userId: profile.id,
      planId: freePlan.id,
      status: 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      cancelAtPeriodEnd: false,
    })
    .onConflictDoNothing({ target: subscriptions.userId });

  const initialBalanceInserted = await db
    .insert(creditBalances)
    .values({
      userId: profile.id,
      availableCredits: freePlan.monthlyCredits,
    })
    .onConflictDoNothing({ target: creditBalances.userId })
    .returning();

  if (initialBalanceInserted.length > 0) {
    await db
      .insert(creditTransactions)
      .values({
        userId: profile.id,
        amount: freePlan.monthlyCredits,
        transactionType: 'grant',
        description: `Free plan starter allocation (${freePlan.monthlyCredits} credits)`,
        idempotencyKey: `welcome_${profile.id}`,
      })
      .onConflictDoNothing({ target: creditTransactions.idempotencyKey });
  }

  return profile;
}

export async function getUserWorkspaceSummary(profileId: string) {
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1);
  if (!profile) {
    throw new Error('Account profile not found.');
  }

  const [subRow] = await db
    .select({
      subscription: subscriptions,
      plan: plans,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(subscriptions.planId, plans.id))
    .where(eq(subscriptions.userId, profile.id))
    .limit(1);

  const [balance] = await db
    .select()
    .from(creditBalances)
    .where(eq(creditBalances.userId, profile.id))
    .limit(1);

  const [{ totalProjects }] = await db
    .select({ totalProjects: sql<number>`count(*)::int` })
    .from(sql`projects`)
    .where(sql`user_id = ${profile.id} AND deleted_at IS NULL`);

  const [{ totalFavorites }] = await db
    .select({ totalFavorites: sql<number>`count(*)::int` })
    .from(sql`projects`)
    .where(sql`user_id = ${profile.id} AND deleted_at IS NULL AND is_favorite = true`);

  return {
    profile,
    subscription: subRow?.subscription ?? null,
    plan: subRow?.plan ?? null,
    availableCredits: balance?.availableCredits ?? 0,
    stats: {
      totalProjects: Number(totalProjects ?? 0),
      totalFavorites: Number(totalFavorites ?? 0),
    },
  };
}
