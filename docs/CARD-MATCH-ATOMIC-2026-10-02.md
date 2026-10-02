# Card Match atomic-turn hardening — 2026-10-02

## Observed race
The previous flipCard handler relied on React state snapshots (cards/flippedIds/isResolving). Multiple clicks within the same event batch could all read the same stale state. A pair could be lost, extra cards revealed, or moves miscounted. Final completion was scheduled from a matchedCount effect.

## Change
- Hold current deck, selected IDs, lock state, move count and matched count in synchronous refs. Update them before React renders.
- Resolve each pair exactly once and block further taps during its resolution.
- Guard timeout callbacks by a generation token; restart and unmount clear old work.
- Enqueue the result **once** from the final match; use final synchronous move count. Preserve existing best score and history system, result UI and timings.
- Deny input while document hidden (game itself is untimed, so no partial-attempt expiry).
- Tests exercise rapid clicks in one event batch, same-card taps, all eight pairs in StrictMode, restart races and unmount cleanup.

## Follow-up
Manual testing of touch latency and flip animation on Android remains required.
