import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import {
  AUDIENCES,
  CATEGORIES,
  DURATIONS,
  GENERATION_LOADING_MESSAGES,
  HOOK_STYLES,
  LANGUAGES,
  PLATFORMS,
  TELUGU_DIALECTS,
  TONES,
  VISUAL_STYLES,
} from '../shared/constants.ts';
import type { BrandVoiceSettings } from '../db/schema.ts';

interface BrandVoiceItem {
  id: string;
  name: string;
  settings: BrandVoiceSettings;
}

export function CreateContentPage() {
  const {
    profile,
    availableCredits,
    generationConfig,
    setAvailableCredits,
    refreshWorkspace,
    navigate,
    toast,
    prefill,
    setPrefill,
    health,
  } = useApp();

  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<string>('Animal Stories');
  const [language, setLanguage] = useState<string>(profile?.preferences?.defaultLanguage ?? 'Telugu');
  const [dialect, setDialect] = useState<string>(
    profile?.preferences?.defaultDialect ?? 'Telangana conversational Telugu',
  );
  const [durationSeconds, setDurationSeconds] = useState<number>(profile?.preferences?.defaultDuration ?? 45);
  const [tone, setTone] = useState<string>(profile?.preferences?.defaultTone ?? 'Emotional');
  const [audience, setAudience] = useState<string>('General audience');
  const [hookStyle, setHookStyle] = useState<string>('Emotional opening');
  const [platform, setPlatform] = useState<string>(profile?.preferences?.defaultPlatform ?? 'YouTube Shorts');
  const [visualStyle, setVisualStyle] = useState<string>('Cinematic');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [brandVoiceId, setBrandVoiceId] = useState<string>('');
  const [brandVoices, setBrandVoices] = useState<BrandVoiceItem[]>([]);

  // Advanced flags
  const [includeCTA, setIncludeCTA] = useState(true);
  const [includeCaptions, setIncludeCaptions] = useState(true);
  const [includeEditingInstructions, setIncludeEditingInstructions] = useState(true);
  const [avoidClickbait, setAvoidClickbait] = useState(true);
  const [factCheckingMode, setFactCheckingMode] = useState(false);
  const [fictionMode, setFictionMode] = useState(false);
  const [originalityMode, setOriginalityMode] = useState(true);
  const [simpleLanguage, setSimpleLanguage] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    authFetch('/api/brand-voices')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.brandVoices) setBrandVoices(data.brandVoices);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (prefill) {
      if (prefill.topic) setTopic(prefill.topic);
      if (prefill.category) setCategory(prefill.category);
      if (prefill.language) setLanguage(prefill.language);
      if (prefill.dialect) setDialect(prefill.dialect);
      if (prefill.durationSeconds) setDurationSeconds(prefill.durationSeconds);
      if (prefill.tone) setTone(prefill.tone);
      if (prefill.audience) setAudience(prefill.audience);
      if (prefill.hookStyle) setHookStyle(prefill.hookStyle);
      if (prefill.visualStyle) setVisualStyle(prefill.visualStyle);
      if (prefill.platform) setPlatform(prefill.platform);
      if (prefill.additionalInstructions !== undefined) setAdditionalInstructions(prefill.additionalInstructions);
      if (prefill.fictionMode !== undefined) setFictionMode(prefill.fictionMode);
      if (prefill.factCheckingMode !== undefined) setFactCheckingMode(prefill.factCheckingMode);
      setPrefill(null);
    }
  }, [prefill, setPrefill]);

  useEffect(() => {
    if (!submitting) return;
    setLoadingStep(0);
    const id = window.setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % GENERATION_LOADING_MESSAGES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [submitting]);

  const handleApplyBrandVoice = (voiceId: string) => {
    setBrandVoiceId(voiceId);
    const found = brandVoices.find((v) => v.id === voiceId);
    if (!found) return;
    setLanguage(found.settings.language);
    setDialect(found.settings.dialect);
    setTone(found.settings.tone);
    setHookStyle(found.settings.hookStyle);
    setAudience(found.settings.audience);
    setDurationSeconds(found.settings.preferredDuration);
    toast(`Applied "${found.name}" brand voice.`, 'info');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (topic.trim().length < 5) {
      setErrorMsg('Please describe your video idea (at least 5 characters).');
      return;
    }

    if (availableCredits < generationConfig.fullPackageCost) {
      setErrorMsg(
        "You've used your available credits. Upgrade your plan or wait until your next credit reset.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic: topic.trim(),
          category,
          language,
          dialect,
          durationSeconds,
          tone,
          audience,
          hookStyle,
          platform,
          visualStyle,
          additionalInstructions,
          includeCTA,
          includeCaptions,
          includeEditingInstructions,
          avoidClickbait,
          factCheckingMode,
          fictionMode,
          originalityMode,
          simpleLanguage,
          brandVoiceId: brandVoiceId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error ??
            "We couldn't generate your content this time. Please try again. No credit was charged for this failed attempt.",
        );
        return;
      }

      if (typeof data.availableCredits === 'number') {
        setAvailableCredits(data.availableCredits);
      }
      await refreshWorkspace();
      toast('Content package generated and saved.', 'success');
      navigate(`/dashboard/projects/${data.project.id}`);
    } catch {
      setErrorMsg(
        "We couldn't generate your content this time. Please try again. No credit was charged for this failed attempt.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showTeluguDialect = language === 'Telugu' || language === 'Telugu-English mix';

  return (
    <DashboardShell
      title="Create Content"
      subtitle="Turn one topic into hooks, spoken scripts, 9:16 scene prompts, voice-over text, SEO copy, and editing notes."
    >
      {!health.geminiConfigured && (
        <div className="mb-6 rounded-2xl border border-[#D97706]/30 bg-[#D97706]/10 px-4 py-3 text-sm text-[#B45309] dark:text-[#FBBF24]">
          AI generation requires <span className="font-mono text-xs">GEMINI_API_KEY</span> configured in server secrets.
        </div>
      )}

      <form onSubmit={handleGenerate} className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-24 lg:pb-8">
        {/* Left Primary Inputs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="topic-input" className="text-sm font-semibold">
                Video topic
              </label>
              <span className="text-xs font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
                {topic.length} / 1000
              </span>
            </div>
            <textarea
              id="topic-input"
              maxLength={1000}
              rows={5}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter your video idea. Example: A street dog risks everything to save a little boy."
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] p-4 text-sm telugu-text focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] resize-y"
            />
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField label="Content category" value={category} onChange={setCategory} options={[...CATEGORIES]} />
            <div>
              <label className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name} ({l.native}){l.status === 'beta' ? ' — Beta' : ''}
                  </option>
                ))}
              </select>
            </div>

            {showTeluguDialect && (
              <div className="sm:col-span-2">
                <SelectField
                  label="Telugu dialect"
                  value={dialect}
                  onChange={setDialect}
                  options={[...TELUGU_DIALECTS]}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                Video duration
              </label>
              <select
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              >
                {DURATIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec} seconds
                  </option>
                ))}
              </select>
            </div>

            <SelectField label="Storytelling tone" value={tone} onChange={setTone} options={[...TONES]} />
            <SelectField label="Target audience" value={audience} onChange={setAudience} options={[...AUDIENCES]} />
            <SelectField label="Hook style" value={hookStyle} onChange={setHookStyle} options={[...HOOK_STYLES]} />
            <SelectField label="Video format" value={platform} onChange={setPlatform} options={[...PLATFORMS]} />
            <SelectField label="Visual style" value={visualStyle} onChange={setVisualStyle} options={[...VISUAL_STYLES]} />
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 sm:p-6">
            <label htmlFor="extra-instructions" className="block text-sm font-semibold mb-2">
              Optional additional instructions
            </label>
            <textarea
              id="extra-instructions"
              rows={3}
              maxLength={1000}
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="Describe anything the AI should include or avoid."
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            />
          </div>
        </div>

        {/* Right Options & Generate Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">Brand Voice</h2>
              <button
                type="button"
                onClick={() => navigate('/dashboard/brand-voice')}
                className="text-xs text-[#8B5CF6] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            <select
              value={brandVoiceId}
              onChange={(e) => handleApplyBrandVoice(e.target.value)}
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            >
              <option value="">None (use settings above)</option>
              {brandVoices.map((bv) => (
                <option key={bv.id} value={bv.id}>
                  {bv.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 sm:p-6">
            <h2 className="text-sm font-semibold mb-3">Advanced options</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { label: 'Include CTA', val: includeCTA, set: setIncludeCTA },
                { label: 'Include captions', val: includeCaptions, set: setIncludeCaptions },
                { label: 'Editing instructions', val: includeEditingInstructions, set: setIncludeEditingInstructions },
                { label: 'Avoid clickbait', val: avoidClickbait, set: setAvoidClickbait },
                { label: 'Fact-checking mode', val: factCheckingMode, set: setFactCheckingMode },
                { label: 'Fictional story mode', val: fictionMode, set: setFictionMode },
                { label: 'Originality-focused', val: originalityMode, set: setOriginalityMode },
                { label: 'Simple language', val: simpleLanguage, set: setSimpleLanguage },
              ].map((opt) => (
                <label key={opt.label} className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={opt.val}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="accent-[#8B5CF6] w-4 h-4 rounded"
                  />
                  <span className="text-xs sm:text-sm text-[#27272A] dark:text-white/90">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#71717A] dark:text-[#A1A1AA]">
              <span>Estimated credit usage</span>
              <span className="font-mono tabular-nums text-[#111118] dark:text-white font-semibold">
                {generationConfig.fullPackageCost} credit ({availableCredits} available)
              </span>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3.5 text-xs text-[#DC2626] dark:text-[#F87171]">
                {errorMsg}
                {errorMsg.includes('available credits') && (
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/billing')}
                    className="block mt-2 font-semibold underline cursor-pointer"
                  >
                    View upgrade options
                  </button>
                )}
              </div>
            )}

            {submitting ? (
              <div className="rounded-2xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 p-5 text-center space-y-2">
                <div className="inline-block w-5 h-5 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
                  {GENERATION_LOADING_MESSAGES[loadingStep]}
                </p>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  Credits are only deducted if generation succeeds.
                </p>
              </div>
            ) : (
              <button
                type="submit"
                className="hidden lg:flex w-full brand-gradient-bg items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Content Package</span>
              </button>
            )}

            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
              ncreate creates pre-production scripts, voice-over text, and prompts. Review AI-drafted Telugu aloud and verify factual topics before publishing.
            </p>
          </div>
        </div>

        {/* Sticky mobile Generate CTA */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-black/10 dark:border-white/10 bg-white/95 dark:bg-[#101019]/95 glass-surface px-4 py-3">
          <button
            type="submit"
            disabled={submitting}
            className="w-full brand-gradient-bg inline-flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold text-white disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {submitting
                ? GENERATION_LOADING_MESSAGES[loadingStep]
                : `Generate Content Package (${generationConfig.fullPackageCost} credit)`}
            </span>
          </button>
        </div>
      </form>
    </DashboardShell>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}
