
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_weekly() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard_weekly() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_weekly() TO authenticated;
