# Reaction Time atomic-round safeguards (2026-10-02)

## Previously
The handler inspected only React render state. Two input events before the next render could score the same green signal more than once, skip rounds, or treat the second tap as an early reaction. Navigation/background transitions could also schedule a stale green cue.

## Changed
- Immediate phaseRef/roundRef/timesRef ensure each tap is processed against the latest phase in the *same* event batch.
- A 400ms disabled, visible transition separates successive trials. Its time does **not** count toward reaction latency.
- A premature tap requires a deliberate acknowledgement at least 250ms later, avoiding accidental double-tap penalties. Early penalty remains 800ms.
- Hide/pagehide cancels pending green/transition cues and pauses the current trial; returning starts a fresh random wait without altering completed samples.
- The 5-sample average is saved exactly once; unmount cancels timers.
- Five tests cover duplicate taps, premature-confirmation gating, five-sample average, hidden inter-round pause and cleanup.

Test on hardware Android for touch responsiveness, pagehide behaviors and visual clarity.
