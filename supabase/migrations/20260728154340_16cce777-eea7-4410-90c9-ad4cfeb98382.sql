
-- SESSIONS
CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  score NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_created_idx ON public.sessions(user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sessions TO authenticated;
GRANT ALL ON public.sessions TO service_role;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sessions_own" ON public.sessions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- BEST SCORES
CREATE TABLE public.best_scores (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  score NUMERIC NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, exercise_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.best_scores TO authenticated;
GRANT ALL ON public.best_scores TO service_role;
ALTER TABLE public.best_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "best_scores_own" ON public.best_scores FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ACHIEVEMENTS
CREATE TABLE public.achievements (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.achievements TO authenticated;
GRANT ALL ON public.achievements TO service_role;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "achievements_own" ON public.achievements FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- USER STATS
CREATE TABLE public.user_stats (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  total_active_days INTEGER NOT NULL DEFAULT 0,
  last_active_date DATE,
  total_new_bests INTEGER NOT NULL DEFAULT 0,
  daily_streak INTEGER NOT NULL DEFAULT 0,
  daily_last_completed DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_stats TO authenticated;
GRANT ALL ON public.user_stats TO service_role;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_stats_own" ON public.user_stats FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- LEADERBOARD VIEW (weekly, anonymised by user_id)
CREATE OR REPLACE VIEW public.leaderboard_weekly
WITH (security_invoker = true) AS
SELECT
  user_id,
  COUNT(*)::INT AS sessions_count,
  COALESCE(SUM(score), 0) AS total_score,
  MAX(created_at) AS last_session_at
FROM public.sessions
WHERE created_at >= now() - interval '7 days'
GROUP BY user_id;

-- Allow all authenticated users to read the leaderboard.
-- security_invoker=true means underlying RLS applies, so we need a policy that lets a user see other users' aggregated rows.
-- Add a permissive read policy on sessions for leaderboard purposes via a separate policy scoped to aggregate use is impossible;
-- instead expose leaderboard via a SECURITY DEFINER function.
DROP VIEW public.leaderboard_weekly;

CREATE OR REPLACE FUNCTION public.get_leaderboard_weekly()
RETURNS TABLE(user_id UUID, sessions_count INT, total_score NUMERIC, last_session_at TIMESTAMPTZ)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.user_id, COUNT(*)::INT, COALESCE(SUM(s.score), 0), MAX(s.created_at)
  FROM public.sessions s
  WHERE s.created_at >= now() - interval '7 days'
  GROUP BY s.user_id
  ORDER BY COUNT(*) DESC, COALESCE(SUM(s.score), 0) DESC
  LIMIT 100;
$$;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_weekly() TO authenticated;
