import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Heart,
  Printer,
  RefreshCw,
  Save,
  Star,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import type { GeneratedContentPackage } from '../db/schema.ts';
import {
  copyToClipboard,
  exportThumbnailPng,
  formatPackageAsMarkdown,
  formatPackageAsText,
  formatScenesAsCsv,
  safeSlug,
  triggerFileDownload,
} from '../utils/exportUtils.ts';

interface FullProject {
  id: string;
  title: string;
  topic: string;
  category: string;
  language: string;
  dialect?: string | null;
  durationSeconds: number;
  tone: string;
  platform: string;
  visualStyle: string;
  isFavorite: boolean;
  generatedContent: GeneratedContentPackage;
  createdAt: string;
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'hooks', label: 'Hooks' },
  { id: 'script', label: 'Script' },
  { id: 'scenes', label: 'Scenes' },
  { id: 'voiceover', label: 'Voice-Over' },
  { id: 'seo', label: 'Titles & SEO' },
  { id: 'thumbnail', label: 'Thumbnail' },
  { id: 'retention', label: 'Retention' },
  { id: 'export', label: 'Export' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function ProjectResultsPage({ projectId }: { projectId: string }) {
  const { navigate, toast, health, refreshWorkspace, setAvailableCredits } = useApp();
  const [project, setProject] = useState<FullProject | null>(null);
  const [content, setContent] = useState<GeneratedContentPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [saving, setSaving] = useState(false);
  const [regenBusy, setRegenBusy] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Thumbnail 9:16 preview controls
  const [thumbMain, setThumbMain] = useState('');
  const [thumbSecondary, setThumbSecondary] = useState('');
  const [thumbBg, setThumbBg] = useState('#1E1B4B');
  const [thumbColor, setThumbColor] = useState('#FFFFFF');
  const [thumbSize, setThumbSize] = useState(26);
  const [thumbPos, setThumbPos] = useState<'top' | 'center' | 'bottom'>('center');

  // Feedback state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/projects/${projectId}`);
      if (!res.ok) {
        toast('Project not found.', 'error');
        navigate('/dashboard/projects');
        return;
      }
      const data = await res.json();
      const proj = data.project as FullProject;
      setProject(proj);
      setContent(proj.generatedContent);
      const firstThumb = proj.generatedContent.thumbnail?.[0];
      if (firstThumb) {
        setThumbMain(firstThumb.mainText);
        setThumbSecondary(firstThumb.secondaryText);
        if (firstThumb.textColor?.startsWith('#')) setThumbColor(firstThumb.textColor);
      }
    } catch {
      toast('Failed to load project.', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, navigate, toast]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      toast('Copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  const handleSave = async (nextContent?: GeneratedContentPackage, nextFav?: boolean) => {
    if (!project || !content) return;
    setSaving(true);
    try {
      const res = await authFetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          generatedContent: nextContent ?? content,
          isFavorite: nextFav ?? project.isFavorite,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setProject(data.project);
        setContent(data.project.generatedContent);
        toast('Changes saved.', 'success');
      } else {
        toast('Could not save changes.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!project) return;
    const res = await authFetch(`/api/projects/${project.id}/duplicate`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      toast('Project duplicated.', 'success');
      await refreshWorkspace();
      navigate(`/dashboard/projects/${data.project.id}`);
    }
  };

  const handleRegenerate = async (section: 'hooks' | 'script' | 'voiceOver' | 'seo') => {
    if (!project) return;
    setRegenBusy(section);
    try {
      const res = await authFetch(`/api/projects/${project.id}/regenerate-section`, {
        method: 'POST',
        body: JSON.stringify({ section }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Regeneration failed. No credit charged.', 'error');
        return;
      }
      setProject(data.project);
      setContent(data.project.generatedContent);
      if (typeof data.availableCredits === 'number') {
        setAvailableCredits(data.availableCredits);
      }
      toast(`${section} regenerated successfully.`, 'success');
    } catch {
      toast('Could not regenerate section right now.', 'error');
    } finally {
      setRegenBusy(null);
    }
  };

  const handleFeedback = async () => {
    if (!project) return;
    const res = await authFetch('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ projectId: project.id, rating, comment }),
    });
    if (res.ok) {
      setFeedbackSent(true);
      toast('Thank you for your feedback.', 'success');
    }
  };

  if (loading || !project || !content) {
    return (
      <DashboardShell title="Loading project...">
        <div className="space-y-4">
          <div className="h-10 w-64 rounded-xl bg-black/5 dark:bg-white/5 animate-pulse" />
          <div className="h-80 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
        </div>
      </DashboardShell>
    );
  }

  const liveWordCount = content.script.fullScript.trim().split(/\s+/).filter(Boolean).length;
  const estSpeakingSeconds = Math.max(5, Math.round(liveWordCount / 2.35));

  return (
    <DashboardShell
      title={project.title}
      subtitle={`${project.language}${project.dialect ? ` (${project.dialect})` : ''} · ${project.durationSeconds}s · ${project.platform}`}
    >
      {/* Top Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={() => navigate('/dashboard/projects')}
          className="inline-flex items-center gap-1.5 text-sm text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111118] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to projects</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSave(content, !project.isFavorite)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer"
          >
            <Star className={`w-3.5 h-3.5 ${project.isFavorite ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`} />
            <span>{project.isFavorite ? 'Favorited' : 'Favorite'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(content)}
            className="brand-gradient-bg inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save changes'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex items-center gap-1 overflow-x-auto pb-2 mb-6 border-b border-black/8 dark:border-white/8">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#8B5CF6]/15 text-[#7C3AED] dark:text-[#C4B5FD]'
                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111118] dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Language', value: project.language },
              { label: 'Target Duration', value: `${project.durationSeconds}s` },
              { label: 'Category', value: project.category },
              { label: 'Est. Word Count', value: `${liveWordCount} words` },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-4">
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{item.label}</p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold">Content package summary</h2>
              <p className="mt-2 text-sm text-[#27272A] dark:text-white/90 leading-relaxed">{content.summary}</p>
            </div>
            <div className="pt-4 border-t border-black/8 dark:border-white/8 text-xs text-[#71717A] dark:text-[#A1A1AA]">
              <p><span className="font-medium text-[#111118] dark:text-white">Original topic:</span> {project.topic}</p>
              <p className="mt-1">
                <span className="font-medium text-[#111118] dark:text-white">Suggested format:</span> {project.platform} · {project.visualStyle} · {project.tone}
              </p>
            </div>
          </div>

          {(content.safetyNotes.length > 0 || content.factVerificationNotes.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.safetyNotes.length > 0 && (
                <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
                  <h3 className="text-sm font-semibold">Content & safety notes</h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA] list-disc pl-4">
                    {content.safetyNotes.map((n, i) => <li key={i}>{n}</li>)}
                  </ul>
                </div>
              )}
              {content.factVerificationNotes.length > 0 && (
                <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
                  <h3 className="text-sm font-semibold">Fact verification notes</h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA] list-disc pl-4">
                    {content.factVerificationNotes.map((n, i) => <li key={i}>{n}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Optional Feedback */}
          <div className="no-print rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
            <h3 className="text-sm font-semibold">Rate this package</h3>
            {feedbackSent ? (
              <p className="mt-2 text-xs text-[#22C55E]">Feedback saved. Thank you for helping improve ncreate.</p>
            ) : (
              <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star className={`w-4 h-4 ${rating >= n ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#71717A]'}`} />
                    </button>
                  ))}
                </div>
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional note about script naturalness or phrasing..."
                  className="flex-1 rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleFeedback}
                  className="px-4 py-2 rounded-xl border border-black/12 dark:border-white/12 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  Send feedback
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. HOOKS */}
      {activeTab === 'hooks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
              Five opening options crafted for spoken delivery.
            </p>
            <button
              type="button"
              disabled={regenBusy === 'hooks'}
              onClick={() => handleRegenerate('hooks')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regenBusy === 'hooks' ? 'animate-spin' : ''}`} />
              <span>Regenerate hooks</span>
            </button>
          </div>
          {content.hooks.map((hook) => {
            const isMain = content.selectedHookId === hook.id;
            return (
              <div
                key={hook.id}
                className={`rounded-2xl border p-5 bg-white dark:bg-[#151520] ${
                  isMain ? 'border-[#8B5CF6]' : 'border-black/8 dark:border-white/10'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="text-xs text-[#8B5CF6] dark:text-[#A78BFA]">
                      Hook 0{hook.id} · {hook.type} {isMain ? '· Selected Main Hook' : ''}
                    </p>
                    <p className="mt-2 telugu-text text-base font-medium">{hook.text}</p>
                    <p className="mt-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      Delivery: {hook.delivery}
                    </p>
                    <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      Editorial note: {hook.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const nextHooks = content.hooks.map((h) =>
                          h.id === hook.id ? { ...h, isFavorite: !h.isFavorite } : h,
                        );
                        setContent({ ...content, hooks: nextHooks });
                      }}
                      className="p-2 rounded-xl border border-black/10 dark:border-white/10 cursor-pointer"
                      aria-label="Favorite hook"
                    >
                      <Heart className={`w-4 h-4 ${hook.isFavorite ? 'fill-[#D946EF] text-[#D946EF]' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(hook.text, `hook-${hook.id}`)}
                      className="p-2 rounded-xl border border-black/10 dark:border-white/10 cursor-pointer"
                      aria-label="Copy hook"
                    >
                      {copiedKey === `hook-${hook.id}` ? (
                        <Check className="w-4 h-4 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          selectedHookId: hook.id,
                          script: { ...content.script, hook: hook.text },
                        })
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                        isMain
                          ? 'bg-[#8B5CF6]/15 text-[#7C3AED] dark:text-[#C4B5FD]'
                          : 'border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {isMain ? 'Main hook' : 'Use as main'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. SCRIPT */}
      {activeTab === 'script' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
              {liveWordCount} words · Est. speaking duration: ~{estSpeakingSeconds}s
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(content.script.fullScript, 'full-script')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy script</span>
              </button>
              <button
                type="button"
                disabled={regenBusy === 'script'}
                onClick={() => handleRegenerate('script')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${regenBusy === 'script' ? 'animate-spin' : ''}`} />
                <span>Regenerate script</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
            <label className="block text-sm font-semibold mb-2">Editable full script</label>
            <textarea
              rows={10}
              value={content.script.fullScript}
              onChange={(e) =>
                setContent({
                  ...content,
                  script: { ...content.script, fullScript: e.target.value },
                })
              }
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#FAFAFC] dark:bg-[#101019] p-4 text-sm sm:text-base telugu-text focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Opening hook', value: content.script.hook },
              { label: 'Story setup', value: content.script.setup },
              { label: 'Main development', value: content.script.development },
              { label: 'Payoff', value: content.script.payoff },
              { label: 'Ending', value: content.script.ending },
              ...(content.script.cta ? [{ label: 'Call to action', value: content.script.cta }] : []),
            ].map((beat) => (
              <div key={beat.label} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-4">
                <p className="text-xs font-medium text-[#8B5CF6]">{beat.label}</p>
                <p className="mt-1.5 text-sm telugu-text">{beat.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. SCENES */}
      {activeTab === 'scenes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Paste individual prompts into your preferred AI image or video tool. ncreate does not render MP4 video directly.
            </p>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  content.scenes
                    .map(
                      (s) =>
                        `Scene ${s.sceneNumber} (${s.startSeconds}–${s.endSeconds}s)\nPrompt: ${s.generationPrompt}\nVO: ${s.voiceOver}`,
                    )
                    .join('\n\n'),
                  'all-scenes',
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy all scenes</span>
            </button>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1050px] text-xs">
              <thead>
                <tr className="border-b border-black/8 dark:border-white/8 text-[#71717A] dark:text-[#A1A1AA]">
                  <th className="py-3 px-3 font-medium">#</th>
                  <th className="py-3 px-3 font-medium">Start</th>
                  <th className="py-3 px-3 font-medium">End</th>
                  <th className="py-3 px-3 font-medium">Visual</th>
                  <th className="py-3 px-3 font-medium">AI Generation Prompt</th>
                  <th className="py-3 px-3 font-medium">Camera</th>
                  <th className="py-3 px-3 font-medium">Voice-Over</th>
                  <th className="py-3 px-3 font-medium">On-Screen Text</th>
                  <th className="py-3 px-3 font-medium">SFX</th>
                  <th className="py-3 px-3 font-medium">Transition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/6 dark:divide-white/6 align-top">
                {content.scenes.map((scene) => (
                  <tr key={scene.sceneNumber}>
                    <td className="py-3 px-3 font-mono tabular-nums font-semibold">{scene.sceneNumber}</td>
                    <td className="py-3 px-3 font-mono tabular-nums">{scene.startSeconds}s</td>
                    <td className="py-3 px-3 font-mono tabular-nums">{scene.endSeconds}s</td>
                    <td className="py-3 px-3 max-w-[160px]">{scene.visualDescription}</td>
                    <td className="py-3 px-3 max-w-[240px]">
                      <p className="leading-relaxed">{scene.generationPrompt}</p>
                      <button
                        type="button"
                        onClick={() => handleCopy(scene.generationPrompt, `sc-${scene.sceneNumber}`)}
                        className="mt-2 inline-flex items-center gap-1 text-[#8B5CF6] hover:underline cursor-pointer"
                      >
                        {copiedKey === `sc-${scene.sceneNumber}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>Copy prompt</span>
                      </button>
                    </td>
                    <td className="py-3 px-3 max-w-[120px]">{scene.cameraMovement}</td>
                    <td className="py-3 px-3 max-w-[180px] telugu-text">{scene.voiceOver}</td>
                    <td className="py-3 px-3 max-w-[120px] telugu-text">{scene.onScreenText}</td>
                    <td className="py-3 px-3 max-w-[120px]">{scene.soundEffects}</td>
                    <td className="py-3 px-3 max-w-[120px]">{scene.transition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. VOICE-OVER */}
      {activeTab === 'voiceover' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => handleCopy(content.voiceOver.cleanText, 'vo')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy voice-over</span>
            </button>
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  content.voiceOver.cleanText,
                  `${safeSlug(project.title)}-voiceover.txt`,
                  'text/plain',
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download TXT</span>
            </button>
            <button
              type="button"
              disabled={regenBusy === 'voiceOver'}
              onClick={() => handleRegenerate('voiceOver')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regenBusy === 'voiceOver' ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6">
            <h2 className="font-display text-base font-semibold">Clean narration text</h2>
            <p className="mt-3 whitespace-pre-wrap telugu-text text-sm sm:text-base leading-relaxed">
              {content.voiceOver.cleanText}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
              <p className="text-xs font-medium text-[#8B5CF6]">Emotional delivery notes</p>
              <p className="mt-1.5">{content.voiceOver.deliveryNotes}</p>
            </div>
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
              <p className="text-xs font-medium text-[#8B5CF6]">Pause markers</p>
              <p className="mt-1.5">{content.voiceOver.pauseMarkers}</p>
            </div>
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
              <p className="text-xs font-medium text-[#8B5CF6]">Speaking speed</p>
              <p className="mt-1.5">{content.voiceOver.speakingSpeed}</p>
            </div>
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
              <p className="text-xs font-medium text-[#8B5CF6]">Pronunciation notes</p>
              <p className="mt-1.5 telugu-text">{content.voiceOver.pronunciationNotes}</p>
            </div>
          </div>

          {!health.ttsConfigured && (
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#101019] p-4 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Audio generation is not configured. You can copy the narration into your preferred voice-over tool.
            </div>
          )}
        </div>
      )}

      {/* 6. TITLES & SEO */}
      {activeTab === 'seo' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleCopy(content.seo.titles.join('\n'), 'all-titles')}
              className="px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer"
            >
              Copy all titles
            </button>
            <button
              type="button"
              disabled={regenBusy === 'seo'}
              onClick={() => handleRegenerate('seo')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regenBusy === 'seo' ? 'animate-spin' : ''}`} />
              <span>Regenerate SEO</span>
            </button>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
            <h2 className="font-display text-base font-semibold mb-3">
              YouTube Shorts titles ({content.seo.titles.length})
            </h2>
            <div className="divide-y divide-black/6 dark:divide-white/6">
              {content.seo.titles.map((t, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm telugu-text">{t}</p>
                    <p className="text-xs font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
                      {t.length} chars
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(t, `title-${i}`)}
                    className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                    aria-label="Copy title"
                  >
                    {copiedKey === `title-${i}` ? <Check className="w-4 h-4 text-[#22C55E]" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Detailed YouTube description</h3>
                <button
                  type="button"
                  onClick={() => handleCopy(content.seo.longDescription, 'long-desc')}
                  className="text-xs text-[#8B5CF6] hover:underline cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs sm:text-sm telugu-text whitespace-pre-wrap">{content.seo.longDescription}</p>
            </div>
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Short description</h3>
                  <button
                    type="button"
                    onClick={() => handleCopy(content.seo.shortDescription, 'short-desc')}
                    className="text-xs text-[#8B5CF6] hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <p className="mt-1.5 text-sm telugu-text">{content.seo.shortDescription}</p>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Hashtags</h3>
                  <button
                    type="button"
                    onClick={() => handleCopy(content.seo.hashtags.join(' '), 'hashtags')}
                    className="text-xs text-[#8B5CF6] hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[#3B82F6] leading-relaxed">{content.seo.hashtags.join(' ')}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Optional search keywords</h3>
                <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  {content.seo.keywords.join(' · ')}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
            <h3 className="text-sm font-semibold mb-3">Instagram Reel captions</h3>
            <div className="space-y-3">
              {content.seo.instagramCaptions.map((cap, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3 border-b border-black/6 dark:border-white/6 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm telugu-text">{cap}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(cap, `ig-${idx}`)}
                    className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. THUMBNAIL */}
      {activeTab === 'thumbnail' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 flex flex-col items-center">
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-3">
              Editable 9:16 CSS/Canvas text layout preview (not an AI-generated image).
            </p>
            <div
              className={`w-64 aspect-[9/16] rounded-3xl p-6 flex flex-col text-center shadow-2xl border border-white/10 ${
                thumbPos === 'top' ? 'justify-start pt-16' : thumbPos === 'center' ? 'justify-center' : 'justify-end pb-16'
              }`}
              style={{
                background: `linear-gradient(180deg, ${thumbBg} 0%, #08080D 100%)`,
              }}
            >
              <p
                className="font-bold telugu-text leading-tight break-words"
                style={{ color: thumbColor, fontSize: `${thumbSize}px` }}
              >
                {thumbMain || 'Thumbnail text'}
              </p>
              {thumbSecondary && (
                <p className="mt-2.5 text-xs text-white/85 telugu-text">{thumbSecondary}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                exportThumbnailPng({
                  mainText: thumbMain,
                  secondaryText: thumbSecondary,
                  bgColor: thumbBg,
                  textColor: thumbColor,
                  fontSize: thumbSize,
                  position: thumbPos,
                  filename: project.title,
                })
              }
              className="mt-4 brand-gradient-bg inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export PNG (1080×1920)</span>
            </button>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Main headline</label>
                <input
                  value={thumbMain}
                  onChange={(e) => setThumbMain(e.target.value)}
                  className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3 py-2 text-sm telugu-text"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Secondary line</label>
                <input
                  value={thumbSecondary}
                  onChange={(e) => setThumbSecondary(e.target.value)}
                  className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3 py-2 text-sm telugu-text"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Background color</label>
                <input type="color" value={thumbBg} onChange={(e) => setThumbBg(e.target.value)} className="w-full h-10 rounded-xl cursor-pointer" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Text color</label>
                <input type="color" value={thumbColor} onChange={(e) => setThumbColor(e.target.value)} className="w-full h-10 rounded-xl cursor-pointer" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Font size ({thumbSize}px)</label>
                <input type="range" min={18} max={38} value={thumbSize} onChange={(e) => setThumbSize(Number(e.target.value))} className="w-full accent-[#8B5CF6]" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Position</label>
                <select
                  value={thumbPos}
                  onChange={(e) => setThumbPos(e.target.value as 'top' | 'center' | 'bottom')}
                  className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm"
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Suggested thumbnail options</h3>
              {content.thumbnail.map((opt, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold telugu-text">{opt.mainText}</p>
                    <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{opt.secondaryText} · {opt.visualFocus}</p>
                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">{opt.layout}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setThumbMain(opt.mainText);
                        setThumbSecondary(opt.secondaryText);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/10 text-xs cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${opt.mainText}\n${opt.secondaryText}`, `thumb-${idx}`)}
                      className="p-1.5 rounded-lg border border-black/10 dark:border-white/10 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 8. RETENTION */}
      {activeTab === 'retention' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#3B82F6]/30 bg-[#3B82F6]/8 p-4 text-xs text-[#27272A] dark:text-white/90">
            AI editorial recommendations, not measured audience retention. No real analytics data is connected.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {[
              { label: 'First-second opening strategy', value: content.retention.openingStrategy },
              { label: 'Pacing suggestions', value: content.retention.pacing },
              { label: 'Curiosity strategy', value: content.retention.curiosityStrategy },
              { label: 'Payoff strategy', value: content.retention.payoffStrategy },
              { label: 'CTA placement', value: content.retention.ctaPlacement },
              { label: 'Editing export settings', value: content.editing.exportSettings },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
                <h3 className="text-xs font-medium text-[#8B5CF6]">{item.label}</h3>
                <p className="mt-1.5 leading-relaxed">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <ListCard title="Visual changes" items={content.retention.visualChanges} />
            <ListCard title="Common weak points" items={content.retention.weakPoints} />
            <ListCard title="Practical improvements" items={content.retention.improvements} />
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold text-sm mb-1">Music & caption style</p>
              <p className="text-[#52525B] dark:text-[#A1A1AA]">Music: {content.editing.musicStyle}</p>
              <p className="text-[#52525B] dark:text-[#A1A1AA] mt-1">Captions: {content.editing.captionStyle}</p>
            </div>
            <div>
              <p className="font-semibold text-sm mb-1">Transitions & SFX</p>
              <p className="text-[#52525B] dark:text-[#A1A1AA]">
                {content.editing.transitions.join(', ')} · {content.editing.soundEffects.join(', ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 9. EXPORT */}
      {activeTab === 'export' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: 'Copy full package',
              desc: 'Copy hooks, script, scenes, voice-over, SEO, and editorial notes as plain text.',
              action: () => handleCopy(formatPackageAsText(content), 'export-all'),
              icon: Copy,
            },
            {
              title: 'Download TXT',
              desc: 'Clean plain-text production sheet compatible with every editor and phone.',
              action: () =>
                triggerFileDownload(
                  formatPackageAsText(content),
                  `${safeSlug(project.title)}.txt`,
                  'text/plain',
                ),
              icon: Download,
            },
            {
              title: 'Download Markdown',
              desc: 'Formatted Markdown document with tables for Notion, Obsidian, or GitHub.',
              action: () =>
                triggerFileDownload(
                  formatPackageAsMarkdown(content),
                  `${safeSlug(project.title)}.md`,
                  'text/markdown',
                ),
              icon: Download,
            },
            {
              title: 'Export scenes CSV',
              desc: 'Structured 10-column production spreadsheet for Google Sheets or Excel.',
              action: () =>
                triggerFileDownload(
                  formatScenesAsCsv(content),
                  `${safeSlug(project.title)}-scenes.csv`,
                  'text/csv',
                ),
              icon: Download,
            },
            {
              title: 'Print / Save PDF',
              desc: 'Opens your browser print dialog to save a formatted PDF copy.',
              action: () => window.print(),
              icon: Printer,
            },
            {
              title: 'Duplicate project',
              desc: 'Create an editable copy inside your project library.',
              action: handleDuplicate,
              icon: Copy,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={card.action}
                className="text-left rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 hover:border-[#8B5CF6]/50 transition-colors cursor-pointer"
              >
                <Icon className="w-5 h-5 text-[#8B5CF6]" />
                <h3 className="mt-3 font-display text-base font-semibold">{card.title}</h3>
                <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{card.desc}</p>
              </button>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}

function ListCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
      <h3 className="text-xs font-medium text-[#8B5CF6] mb-2">{title}</h3>
      <ul className="space-y-1.5 text-xs text-[#27272A] dark:text-white/85 list-disc pl-4">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
