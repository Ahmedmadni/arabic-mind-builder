# Difficulty-scoped scores — staged cutover (2026-10-06)

## Why this change exists

A single personal-best value per exercise is not comparable when the exercise rules change by difficulty. For example, Planning Tower uses 3 disks on easy and 5 disks on hard; the mathematical minimum is 7 moves vs 31 moves. A global lower-is-better best would make the easy score permanently dominate the hard score.

The new model separates comparable scores without deleting or rewriting legacy history.

## Score scopes

- `fixed`: the exercise rules are independent of the global difficulty setting.
- `easy`, `medium`, `hard`: difficulty-sensitive or adaptive exercises.
- `legacy`: historical rows where the original difficulty cannot be reconstructed.

Historical rows for fixed-rule games are safely promoted to `fixed`. Historical rows for difficulty-sensitive games remain `legacy`.

## Backward compatibility

The existing `public.best_scores` table is intentionally retained unchanged. Old deployed clients can continue using their existing `user_id + exercise_id` upserts.

The migration only:
1. adds `sessions.score_scope` with a default of `legacy`;
2. creates `public.best_scores_by_difficulty`;
3. copies legacy bests into either `fixed` or `legacy`;
4. adds RLS and restricted grants matching the existing account tables.

New clients write both:
- scoped comparable bests to `best_scores_by_difficulty`;
- the old aggregate best to `best_scores` only for old-client compatibility.

The new UI never presents the old aggregate as the current difficulty's personal best.

## Required deployment order

**Do not deploy the new client before the database migration exists.**

1. Keep the current production client live.
2. Manually run `supabase/migrations/20261006073000_difficulty_scoped_scores.sql` on the actual Brainy production database.
3. Run the verification queries below.
4. Only after application CI/typecheck/tests/build pass, deploy the new client.
5. Complete one fixed-rule exercise and one difficulty-sensitive exercise.
6. Verify the new session rows and scoped best rows.
7. Keep `public.best_scores` during the old-client compatibility window.

## Verification SQL

```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'sessions'
  AND column_name = 'score_scope';

SELECT
  conname,
  pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'public.best_scores_by_difficulty'::regclass
ORDER BY conname;

SELECT tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'best_scores_by_difficulty';

SELECT
  c.relname AS table_name,
  has_table_privilege('anon', c.oid, 'SELECT') AS anon_select,
  has_table_privilege('anon', c.oid, 'INSERT') AS anon_insert,
  has_table_privilege('authenticated', c.oid, 'SELECT') AS authenticated_select,
  has_table_privilege('authenticated', c.oid, 'INSERT') AS authenticated_insert,
  has_table_privilege('authenticated', c.oid, 'UPDATE') AS authenticated_update,
  has_table_privilege('authenticated', c.oid, 'DELETE') AS authenticated_delete,
  has_table_privilege('authenticated', c.oid, 'TRUNCATE') AS authenticated_truncate
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'best_scores_by_difficulty';

SELECT score_scope, COUNT(*) AS sessions
FROM public.sessions
GROUP BY score_scope
ORDER BY score_scope;

SELECT score_scope, COUNT(*) AS best_rows
FROM public.best_scores_by_difficulty
GROUP BY score_scope
ORDER BY score_scope;
```

Expected security posture:
- anon SELECT/INSERT: false
- authenticated SELECT/INSERT/UPDATE/DELETE: true
- authenticated TRUNCATE: false
- one authenticated-only ALL policy scoped by `auth.uid() = user_id`

## Post-deploy smoke test

For a fixed game such as Reaction Time:
- changing the global difficulty must not create separate best pools;
- new sessions should use `score_scope='fixed'`.

For a difficulty-sensitive game such as Planning Tower:
- easy and hard bests must remain independent;
- easy session rows should use `easy`;
- hard session rows should use `hard`;
- the progress chart must only compare the currently selected scope.

## Rollback

The migration is additive and old clients ignore the new column/table. If the new client must be rolled back, deploy the previous client and leave the schema additions in place. Do not drop the new table or column during an incident; they do not prevent the old client from working.

No legacy table or column should be removed until old-client usage has been ruled out.
