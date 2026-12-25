import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export interface UserPreferences {
  defaultLanguage?: string;
  defaultDialect?: string;
  defaultDuration?: number;
  defaultTone?: string;
  defaultPlatform?: string;
  theme?: 'dark' | 'light';
}

export interface BrandVoiceSettings {
  language: string;
  dialect: string;
  tone: string;
  hookStyle: string;
  preferredCta: string;
  wordsToAvoid: string;
  wordsToInclude: string;
  audience: string;
  preferredDuration: number;
}

export interface GeneratedHook {
  id: number;
  type: string;
  text: string;
  delivery: string;
  reason: string;
  isFavorite?: boolean;
}

export interface GeneratedScene {
  sceneNumber: number;
  startSeconds: number;
  endSeconds: number;
  visualDescription: string;
  generationPrompt: string;
  cameraMovement: string;
  voiceOver: string;
  onScreenText: string;
  soundEffects: string;
  transition: string;
}

export interface GeneratedThumbnailOption {
  mainText: string;
  secondaryText: string;
  layout: string;
  visualFocus: string;
  textColor: string;
}

export interface GeneratedContentPackage {
  projectTitle: string;
  summary: string;
  language: string;
  durationSeconds: number;
  estimatedWordCount: number;
  estimatedNarrationSeconds: number;
  selectedHookId?: number;
  hooks: GeneratedHook[];
  script: {
    hook: string;
    setup: string;
    development: string;
    payoff: string;
    ending: string;
    cta: string;
    fullScript: string;
  };
  scenes: GeneratedScene[];
  voiceOver: {
    cleanText: string;
    deliveryNotes: string;
    pauseMarkers: string;
    speakingSpeed: string;
    pronunciationNotes: string;
  };
  seo: {
    titles: string[];
    instagramCaptions: string[];
    longDescription: string;
    shortDescription: string;
    hashtags: string[];
    keywords: string[];
  };
  thumbnail: GeneratedThumbnailOption[];
  retention: {
    openingStrategy: string;
    pacing: string;
    visualChanges: string[];
    captionSuggestions: string[];
    curiosityStrategy: string;
    payoffStrategy: string;
    ctaPlacement: string;
    weakPoints: string[];
    improvements: string[];
  };
  editing: {
    musicStyle: string;
    captionStyle: string;
    transitions: string[];
    soundEffects: string[];
    exportSettings: string;
  };
  safetyNotes: string[];
  factVerificationNotes: string[];
}

export const profiles = pgTable('profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  avatarUrl: text('avatar_url'),
  role: text('role').notNull().default('user'),
  preferences: jsonb('preferences').$type<UserPreferences>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const plans = pgTable('plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  audienceLabel: text('audience_label').notNull().default(''),
  monthlyPriceInr: numeric('monthly_price_inr', { precision: 10, scale: 2 }).notNull().default('0'),
  monthlyCredits: integer('monthly_credits').notNull().default(5),
  maxBrandVoices: integer('max_brand_voices').notNull().default(1),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  isPopular: boolean('is_popular').notNull().default(false),
  razorpayPlanId: text('razorpay_plan_id'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  planId: uuid('plan_id')
    .references(() => plans.id)
    .notNull(),
  providerSubscriptionId: text('provider_subscription_id'),
  status: text('status').notNull().default('active'),
  currentPeriodStart: timestamp('current_period_start', { withTimezone: true }).defaultNow().notNull(),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const creditBalances = pgTable('credit_balances', {
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .primaryKey(),
  availableCredits: integer('available_credits').notNull().default(5),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  topic: text('topic').notNull(),
  category: text('category').notNull(),
  language: text('language').notNull(),
  dialect: text('dialect'),
  durationSeconds: integer('duration_seconds').notNull(),
  tone: text('tone').notNull(),
  audience: text('audience').notNull().default('General audience'),
  hookStyle: text('hook_style').notNull().default('Emotional opening'),
  visualStyle: text('visual_style').notNull(),
  platform: text('platform').notNull(),
  status: text('status').notNull().default('ready'),
  inputSettings: jsonb('input_settings').$type<Record<string, unknown>>().notNull().default({}),
  generatedContent: jsonb('generated_content').$type<GeneratedContentPackage>().notNull(),
  isFavorite: boolean('is_favorite').notNull().default(false),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const creditTransactions = pgTable('credit_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  amount: integer('amount').notNull(),
  transactionType: text('transaction_type').notNull(),
  description: text('description').notNull(),
  idempotencyKey: text('idempotency_key').unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const brandVoices = pgTable('brand_voices', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  settings: jsonb('settings').$type<BrandVoiceSettings>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  planId: uuid('plan_id').references(() => plans.id, { onDelete: 'set null' }),
  providerPaymentId: text('provider_payment_id').unique(),
  providerSubscriptionId: text('provider_subscription_id'),
  amountInr: numeric('amount_inr', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('INR'),
  status: text('status').notNull(),
  mode: text('mode').notNull().default('test'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const feedback = pgTable('feedback', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'),
  adminNote: text('admin_note').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const generationLogs = pgTable('generation_logs', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  action: text('action').notNull().default('full_package'),
  status: text('status').notNull(),
  language: text('language').notNull().default(''),
  durationSeconds: integer('duration_seconds').notNull().default(45),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const webhookEvents = pgTable('webhook_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  providerEventId: text('provider_event_id').notNull().unique(),
  eventType: text('event_type').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).defaultNow().notNull(),
});

export const systemSettings = pgTable('system_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
