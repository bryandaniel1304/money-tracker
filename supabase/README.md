# Supabase Backend — AI Money Tracker

## Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the migration files in order:
   - `migrations/001_initial_schema.sql`
   - `migrations/002_balance_trigger_and_seeds.sql`
3. Enable Google OAuth in Authentication → Providers
4. Set up Edge Functions with AI API key

## Environment Variables

Set these in Supabase Dashboard → Edge Functions → Secrets:

```
OPENAI_API_KEY=sk-your-openai-key
```

## Edge Functions

Deploy all functions:

```bash
supabase functions deploy parse-transaction
supabase functions deploy categorize-transaction
supabase functions deploy financial-assistant
supabase functions deploy generate-insights
```

## Schedule Insights Generation

Set up a cron to generate insights weekly:

```sql
select cron.schedule(
  'generate-weekly-insights',
  '0 9 * * 1',
  $$
  select net.http_post(
    url := current_setting('app.settings.supabase_url') || '/functions/v1/generate-insights',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key'),
      'Content-Type', 'application/json'
    )
  );
  $$
);
```

## Tables

| Table | Description |
|-------|------------|
| profiles | User profile data |
| accounts | Financial accounts (bank, cash, e-wallet) |
| categories | Transaction categories (default + custom) |
| transactions | All income/expense/transfer records |
| budgets | Per-category budget limits |
| goals | Savings goals |
| recurring_transactions | Auto-recurring transactions |
| bills | Bill reminders |
| ai_chat_history | AI assistant conversation history |
| ai_insights | Generated financial insights |
| notifications | User notifications |
