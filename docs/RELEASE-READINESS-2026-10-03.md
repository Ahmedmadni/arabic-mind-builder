# Brainy — Release readiness review (2026-10-03)

## Code changes
- Removed editor-only error telemetry wiring from the application root; errors still log in the console and render a Brainy-branded Arabic recovery page.
- Removed builder-platform mentions from Supabase configuration errors; no auth/storage API behavior was changed.
- Replaced packaged Android placeholder/error-screen hyperlinks pointing at a builder-hosted domain with independent Brainy messaging.
- Removed unverified Android VIEW intent-filter for the builder-hosted domain. Adding App Links later requires **an owned host**, assetlinks.json and an Android manifest with matching host, plus OAuth callback retesting.
- Added a CI scan of frontend/packaged user-visible text to catch unwanted builder badges. It **does not prevent an external hosting provider from injecting a badge at runtime**.
- Added a release-only fail-closed rule: `BRAINY_APP_URL` must point to an HTTPS origin outside the builder's domain; the existing hosted site is used only for debug/test APK compatibility.

## Items blocking a fully independent white-label release

1. **Hosting badge:** Current public site is hosted by the builder. The badge is controlled from **project publishing settings**, not the repository. In the Lovable Pro workspace, open project `Arabic Mind Builder` (ID `f70ecd84-800e-4347-b1dd-8d2a321aac8d`) → Project settings → Publishing → enable **Hide Lovable badge**. Confirm with a private browser session. This setting was **not changed** by the GitHub code commit and cannot be verified remotely here.
2. **Independent domain and hosting:** A signed Android release now requires a real `BRAINY_APP_URL` GitHub Actions **repository variable** such as `https://brainy.example.com` (replace with an actual deployed, owned URL). TanStack Start currently uses remote SSR in Capacitor `server.url`, which is a **test-only** packaging architecture. The current debug APK still needs the existing published site. Moving to production needs a different mobile packaging architecture (local bundle/native) or explicit acceptance of an audited hosted-WebView design.
3. **Auth dependency:** Google/Apple login still uses `@lovable.dev/cloud-auth-js`; the Vite build still uses `@lovable.dev/vite-tanstack-config`. Do not delete these until equivalent native-capable Supabase OAuth redirect/deep-link flows and an independent Vite/Start build setup have been implemented and proven; otherwise account access or the entire build can fail. The changes in this PR only remove *nonessential* badge/telemetry/visible references.
4. **Database/privacy (2026-10-03 update):** User supplied a successful 5-row permissions check; a subsequent direct read-only query confirmed `brainy_private.leaderboard_weekly_v2` and `public.get_leaderboard_weekly_v2` exist and only `authenticated` can execute them. The current code change removes the V1 fallback and shows V2 errors instead of exposing V1 data. **Old** `public.get_leaderboard_weekly()` is still executable by `authenticated` (SECURITY DEFINER and exposes user UUIDs). **After verifying the deployed frontend uses this new V2-only code and old client activity has ceased**, revoke old authenticated EXECUTE, then retest all relevant auth flows. No live authenticated user call was run in this review.
4a. **Database grants (2026-10-03 update):** User confirmed both `anon` and `authenticated` have `TRUNCATE=false` for all four client tables, independently verified through a direct read-only database query. This check is passing, but TRIGGER/REFERENCES grants and real-user sync still need separate verification.
5. **Device QA:** No live Android hardware/E2E result has been supplied. Verify email login, Google/Apple OAuth return flow, all 15 games, pauses/backgrounding, deep links, offline and recovery, RTL, accessibility, and secure session persistence on real devices.
6. **Signing and store:** Add and safely back up four `BRAINY_ANDROID_*` signing secrets for release and configure Play App Signing. Confirm 64-bit, target SDK compliance, policy/disclosures and store listing.
7. **Publishing synchronization:** GitHub `main` merge does not necessarily mean the hosted app was republished. Verify the deployed version and project badge setting.

## Verification
GitHub workflows: `Quality checks` executes visual branding scan, typecheck, Vitest and build; `Build Android APK` runs scan, Vite/Capacitor sync, signed APK verification, Android SDK metadata audit and artifact creation. Final results must be read from the actual workflow run before declaring success.

**Status:** source visual-branding cleanup and release safeguards may pass automation, but final store release remains **not approved / not verified** pending the above platform and device-side evidence.
