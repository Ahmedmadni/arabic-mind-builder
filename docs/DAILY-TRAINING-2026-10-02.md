# Daily personalized practice plan — 2026-10-02

## What changed
- A new three-exercise plan on the home screen offers quick access and live completion state.
- The daily challenge always occupies the first slot. Remaining slots prefer different task groups (memory, attention, flexibility), with a deterministic day-specific tie-break.
- Recommendations prioritize never-tried games and exercises not visited recently. If six prior scores are available for an exercise, the direction (higher/lower) is used strictly within that game; scores with incompatible units are never combined into an IQ/skill rating.
- Today's submissions do not reorder today's plan. One valid completed session per item is sufficient; partial rounds without recorded results do not count. Local calendar time establishes the boundary.
- Account-scoped existing history is the source of truth; no database schema migrations, extra permissions, new tracking, or additional third-party libraries are introduced.
- UI shows 0–3 step progress and completion statuses with full RTL, keyboard-accessible links and mobile-friendly layout.

## Limitations
- Offline/cloud history arriving from another device with older timestamps may change recommendations. An explicit persistent saved plan would be needed for cross-device immutability.
- Today's plan depends on the user's local day/timezone, matching current daily-challenge semantics.
- Recommendations are heuristics for engagement, not a clinical assessment or proof of broad cognitive improvement.
- Verify mobile devices, cross-account auth/RLS, PWA updates and Android separately.

## Automated verification
`npm ci`, `npm run typecheck`, `npm test`, `npm run build` are verified via GitHub Actions on the pull request.
