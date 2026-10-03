# Android mobile game lifecycle: Card Match and Spatial Span (2026-10-03)

## Fixed
- Spatial Span now handles WebView `pagehide` (in addition to `visibilitychange`), ignores hidden input and hidden starts/resumes, and preserves an already-generated longer next sequence during transition. Previously pagehide in the 650ms transition caused the completed smaller sequence to replay instead of advancing.
- Card Match now pauses on `pagehide` / hidden visibility, hides unmatched cards immediately, cancels timers and pending pair resolution, and preserves matched pairs and already-counted moves. Resume explicitly continues; hiding the page never rewards a forgotten pair.
- Card Match final-pair completion now survives pause during its 500ms completion animation. It is recorded exactly once on resume, and reset/stale timers cannot submit a second score.
- Regression tests added for hidden taps, interrupted transitions, pair concealment and interrupted completion.

## Remaining release gates
Device-level Android backgrounding, OAuth redirects, production badge settings, hosted SSR coupling, signed release keystore and old leaderboard RPC retirement remain separately unverified.
