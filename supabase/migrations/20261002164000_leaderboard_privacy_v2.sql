-- Anonymous capped leaderboard V2. Apply to the ACTUAL Brainy database.
-- Public functions are invokers; privileged scan is confined to unexposed schema.
CREATE SCHEMA IF NOT EXISTS brainy_private;
REVOKE ALL ON SCHEMA brainy_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA brainy_private TO authenticated;

CREATE OR REPLACE FUNCTION brainy_private.leaderboard_weekly_v2()
RETURNS TABLE(place INT, sessions_count INT, active_days INT, is_me BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
 WITH daily AS (
   SELECT s.user_id, (s.created_at AT TIME ZONE 'UTC')::date AS day,
          LEAST(COUNT(*)::INT, 3) AS counted
   FROM public.sessions s
   WHERE s.created_at >= now() - INTERVAL '7 days'
     AND s.created_at <= now()
   GROUP BY s.user_id, (s.created_at AT TIME ZONE 'UTC')::date
 ), totals AS (
   SELECT d.user_id, SUM(d.counted)::INT AS sessions_count, COUNT(*)::INT AS active_days
   FROM daily d GROUP BY d.user_id
 ), ranked AS (
   SELECT ROW_NUMBER() OVER (ORDER BY t.active_days DESC, t.sessions_count DESC, t.user_id)::INT AS place,
     t.user_id, t.sessions_count, t.active_days
   FROM totals t
 )
 SELECT r.place, r.sessions_count, r.active_days, (r.user_id = auth.uid()) AS is_me
 FROM ranked r WHERE auth.uid() IS NOT NULL ORDER BY r.place LIMIT 100;
$$;
REVOKE ALL ON FUNCTION brainy_private.leaderboard_weekly_v2() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION brainy_private.leaderboard_weekly_v2() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_leaderboard_weekly_v2()
RETURNS TABLE(place INT, sessions_count INT, active_days INT, is_me BOOLEAN)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM brainy_private.leaderboard_weekly_v2(); $$;
REVOKE ALL ON FUNCTION public.get_leaderboard_weekly_v2() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_weekly_v2() TO authenticated;

-- DO NOT revoke old get_leaderboard_weekly yet: older deployed clients still call it.
-- After v2 deployment is confirmed, revoke EXECUTE on old function for authenticated;
-- and remove compatibility fallback in src/lib/cloudSync.ts.
-- Fairness caveat: client-supplied sessions.created_at permits backdating; ranking is unverified.
