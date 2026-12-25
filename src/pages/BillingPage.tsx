import { useCallback, useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { useApp, type WorkspacePlan } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';

interface PaymentRow {
  id: string;
  providerPaymentId?: string | null;
  amountInr: string;
  currency: string;
  status: string;
  mode: string;
  createdAt: string;
}

interface CreditTxn {
  id: string;
  amount: number;
  transactionType: string;
  description: string;
  createdAt: string;
}

export function BillingPage() {
  const { plan, subscription, availableCredits, health, toast, refreshWorkspace } = useApp();
  const [plans, setPlans] = useState<WorkspacePlan[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [txns, setTxns] = useState<CreditTxn[]>([]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    const [plansRes, payRes, txnRes] = await Promise.all([
      fetch('/api/plans'),
      authFetch('/api/payments/history'),
      authFetch('/api/credits/transactions'),
    ]);
    if (plansRes.ok) {
      const d = await plansRes.json();
      setPlans(d.plans ?? []);
    }
    if (payRes.ok) {
      const d = await payRes.json();
      setPayments(d.payments ?? []);
    }
    if (txnRes.ok) {
      const d = await txnRes.json();
      setTxns(d.transactions ?? []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpgrade = async (target: WorkspacePlan) => {
    if (!health.razorpayConfigured) {
      toast('Razorpay credentials are not configured on the server yet.', 'info');
      return;
    }
    setBusy(true);
    try {
      const res = await authFetch('/api/payments/create-subscription', {
        method: 'POST',
        body: JSON.stringify({ planId: target.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Could not open checkout.', 'error');
        return;
      }
      toast(
        `Razorpay ${data.mode} subscription created (${data.subscriptionId}). Load Razorpay Checkout JS in production to complete payment.`,
        'info',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    try {
      const res = await authFetch('/api/payments/cancel', { method: 'POST' });
      if (res.ok) {
        toast('Subscription cancellation scheduled at period end.', 'success');
        setCancelOpen(false);
        await refreshWorkspace();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      title="Subscription & Billing"
      subtitle="Track your active plan, remaining credits, and credit transaction ledger."
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Current plan</p>
          <p className="mt-1.5 font-display text-2xl font-bold">{plan?.name ?? 'Free'}</p>
          <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            {subscription?.cancelAtPeriodEnd ? 'Cancels at period end' : 'Active'}
          </p>
        </div>
        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Available credits</p>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{availableCredits}</p>
          <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Monthly allowance: {plan?.monthlyCredits ?? 5}
          </p>
        </div>
        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Renewal date</p>
            <p className="mt-1.5 text-sm font-semibold tabular-nums">
              {subscription?.currentPeriodEnd
                ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
                : '—'}
            </p>
          </div>
          {Number(plan?.monthlyPriceInr ?? 0) > 0 && !subscription?.cancelAtPeriodEnd && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="mt-3 text-left text-xs text-[#EF4444] hover:underline cursor-pointer"
            >
              Cancel subscription
            </button>
          )}
        </div>
      </div>

      {!health.razorpayConfigured && (
        <div className="mb-6 rounded-2xl border border-[#3B82F6]/30 bg-[#3B82F6]/8 p-4 flex items-start gap-3 text-sm">
          <Info className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
          <p className="text-[#27272A] dark:text-white/90">
            Razorpay billing is not configured on this server yet. Paid plan upgrades require <span className="font-mono text-xs">RAZORPAY_KEY_ID</span>, <span className="font-mono text-xs">RAZORPAY_KEY_SECRET</span>, and <span className="font-mono text-xs">RAZORPAY_WEBHOOK_SECRET</span>. No simulated charges are performed.
          </p>
        </div>
      )}

      {/* Plans */}
      <h2 className="font-display text-lg font-semibold mb-3">Available plans (INR / month)</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {plans.map((p) => {
          const isCurrent = plan?.id === p.id;
          return (
            <div key={p.id} className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5 flex flex-col justify-between">
              <div>
                <p className="font-display text-base font-bold">{p.name}</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                  ₹{Number(p.monthlyPriceInr).toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs font-mono tabular-nums text-[#8B5CF6]">
                  {p.monthlyCredits} packages / month
                </p>
              </div>
              <button
                type="button"
                disabled={isCurrent || busy || Number(p.monthlyPriceInr) <= 0}
                onClick={() => handleUpgrade(p)}
                className="mt-4 w-full py-2.5 rounded-xl text-xs font-semibold border border-black/15 dark:border-white/15 disabled:opacity-50 cursor-pointer"
              >
                {isCurrent ? 'Current plan' : Number(p.monthlyPriceInr) <= 0 ? 'Free starter tier' : `Upgrade to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Credit Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
          <h2 className="font-display text-base font-semibold mb-3">Credit ledger</h2>
          {txns.length === 0 ? (
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">No credit events yet.</p>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {txns.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{t.description}</p>
                    <p className="text-[#71717A] dark:text-[#A1A1AA] tabular-nums">
                      {new Date(t.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className={`font-mono font-semibold tabular-nums ${t.amount >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                    {t.amount >= 0 ? `+${t.amount}` : t.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-5">
          <h2 className="font-display text-base font-semibold mb-3">Payment history</h2>
          {payments.length === 0 ? (
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">No payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {payments.map((pay) => (
                <div key={pay.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium tabular-nums">₹{Number(pay.amountInr).toLocaleString('en-IN')} {pay.currency}</p>
                    <p className="text-[#71717A] dark:text-[#A1A1AA] capitalize">
                      {pay.status} · {pay.mode} mode · {new Date(pay.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Schedule cancellation?"
        description="Your plan remains active until the end of the current billing period and will not renew automatically."
        confirmLabel="Cancel at period end"
        destructive
        busy={busy}
        onCancel={() => setCancelOpen(false)}
        onConfirm={handleCancel}
      />
    </DashboardShell>
  );
}
