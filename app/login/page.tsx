"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/app/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // signInWithPassword checks the email/password against Supabase Auth
    // and, on success, sets a session cookie that proxy.ts reads on every request.
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/tasks");
    router.refresh(); // ensures server components re-fetch with the new session
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-sm space-y-4 rounded-lg bg-night-surface p-6 shadow-lg shadow-black/20"
      >
        <div className="mb-2 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center text-xl font-semibold text-night-text">Log in</h1>

        {error && (
          <p className="rounded bg-red-950/40 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-night-muted">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-night-border bg-night-bg px-3 py-2 text-sm text-night-text focus:border-flow-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-night-muted">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded border border-night-border bg-night-bg px-3 py-2 text-sm text-night-text focus:border-flow-400 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-flow-600 py-2 text-sm font-medium text-white hover:bg-flow-700 disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center text-sm text-night-muted">
          No account?{" "}
          <Link href="/signup" className="text-flow-400 underline">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}
