# AI Money Tracker

Full-stack personal finance app with AI-powered insights: a **Next.js web dashboard** and a **native Android app** (Kotlin + Jetpack Compose) sharing one **Supabase** backend and a set of AI Edge Functions.

> **Status:** portfolio / reference implementation. It runs against your own Supabase project and OpenAI API key; no hosted demo or shared backend is bundled.

## Features

- Email + Google OAuth, accounts management
- Transaction tracking with AI auto-categorization
- Natural-language quick-add (e.g. “beli kopi 25rb”)
- Budget tracking with alerts
- Savings goals
- Recurring transactions & bill reminders
- AI financial assistant chat
- Reports & analytics
- Dark/light theme
- Android: biometric app lock and offline caching

## Monorepo layout

```
├── supabase/                 # Backend: Postgres schema, RLS, Deno Edge Functions
│   ├── migrations/           # 001_initial_schema.sql, 002_balance_trigger_and_seeds.sql
│   └── functions/            # categorize-transaction, parse-transaction,
│                             # generate-insights, financial-assistant
├── web/                      # Next.js 14 dashboard (TypeScript + Tailwind)
└── android/                  # Native Android app (Kotlin + Jetpack Compose)
```

## Tech stack

| Layer | Stack |
| --- | --- |
| Backend | Supabase Postgres + RLS, Deno Edge Functions, OpenAI API |
| Web | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/Radix UI, TanStack Query, Zustand, React Hook Form + Zod, Recharts |
| Android | Kotlin, Jetpack Compose (Material 3), Navigation Compose, ViewModel/Lifecycle, supabase-kt, Ktor client |

## Quick start

### 1. Supabase backend

1. Create a Supabase project.
2. Run the SQL migrations **in order**: `supabase/migrations/001_initial_schema.sql`, then `002_balance_trigger_and_seeds.sql`.
3. Enable Google OAuth under Authentication → Providers.
4. Set the Edge Function secret `OPENAI_API_KEY`.
5. Deploy the functions: `parse-transaction`, `categorize-transaction`, `generate-insights`, `financial-assistant` (see [`supabase/README.md`](supabase/README.md)).

### 2. Web dashboard

```bash
cd web
npm install
cp .env.example .env.local   # isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm run dev                  # http://localhost:3000
```

### 3. Android app

Open `android/` in Android Studio, copy `android/local.properties.example` to `android/local.properties`, fill `SUPABASE_URL` and `SUPABASE_ANON_KEY`, then sync Gradle and run on an emulator/device. Details and release-build notes are in [`android/README.md`](android/README.md).

## Shared backend

Both clients talk to the **same Supabase project**: same tables, RLS policies, Edge Functions, and auth (email + Google OAuth). Keep AI and service-role keys on the server side (Edge Functions / web server); the Android app only needs the Supabase URL and anon key.

## Notes

- Never commit real keys; `.env*` files are git-ignored.
- Review the RLS policies and Edge Function authentication before using this with real financial data.
