# RemRem (Next.js + Supabase)

A starter app for scheduling an event and sending multiple reminders through multiple channels (email, Telegram, WhatsApp, webhook).

## Features

- Create one event with many reminder times (e.g. 7 days, 1 day, 1 hour, 10 minutes before).
- Fan out each reminder to selected channels.
- Persist events and reminders in Supabase Postgres.
- Dispatch due reminders via `/api/dispatch` (trigger by cron).

## Setup

1. Install deps:

```bash
npm install
```

2. Create env:

```bash
cp .env.example .env
```

3. Fill `.env` with your Supabase and provider credentials.

4. Run SQL from `supabase/schema.sql` in your Supabase SQL editor.

5. Start dev server:

```bash
npm run dev
```

6. Open http://localhost:3000 and create an event.

## Dispatching reminders automatically

Call `POST /api/dispatch` every minute via a scheduler (Supabase cron, GitHub Actions cron, or another worker platform).

## API overview

- `POST /api/events`: validates and stores event + generated reminder rows.
- `POST /api/dispatch`: sends due reminders and updates status (`sent` / `failed`).

## Notes

- WhatsApp delivery is provider-agnostic; point `WHATSAPP_PROVIDER_URL` to your provider endpoint.
- For production, add authentication and row-level security policies.
