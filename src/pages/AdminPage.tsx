import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';

type AdminTab =
  | 'overview'
  | 'users'
  | 'projects'
  | 'plans'
  | 'payments'
  | 'usage'
  | 'feedback'
  | 'tickets'
  | 'settings';

export function AdminPage() {
  const { profile, navigate, toast } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [denied, setDenied] = useState(false);

  const [overview, setOverview] = useState<{ kpis: Record<string, number>; health: Record<string, unknown> } | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [feedbackRows, setFeedbackRows] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [sysSettings, setSysSettings] = useState({
    fullPackageCost: 1,
    partialRegenCost: 0,
    rateLimitPerMinute: 10,
    maintenanceMode: false,
  });

  const loadSection = useCallback(async (section: AdminTab) => {
    const endpointMap: Record<AdminTab, string> = {
      overview: '/api/admin/overview',
      users: '/api/admin/users',
      projects: '/api/admin/projects',
      plans: '/api/admin/plans',
      payments: '/api/admin/payments',
      usage: '/api/admin/usage',
      feedback: '/api/admin/feedback',
      tickets: '/api/admin/tickets',
      settings: '/api/admin/settings',
    };
    const res = await authFetch(endpointMap[section]);
    if (res.status === 403) {
      setDenied(true);
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    if (section === 'overview') setOverview(data);
    if (section === 'users') setUsers(data.users ?? []);
    if (section === 'projects') setProjects(data.projects ?? []);
    if (section === 'plans') setPlans(data.plans ?? []);
    if (section === 'payments') setPayments(data.payments ?? []);
    if (section === 'usage') setLogs(data.logs ?? []);
    if (section === 'feedback') setFeedbackRows(data.feedback ?? []);
    if (section === 'tickets') setTickets(data.tickets ?? []);
    if (section === 'settings' && data.settings) setSysSettings(data.settings);
  }, []);

  useEffect(() => {
    loadSection(tab);
  }, [tab, loadSection]);

  const handleSavePlan = async (plan: any) => {
    const res = await authFetch(`/api/admin/plans/${plan.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        monthlyPriceInr: Number(plan.monthlyPriceInr),
        monthlyCredits: Number(plan.monthlyCredits),
        maxBrandVoices: Number(plan.maxBrandVoices),
        razorpayPlanId: plan.razorpayPlanId || null,
        isActive: Boolean(plan.isActive),
      }),
    });
    if (res.ok) {
      toast(`${plan.name} plan updated.`, 'success');
      await loadSection('plans');
    } else {
      toast('Could not update plan.', 'error');
    }
  };

  const handleSaveSettings = async () => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(sysSettings),
    });
    if (res.ok) {
      toast('System settings saved.', 'success');
    } else {
      toast('Could not save settings.', 'error');
    }
  };

  const handleResolveTicket = async (id: string, status: string, adminNote: string) => {
    const res = await authFetch(`/api/admin/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNote }),
    });
    if (res.ok) {
      toast('Ticket updated.', 'success');
      await loadSection('tickets');
    }
  };

  if (denied || (profile && profile.role !== 'admin')) {
    return (
      <DashboardShell title="Admin Console">
        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151520] p-10 text-center max-w-lg mx-auto">
          <h2 className="font-display text-xl font-semibold">Administrator access required</h2>
          <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
            This console is verified strictly server-side for accounts with the <span className="font-mono text-xs">admin</span> role.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-5 brand-gradient-bg px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Admin Console" subtitle="Real database metrics, pricing controls, AI usage logs, and support tickets.">
      <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-6 border-b border-black/8 dark:border-white/8">
        {(
          ['overview', 'users', 'projects', 'plans', 'payments', 'usage', 'feedback', 'tickets', 'settings'] as AdminTab[]
        ).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium capitalize whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t
                ? 'bg-[#8B5CF6]/15 text-[#7C3AED] dark:text-[#C4B5FD]'
                : 'text-[#52525B] dark:text-[#A1A1AA]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Registered users', val: overview.kpis.totalUsers },
              { label: 'New users (7d)', val: overview.kpis.newUsersLast7Days },
              { label: 'Active paid subs', val: overview.kpis.activePaidSubscriptions },
              { label: 'Successful gens', val: overview.kpis.successfulGenerations },
              { label: 'Failed gens', val: overview.kpis.failedGenerations },
              { label: 'Credits consumed', val: overview.kpis.creditsConsumed },
              { label: 'Recorded revenue', val: `₹${Number(overview.kpis.recordedRevenueInr).toLocaleString('en-IN')}` },
              { label: 'Database', val: String(overview.health.database) },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">{k.label}</p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{k.val}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 text-xs space-y-1.5">
            <p className="font-semibold text-sm mb-2">Integration status</p>
            <p>Gemini AI: {overview.health.geminiConfigured ? 'Configured' : 'Missing GEMINI_API_KEY'}</p>
            <p>Razorpay Billing: {overview.health.razorpayConfigured ? 'Configured' : 'Not configured'}</p>
            <p>Optional TTS Provider: {overview.health.ttsConfigured ? 'Configured' : 'Not configured'}</p>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <SimpleTable
          headers={['Name', 'Email', 'Role', 'Plan', 'Credits', 'Joined']}
          rows={users.map((u) => [
            u.fullName,
            u.email,
            u.role,
            u.planName ?? 'Free',
            String(u.availableCredits ?? 0),
            new Date(u.createdAt).toLocaleDateString(),
          ])}
        />
      )}

      {tab === 'projects' && (
        <SimpleTable
          headers={['Title', 'Owner', 'Language', 'Category', 'Duration', 'Created']}
          rows={projects.map((p) => [
            p.title,
            p.userEmail,
            p.language,
            p.category,
            `${p.durationSeconds}s`,
            new Date(p.createdAt).toLocaleDateString(),
          ])}
        />
      )}

      {tab === 'plans' && (
        <div className="space-y-4">
          {plans.map((p, idx) => (
            <div key={p.id} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end text-xs">
              <div>
                <p className="font-display text-sm font-bold">{p.name}</p>
                <p className="text-[#71717A]">{p.slug}</p>
              </div>
              <div>
                <label className="block mb-1">Price (INR)</label>
                <input
                  type="number"
                  value={p.monthlyPriceInr}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = { ...p, monthlyPriceInr: e.target.value };
                    setPlans(copy);
                  }}
                  className="w-full rounded-lg border border-black/15 dark:border-white/15 bg-transparent px-2.5 py-2"
                />
              </div>
              <div>
                <label className="block mb-1">Monthly credits</label>
                <input
                  type="number"
                  value={p.monthlyCredits}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = { ...p, monthlyCredits: Number(e.target.value) };
                    setPlans(copy);
                  }}
                  className="w-full rounded-lg border border-black/15 dark:border-white/15 bg-transparent px-2.5 py-2"
                />
              </div>
              <div>
                <label className="block mb-1">Razorpay Plan ID</label>
                <input
                  value={p.razorpayPlanId ?? ''}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = { ...p, razorpayPlanId: e.target.value };
                    setPlans(copy);
                  }}
                  placeholder="plan_..."
                  className="w-full rounded-lg border border-black/15 dark:border-white/15 bg-transparent px-2.5 py-2"
                />
              </div>
              <label className="flex items-center gap-2 pb-2">
                <input
                  type="checkbox"
                  checked={p.isActive}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = { ...p, isActive: e.target.checked };
                    setPlans(copy);
                  }}
                  className="accent-[#8B5CF6]"
                />
                <span>Active</span>
              </label>
              <button
                type="button"
                onClick={() => handleSavePlan(p)}
                className="brand-gradient-bg py-2 rounded-lg text-white font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'payments' && (
        <SimpleTable
          headers={['User', 'Amount', 'Status', 'Mode', 'Payment ID', 'Date']}
          rows={payments.map((p) => [
            p.userEmail,
            `₹${Number(p.amountInr).toLocaleString('en-IN')}`,
            p.status,
            p.mode,
            p.providerPaymentId ?? '—',
            new Date(p.createdAt).toLocaleString(),
          ])}
        />
      )}

      {tab === 'usage' && (
        <SimpleTable
          headers={['User', 'Action', 'Status', 'Language', 'Duration', 'Error', 'Time']}
          rows={logs.map((l) => [
            l.userEmail,
            l.action,
            l.status,
            l.language,
            `${l.durationSeconds}s`,
            l.errorMessage ?? '—',
            new Date(l.createdAt).toLocaleString(),
          ])}
        />
      )}

      {tab === 'feedback' && (
        <SimpleTable
          headers={['User', 'Rating', 'Comment', 'Date']}
          rows={feedbackRows.map((f) => [
            f.userEmail,
            `${f.rating} / 5`,
            f.comment || '—',
            new Date(f.createdAt).toLocaleDateString(),
          ])}
        />
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <p className="text-sm text-[#71717A]">No support tickets submitted.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">{t.subject}</p>
                  <span className="capitalize text-[#8B5CF6]">{t.status}</span>
                </div>
                <p className="text-[#71717A]">{t.userEmail}</p>
                <p className="text-sm">{t.message}</p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleResolveTicket(t.id, 'resolved', 'Resolved by admin.')}
                    className="px-3 py-1.5 rounded-lg border border-black/15 dark:border-white/15 cursor-pointer"
                  >
                    Mark resolved
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="max-w-md rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4 text-sm">
          <div>
            <label className="block text-xs mb-1">Full package credit cost</label>
            <input
              type="number"
              min={1}
              value={sysSettings.fullPackageCost}
              onChange={(e) => setSysSettings({ ...sysSettings, fullPackageCost: Number(e.target.value) })}
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Partial regeneration credit cost</label>
            <input
              type="number"
              min={0}
              value={sysSettings.partialRegenCost}
              onChange={(e) => setSysSettings({ ...sysSettings, partialRegenCost: Number(e.target.value) })}
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Rate limit (requests / minute / user)</label>
            <input
              type="number"
              min={1}
              value={sysSettings.rateLimitPerMinute}
              onChange={(e) => setSysSettings({ ...sysSettings, rateLimitPerMinute: Number(e.target.value) })}
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3 py-2"
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={sysSettings.maintenanceMode}
              onChange={(e) => setSysSettings({ ...sysSettings, maintenanceMode: e.target.checked })}
              className="accent-[#8B5CF6]"
            />
            <span>Pause new AI generations (maintenance mode)</span>
          </label>
          <button
            type="button"
            onClick={handleSaveSettings}
            className="brand-gradient-bg px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
          >
            Save system settings
          </button>
        </div>
      )}
    </DashboardShell>
  );
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[640px] text-xs">
        <thead>
          <tr className="border-b border-black/8 dark:border-white/8 text-[#71717A] dark:text-[#A1A1AA]">
            {headers.map((h) => (
              <th key={h} className="py-3 px-4 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/6 dark:divide-white/6">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="py-8 px-4 text-center text-[#71717A]">
                No records yet.
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={idx}>
                {row.map((cell, ci) => (
                  <td key={ci} className="py-3 px-4 max-w-[240px] truncate">{cell}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
