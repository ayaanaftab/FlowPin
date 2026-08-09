import { createBrowserClient } from "@supabase/ssr";

// Used inside client components ("use client").
// Reads the public Supabase URL and anon key, which are safe to expose to the browser
// because Row Level Security (RLS) policies on the database enforce what each user can access.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
