# Daily training: result-to-next navigation

Date: 2026-10-02

After finishing a round that belongs to today's personalized three-game plan, the result screen now shows:
- Count of exercises completed today, based on recorded sessions in the existing account-scoped history.
- A direct keyboard-accessible link to the next uncompleted recommended exercise.
- A completion state and a link to the progress screen once all three steps are done.

It does not rewrite the existing score, history, best-result, session sync, or daily-challenge logic; no database changes.
Plan membership and completion refresh from the same planner used on the home screen, so they remain consistent when a user returns to the dashboard.
The daily plan is a non-clinical training suggestion.

Verify this flow on mobile and with real Supabase accounts before release.
