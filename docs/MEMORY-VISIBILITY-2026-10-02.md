# Visual memory fairness: app visibility (2026-10-02)

Memory of digits and colors previously progressed while the browser tab or mobile application was hidden. Viewers missed flashing cues, and the round could reach an input stage unfairly.

- Both visual-memory hooks now stop visual/transition timers and enter `paused` on `visibilitychange`.
- Explicitly resume only when foregrounded. Replay the **same sequence** from its beginning, discarding partial input but not counting any miss or score.
- A ref tracks the **current** series during inter-round delays so pausing then replaying never restores the previous series.
- A once-only completion guard stops accidental duplicate score recording.
- The UI displays a clear Arabic resume button and retains previous best scores.
- 5 focused regression tests cover hidden display/input, mid-transition, duplicate finish and unmount.
- CI tests cannot substitute for actual Android background/lifecycle testing.
