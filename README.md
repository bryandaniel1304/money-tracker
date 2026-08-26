# AI Money Tracker

Full-stack personal finance app with AI-powered insights.

## Project Structure

```
ai-money-tracker/
├── supabase/          # Backend: DB schema, RLS, Edge Functions
│   ├── migrations/    # SQL migrations
│   ├── functions/     # AI Edge Functions (Deno)
│   └── README.md
├── web/               # Next.js web dashboard
│   ├── src/
│   └── README.md
└── android/           # Native Android app (Kotlin + Compose)
    ├── app/
    └── README.md
```

## Quick Start

### 1. Supabase Backend
1. Create a Supabase project
2. Run SQL migrations in order
3. Set `OPENAI_API_KEY` in Edge Function secrets
4. Deploy Edge Functions

### 2. Web Dashboard
```bash
cd web && npm install && npm run dev
```

### 3. Android App
Open `android/` in Android Studio, add credentials to `local.properties`, and run.

## Shared Backend

Both the web and Android apps connect to the **same Supabase project**:
- Same database tables
- Same RLS policies
- Same Edge Functions for AI
- Same auth (email + Google OAuth)

## Features

- Auth (Email + Google OAuth)
- Accounts management
- Transaction tracking with AI auto-categorization
- Natural language quick-add ("beli kopi 25rb")
- Budget tracking with alerts
- Savings goals
- Recurring transactions & bill reminders
- AI financial assistant chat
- Reports & analytics
- Dark/light theme
- Biometric app lock (Android)
- Offline caching (Android)
