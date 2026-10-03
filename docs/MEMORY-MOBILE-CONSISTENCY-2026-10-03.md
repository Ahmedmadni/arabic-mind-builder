# Brainy memory-games regression: batched input and WebView pagehide

- `useDigitSpan` and `useSequence`: synchronous refs for accepted input progress and completed score. Rapid touch/keypad events in a single React batch can no longer repeatedly read index 0, lose digits, or downgrade completed scores.
- Input handlers refuse taps while the app is hidden. Starts are also blocked while `document.hidden` is true.
- Memory games pause/replay on `pagehide` even when Android WebView has not updated `document.hidden`.
- `useDeadlineTimer` (opt-in `pauseWhenHidden`) pauses on `pagehide`; ordinary wall-clock timed games retain strict deadlines.
- Word Recall shows the paused UI and preserves remaining memorization time under `pagehide`.

See six new tests in `tests/memory-batched-input-pagehide.test.tsx`. Live-device validation remains a separate release gate.
