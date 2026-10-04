# Stable update detection — 2026-10-04

Previously, Brainy's update banner used ETag / Last-Modified from SSR root HTML, which can vary with hosting or proxies even if client code has not changed. This caused false "new version available" alerts and stale-version misses.

The Vite configuration now computes one SHA-256 truncated fingerprint from the source tree, public assets (excluding the generated marker), package.json and Vite config. During `vite build`, it writes `public/brainy-build.json`. The same fingerprint is written to `src/lib/generatedBuildId.ts`, which is imported into the built JavaScript. This avoids unsupported `define` properties on the existing Lovable Vite configuration wrapper. The tracked source file contains a harmless empty placeholder for non-build typechecks and tests.

`UpdatePrompt` periodically fetches the static marker with `cache: no-store` and only offers a refresh when the published fingerprint differs from the currently loaded code. If the file is absent, the network fails, or a hosting rewrite returns an HTML error page, the banner is not shown. Service-worker update prompts still function.

The tests in `tests/build-version.test.ts` cover same/different versions, invalid JSON payloads, and absent prebuild identifiers.

Release verification: ensure the published site actually serves `/brainy-build.json` as JSON. If the hosting provider does not publish generated public files, update detection will safely be disabled until fixed. This mechanism does not prove that Lovable has completed deployment or hidden its hosting badge.
