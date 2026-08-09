# FlowPin — Mobile (Expo / React Native)

The same FlowPin task manager and Supabase backend as the web app, built
with Expo so it runs on Android (and iOS, if you have a Mac).

## Setup

1. **Install Expo CLI tools** (if you don't have them):
   ```
   npm install -g expo-cli
   ```
   (Not strictly required &mdash; `npx expo` works without a global install too.)

2. **Install dependencies**:
   ```
   npm install
   ```

3. **Environment variables**: copy `.env.example` to `.env` and fill in the
   same Supabase URL and anon key used by the web app and extension:
   ```
   cp .env.example .env
   ```
   Expo requires client-exposed env vars to be prefixed `EXPO_PUBLIC_` &mdash;
   already set up that way in this project.

4. **Start the dev server**:
   ```
   npx expo start
   ```

5. **Run on Android**:
   - Easiest: install the **Expo Go** app on your Android phone from the
     Play Store, then scan the QR code shown in your terminal/browser.
   - Or, with Android Studio's emulator installed and running, press `a`
     in the terminal where `expo start` is running.

## What's included

- `lib/supabase.ts` &mdash; Supabase client configured with AsyncStorage so
  login sessions persist between app opens (React Native has no browser
  `localStorage`, which is why this differs slightly from the web app's
  Supabase client setup).
- `App.tsx` &mdash; the entire app: login/signup screen, and a task list
  screen with add / cycle status (tap the status pill) / pin / delete.
  Kept in one file since this only needs to be a minimum working version,
  not a production app structure.

## Notes

- This talks to the **exact same** Supabase `tasks` table as the web app
  and Chrome extension &mdash; add a task here, and (after a refresh/re-fetch)
  it shows up everywhere else too. Pinning is also shared, same as the
  extension.
- This version doesn't include a live real-time subscription (unlike the
  web app's Task 3 feature) &mdash; it re-fetches tasks after every action
  instead. That's a reasonable simplification for a "minimum working
  version," per the assignment's scope. Real-time could be added the same
  way as the web app (`supabase.channel(...).on("postgres_changes", ...)`)
  if you want to extend it later.
