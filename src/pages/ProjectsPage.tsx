import { useCallback, useEffect, useState } from 'react';
import { Copy, Edit3, ExternalLink, Search, Star, Trash2 } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { CATEGORIES, LANGUAGES } from '../shared/constants.ts';

interface ProjectItem {
  id: string;
  title: string;
  topic: string;
  category: string;
  language: string;
  durationSeconds: number;
  isFavorite: boolean;
  createdAt: string;
}

export function ProjectsPage({ favoritesOnly = false }: { favoritesOnly?: boolean }) {
  const { navigate, toast, refreshWorkspace } = useApp();
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('all');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [renameTarget, setRenameTarget] = useState<ProjectItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        sort,
        language,
        category,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(favoritesOnly ? { favorites: 'true' } : {}),
      });
      const res = await authFetch(`/api/projects?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.projects ?? []);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } catch {
      toast('Could not load projects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, sort, language, category, search, favoritesOnly, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleFavorite = async (item: ProjectItem) => {
    const res = await authFetch(`/api/projects/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isFavorite: !item.isFavorite }),
    });
    if (res.ok) {
      toast(item.isFavorite ? 'Removed from favorites.' : 'Added to favorites.', 'success');
      await Promise.all([load(), refreshWorkspace()]);
    }
  };

  const handleDuplicate = async (item: ProjectItem) => {
    const res = await authFetch(`/api/projects/${item.id}/duplicate`, { method: 'POST' });
    if (res.ok) {
      toast('Project duplicated.', 'success');
      await Promise.all([load(), refreshWorkspace()]);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/projects/${deleteTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast('Project deleted.', 'success');
        setDeleteTarget(null);
        await Promise.all([load(), refreshWorkspace()]);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async () => {
    if (!renameTarget || !renameValue.trim()) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/projects/${renameTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: renameValue.trim() }),
      });
      if (res.ok) {
        toast('Project renamed.', 'success');
        setRenameTarget(null);
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      title={favoritesOnly ? 'Favorites' : 'My Projects'}
      subtitle="Search, filter, rename, favorite, duplicate, or reopen any saved content package."
    >
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by title or topic..."
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151520] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          />
        </div>
        <select
          value={language}
          onChange={(e) => {
            setPage(1);
            setLanguage(e.target.value);
          }}
          className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151520] px-3 py-2.5 text-sm"
        >
          <option value="all">All languages</option>
          {LANGUAGES.map((l) => (
            <option key={l.name} value={l.name}>{l.name}</option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151520] px-3 py-2.5 text-sm"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value === 'oldest' ? 'oldest' : 'newest')}
          className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151520] px-3 py-2.5 text-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-12 text-center">
          <p className="font-display text-lg font-semibold">
            {favoritesOnly ? 'No favorited projects yet.' : 'No matching projects found.'}
          </p>
          <p className="mt-1 text-sm text-[#71717A] dark:text-[#A1A1AA]">
            Generate a new content package or adjust your filters.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard/create')}
            className="mt-5 brand-gradient-bg px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
          >
            Create Content
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard/projects/${item.id}`)}
                  className="font-display text-base font-semibold text-left hover:text-[#8B5CF6] transition-colors truncate block max-w-full cursor-pointer"
                >
                  {item.title}
                </button>
                <p className="mt-0.5 text-xs text-[#71717A] dark:text-[#A1A1AA] line-clamp-1">{item.topic}</p>
                <p className="mt-1.5 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  {item.language} · {item.category} · <span className="font-mono tabular-nums">{item.durationSeconds}s</span> · {new Date(item.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleFavorite(item)}
                  aria-label="Toggle favorite"
                  className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Star className={`w-4 h-4 ${item.isFavorite ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenameTarget(item);
                    setRenameValue(item.title);
                  }}
                  aria-label="Rename project"
                  className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(item)}
                  aria-label="Duplicate project"
                  className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard/projects/${item.id}`)}
                  aria-label="Open project"
                  className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label="Delete project"
                  className="p-2 rounded-lg hover:bg-[#EF4444]/10 text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="font-mono text-xs tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151520] p-6">
            <h3 className="font-display text-lg font-semibold">Rename project</h3>
            <input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              maxLength={160}
              className="mt-4 w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2 rounded-xl text-sm border border-black/10 dark:border-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !renameValue.trim()}
                onClick={handleRenameSubmit}
                className="brand-gradient-bg px-4 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
              >
                Save name
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`"${deleteTarget?.title ?? ''}" will be removed from your active project library.`}
        confirmLabel="Delete"
        destructive
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </DashboardShell>
  );
}
