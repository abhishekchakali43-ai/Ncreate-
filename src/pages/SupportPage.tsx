import React, { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { RESPONSIBLE_CREATOR_GUIDANCE } from '../shared/constants.ts';

interface TicketRow {
  id: string;
  subject: string;
  message: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

export function SupportPage() {
  const { toast } = useApp();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const res = await authFetch('/api/support-tickets');
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authFetch('/api/support-tickets', {
        method: 'POST',
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? 'Could not submit ticket.', 'error');
        return;
      }
      toast('Support ticket submitted.', 'success');
      setSubject('');
      setMessage('');
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell title="Help & Support" subtitle="Submit a support ticket or review creator best practices.">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold">Open a support ticket</h2>
          <input
            required
            minLength={4}
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
          />
          <textarea
            required
            minLength={10}
            rows={5}
            placeholder="Describe your question, language feedback, or billing issue..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="brand-gradient-bg px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit ticket'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6">
            <h2 className="font-display text-base font-semibold mb-3">Your tickets</h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">No support tickets yet.</p>
            ) : (
              <div className="divide-y divide-black/6 dark:divide-white/6 space-y-3">
                {tickets.map((t) => (
                  <div key={t.id} className="pt-3 first:pt-0 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{t.subject}</p>
                      <span className="text-xs capitalize text-[#8B5CF6]">{t.status.replace('_', ' ')}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">{t.message}</p>
                    {t.adminNote && (
                      <p className="mt-2 text-xs text-[#22C55E]">Reply: {t.adminNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#151520] p-6">
            <h2 className="font-display text-base font-semibold mb-3">Responsible content checklist</h2>
            <ul className="space-y-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA] list-disc pl-4">
              {RESPONSIBLE_CREATOR_GUIDANCE.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
