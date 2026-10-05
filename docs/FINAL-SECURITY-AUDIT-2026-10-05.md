# Brainy final security/grants audit — 2026-10-05

Read-only production inspection of the Lovable-connected Supabase database was performed before and after the manual hardening migration.

## Current production findings

### Account tables
Tables: `sessions`, `best_scores`, `achievements`, `user_stats`.

- RLS is enabled on all four tables.
- Each table has an authenticated-only ownership policy using `auth.uid() = user_id`.
- Production hardening migration `20261005110000_revoke_anon_account_table_crud.sql` has been applied and independently re-verified.
- `anon` now has **no** SELECT/INSERT/UPDATE/DELETE/TRUNCATE/TRIGGER/REFERENCES privilege on any of the four account-owned tables.
- `authenticated` retains SELECT/INSERT/UPDATE/DELETE as required for account sync.
- `authenticated` has no TRUNCATE/TRIGGER/REFERENCES privilege on these tables.

**Account-table grants gate: PASS.**

### Leaderboard functions
- `brainy_private.leaderboard_weekly_v2()`: SECURITY DEFINER, authenticated EXECUTE only.
- `public.get_leaderboard_weekly_v2()`: SECURITY INVOKER, authenticated EXECUTE only.
- Legacy `public.get_leaderboard_weekly()`: SECURITY DEFINER, still executable by authenticated users.
- `anon` cannot execute either public leaderboard RPC.
- Do **not** revoke the legacy authenticated EXECUTE grant until current production deployment and old-client usage are verified.

## Remaining production security/release gates

1. Verify the live `/brainy-build.json` response after deployment.
2. Verify the publishing setting hides the Lovable badge.
3. Complete real-device Android QA, especially email login plus Google/Apple OAuth return flows.
4. Configure an owned production HTTPS origin and release signing/AAB/Play App Signing.
5. Revoke legacy `public.get_leaderboard_weekly()` only after old-client usage is no longer required.

No destructive database change was executed automatically by the development workflow.
