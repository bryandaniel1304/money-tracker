# AI Money Tracker — Android App

Native Android app built with Kotlin + Jetpack Compose.

## Setup

1. Open the `android` folder in Android Studio
2. Copy `local.properties.example` to `local.properties` and add your Supabase credentials:
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```
3. Sync Gradle and run on an emulator/device

## Build

### Debug APK
```bash
./gradlew assembleDebug
```
Output: `app/build/outputs/apk/debug/app-debug.apk`

### Release AAB (for Play Store)
1. Generate a keystore:
```bash
keytool -genkey -v -keystore money-tracker-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias money-tracker
```
2. In Android Studio: Build → Generate Signed Bundle/APK
3. Choose AAB, select your keystore, and build
4. Output: `app/build/outputs/bundle/release/app-release.aab`

## Architecture

- **MVVM** with Repository pattern
- **Jetpack Compose** for UI
- **Room** for offline caching
- **WorkManager** for scheduled reminders
- **supabase-kt** for Auth, Postgrest, Edge Functions
- **Biometric Prompt** for app lock

## Tech Stack

| Layer | Library |
|-------|---------|
| UI | Jetpack Compose + Material 3 |
| State | ViewModel + StateFlow |
| Network | supabase-kt + Ktor |
| Cache | Room Database |
| DI | Manual (simple factory) |
| Background | WorkManager |

## Package Structure

```
com.moneymtracker.app/
├── MoneyTrackerApp.kt          # Application class + Supabase init
├── MainActivity.kt              # Main entry + Navigation
├── BillReminderWorker.kt        # Scheduled bill reminders
├── data/
│   ├── local/AppDatabase.kt     # Room DB + DAO
│   └── remote/SupabaseRepository.kt  # All Supabase API calls
├── domain/model/Models.kt       # Data classes
└── presentation/
    ├── auth/                    # Login/Signup screens
    ├── home/                    # Dashboard
    ├── transactions/            # Transaction list + CRUD
    ├── accounts/                # Account management
    ├── categories/              # Category management
    ├── budgets/                 # Budget tracking
    ├── goals/                   # Savings goals
    ├── bills/                   # Bill reminders
    ├── recurring/               # Recurring transactions
    ├── ai/                      # AI Assistant chat
    ├── settings/                # App settings
    ├── components/              # Shared UI components
    └── navigation/              # Navigation routes
```

## Security

- API keys stored in `local.properties` (gitignored)
- Never call LLM APIs directly from the app
- All AI calls go through Supabase Edge Functions
- Biometric lock available for app access
