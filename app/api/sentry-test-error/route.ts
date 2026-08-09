// Intentionally throws to verify server-side Sentry error capture
// (sentry.server.config.ts). Visit /sentry-test in the browser and click
// "Trigger server-side error" rather than hitting this directly.
export async function GET() {
  throw new Error(
    "FlowPin Sentry integration test -- server-side (Session 4 verification)"
  );
}
