# Brainy persisted preferences and statistics hardening

After protecting local history/queue shape, this follow-up validates the five remaining persisted account stores at their Zustand hydration boundary.

- Difficulty must be `easy|medium|hard`; invalid values default to `medium` so mental-math tiers and memory difficulty calculations cannot crash.
- Best scores only restore recognized exercises with finite numeric values. Zero and negative values remain legal for score-based games.
- Achievements restore only known achievement IDs and numeric unlock times. Integer `totalNewBests` is nonnegative; obsolete achievement toasts do not replay after login.
- Activity and daily streaks require real calendar dates (including correct leap-day validation); invalid dates reset the current streak only, retaining independently valid all-time totals.
- Reminders restore only real booleans.
- Only trusted store actions are merged; serialized methods cannot override them. All settings are still isolated to the authenticated account.

Regression coverage: `tests/progress-preferences-recovery.test.ts`. This change does not alter production Supabase data or app's sign-in flow.
