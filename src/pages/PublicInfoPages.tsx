import { useState } from 'react';
import { PublicLayout } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';
import { RESPONSIBLE_CREATOR_GUIDANCE } from '../shared/constants.ts';

export function FeaturesPage() {
  const { navigate, firebaseUser } = useApp();
  const blocks = [
    {
      title: 'Structured Content Engine',
      body: 'Every topic produces five opening hooks, a spoken script, contiguous 9:16 visual prompts, voice-over pacing notes, SEO copy, thumbnail text concepts, and editorial editing guidance.',
    },
    {
      title: 'Telugu Dialect Care',
      body: 'Choose natural standard Telugu, Telangana conversational Telugu, Andhra conversational Telugu, casual Telugu, or Telugu mixed with simple English words — written to sound spoken rather than essay-like.',
    },
    {
      title: 'Production-Ready Exports',
      body: 'Copy individual hooks or prompts in one click, download complete packages as TXT or Markdown, export the scene table as CSV, print a formatted PDF view, or export a 9:16 PNG thumbnail text card.',
    },
    {
      title: 'Brand Voices & History',
      body: 'Save your preferred tone, audience, CTA, and words to avoid in Brand Voice profiles. Search, filter, favorite, duplicate, edit, and revisit saved projects anytime.',
    },
  ];
  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          Built for every step before you press export.
        </h1>
        <p className="mt-3 text-[#52525B] dark:text-[#A1A1AA] max-w-2xl">
          ncreate focuses on clear planning, original wording, and fast reusable workflows for short-form video creators.
        </p>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {blocks.map((b) => (
            <div key={b.title} className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151520] p-6">
              <h2 className="font-display text-lg font-semibold">{b.title}</h2>
              <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{b.body}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate(firebaseUser ? '/dashboard/create' : '/signup')}
          className="mt-10 brand-gradient-bg px-6 py-3 rounded-2xl text-sm font-semibold text-white cursor-pointer"
        >
          Start Creating Free
        </button>
      </div>
    </PublicLayout>
  );
}

export function FaqPage() {
  const items = [
    {
      q: 'Does ncreate generate finished MP4 video files?',
      a: 'No. ncreate creates the complete pre-production package: hooks, script, voice-over narration text, scene-by-scene AI prompts, SEO copy, and editing guidance. You paste prompts into your preferred image or video editor.',
    },
    {
      q: 'Are credits deducted when AI generation fails?',
      a: 'No. Credits are deducted atomically inside the database only after a valid content package is generated and saved.',
    },
    {
      q: 'Does ncreate guarantee viral views or YouTube monetization?',
      a: 'No. Retention tips and SEO suggestions are editorial guidance only. Views, rankings, and monetization depend on your execution, originality, and destination platform policies.',
    },
    {
      q: 'Does ncreate generate audio voice-overs?',
      a: 'Audio generation is only active when a real text-to-speech provider is configured on the server. Otherwise you can copy clean narration text directly into your preferred voice-over tool.',
    },
    {
      q: 'Which languages are strongest today?',
      a: 'Telugu (with dialect choices), English, and Telugu-English mix are primary languages. Hindi, Tamil, Kannada, and Malayalam are available in beta.',
    },
    {
      q: 'How do subscriptions and cancellations work?',
      a: 'Paid plans renew monthly in INR via Razorpay once configured on the server. You can schedule cancellation at period end from Billing without losing remaining days.',
    },
  ];
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Frequently asked questions</h1>
        <div className="mt-8 divide-y divide-black/10 dark:divide-white/10">
          {items.map((item) => (
            <div key={item.q} className="py-5">
              <h2 className="font-display text-base font-semibold">{item.q}</h2>
              <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function ContactPage() {
  const { firebaseUser, navigate, toast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || message.trim().length < 10) {
      toast('Please enter a valid email and a message of at least 10 characters.', 'error');
      return;
    }
    setSubmitted(true);
    toast('Message noted. For tracked ticket support, sign in and open Help & Support.', 'success');
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Contact ncreate</h1>
        <p className="mt-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
          Have a question about plans, Telugu language feedback, or enterprise support?
        </p>

        {firebaseUser && (
          <button
            type="button"
            onClick={() => navigate('/dashboard/support')}
            className="mt-4 text-sm font-medium text-[#8B5CF6] hover:underline cursor-pointer"
          >
            Open tracked Support Tickets inside your dashboard →
          </button>
        )}

        <form onSubmit={handleSubmit} className="mt-8 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151520] p-6 space-y-4">
          {submitted ? (
            <div className="py-6 text-center space-y-2">
              <p className="font-display text-lg font-semibold text-[#22C55E]">Thanks for reaching out</p>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Demo contact form recorded locally. Signed-in creators can submit persistent support tickets directly in the dashboard.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium mb-1.5">Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Message</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                />
              </div>
              <button type="submit" className="brand-gradient-bg px-6 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer">
                Send message
              </button>
            </>
          )}
        </form>
      </div>
    </PublicLayout>
  );
}

export function LegalPage({ type }: { type: 'privacy' | 'terms' | 'refund' | 'responsible' }) {
  const titles = {
    privacy: 'Privacy Policy (Editable Template)',
    terms: 'Terms of Service (Editable Template)',
    refund: 'Refund & Cancellation Policy (Editable Template)',
    responsible: 'Responsible AI Use Guidelines',
  };

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-6">
        <div>
          {type !== 'responsible' && (
            <p className="text-xs font-medium text-[#D97706] dark:text-[#FBBF24]">
              Template notice — review and adapt with qualified legal counsel before commercial launch.
            </p>
          )}
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">{titles[type]}</h1>
          <p className="mt-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">Last updated: 2026</p>
        </div>

        <div className="space-y-4 text-sm text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed">
          {type === 'responsible' ? (
            <ul className="space-y-3 list-disc pl-5">
              {RESPONSIBLE_CREATOR_GUIDANCE.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : type === 'privacy' ? (
            <>
              <p>ncreate stores account identity fields (name, email, avatar URL) from authentication, along with your saved projects, brand voices, support tickets, and credit ledger in PostgreSQL.</p>
              <p>Generation prompts are sent server-side to the configured AI provider using stateless requests. API keys are never shared with browsers.</p>
              <p>You can export your account data as JSON or delete your account directly inside Dashboard Settings.</p>
            </>
          ) : type === 'terms' ? (
            <>
              <p>By using ncreate you agree to generate lawful, original content that respects copyright, animal welfare, privacy, and destination platform policies.</p>
              <p>ncreate provides editorial planning assistance and does not guarantee views, rankings, audience retention, or monetization.</p>
              <p>Accounts may not circumvent credit balances, reverse-engineer endpoints, or automate abusive requests.</p>
            </>
          ) : (
            <>
              <p>Free tier accounts receive starter credits at ₹0 with no card required.</p>
              <p>Once live Razorpay subscriptions are activated, monthly plans renew until cancelled. Cancelling stops future renewals while preserving remaining access through the current billing cycle.</p>
              <p>Failed AI generation attempts never consume credits. Define your commercial refund window and GST invoice policy here prior to launch.</p>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
