-- Restrict SQL-only privileges for client database roles.
-- RLS policies do not protect TRUNCATE; clients must not have this privilege.
-- Does not remove regular authenticated SELECT/INSERT/UPDATE/DELETE required
-- for per-account synchronization; no rows or data are changed.
BEGIN;
REVOKE TRUNCATE, TRIGGER, REFERENCES
  ON TABLE public.sessions, public.best_scores, public.achievements, public.user_stats
  FROM anon, authenticated;
COMMIT;

-- After applying, verify with:
-- SELECT c.relname, has_table_privilege('anon',c.oid,'TRUNCATE') AS anon_truncate,
--        has_table_privilege('authenticated',c.oid,'TRUNCATE') AS authenticated_truncate
-- FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
-- WHERE n.nspname='public' AND c.relname IN
--   ('sessions','best_scores','achievements','user_stats');
