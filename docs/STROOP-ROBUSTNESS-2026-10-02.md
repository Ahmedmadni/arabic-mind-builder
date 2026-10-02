# Stroop hardened choice generation and timing (Oct 2, 2026)

## Issues fixed
- Previous `nextRound` repeatedly drew a random ink color inside `while (ink===word || ink===previous)`. A deterministic or faulty RNG could make this loop never terminate.
- New pure `makeStroopRound` builds eligible ink IDs first and samples without retries. Excludes the written word's color and the immediately previous ink on every round. It remains valid under constant RNG values.
- Added synchronous response lock during 250ms feedback to reject rapid taps on one puzzle.
- The score ref is updated synchronously, so a last-moment answer cannot be omitted from recorded results by React's deferred batching.
- Attempts after the actual wall-clock deadline are rejected even before throttled timer callbacks are delivered; result is saved once.
- Time-scored task remains time-limited, not pauseable via hiding it.

## Checks
Four focused tests run in CI alongside the full suite (typecheck, unit tests and build). Test device timing manually on Android/iOS later.
