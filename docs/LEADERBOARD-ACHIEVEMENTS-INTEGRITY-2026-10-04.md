# Leaderboard display and achievement integrity — 2026-10-04

- The weekly leaderboard had a literal backtick / template expression in JSX text, so it could display the expression instead of the number. It now formats the active day count in Arabic with singular, dual and plural forms, and rejects impossible weekly values.
- Explorer and session achievements now count valid completed sessions of recognized games. Empty arrays left by restored/corrupted local history do not represent completed exercises.
- The focused-day achievement now checks the precise local calendar-day interval (including a daylight-saving transition) and excludes future sessions.
- Five regression tests cover rendered leaderboard output and achievement qualification. No Supabase changes or production data migrations.
