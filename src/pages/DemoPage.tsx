import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';
import { DEMO_CONTENT_PACKAGE, DEMO_TOPIC } from '../shared/demoData.ts';
import { GENERATED_IMAGES } from '../shared/constants.ts';
import { copyToClipboard } from '../utils/exportUtils.ts';

export function DemoPage() {
  const { navigate, firebaseUser, toast, setPrefill } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      toast('Copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const handleUseTopic = () => {
    setPrefill({
      topic: DEMO_TOPIC,
      category: 'Animal Stories',
      language: 'Telugu',
      dialect: 'Telangana conversational Telugu',
      durationSeconds: 45,
      tone: 'Emotional',
      audience: 'Families',
      hookStyle: 'Emotional opening',
      visualStyle: 'Cinematic',
      platform: 'YouTube Shorts',
      fictionMode: true,
    });
    navigate(firebaseUser ? '/dashboard/create' : '/signup');
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-black/8 dark:border-white/8">
          <div>
            <p className="text-xs font-medium text-[#8B5CF6] dark:text-[#A78BFA]">
              Sample AI-generated content — fictional demonstration
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Explore a complete ncreate package
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#52525B] dark:text-[#A1A1AA] max-w-2xl">
              Topic: “{DEMO_TOPIC}” · Telugu (Telangana conversational) · 45 seconds · Fictional mode enabled. No account or credits needed to inspect this sample.
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseTopic}
            className="brand-gradient-bg inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold text-white shrink-0 cursor-pointer"
          >
            <span>Try this topic in generator</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left vertical preview */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-[#101019] overflow-hidden">
              <div className="relative aspect-[9/16] w-full">
                <img
                  src={GENERATED_IMAGES.demoDogScene}
                  alt="Fictional demonstration scene of a gentle brown street dog beside a young boy at dusk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                <div className="absolute bottom-6 left-5 right-5 text-center">
                  <p className="telugu-text text-xl font-bold text-white drop-shadow">
                    {DEMO_CONTENT_PACKAGE.thumbnail[0].mainText}
                  </p>
                  <p className="telugu-text text-xs text-white/80 mt-1">
                    {DEMO_CONTENT_PACKAGE.thumbnail[0].secondaryText}
                  </p>
                </div>
              </div>
              <div className="p-4 text-xs text-[#A1A1AA]">
                Illustrative vertical frame preview for this fictional sample.
              </div>
            </div>

            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold">Sample Thumbnail Text</h2>
              {DEMO_CONTENT_PACKAGE.thumbnail.map((t, i) => (
                <div key={i} className="pt-2 border-t border-black/6 dark:border-white/8 first:border-0 first:pt-0">
                  <p className="telugu-text text-sm font-semibold">{t.mainText}</p>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{t.secondaryText} · {t.visualFocus}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right structured content */}
          <div className="lg:col-span-8 space-y-8">
            {/* Hooks */}
            <section>
              <h2 className="font-display text-xl font-semibold">Sample Hooks (3 shown of 5)</h2>
              <div className="mt-4 space-y-3">
                {DEMO_CONTENT_PACKAGE.hooks.slice(0, 3).map((hook) => (
                  <div
                    key={hook.id}
                    className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#8B5CF6] dark:text-[#A78BFA]">
                          Hook 0{hook.id} · {hook.type}
                        </p>
                        <p className="mt-1.5 telugu-text text-base font-medium">{hook.text}</p>
                        <p className="mt-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">{hook.delivery}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(hook.text, `hook-${hook.id}`)}
                        className="p-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 shrink-0 cursor-pointer"
                        aria-label="Copy hook"
                      >
                        {copiedId === `hook-${hook.id}` ? (
                          <Check className="w-4 h-4 text-[#22C55E]" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Telugu Narration */}
            <section className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold">Telugu Narration Script</h2>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                    Telangana conversational Telugu · Est. {DEMO_CONTENT_PACKAGE.estimatedNarrationSeconds}s (~{DEMO_CONTENT_PACKAGE.estimatedWordCount} words)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(DEMO_CONTENT_PACKAGE.script.fullScript, 'demo-script')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  {copiedId === 'demo-script' ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy script</span>
                </button>
              </div>
              <pre className="mt-4 whitespace-pre-wrap telugu-text text-sm sm:text-base text-[#18181B] dark:text-white/95 font-sans">
                {DEMO_CONTENT_PACKAGE.script.fullScript}
              </pre>
            </section>

            {/* Four Scene Prompts */}
            <section>
              <h2 className="font-display text-xl font-semibold">Scene Prompts (4 scenes · 0–45s)</h2>
              <div className="mt-4 space-y-3">
                {DEMO_CONTENT_PACKAGE.scenes.map((scene) => (
                  <div
                    key={scene.sceneNumber}
                    className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-[#8B5CF6] tabular-nums">
                          Scene 0{scene.sceneNumber} · {scene.startSeconds}s–{scene.endSeconds}s · {scene.cameraMovement}
                        </p>
                        <p className="mt-1.5 text-sm font-medium">{scene.visualDescription}</p>
                        <p className="mt-2 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                          Prompt: {scene.generationPrompt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(scene.generationPrompt, `scene-${scene.sceneNumber}`)}
                        className="p-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 shrink-0 cursor-pointer"
                        aria-label="Copy scene prompt"
                      >
                        {copiedId === `scene-${scene.sceneNumber}` ? (
                          <Check className="w-4 h-4 text-[#22C55E]" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Titles, Hashtags & Editorial Retention */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
                <h2 className="font-display text-base font-semibold">Sample Titles & Hashtags</h2>
                <ul className="mt-3 space-y-2 text-sm telugu-text">
                  {DEMO_CONTENT_PACKAGE.seo.titles.map((title) => (
                    <li key={title} className="border-b border-black/5 dark:border-white/5 pb-2 last:border-0">
                      {title}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-[#3B82F6] leading-relaxed">
                  {DEMO_CONTENT_PACKAGE.seo.hashtags.join(' ')}
                </p>
              </div>
              <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
                <h2 className="font-display text-base font-semibold">Editorial Retention Guidance</h2>
                <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  AI editorial recommendations, not measured audience retention.
                </p>
                <div className="mt-3 space-y-2.5 text-sm text-[#27272A] dark:text-white/85">
                  <p><span className="font-medium">Opening:</span> {DEMO_CONTENT_PACKAGE.retention.openingStrategy}</p>
                  <p><span className="font-medium">Pacing:</span> {DEMO_CONTENT_PACKAGE.retention.pacing}</p>
                  <p><span className="font-medium">Payoff:</span> {DEMO_CONTENT_PACKAGE.retention.payoffStrategy}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
