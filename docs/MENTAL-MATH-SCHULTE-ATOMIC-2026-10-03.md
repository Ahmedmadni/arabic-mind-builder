# Timed game audit: Mental Math + Schulte

- Mental Math uses refs for score and input, synchronous answer lock, authoritative wall-clock deadline and stale timeout invalidation so batched mobile taps cannot double score or lose digits.
- Schulte uses an atomic next-number ref and terminal phase guard. A double click on 25 cannot save the same round twice. pagehide interrupts the timer even if visibilitychange is missing.
- Unit regressions are in `tests/mental-math-schulte-atomic.test.tsx`; device/WebView and OAuth tests remain independent release gates.
