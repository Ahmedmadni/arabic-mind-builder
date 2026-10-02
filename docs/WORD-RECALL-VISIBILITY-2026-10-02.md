# Word Recall foreground memorization fairness (2026-10-02)

- Word Recall formerly continued its 20-second countdown in a hidden tab. Users could miss the word list entirely and be taken to answer input without seeing it.
- Added an optional `pauseWhenHidden` feature to the existing deadline hook. It stores the **exact remaining milliseconds**, stops scheduled ticks and requires explicit `resumeTimer()`. The general deadline behavior remains unchanged for all speed-scored exercises, preventing background abuse.
- Word Recall uses this option: when hidden, display a paused panel; after returning, the same list stays intact and the remaining time continues. Submissions protected against accidental multiple completions.
- CI tests check hidden-tab behavior, the preserved generic deadline semantics and millisecond-accurate resume time.
- Physical Android lifecycle testing remains outstanding.
