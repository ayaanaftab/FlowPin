/** @type {import('next').NextConfig} */
const { withSentryConfig } = require("@sentry/nextjs");

const nextConfig = {};

// Minimal Sentry config -- error monitoring only, no source-map upload (that
// needs an org/project slug + auth token, which isn't needed just to
// capture and view errors in the Sentry dashboard).
module.exports = withSentryConfig(nextConfig, {
  silent: true,
});
