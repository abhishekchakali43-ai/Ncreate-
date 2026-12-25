# ncreate — One Topic. Endless Content.

ncreate is a full-stack AI SaaS web application built with React, TypeScript, Tailwind CSS, Express, Drizzle ORM, Cloud SQL (PostgreSQL), Firebase Authentication, and Google Gemini (`@google/genai`).

It helps YouTube Shorts, Instagram Reels, and faceless video creators turn a single topic into a complete short-form video content package:

- 5 opening hooks with delivery notes
- Natural spoken script (including Telugu with Telangana, Andhra, and standard dialect options)
- Scene-by-scene 9:16 production prompts aligned to the target duration
- Clean voice-over text with pause markers and speaking speed guidance
- YouTube titles, Instagram captions, descriptions, hashtags, and keywords
- Thumbnail text ideas with an interactive 9:16 preview & PNG exporter
- Editorial retention and editing recommendations
- Export tools (Copy, TXT, Markdown, CSV, Print/PDF)

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide React, Framer Motion
- **Backend:** Express (`server.ts`) running via `tsx`
- **Database:** PostgreSQL (Cloud SQL) with Drizzle ORM (`src/db/schema.ts`)
- **Authentication:** Firebase Authentication (Google Sign-In popup + server-side ID token verification via `firebase-admin`)
- **AI Engine:** Google Gemini API (`gemini-helium`) via server-side `@google/genai` Interactions API
- **Payments:** Razorpay subscriptions integration with HMAC-SHA256 verification and idempotent webhook handling (disabled cleanly until credentials are supplied)

---

## Environment Variables

Copy `.env.example` to `.env` for local runs (never commit real credentials):

```
GEMINI_API_KEY=
APP_URL=
SQL_HOST=
SQL_DB_NAME=
SQL_USER=
SQL_PASSWORD=
SQL_ADMIN_USER=
SQL_ADMIN_PASSWORD=
ADMIN_EMAIL=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
TTS_PROVIDER_API_KEY=
```

---

## Local Setup

```bash
npm install
npx drizzle-kit push --config=src/db/drizzle.config.ts --force
npm run dev
```

Build and run in production mode:

```bash
npm run build
npm start
```

---

## Granting Admin Access

Set `ADMIN_EMAIL` in your server environment to your verified Google account email before signing in, or promote an existing user directly in PostgreSQL:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'you@example.com';
```

All `/api/admin/*` routes verify `profiles.role === 'admin'` strictly on the server.

---

## Enabling Razorpay Billing

1. Create a Razorpay account and start in **Test Mode**.
2. Create monthly subscription plans matching Starter (₹99), Creator (₹299), and Pro (₹599).
3. Copy each Razorpay Plan ID into **Admin > Plans**.
4. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in server environment variables.
5. Configure your Razorpay webhook URL to `https://<your-domain>/api/webhooks/razorpay`.
6. Once verified end-to-end in Test Mode, switch credentials to Live Mode.

---

## Production Readiness Checklist

- Verify `GEMINI_API_KEY` is configured only in server secrets.
- Confirm Cloud SQL schema migrations are pushed cleanly.
- Review and customize legal templates (`/privacy`, `/terms`, `/refund`, `/responsible-ai`) with legal counsel before commercial launch.
- Enable Email/Password auth in Firebase Console only if desired alongside Google Sign-In.
- Configure Razorpay Test Mode webhooks before switching to Live Mode.
- Review Indian GST / tax invoicing requirements before commercial billing.
