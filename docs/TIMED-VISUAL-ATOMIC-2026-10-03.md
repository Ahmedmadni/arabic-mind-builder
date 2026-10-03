# Atomic timed puzzles — 2026-10-03

Fixed odd-one-out and mental-rotation score loss at the timer boundary and rapid duplicate mobile taps.

- Store the latest score in a synchronous ref, also mirrored to React UI state.
- Lock answers synchronously before React's next render, while visual feedback is showing.
- Treat wall-clock deadline as authoritative on input, even if the browser delayed the interval timer.
- Invalidate timers with a session generation token on retries/finishes/unmount.
- Ignore touches while document is hidden; a hidden page cannot receive points.
- Submit `recordCompletion` only once on finish, with the actual last score.

Regression suite: `tests/timed-visual-atomic.test.tsx` checks double taps, expiry, hidden taps and clean retry. A debug APK is not equivalent to testing on real phone.
