# Leaderboard privacy rollout (2026-10-02)

Source: supabase/migrations/20261002164000_leaderboard_privacy_v2.sql

- Existing V1 server API gives every authenticated user access to other users' raw UUIDs and exact last-session times. Masking UI text alone does NOT fix this leak.
- New v2 is a public SECURITY INVOKER wrapper with an internal SECURITY DEFINER worker in an unexposed schema, pinned search_path, revokes PUBLIC/anon access, and checks auth.uid. No UUID, time or incomparable total game score is sent to client. Rankings cap sessions at 3 per UTC day, sort by active days followed by count, and are for entertainment only. Counts and days are derived from user-inserted sessions and are NOT cheat-resistant.
- Compatibility: UI tries V2 first; for missing endpoint only, it falls back to V1, discards UUIDs in the parser, shows an explicit compatibility disclaimer. **During fallback, network response still carries UUIDs.**
- Apply migration to correct Brainy backend and verify two independent signed-in users and unauthenticated permission rejection. Then monitor use and *after old clients update* revoke V1 EXECUTE from authenticated, delete fallback code and test for no raw account UUIDs in the network. Keep V1 during staged rollout to avoid breaking deployed clients.
- No production SQL executed. Accessible Supabase connector projects appeared inactive and could not be linked to this application conclusively.
- Never treat the leaderboard as a verified skill or medical metric.

Testing: TypeScript, Vitest and production build via Github Actions; live DB security verification remains a blocking followup.
