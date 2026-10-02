# N-Back foreground-only stimulus visibility (2026-10-02)

## Issue
A 2.2-second timeout continued advancing 20 letter stimuli when Brainy went to the background. During a hidden tab, users would miss prompts and incur penalties without seeing them.

## Fix
- On `visibilitychange` when hidden, or `pagehide`, pause the current trial and cancel its scheduled advance. No unseen prompt is scored or missed while hidden.
- When user foregrounds the app, an explicit button re-shows **the same current letter** for a new full 2.2-second interval, without resetting score or the 20-trial index.
- Preserve whether that current letter has already been answered, preventing a second reward from pause/resume.
- Use current-phase refs at timer boundary so callbacks from inactive phases cannot advance the state. Use one-time completion ref and cleanup timers on finish and unmount.
- Four automated tests cover pause across many simulated seconds, already-answered trials, full 20-trial continuation, and unmount cleanup.
- Device test still needed on actual Android webview and screen-lock lifecycle.
