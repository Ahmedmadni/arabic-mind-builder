# Go/No-Go fairness on hidden mobile tabs (2026-10-02)

## Root cause
A 1,100 ms interval previously kept generating green/red stimuli and scoring "correct rejection" for unanswered red stimuli even when a mobile device hid the app. A hidden 30-second round could accumulate unobserved no-go rewards or penalties.

## Changes
- When the active game is hidden, interrupt the current run, cancel the stimulus interval and deadline, and clear unseen prompts.
- Show a clear explicit option to restart a full 30-second run. Aborted/hidden runs **do not** save partial scores or personal records, and restarting wipes the old score, state and interval.
- Avoid stale React state by synchronizing live phase and score to refs. Only score one tap per stimulus even with rapid repeated clicks.
- Guard the final save so a session is recorded at most once.
- Distinguish "green press" and "red abstain" buttons for screen-reader labels.
- All other games/timers retain their existing scoring behavior.

## Automated checks
Four targeted tests exercise red stimuli while hidden, double-tapping, new-session reset and hidden expiry. CI runs TypeScript, tests and production build. Physical Android lifecycle testing remains necessary.
