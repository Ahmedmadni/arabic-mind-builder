# Calendar rollover and streak accuracy — 2026-10-02

## Changes
- Refresh the local calendar date at the next midnight, plus on tab focus, `pageshow` and app visibility restoration.
- Use one observed date for the Home CTA and daily challenge card, so they cannot disagree when a long-running tab crosses midnight.
- Render an activity/daily-challenge streak only if the last completion was today or yesterday; keep stored historical streaks and longest records untouched.
- Replace the misleading browser notification-permission flow with a real, optional reminder visible **inside** the daily challenge card. No system notifications are scheduled.
- Add regression coverage for StrictMode, midnight, suspended tabs, unmount, year/month/leap boundaries, invalid streaks.

## Verification
- Required checks: `npm run typecheck`, `npm test`, `npm run build`, performed via GitHub Actions on the PR.
- Not included: live Supabase RLS validation, device tests, push notification scheduling, or an Android release.

## Follow-ups
- Agree on a server-defined timezone / account preference if cross-timezone daily challenges must be identical per user.
- Add true opt-in native notifications only after implementing reliable scheduling and permission handling.
- Verify responsive layouts and accessibility on real devices.
