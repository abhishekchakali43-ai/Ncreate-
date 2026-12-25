import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { CONTENT_TEMPLATES, type ContentTemplate } from '../shared/templates.ts';
import { GENERATED_IMAGES } from '../shared/constants.ts';

export function TemplatesPage() {
  const { setPrefill, navigate } = useApp();
  const [filter, setFilter] = useState<'all' | 'factual' | 'fictional'>('all');

  const filtered = CONTENT_TEMPLATES.filter((t) =>
    filter === 'all' ? true : t.contentType === filter,
  );

  const handleUse = (template: ContentTemplate) => {
    setPrefill({
      topic: template.topic,
      category: template.category,
      language: template.language,
      dialect: template.dialect,
      durationSeconds: template.durationSeconds,
      tone: template.tone,
      audience: template.audience,
      hookStyle: template.hookStyle,
      visualStyle: template.visualStyle,
      platform: template.platform,
      additionalInstructions: template.additionalInstructions,
      fictionMode: template.contentType === 'fictional',
      factCheckingMode: template.contentType === 'factual',
    });
    navigate('/dashboard/create');
  };

  return (
    <DashboardShell
      title="Content Templates"
      subtitle="Start with a proven structure and edit every field before generating."
    >
      <div className="rounded-3xl border border-black/8 dark:border-white/10 bg-[#101019] overflow-hidden mb-8 grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center text-white">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            15 reusable short-form starting points
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA] max-w-xl">
            Fictional storytelling and factual reporting templates are clearly separated so your prompts automatically enable the right safety and verification flags.
          </p>
          <div className="mt-5 inline-flex items-center gap-1 p-1 rounded-xl bg-white/10 w-fit">
            {(['all', 'fictional', 'factual'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  filter === tab ? 'bg-white text-[#111118]' : 'text-white/75 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <div className="md:col-span-5 h-48 md:h-auto">
          <img
            src={GENERATED_IMAGES.templateStorytelling}
            alt="Minimalist cinema lens and storyboard notebook"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((template) => (
          <div
            key={template.id}
            className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 flex flex-col justify-between hover:border-[#8B5CF6]/40 transition-colors"
          >
            <div>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                {template.category} · {template.contentType === 'fictional' ? 'Fictional' : 'Factual'} · {template.durationSeconds}s
              </p>
              <h3 className="mt-2 font-display text-base font-semibold">{template.title}</h3>
              <p className="mt-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                {template.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleUse(template)}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#8B5CF6] hover:underline cursor-pointer"
            >
              <span>Use template</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
