import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Film,
  History,
  Image as ImageIcon,
  Languages,
  Mic,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PublicLayout } from '../components/Layout.tsx';
import {
  GENERATED_IMAGES,
  LANGUAGES,
  RESPONSIBLE_CREATOR_GUIDANCE,
  USE_CASES,
} from '../shared/constants.ts';
import { DEMO_CONTENT_PACKAGE, DEMO_TOPIC } from '../shared/demoData.ts';

const FEATURES = [
  {
    title: '01. Hook Generator',
    desc: 'Generate five distinct curiosity, question, and emotional opening lines written for spoken delivery.',
    icon: Sparkles,
  },
  {
    title: '02. Telugu Script Writer',
    desc: 'Natural spoken Telugu scripts with optional Telangana, Andhra, and casual conversational dialects.',
    icon: Languages,
  },
  {
    title: '03. Scene Prompt Generator',
    desc: 'Detailed 9:16 visual prompts aligned across characters, locations, lighting, and timestamps.',
    icon: Film,
  },
  {
    title: '04. Voice-Over Narration',
    desc: 'Clean narration text paired with pause markers, speaking speed targets, and tone notes.',
    icon: Mic,
  },
  {
    title: '05. SEO Assistant',
    desc: 'Draft relevant YouTube titles, Instagram captions, descriptions, hashtags, and search keywords.',
    icon: Search,
  },
  {
    title: '06. Thumbnail Text Studio',
    desc: 'Short readable cover phrases plus an editable 9:16 HTML/Canvas preview you can export as PNG.',
    icon: ImageIcon,
  },
  {
    title: '07. Retention Coach',
    desc: 'Practical editorial guidance on pacing, visual transitions, curiosity payoff, and CTA placement.',
    icon: Target,
  },
  {
    title: '08. Project History',
    desc: 'Save, search, favorite, duplicate, edit, and regenerate previous packages whenever ideas evolve.',
    icon: History,
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Enter your topic',
    desc: 'Write a short idea, question, or story premise up to 1,000 characters.',
  },
  {
    num: '02',
    title: 'Select language, duration and style',
    desc: 'Pick Telugu, English, or beta Indian languages, target 15–60 seconds, tone, and visual direction.',
  },
  {
    num: '03',
    title: 'Generate your content package',
    desc: 'Receive hooks, script, scenes, voice-over notes, SEO copy, thumbnail text, and editing tips.',
  },
  {
    num: '04',
    title: 'Edit, copy and create your video',
    desc: 'Refine wording aloud, copy scene prompts into your editing tool, and export TXT, Markdown, or CSV.',
  },
];

export function LandingPage() {
  const { navigate, firebaseUser } = useApp();

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-black/8 dark:border-white/8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full opacity-25 blur-3xl brand-gradient-bg"
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#8B5CF6] dark:text-[#A78BFA]">
                One Topic. Endless Content.
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,4.4vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-[#111118] dark:text-white">
                Your next short starts with one idea.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-xl">
                Turn a simple topic into hooks, scripts, scene prompts, voice-over text, titles, hashtags and editing suggestions — powered by AI.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(firebaseUser ? '/dashboard/create' : '/signup')}
                  className="brand-gradient-bg inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <span>Start Creating Free</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/demo')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold border border-black/12 dark:border-white/15 bg-white/60 dark:bg-white/5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  See How It Works
                </button>
              </div>
              <p className="mt-4 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                No credit card required to start · 5 free content packages included
              </p>
            </div>

            {/* Interactive Sample Package Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col"
            >
              <div className="flex-1 rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#101019] overflow-hidden shadow-xl flex flex-col">
                <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-[#151520]">
                  <img
                    src={GENERATED_IMAGES.heroStudio}
                    alt="ncreate minimalist dark short-form video studio desk"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08080D]/90 via-[#08080D]/30 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <p className="text-xs text-white/75">Topic entered · Telugu (Telangana) · 45s</p>
                    <p className="mt-1 text-base font-semibold text-white">“{DEMO_TOPIC}”</p>
                  </div>
                </div>
                <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-[#8B5CF6] dark:text-[#A78BFA]">
                        Sample Hook 01 · Emotional Opening
                      </p>
                      <p className="mt-1 text-sm telugu-text text-[#111118] dark:text-white/95">
                        {DEMO_CONTENT_PACKAGE.hooks[0].text}
                      </p>
                    </div>
                    <div className="border-t border-black/8 dark:border-white/8 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-[#111118] dark:text-white">Scene 01 · 0–10s</p>
                        <p className="mt-0.5 text-[#52525B] dark:text-[#A1A1AA] line-clamp-2">
                          Soft dusk rain reflecting amber streetlamp light in a quiet South Indian lane.
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#111118] dark:text-white">Thumbnail Text</p>
                        <p className="mt-0.5 telugu-text text-[#52525B] dark:text-[#A1A1AA]">
                          {DEMO_CONTENT_PACKAGE.thumbnail[0].mainText}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-black/8 dark:border-white/8 flex items-center justify-between text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    <span>Sample preview · fictional demo</span>
                    <button
                      type="button"
                      onClick={() => navigate('/demo')}
                      className="font-medium text-[#8B5CF6] dark:text-[#A78BFA] hover:underline cursor-pointer"
                    >
                      Explore full demo →
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 8 Features Bento */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
            Everything you need before you start editing.
          </h2>
          <p className="mt-3 text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Built for YouTube Shorts, Instagram Reels, and faceless storytelling workflows so you move from raw topic to structured production notes in one pass.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className={`rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 transition-colors hover:border-[#8B5CF6]/40 ${
                  idx === 1 ? 'md:col-span-2 lg:col-span-2' : ''
                } ${idx === 2 ? 'md:col-span-2 lg:col-span-2' : ''}`}
              >
                <Icon className="w-5 h-5 text-[#8B5CF6]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-base font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-black/8 dark:border-white/8 bg-white/70 dark:bg-[#101019]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            How it works
          </h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step) => (
              <div key={step.num} className="space-y-2 border-t border-black/10 dark:border-white/10 pt-5">
                <span className="font-mono text-xs text-[#8B5CF6] tabular-nums">{step.num}</span>
                <h3 className="font-display text-base font-semibold">{step.title}</h3>
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Languages & Use Cases */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Built for Telugu first, ready for multilingual creators.
          </h2>
          <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Telugu supports natural standard, Telangana conversational, Andhra conversational, casual, and Telugu-English phrasing. Additional regional languages are labeled beta until creator review expands.
          </p>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {LANGUAGES.map((lang) => (
              <div
                key={lang.name}
                className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-4"
              >
                <p className="text-sm font-semibold">{lang.name}</p>
                <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  {lang.native} · {lang.status === 'beta' ? 'Beta' : 'Core'}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Example use cases
          </h2>
          <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Adapt the generator across factual explainers and clearly labeled fictional storytelling formats.
          </p>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {USE_CASES.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 py-1.5 border-b border-black/6 dark:border-white/8 text-[#27272A] dark:text-white/90"
              >
                <Check className="w-4 h-4 text-[#8B5CF6] shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clearly Labeled Placeholder Testimonials */}
      <section className="border-y border-black/8 dark:border-white/8 bg-white/70 dark:bg-[#101019]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                How creators use the workspace
              </h2>
              <p className="mt-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Illustrative placeholder examples for product demonstration — not verified customer testimonials.
              </p>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                quote:
                  '“Having the Telangana conversational draft, scene breakdown, and pause markers in one screen cuts out our blank-page prep time.”',
                author: 'Example Workflow A',
                role: 'Regional Storytelling Channel (Placeholder)',
              },
              {
                quote:
                  '“Copying individual 9:16 prompts directly from the scene table keeps character clothing consistent across edits.”',
                author: 'Example Workflow B',
                role: 'Faceless Explainer Creator (Placeholder)',
              },
              {
                quote:
                  '“Fact-checking notes remind our team which historical dates to double-check before recording narration.”',
                author: 'Example Workflow C',
                role: 'Educational Shorts Team (Placeholder)',
              },
            ].map((item) => (
              <div
                key={item.author}
                className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-[#27272A] dark:text-white/90 leading-relaxed">{item.quote}</p>
                <div className="mt-5 pt-4 border-t border-black/6 dark:border-white/8">
                  <p className="text-sm font-semibold">{item.author}</p>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Responsible AI Note */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151520] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <BookOpen className="w-5 h-5 text-[#8B5CF6]" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl sm:text-2xl font-bold tracking-tight">
              Responsible creator guidance
            </h2>
            <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              ncreate helps you organize scripts and production plans faster. It does not guarantee views, rankings, viral reach, or monetization eligibility.
            </p>
          </div>
          <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#27272A] dark:text-white/85">
            {RESPONSIBLE_CREATOR_GUIDANCE.slice(0, 6).map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="rounded-3xl border border-[#8B5CF6]/25 bg-[#101019] text-white px-6 py-14 sm:px-12 text-center">
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
            One topic. More creative possibilities.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] max-w-xl mx-auto">
            Stop staring at a blank screen. Start building your next short today.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(firebaseUser ? '/dashboard/create' : '/signup')}
              className="brand-gradient-bg px-7 py-3.5 rounded-2xl text-sm font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
            >
              Start Creating Free
            </button>
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="px-6 py-3.5 rounded-2xl text-sm font-semibold border border-white/15 hover:bg-white/10 transition-colors cursor-pointer"
            >
              View Pricing
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
