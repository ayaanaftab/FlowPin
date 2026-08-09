"use client";

import { useState } from "react";
import { generateSummary } from "./ai-actions";

// Self-contained: its own loading/error/result state, so a failure here
// (e.g. missing API key, rate limit) never affects the rest of the page.
export default function TaskSummary() {
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSummarize() {
    setIsLoading(true);
    setError(null);
    setSummary(null);

    const result = await generateSummary();

    if (result.ok) {
      setSummary(result.summary);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  }

  return (
    <div className="mb-6">
      <button
        onClick={handleSummarize}
        disabled={isLoading}
        className="rounded border border-pin-500 px-3 py-1.5 text-sm font-medium text-pin-500 hover:bg-pin-500/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? "Summarizing..." : "✨ Summarize my tasks"}
      </button>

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
    </div>
  );
}
