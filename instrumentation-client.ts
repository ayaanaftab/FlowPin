import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Capture all traces in this small demo app; dial down (e.g. 0.1) if this
  // were a higher-traffic production app, to control Sentry usage/cost.
  tracesSampleRate: 1.0,
});

// Instruments client-side route transitions for performance tracing.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
