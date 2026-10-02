# Low-cost motion and mobile scroll — 2026-10-02

- Replaced infinite 60 fps requestAnimationFrame loop and window-global pointer listener with element-local, event-triggered 3D tilt that stops automatically at rest.
- Requests for 3D tilt run only with a fine pointer, an onscreen visible element and no reduced-motion preference.
- CSS glow/ring animations pause when offscreen, tab hidden or reduced motion preferred. Interactive artwork remains visible as a static image.
- touch-action:pan-y permits vertical phone scrolling over the hero; decorative ResultCard brain uses touch-action:auto with pointer handlers disabled.
- Added automated tests for idle RAF budget, touch behavior, and visibility pause. Production performance requires physical device profiling to confirm CPU/battery improvements.
