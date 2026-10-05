# Brainy final security/grants audit — 2026-10-05

Read-only production inspection of the Lovable-connected Supabase database was performed before this file was written.

## Current production findings

### Account tables
Tables: `sessions`, `best_scores`, `achievements`, `user_stats`.

- RLS is enabled on all four tables.
- Each table has an authenticated-only ownership policy using `auth.uid() = user_id`.
- `TRUNCATE`, `TRIGGER`, and `REFERENCES` are **false** for both `anon` and `authenticated`.
- `authenticated` retains SELECT/INSERT/UPDATE/DELETE as required for account sync.
- `anon` still has table-level SELECT/INSERT/UPDATE/DELETE grants, but no matching RLS policy, so rows remain inaccessible. This is unnecessary privilege and should be removed for defense in depth.

Migration prepared: `20261005110000_revoke_anon_account_table_crud.sql`.

### Leaderboard functions
- `brainy_private.leaderboard_weekly_v2()`: SECURITY DEFINER, authenticated EXECUTE only.
- `public.get_leaderboard_weekly_v2()`: SECURITY INVOKER, authenticated EXECUTE only.
- Legacy `public.get_leaderboard_weekly()`: SECURITY DEFINER, still executable by authenticated users.
- `anon` cannot execute either public leaderboard RPC.
- Do **not** revoke the legacy authenticated EXECUTE grant until current production deployment and old-client usage are verified.

## Production SQL to apply manually

Apply the new anonymous-table hardening migration exactly as stored in:
`supabase/migrations/20261005110000_revoke_anon_account_table_crud.sql`.

After old-client verification only, use the existing documented legacy RPC cutover SQL in:
`docs/LEADERBOARD-V2-CUTOVER-2026-10-03.md`.

No destructive production database change was executed during this audit.
