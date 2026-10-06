-- Difficulty-scoped score storage (staged, backward-compatible).
-- DO NOT apply automatically. Old clients remain compatible:
-- - sessions.score_scope defaults to 'legacy' when omitted.
-- - public.best_scores is left untouched for legacy clients.
-- New clients use public.best_scores_by_difficulty for comparable bests.

BEGIN;

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS score_scope text NOT NULL DEFAULT 'legacy';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.sessions'::regclass
      AND conname = 'sessions_score_scope_check'
  ) THEN
    ALTER TABLE public.sessions
      ADD CONSTRAINT sessions_score_scope_check
      CHECK (score_scope IN ('legacy','fixed','easy','medium','hard'));
  END IF;
END
$$;

-- Historical sessions for fixed-rule exercises remain fully comparable.
UPDATE public.sessions
SET score_scope = 'fixed'
WHERE score_scope = 'legacy'
  AND exercise_id IN (
  'card-match',
  'stroop',
  'reaction-time',
  'word-recall',
  'schulte',
  'odd-one-out',
  'go-no-go',
  'mental-rotation',
  'anagram',
  'trail-switch'
);

CREATE INDEX IF NOT EXISTS sessions_user_exercise_scope_created_idx
  ON public.sessions (user_id, exercise_id, score_scope, created_at DESC);

CREATE TABLE IF NOT EXISTS public.best_scores_by_difficulty (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  score_scope text NOT NULL,
  score numeric NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT best_scores_by_difficulty_pkey
    PRIMARY KEY (user_id, exercise_id, score_scope),
  CONSTRAINT best_scores_by_difficulty_scope_check
    CHECK (score_scope IN ('legacy','fixed','easy','medium','hard'))
);

ALTER TABLE public.best_scores_by_difficulty ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS best_scores_by_difficulty_own
  ON public.best_scores_by_difficulty;

CREATE POLICY best_scores_by_difficulty_own
  ON public.best_scores_by_difficulty
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON TABLE public.best_scores_by_difficulty FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.best_scores_by_difficulty
  TO authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES
  ON TABLE public.best_scores_by_difficulty
  FROM authenticated;

-- Preserve existing bests without guessing which historical difficulty made them.
INSERT INTO public.best_scores_by_difficulty
  (user_id, exercise_id, score_scope, score, updated_at)
SELECT
  user_id,
  exercise_id,
  CASE
    WHEN exercise_id IN (
  'card-match',
  'stroop',
  'reaction-time',
  'word-recall',
  'schulte',
  'odd-one-out',
  'go-no-go',
  'mental-rotation',
  'anagram',
  'trail-switch'
) THEN 'fixed'
    ELSE 'legacy'
  END,
  score,
  updated_at
FROM public.best_scores
ON CONFLICT (user_id, exercise_id, score_scope) DO NOTHING;

COMMIT;

-- Verification only:
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema='public'
--   AND table_name IN ('sessions','best_scores_by_difficulty')
-- ORDER BY table_name, ordinal_position;
--
-- SELECT tablename, policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname='public'
--   AND tablename='best_scores_by_difficulty';
