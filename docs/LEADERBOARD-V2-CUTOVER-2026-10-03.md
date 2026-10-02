# Brainy Leaderboard V2 cutover

**2026-10-03:** The authenticated user supplied a five-row permissions verification with expected V2 EXECUTE rights and no TRUNCATE on the four user tables. An independent read-only database query confirmed the same values in Brainy's connected Supabase project.

## Already completed
- V2 is installed and executable for authenticated roles but not anon.
- All four account-owned public tables have no TRUNCATE grants for anon and authenticated.
- Frontend V2-only rollout: this commit removes `get_leaderboard_weekly` client fallback. On errors the frontend now shows a retry instead of requesting raw cross-account UUIDs.

## Verify deployment BEFORE revoking V1
1. Merge and publish V2-only frontend; verify deployed production client bundle has no call to legacy `get_leaderboard_weekly` and recent versions work on real Android and web.
2. With a real signed-in account, open leaderboard: confirm a 200 response for `/rest/v1/rpc/get_leaderboard_weekly_v2` (or equivalent) and only `place,sessions_count,active_days,is_me` fields. No user IDs in response payload.
3. Run a session, confirm sync/backfill and weekly rank, and check sign-out/in does not leak another user's data.
4. Assess older installed clients (browser caches, PWA, APK). Because no reliable runtime usage telemetry was established, **do not revoke the legacy RPC yet**.

## AFTER old client access is no longer required
Run in Brainy's production Supabase SQL editor:

```sql
BEGIN;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_weekly() FROM authenticated, anon, PUBLIC;
COMMIT;

SELECT has_function_privilege('anon','public.get_leaderboard_weekly()','EXECUTE') AS anon_legacy,
       has_function_privilege('authenticated','public.get_leaderboard_weekly()','EXECUTE') AS auth_legacy,
       has_function_privilege('authenticated','public.get_leaderboard_weekly_v2()','EXECUTE') AS auth_v2;
```

Expected values after cutover: `false, false, true`. The SQL revokes access but does not DROP the function; revert with `GRANT EXECUTE ON FUNCTION public.get_leaderboard_weekly() TO authenticated;` only if an urgent compatibility rollback is authorized.

This code change alone does **not** prove production has been republished or that older browser and APK versions no longer call the original RPC.
