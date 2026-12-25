import { z } from 'zod';

export const generateInputSchema = z.object({
  topic: z.string().trim().min(5, 'Please enter a topic of at least 5 characters.').max(1000, 'Topic cannot exceed 1,000 characters.'),
  category: z.string().trim().min(1).max(80),
  language: z.string().trim().min(1).max(60),
  dialect: z.string().trim().max(100).optional().default('Natural standard Telugu'),
  durationSeconds: z.number().int().min(15).max(60),
  tone: z.string().trim().min(1).max(80),
  audience: z.string().trim().min(1).max(80),
  hookStyle: z.string().trim().min(1).max(80),
  platform: z.string().trim().min(1).max(60),
  visualStyle: z.string().trim().min(1).max(80),
  additionalInstructions: z.string().trim().max(1000).optional().default(''),
  includeCTA: z.boolean().optional().default(true),
  includeCaptions: z.boolean().optional().default(true),
  includeEditingInstructions: z.boolean().optional().default(true),
  avoidClickbait: z.boolean().optional().default(true),
  factCheckingMode: z.boolean().optional().default(false),
  fictionMode: z.boolean().optional().default(false),
  originalityMode: z.boolean().optional().default(true),
  simpleLanguage: z.boolean().optional().default(true),
  brandVoiceId: z.string().uuid().optional().nullable(),
});

export type GenerateInput = z.infer<typeof generateInputSchema>;

export const generatedContentSchema = z.object({
  projectTitle: z.string().min(1),
  summary: z.string().min(1),
  language: z.string().min(1),
  durationSeconds: z.number(),
  estimatedWordCount: z.number(),
  estimatedNarrationSeconds: z.number(),
  selectedHookId: z.number().optional(),
  hooks: z.array(
    z.object({
      id: z.number(),
      type: z.string(),
      text: z.string().min(1),
      delivery: z.string(),
      reason: z.string(),
      isFavorite: z.boolean().optional(),
    })
  ).min(1),
  script: z.object({
    hook: z.string(),
    setup: z.string(),
    development: z.string(),
    payoff: z.string(),
    ending: z.string(),
    cta: z.string(),
    fullScript: z.string().min(1),
  }),
  scenes: z.array(
    z.object({
      sceneNumber: z.number(),
      startSeconds: z.number(),
      endSeconds: z.number(),
      visualDescription: z.string(),
      generationPrompt: z.string(),
      cameraMovement: z.string(),
      voiceOver: z.string(),
      onScreenText: z.string(),
      soundEffects: z.string(),
      transition: z.string(),
    })
  ).min(1),
  voiceOver: z.object({
    cleanText: z.string(),
    deliveryNotes: z.string(),
    pauseMarkers: z.string(),
    speakingSpeed: z.string(),
    pronunciationNotes: z.string(),
  }),
  seo: z.object({
    titles: z.array(z.string()),
    instagramCaptions: z.array(z.string()),
    longDescription: z.string(),
    shortDescription: z.string(),
    hashtags: z.array(z.string()),
    keywords: z.array(z.string()),
  }),
  thumbnail: z.array(
    z.object({
      mainText: z.string(),
      secondaryText: z.string(),
      layout: z.string(),
      visualFocus: z.string(),
      textColor: z.string(),
    })
  ),
  retention: z.object({
    openingStrategy: z.string(),
    pacing: z.string(),
    visualChanges: z.array(z.string()),
    captionSuggestions: z.array(z.string()),
    curiosityStrategy: z.string(),
    payoffStrategy: z.string(),
    ctaPlacement: z.string(),
    weakPoints: z.array(z.string()),
    improvements: z.array(z.string()),
  }),
  editing: z.object({
    musicStyle: z.string(),
    captionStyle: z.string(),
    transitions: z.array(z.string()),
    soundEffects: z.array(z.string()),
    exportSettings: z.string(),
  }),
  safetyNotes: z.array(z.string()),
  factVerificationNotes: z.array(z.string()),
});

export const brandVoiceInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  settings: z.object({
    language: z.string().trim().min(1).max(60),
    dialect: z.string().trim().max(100),
    tone: z.string().trim().min(1).max(80),
    hookStyle: z.string().trim().min(1).max(80),
    preferredCta: z.string().trim().max(240),
    wordsToAvoid: z.string().trim().max(300),
    wordsToInclude: z.string().trim().max(300),
    audience: z.string().trim().min(1).max(80),
    preferredDuration: z.number().int().min(15).max(60),
  }),
});

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(4).max(160),
  message: z.string().trim().min(10).max(2000),
});

export const feedbackSchema = z.object({
  projectId: z.string().uuid().optional().nullable(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
});

export const regenerateSectionSchema = z.object({
  section: z.enum(['hooks', 'script', 'voiceOver', 'seo']),
  instruction: z.string().trim().max(400).optional().default(''),
});
