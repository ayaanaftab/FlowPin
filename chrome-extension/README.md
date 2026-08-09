# FlowPin — Chrome Extension (Quick Add)

Session 2 &mdash; Task 5. A minimal Manifest V3 Chrome extension that lets you
add a task to your FlowPin account from any tab, without opening
the web app.

## Why it's built this way

Chrome extensions can't load remote/bundled JS libraries under Manifest V3's
content security policy, so instead of bundling `supabase-js`, this calls
Supabase's underlying REST and Auth HTTP APIs directly with `fetch()` &mdash;
the same endpoints `supabase-js` itself calls under the hood. No build step,
no npm install needed for the extension itself.

## Setup

1. Open `popup.js` and fill in your Supabase project's values at the top:

   ```js
   const SUPABASE_URL = "https://your-project-ref.supabase.co";
   const SUPABASE_ANON_KEY = "your-anon-or-publishable-key-here";
   ```

   These are the exact same values from your web app's `.env.local`.

2. Load the extension in Chrome:
   - Go to `chrome://extensions`
   - Turn on **Developer mode** (top-right toggle)
   - Click **Load unpacked**
   - Select this folder (`chrome-extension`)

3. Click the extension icon in your Chrome toolbar to open the popup.

## Usage

- First time: log in with the same email/password you use on the web app.
- After logging in: type a task title and click **Add Task**.
- The task is inserted directly into the same Supabase `tasks` table used
  by the web app &mdash; open the web app and it'll appear there too
  (instantly, if you have Task 3's real-time feature running and the
  web app open).
- **Log out** clears the saved session from the extension's local storage.

## How auth works here

Since a Chrome extension runs in a completely separate context from your
web app (different origin, no shared cookies), it can't reuse the web
app's login session. Instead, this extension:

1. Calls Supabase's Auth API directly to log in and get an access token.
2. Stores that token in the extension's own local storage
   (`chrome.storage.local`), scoped only to this extension.
3. Sends that token as an `Authorization: Bearer <token>` header on every
   request to Supabase's REST API, so Row Level Security (`auth.uid() = user_id`)
   applies exactly the same way it does from the web app.

## Known limitation (fine for this assignment's scope)

The access token isn't refreshed automatically. If it expires (Supabase's
default is about an hour), you'll need to log out and back in. Adding
refresh-token handling would be a reasonable next step for a production
version, but isn't necessary to demonstrate the concept here.
