# Timing resilience — 2026-10-02

This batch makes timed exercises fair when a browser tab or mobile WebView is backgrounded.

## Changes

- Added a shared wall-clock countdown hook that derives remaining time from an absolute deadline.
- Migrated Mental Math, Stroop, Odd One Out, Anagram, Mental Rotation, Go/No-Go, and Word Recall to the shared timer.
- Reaction Time now cancels a hidden round and lets the player restart that round without a penalty.
- Schulte pauses its stopwatch while hidden and resumes without counting background time.
- Tracked and cleared remaining feedback timers during restarts and unmounts.
- Replaced random comparator sorting in Anagram and Odd One Out with unbiased selection/shuffling.

## Verification

- TypeScript typecheck passes.
- 29 automated tests pass, including deadline recovery and hidden-app pause behavior.
- ESLint passes for every changed source and test file.
- A local production build requires the binary `src/assets/brain-muscle-teal.png`, which is present in the GitHub repository but absent from this reconstructed local checkout. GitHub CI remains the authoritative full-build check.
