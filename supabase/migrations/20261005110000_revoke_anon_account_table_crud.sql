-- Defense-in-depth hardening for Brainy account-owned tables.
-- Anonymous clients have no RLS policies on these tables, so they do not need
-- direct table privileges at all. Authenticated CRUD remains unchanged.
-- No rows are modified.
BEGIN;

REVOKE SELECT, INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES
  ON TABLE public.sessions, public.best_scores, public.achievements, public.user_stats
  FROM anon;

COMMIT;

-- Verification:
-- SELECT c.relname,
--        has_table_privilege('anon', c.oid, 'SELECT') AS anon_select,
--        has_table_privilege('anon', c.oid, 'INSERT') AS anon_insert,
--        has_table_privilege('anon', c.oid, 'UPDATE') AS anon_update,
--        has_table_privilege('anon', c.oid, 'DELETE') AS anon_delete,
--        has_table_privilege('anon', c.oid, 'TRUNCATE') AS anon_truncate,
--        has_table_privilege('anon', c.oid, 'TRIGGER') AS anon_trigger,
--        has_table_privilege('anon', c.oid, 'REFERENCES') AS anon_references
-- FROM pg_class c
-- JOIN pg_namespace n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'public'
--   AND c.relname IN ('sessions','best_scores','achievements','user_stats')
-- ORDER BY c.relname;
