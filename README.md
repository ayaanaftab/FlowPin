# FlowPin

A real-time task manager for freelancers and small teams. Tasks flow through
To Do, In Progress, and Done -- pin the ones that matter, and let AI help
you summarize, categorize, and talk through your day.

Built with Next.js (App Router) + Supabase (Auth, Postgres, Realtime) +
TypeScript + Tailwind CSS, with Google Gemini powering the AI features.

## Features

- **Auth** -- email/password sign up and log in via Supabase Auth
- **Task CRUD** -- add, edit, change status, delete
- **Pinning** -- keep important tasks at the top of the list
- **Kanban board** -- drag-and-drop across To Do / In Progress / Done,
  rendered on an HTML canvas, synced live via Supabase Realtime
- **AI summary** -- one click to get a plain-English readout of where things stand
- **AI categorization** -- tag any task into work / personal / health / errands /
  learning / finance / other
- **AI chat assistant** -- ask questions about your tasks and get suggestions;
  scoped strictly to this app, won't answer general-knowledge questions
- **Voice-controlled task creation** -- speak a task instead of typing it
  (Chrome/Edge; gracefully hidden in browsers without Web Speech API support)

## Setup

1. **Create a Supabase project** at https://supabase.com if you don't have one yet.

2. **Run the schema**: open the Supabase Dashboard &rarr; SQL Editor &rarr; paste the contents of
   `schema.sql` &rarr; Run. This creates the `tasks` table and its Row Level Security policies.

3. **Get a free Gemini API key** at https://aistudio.google.com (no card required)
   for the AI features.

4. **Environment variables**: copy `.env.local.example` to `.env.local` and fill in your
   Supabase project URL/anon key and your Gemini API key.

   ```
   cp .env.local.example .env.local
   ```

5. **Install dependencies**:

   ```
   npm install
   ```

6. **Run the dev server**:

   ```
   npm run dev
   ```

   Open http://localhost:3000 -- you'll be redirected to `/login`.

## What's included

- `/login`, `/signup` -- Supabase Auth (email + password)
- `/tasks` -- protected route (enforced in `proxy.ts`), shows the logged-in
  user's tasks: add / edit / pin / categorize / delete, Kanban board, AI summary, AI chat
- `lib/supabase/client.ts` -- Supabase client for client components
- `lib/supabase/server.ts` -- Supabase client for server components and server actions
- `lib/ai/client.ts` -- shared Gemini client used by every AI feature
- `app/tasks/actions.ts` -- core CRUD server actions
- `app/tasks/ai-actions.ts` -- AI-powered server actions (summary, categorization, chat),
  kept separate from core CRUD so an AI failure never breaks task management
- `schema.sql` -- the `tasks` table definition and RLS policies

## Notes for the demo

- Sign up, confirm the email if your Supabase project requires it, then log in.
- Add a few tasks, try the AI summary and categorization buttons, ask the chat
  assistant a question, and try adding a task by voice (Chrome/Edge).
- Row Level Security means even if you inspect network requests, one user cannot read
  or modify another user's tasks -- this is enforced at the database level, not just in the UI.

## Also in this repo

- `chrome-extension/` -- companion browser extension
- `mobile/` -- Expo/React Native mobile app
