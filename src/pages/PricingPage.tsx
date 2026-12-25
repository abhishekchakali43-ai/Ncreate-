import { useEffect, useState } from 'react';
import { Check, Info } from 'lucide-react';
import { PublicLayout } from '../components/Layout.tsx';
import { useApp, type WorkspacePlan } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';

export function PricingPage() {
  const { navigate, firebaseUser, plan: currentPlan, health, toast } = useApp();
  const [plans, setPlans] = useState<WorkspacePlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/plans')
      .then((res) => res.json())
      .then((data) => setPlans(data.plans ?? []))
      .catch(() => toast('Could not load pricing plans.', 'error'))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleSelectPlan = async (target: WorkspacePlan) => {
    if (Number(target.monthlyPriceInr) <= 0) {
      navigate(firebaseUser ? '/dashboard/create' : '/signup');
      return;
    }
    if (!firebaseUser) {
      navigate('/signup');
      return;
    }
    if (!health.razorpayConfigured) {
      toast('Paid checkout requires Razorpay keys configured on the server.', 'info');
      navigate('/dashboard/billing');
      return;
    }
    setBusyPlanId(target.id);
    try {
      const res = await authFetch('/api/payments/create-subscription', {
        method: 'POST',
        body: JSON.stringify({ planId: target.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Checkout could not be started.', 'error');
        return;
      }
      navigate('/dashboard/billing');
    } catch {
      toast('Unable to initiate payment right now.', 'error');
    } finally {
      setBusyPlanId(null);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
            Simple pricing for growing creators.
          </h1>
          <p className="mt-3 text-base text-[#52525B] dark:text-[#A1A1AA]">
            Proposed monthly creator tiers in Indian Rupees (INR). Plans and credit limits stay configurable from the Admin console.
          </p>
        </div>

        {!health.razorpayConfigured && (
          <div className="mt-6 rounded-2xl border border-[#3B82F6]/30 bg-[#3B82F6]/8 p-4 flex items-start gap-3 text-sm">
            <Info className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
            <p className="text-[#27272A] dark:text-white/90">
              Free accounts work immediately with 5 starter credits. Paid Razorpay subscriptions are currently awaiting server credentials (<span className="font-mono text-xs">RAZORPAY_KEY_ID</span> / <span className="font-mono text-xs">RAZORPAY_KEY_SECRET</span>) before checkout goes live.
            </p>
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-96 rounded-3xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] animate-pulse"
                />
              ))
            : plans.map((item) => {
                const isCurrent = currentPlan?.id === item.id;
                const price = Number(item.monthlyPriceInr);
                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl p-6 flex flex-col justify-between border ${
                      item.isPopular
                        ? 'border-[#8B5CF6] bg-[#151520] text-white'
                        : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#151520]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-bold">{item.name}</h2>
                        {item.isPopular && (
                          <span className="text-xs font-medium text-[#C4B5FD]">Most Popular</span>
                        )}
                      </div>
                      <p className={`mt-1 text-xs ${item.isPopular ? 'text-[#A1A1AA]' : 'text-[#71717A] dark:text-[#A1A1AA]'}`}>
                        {item.audienceLabel}
                      </p>

                      <div className="mt-5 flex items-baseline gap-1">
                        <span className="font-display text-3xl font-bold tabular-nums">
                          ₹{price.toLocaleString('en-IN')}
                        </span>
                        <span className={`text-xs ${item.isPopular ? 'text-[#A1A1AA]' : 'text-[#71717A] dark:text-[#A1A1AA]'}`}>
                          / month
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-mono tabular-nums text-[#8B5CF6]">
                        {item.monthlyCredits} packages / mo · {item.maxBrandVoices} brand voice{item.maxBrandVoices === 1 ? '' : 's'}
                      </p>

                      <ul className="mt-6 space-y-2.5 text-sm">
                        {item.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" aria-hidden="true" />
                            <span className={item.isPopular ? 'text-white/90' : 'text-[#27272A] dark:text-white/85'}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={busyPlanId === item.id || isCurrent}
                      onClick={() => handleSelectPlan(item)}
                      className={`mt-8 w-full py-3 rounded-2xl text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-60 ${
                        item.isPopular
                          ? 'brand-gradient-bg text-white hover:opacity-95'
                          : 'border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      {isCurrent
                        ? 'Current Plan'
                        : price <= 0
                          ? 'Get Started Free'
                          : `Choose ${item.name}`}
                    </button>
                  </div>
                );
              })}
        </div>

        <div className="mt-12 rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#101019] p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <h3 className="font-semibold">Credit fairness</h3>
            <p className="mt-1.5 text-[#52525B] dark:text-[#A1A1AA]">
              1 full content package uses 1 credit. Failed AI requests never deduct credits.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Renewal & cancellation</h3>
            <p className="mt-1.5 text-[#52525B] dark:text-[#A1A1AA]">
              Paid plans renew monthly until cancelled. You can schedule cancellation at period end directly from Billing.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Taxes & final checkout</h3>
            <p className="mt-1.5 text-[#52525B] dark:text-[#A1A1AA]">
              Applicable Indian GST and final payable amounts are displayed before confirming payment in Razorpay checkout.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
