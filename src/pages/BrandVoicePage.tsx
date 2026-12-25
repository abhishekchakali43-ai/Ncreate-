import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import type { BrandVoiceSettings } from '../db/schema.ts';
import { AUDIENCES, DURATIONS, HOOK_STYLES, LANGUAGES, TELUGU_DIALECTS, TONES } from '../shared/constants.ts';

interface VoiceRecord {
  id: string;
  name: string;
  settings: BrandVoiceSettings;
}

export function BrandVoicePage() {
  const { plan, toast } = useApp();
  const [voices, setVoices] = useState<VoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('Telugu');
  const [dialect, setDialect] = useState('Telangana conversational Telugu');
  const [tone, setTone] = useState('Natural human storytelling');
  const [hookStyle, setHookStyle] = useState('Emotional opening');
  const [audience, setAudience] = useState('General audience');
  const [preferredDuration, setPreferredDuration] = useState(45);
  const [preferredCta, setPreferredCta] = useState('');
  const [wordsToAvoid, setWordsToAvoid] = useState('');
  const [wordsToInclude, setWordsToInclude] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/brand-voices');
      if (res.ok) {
        const data = await res.json();
        setVoices(data.brandVoices ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await authFetch('/api/brand-voices', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          settings: {
            language,
            dialect,
            tone,
            hookStyle,
            preferredCta,
            wordsToAvoid,
            wordsToInclude,
            audience,
            preferredDuration,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Could not save brand voice.', 'error');
        return;
      }
      toast('Brand voice saved.', 'success');
      setName('');
      setPreferredCta('');
      setWordsToAvoid('');
      setWordsToInclude('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/brand-voices/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast('Brand voice deleted.', 'success');
      await load();
    }
  };

  const maxAllowed = plan?.maxBrandVoices ?? 1;

  return (
    <DashboardShell
      title="Brand Voice"
      subtitle={`Save reusable style presets for your channel (${voices.length} / ${maxAllowed} used on ${plan?.name ?? 'Free'}).`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-6 rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold">Create brand voice</h2>
          <input
            required
            placeholder="Profile name (e.g. Evening Telugu Stories)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
              {LANGUAGES.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
            </select>
            <select value={dialect} onChange={(e) => setDialect(e.target.value)} className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
              {TELUGU_DIALECTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={tone} onChange={(e) => setTone(e.target.value)} className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
              {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={hookStyle} onChange={(e) => setHookStyle(e.target.value)} className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
              {HOOK_STYLES.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
            <select value={audience} onChange={(e) => setAudience(e.target.value)} className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
              {AUDIENCES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <select value={preferredDuration} onChange={(e) => setPreferredDuration(Number(e.target.value))} className="rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
              {DURATIONS.map((d) => <option key={d} value={d}>{d} seconds</option>)}
            </select>
          </div>
          <input
            placeholder="Preferred CTA"
            value={preferredCta}
            onChange={(e) => setPreferredCta(e.target.value)}
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
          />
          <input
            placeholder="Words to include naturally"
            value={wordsToInclude}
            onChange={(e) => setWordsToInclude(e.target.value)}
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
          />
          <input
            placeholder="Words to avoid"
            value={wordsToAvoid}
            onChange={(e) => setWordsToAvoid(e.target.value)}
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="brand-gradient-bg w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save brand voice'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-3">
          {loading ? (
            <div className="h-40 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
          ) : voices.length === 0 ? (
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-8 text-center text-sm text-[#71717A] dark:text-[#A1A1AA]">
              No brand voices saved yet. Create your first profile to reuse it inside Create Content.
            </div>
          ) : (
            voices.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <h3 className="font-display text-base font-semibold">{v.name}</h3>
                  <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    {v.settings.language} · {v.settings.tone} · {v.settings.preferredDuration}s · {v.settings.audience}
                  </p>
                  {v.settings.preferredCta && (
                    <p className="mt-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">CTA: {v.settings.preferredCta}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(v.id)}
                  aria-label="Delete brand voice"
                  className="p-2 rounded-lg text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
