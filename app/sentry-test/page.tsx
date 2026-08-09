"use client";

// Dedicated verification page for the Session 4 assignment: "capture at
// least one sample error to verify the Sentry integration." Not linked from
// the main app nav -- visit directly at /sentry-test when you need it.
export default function SentryTestPage() {
  function triggerClientError() {
    // Calling a function that doesn't exist -- the standard, unambiguous
    // way to produce a real error. This throws inside an event handler
    // (not during render), so React's error boundaries don't intercept it;
    // it reaches the browser's global error handler, which Sentry's client
    // SDK (instrumentation-client.ts) is already listening to.
    (window as unknown as { myUndefinedFunction: () => void }).myUndefinedFunction();
  }

  async function triggerServerError() {
    // Hits an API route that intentionally throws, to verify server-side
    // capture (via sentry.server.config.ts + instrumentation.ts) separately
    // from the client-side path above.
    await fetch("/api/sentry-test-error");
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 text-night-text">
      <h1 className="mb-2 text-xl font-semibold font-display">
        Sentry Integration Test
      </h1>
      <p className="mb-6 text-sm text-night-muted">
        Click a button below, then check your Sentry dashboard&apos;s Issues
        page -- the error should appear within a few seconds.
      </p>

      <div className="flex flex-col gap-3">
        <button
          onClick={triggerClientError}
          className="rounded bg-flow-600 px-4 py-2 text-sm font-medium text-white hover:bg-flow-700"
        >
          Trigger client-side error
        </button>

        <button
          onClick={triggerServerError}
          className="rounded border border-night-border px-4 py-2 text-sm font-medium text-night-text hover:bg-night-border"
        >
          Trigger server-side error
        </button>
      </div>
    </div>
  );
}
