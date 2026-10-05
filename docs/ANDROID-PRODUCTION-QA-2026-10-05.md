# Brainy Android production QA matrix — 2026-10-05

## Production architecture decision

**Decision: B — local/native-capable package for the production Play release.**

The current Capacitor package loads the hosted TanStack Start SSR origin through `server.url`. Keep that model for debug/internal QA only. The Play production package should move to a local/native-capable delivery model with an owned domain used for APIs/OAuth callbacks, rather than making the entire app shell depend on a third-party hosted WebView.

Reasons:
- predictable startup and offline/error handling,
- simpler control of release integrity and versioning,
- cleaner OAuth/app-link ownership,
- lower dependency on hosted SSR availability for the native shell,
- easier future Play compliance and security review.

Do not remove `@lovable.dev/cloud-auth-js` or `@lovable.dev/vite-tanstack-config` until tested replacements exist.

## Real-device test matrix

Run the matrix on at least:
- Android 8/9 class device or emulator-equivalent hardware profile (API 26-28),
- Android 12/13 device,
- Android 15/16 device,
- one low-memory device,
- one Samsung device if available because WebView/process lifecycle behavior differs in practice.

For every device, test on Wi-Fi and mobile data where possible.

| Area | Required checks | Pass criteria |
| --- | --- | --- |
| Install/upgrade | Fresh install, upgrade from previous debug/release-compatible build, relaunch after reboot | No crash, correct package/version, progress retained where expected |
| Email auth | Sign up, email confirmation return, sign in, sign out, wrong password, expired session | Correct navigation and session state; no account crossover |
| Google OAuth | Start login from Android, provider screen, return to app/site, cancel flow, repeat login | Session established once; no redirect loop or stranded browser tab |
| Apple OAuth | Same cases as Google | Same pass criteria |
| Account isolation | Sign in as A, create progress, sign out, sign in as B | A data never appears in B |
| Sync | Online session, background during sync, reconnect after failure, force-close then reopen | No duplicate sessions; pending queue recovers |
| Offline | Launch with no network, train where supported, reconnect | Clear status; no data loss or false success |
| Lifecycle | Home button, app switch, lock/unlock, incoming call interruption, low-memory process recreation | Timers/scores do not advance unfairly; state resumes safely |
| All games | Complete every exercise at least twice, including rapid taps and timeout edge | One result per round; correct score; no stuck state |
| Leaderboard | Open after authenticated session and after network failure | V2 only; no user UUIDs; retry works |
| Achievements | First session, multi-game milestones, focused-day checks | No false unlocks from empty/future/corrupt history |
| RTL/UI | Small screen, large font, keyboard open, landscape attempt | No clipped primary controls; RTL remains correct |
| Accessibility | TalkBack focus order and labels on auth/buttons/game controls | Core flows usable without unlabeled critical controls |
| Security | Clear app from recents, reopen, inspect screenshots where sensitive, logout | Session behavior is intentional; no cross-user residue |
| Update flow | Deploy a new build fingerprint and leave app open | Update prompt only for a real fingerprint change |
| Network failure | DNS failure, captive portal-like failure, 5xx/retry | No infinite spinner; fallback/retry is understandable |

## Release gates

A Play release is blocked until all of the following are true:
1. Owned production HTTPS origin is configured as `BRAINY_APP_URL`.
2. `VITE_BRAINY_AUTH_REDIRECT_URL` is configured to the same owned HTTPS origin; release CI now fails closed if either origin is missing, builder-hosted, malformed, or mismatched.
3. Release signing secrets are configured and a signed AAB is generated.
4. Play App Signing is enabled and the upload key is backed up securely.
5. Google and Apple OAuth return flows pass on real Android devices.
6. The latest deployed web/client fingerprint is verified.
7. The database grant audit passes and the legacy leaderboard RPC is revoked only after old-client usage is no longer required.
