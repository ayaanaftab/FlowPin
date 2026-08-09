"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/app/components/Logo";

export default function SignupPage() {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    // signUp creates a new user in Supabase Auth. Depending on your Supabase
    // project settings, the user may need to confirm their email before logging in.
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage("Account created. Check your email to confirm, then log in.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={handleSignup}
        className="w-full max-w-sm space-y-4 rounded-lg bg-night-surface p-6 shadow-lg shadow-black/20"
      >
        <div className="mb-2 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center text-xl font-semibold text-night-text">Sign up</h1>

        {error && (
          <p className="rounded bg-red-950/40 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded bg-flow-50 px-3 py-2 text-sm text-flow-700">
            {message}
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
            minLength={6}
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
          {loading ? "Creating account..." : "Sign up"}
        </button>

        <p className="text-center text-sm text-night-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-flow-400 underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
