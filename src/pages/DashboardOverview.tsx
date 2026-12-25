import { useCallback, useEffect, useState } from 'react';
import { Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { GENERATED_IMAGES } from '../shared/constants.ts';

interface ProjectRow {
  id: string;
  title: string;
  topic: string;
  language: string;
  durationSeconds: number;
  status: string;
  createdAt: string;
}

export function DashboardOverview() {
  const { profile, plan, availableCredits, stats, navigate, toast, refreshWorkspace } = useApp();
  const [recent, setRecent] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/projects?limit=6&sort=newest');
      if (res.ok) {
        const data = await res.json();
        setRecent(data.projects ?? []);
      }
    } catch {
      toast('Could not load recent projects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  const handleDuplicate = async (project: ProjectRow) => {
    try {
      const res = await authFetch(`/api/projects/${project.id}/duplicate`, { method: 'POST' });
      if (res.ok) {
        toast('Project duplicated.', 'success');
        await Promise.all([loadRecent(), refreshWorkspace()]);
      } else {
        toast('Could not duplicate project.', 'error');
      }
    } catch {
      toast('Could not duplicate project.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/projects/${deleteTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast('Project deleted.', 'success');
        setDeleteTarget(null);
        await Promise.all([loadRecent(), refreshWorkspace()]);
      } else {
        toast('Could not delete project.', 'error');
      }
    } catch {
      toast('Could not delete project.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      title={`Welcome back${profile?.fullName ? `, ${profile.fullName.split(' ')[0]}` : ''}`}
      subtitle="Plan scripts, Telugu voice-overs, scene prompts, and SEO copy in one workspace."
    >
      {/* 4 Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Packages generated', value: String(stats.totalProjects) },
          { label: 'Remaining credits', value: String(availableCredits) },
          { label: 'Favorite projects', value: String(stats.totalFavorites) },
          { label: 'Current subscription', value: plan?.name ?? 'Free' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5"
          >
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{card.label}</p>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Projects */}
      <section className="mt-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-semibold">Recent projects</h2>
          {recent.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/dashboard/projects')}
              className="text-xs font-medium text-[#8B5CF6] hover:underline cursor-pointer"
            >
              View all projects →
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-12 rounded-xl bg-black/5 dark:bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="rounded-3xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-10 text-center flex flex-col items-center">
            <img
              src={GENERATED_IMAGES.emptyPrism}
              alt="Frosted glass prism"
              referrerPolicy="no-referrer"
              className="w-28 h-28 rounded-2xl object-cover border border-black/10 dark:border-white/10"
            />
            <h3 className="mt-5 font-display text-xl font-semibold">
              Your next great video starts with one idea.
            </h3>
            <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] max-w-md">
              Enter a topic, pick your language and duration, and ncreate will structure your hooks, script, scenes, and SEO notes.
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard/create')}
              className="mt-6 brand-gradient-bg inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Short</span>
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-black/8 dark:border-white/8 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  <th className="py-3.5 px-4 font-medium">Project</th>
                  <th className="py-3.5 px-4 font-medium">Language</th>
                  <th className="py-3.5 px-4 font-medium">Duration</th>
                  <th className="py-3.5 px-4 font-medium">Date</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/6 dark:divide-white/6 text-sm">
                {recent.map((row) => (
                  <tr key={row.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 max-w-xs">
                      <button
                        type="button"
                        onClick={() => navigate(`/dashboard/projects/${row.id}`)}
                        className="font-medium text-left hover:text-[#8B5CF6] transition-colors truncate block max-w-xs cursor-pointer"
                      >
                        {row.title}
                      </button>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">{row.topic}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">{row.language}</td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums">{row.durationSeconds}s</td>
                    <td className="py-3.5 px-4 text-xs tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs capitalize text-[#22C55E]">{row.status}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/dashboard/projects/${row.id}`)}
                          aria-label="Open project"
                          className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(row)}
                          aria-label="Duplicate project"
                          className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          aria-label="Delete project"
                          className="p-2 rounded-lg hover:bg-[#EF4444]/10 text-[#EF4444] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`"${deleteTarget?.title ?? ''}" will be removed from your active project library.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </DashboardShell>
  );
}
