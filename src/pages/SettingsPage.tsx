import React, { useState } from 'react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { DURATIONS, LANGUAGES, PLATFORMS, TONES } from '../shared/constants.ts';
import { triggerFileDownload } from '../utils/exportUtils.ts';

type SettingsTab = 'profile' | 'preferences' | 'security' | 'privacy';

export function SettingsPage() {
  const {
    profile,
    theme,
    setThemeMode,
    refreshWorkspace,
    toast,
    signOutUser,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [defaultLanguage, setDefaultLanguage] = useState(profile?.preferences?.defaultLanguage ?? 'Telugu');
  const [defaultDuration, setDefaultDuration] = useState(profile?.preferences?.defaultDuration ?? 45);
  const [defaultTone, setDefaultTone] = useState(profile?.preferences?.defaultTone ?? 'Emotional');
  const [defaultPlatform, setDefaultPlatform] = useState(profile?.preferences?.defaultPlatform ?? 'YouTube Shorts');
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: fullName.trim(),
          preferences: {
            defaultLanguage,
            defaultDuration,
            defaultTone,
            defaultPlatform,
            theme,
          },
        }),
      });
      if (res.ok) {
        await refreshWorkspace();
        toast('Settings saved.', 'success');
      } else {
        toast('Could not save settings.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportAccount = async () => {
    const res = await authFetch('/api/me/export');
    if (res.ok) {
      const data = await res.json();
      triggerFileDownload(JSON.stringify(data, null, 2), 'ncreate-account-export.json', 'application/json');
      toast('Account data exported.', 'success');
    } else {
      toast('Could not export account data.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await authFetch('/api/me', { method: 'DELETE' });
      if (res.ok) {
        toast('Your account data has been deleted.', 'info');
        await signOutUser();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell title="Settings" subtitle="Manage your profile, creator defaults, appearance, and account data.">
      <div className="flex flex-wrap items-center gap-2 mb-6 border-b border-black/8 dark:border-white/8 pb-3">
        {(
          [
            { id: 'profile', label: 'Profile' },
            { id: 'preferences', label: 'Preferences' },
            { id: 'security', label: 'Security' },
            { id: 'privacy', label: 'Privacy' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
              tab === t.id
                ? 'bg-[#8B5CF6]/15 text-[#7C3AED] dark:text-[#C4B5FD]'
                : 'text-[#52525B] dark:text-[#A1A1AA]'
            }`}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => navigate('/dashboard/billing')}
          className="px-4 py-2 rounded-xl text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111118] dark:hover:text-white cursor-pointer"
        >
          Billing →
        </button>
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email</label>
            <input
              disabled
              value={profile?.email ?? ''}
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#71717A]"
            />
          </div>
          <button type="submit" disabled={saving} className="brand-gradient-bg px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer">
            {saving ? 'Saving...' : 'Update profile'}
          </button>
        </form>
      )}

      {tab === 'preferences' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Default language</label>
              <select value={defaultLanguage} onChange={(e) => setDefaultLanguage(e.target.value)} className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
                {LANGUAGES.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Default duration</label>
              <select value={defaultDuration} onChange={(e) => setDefaultDuration(Number(e.target.value))} className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
                {DURATIONS.map((d) => <option key={d} value={d}>{d} seconds</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Default tone</label>
              <select value={defaultTone} onChange={(e) => setDefaultTone(e.target.value)} className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
                {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Default platform</label>
              <select value={defaultPlatform} onChange={(e) => setDefaultPlatform(e.target.value)} className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#101019] px-3 py-2 text-sm">
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-2">Appearance</label>
            <div className="inline-flex gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/5">
              {(['dark', 'light'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setThemeMode(m)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    theme === m ? 'bg-white dark:bg-[#151520] shadow-sm text-[#111118] dark:text-white' : 'text-[#71717A]'
                  }`}
                >
                  {m} mode
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={saving} className="brand-gradient-bg px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer">
            {saving ? 'Saving...' : 'Save preferences'}
          </button>
        </form>
      )}

      {tab === 'security' && (
        <div className="max-w-lg rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4">
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
            Your account authenticates through Google Sign-In (Firebase Authentication). Password and 2-step security settings are managed directly in your Google account.
          </p>
          <button
            type="button"
            onClick={signOutUser}
            className="px-4 py-2.5 rounded-xl border border-black/15 dark:border-white/15 text-sm font-medium cursor-pointer"
          >
            Sign out of this device
          </button>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="max-w-lg rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold">Export account data</h3>
            <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Download your profile, saved projects, brand voices, and credit ledger as JSON.
            </p>
            <button
              type="button"
              onClick={handleExportAccount}
              className="mt-3 px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 text-xs font-medium cursor-pointer"
            >
              Download JSON export
            </button>
          </div>
          <div className="pt-5 border-t border-black/8 dark:border-white/8">
            <h3 className="font-display text-base font-semibold text-[#EF4444]">Delete account</h3>
            <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Permanently deletes your profile, projects, brand voices, and history from ncreate.
            </p>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="mt-3 px-4 py-2 rounded-xl bg-[#EF4444] text-white text-xs font-semibold cursor-pointer"
            >
              Delete my account
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteOpen}
        title="Permanently delete account?"
        description="All saved projects, brand voices, and history will be permanently removed. This cannot be undone."
        confirmLabel="Delete account"
        destructive
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
      />
    </DashboardShell>
  );
}
