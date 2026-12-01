# Existing application and Adviento visual prototype

The winter-city prototype is available at `/` and `/ciudad-demo`. The first
date contains the interactive postcard; the second contains Gaudí's clue. Set
`ADVIENTO_YEAR` in `.env.local` (defaults to 2026); the server opens each day
at midnight in `Europe/Madrid`. The offline notes are in
`docs/preparacion-dia-2.md`; keep that file private from the recipient. The
background video is `public/winter-city.mp4`, with its audio track removed.
Replace `public/postcard-art.svg` to customize the postcard front. It is an
illustrated, Spanish-language visual exploration only: it does **not** provide
private accounts, invitations, server-backed quest editing, or recipient
progress. Do not use it to store or share real surprises. The instructions
below describe the pre-existing application, not the requested Adviento
workflow.

# даты. — Universal Advent Calendar

A creator gives another person a personalized calendar of daily tasks, riddles,
memories, photos, and gifts. The recipient opens one new door each day.
Supported durations: **7, 30, and 365 days**. Four visual themes:
`peach`, `lavender`, `mint`, `night`.

## Modes

| Mode | Behavior |
| --- | --- |
| **Demo** (default) | Runs with no credentials. Calendars and photos stay in browser-local storage, examples are interactive, sharing/checkout/notifications show clear "not connected" states. Local browser storage is a convenience, not secure shared storage. |
| **Connected** | Supabase Auth + PostgreSQL + private Supabase Storage, PayPal payments, Odoo notifications — each configured via environment variables. |

## Local setup (demo mode)

Requirements: Node.js ≥ 22.13, pnpm 11 (via corepack).

```bash
corepack pnpm install
corepack pnpm dev
```

The app runs at http://localhost:3000 and starts in demo mode with empty
provider credentials.

## Checks

```bash
corepack pnpm typecheck   # tsc --noEmit
corepack pnpm test        # node:test incl. PGlite-backed database tests
corepack pnpm lint        # eslint
corepack pnpm build       # next build
```

## Connected mode

1. Create a Supabase project; apply migrations in order:
   `supabase/migrations/001_advent.sql`, then `002_payment_lock.sql`.
1. Copy `.env.example` to `.env.local` and fill `SUPABASE_URL`,
   `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

   Generate the share-token encryption key locally:

   ```bash
   openssl rand -base64 32   # -> SHARE_ENCRYPTION_KEY
   ```
1. Configure Supabase Auth redirect URLs and SMTP, plus the private
   `calendar-photos` storage bucket with RLS protecting object paths.
1. PayPal (sandbox first): set `PAYPAL_ENV`, `PAYPAL_CLIENT_ID`,
   `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`; register the webhook for
   `PAYMENT.CAPTURE.*` and `PAYMENT.ORDER.*` events.
1. Odoo notifications: set `ODOO_URL`, `ODOO_API_KEY`, `ODOO_DATABASE`,
   `ODOO_FROM_EMAIL`, `NOTIFICATIONS_CRON_SECRET`; schedule
   `POST /api/notifications/dispatch` every 10 minutes with
   `Authorization: Bearer <NOTIFICATIONS_CRON_SECRET>`.

Real prices are illustrative one-time payments in EUR (server-controlled):
7 days free, 30 days €6.90, 365 days €24.90. No auto-renewal. Payoneer and
Stripe adapters exist but are intentionally disabled until a real merchant
contract and their official Checkout API/SDK are available.

## Deployment (Node.js)

Ordinary Next.js App Router on Node.js:

```bash
corepack pnpm build
corepack pnpm start
```

Set `APP_ORIGIN` to the canonical origin so recipient links and payment
return URLs are correct.

## Notes on scope

- Date-gating (DST, leap years, missed days) is enforced server-side via
  calendar-day arithmetic in the calendar timezone; browser clocks cannot
  unlock windows.
- `GET /api/r/[token]` never exposes future-day content; content is revealed
  only by the server when a day is eligible.
- Recipient email is never treated as notification consent; the recipient
  must explicitly opt in and can unsubscribe.
