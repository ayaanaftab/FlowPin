"use client";

import { useState } from "react";
import { generateSummary } from "./ai-actions";
import { emailSummary } from "./email-actions";

// Self-contained: its own loading/error/result state, so a failure here
// (e.g. missing API key, rate limit) never affects the rest of the page.
export default function TaskSummary() {
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [isEmailing, setIsEmailing] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  async function handleSummarize() {
    setIsLoading(true);
    setError(null);
    setSummary(null);
    setEmailStatus(null);
    setEmailError(null);

    const result = await generateSummary();

    if (result.ok) {
      setSummary(result.summary);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  }

  async function handleEmailSummary() {
    setIsEmailing(true);
    setEmailStatus(null);
    setEmailError(null);

    const result = await emailSummary();

    if (result.ok) {
      setEmailStatus(`Sent to ${result.sentTo}`);
    } else {
      setEmailError(result.error);
    }
    setIsEmailing(false);
  }

  return (
    <div className="mb-6">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleSummarize}
          disabled={isLoading}
          className="rounded border border-pin-500 px-3 py-1.5 text-sm font-medium text-pin-500 hover:bg-pin-500/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? "Summarizing..." : "✨ Summarize my tasks"}
        </button>

        {summary && (
          <button
            onClick={handleEmailSummary}
            disabled={isEmailing}
            className="rounded border border-night-border px-3 py-1.5 text-sm font-medium text-night-text hover:bg-night-border disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isEmailing ? "Sending..." : "📧 Email me this"}
          </button>
        )}
      </div>

      {summary && (
        <div className="mt-3 rounded border border-pin-500/30 bg-pin-500/10 p-3 text-sm text-night-text">
          {summary}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {emailStatus && (
        <p className="mt-2 text-xs text-night-muted">
          {emailStatus} — check your spam folder if it doesn't show up in
          your inbox; it's sent from a shared testing address for now.
        </p>
      )}

      {emailError && (
        <div className="mt-2 rounded border border-red-800 bg-red-950/40 p-2 text-xs text-red-300">
          {emailError}
        </div>
      )}
    </div>
  );
}
