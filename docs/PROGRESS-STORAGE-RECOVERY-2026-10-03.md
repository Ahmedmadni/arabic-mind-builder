# Brainy progress storage recovery — 2026-10-03

## Issue
Previous localStorage adapter checked that account-scoped persisted JSON parsed, but never checked the types inside `state.pending` and `state.history`. Syntax-valid corruption (e.g. `pending: null`, wrong score or timestamp types, unknown exercise IDs) could break the progress sync UI or its upload loop.

## Implementation
- The Zustand persist `merge` hook now restores only recognized sessions and valid history entries; actions always come from the current store, never the serialized payload.
- Restore known exercise IDs, finite numeric scores and safe integer timestamps within JavaScript Date's supported range. Pending IDs are nonempty strings of up to 128 characters. First occurrence of a pending ID wins (idempotent retry).
- Preserve pending queue order. Preserve legacy history rows without IDs and the original most-recent-50 record limit per game.
- Enqueue is idempotent on session ID, preventing accidental duplicate uploads in the same account.
- Account keys and the existing single-flight/sync mechanism remain unchanged.
- Nothing is deleted from the database; this is a read-time local recovery only. Corrupted entries are ignored to avoid crashes; the user might still need to recover un-synced scores from another device if local storage itself was damaged.

## Verification
`tests/progress-storage-recovery.test.ts` tests restore/repair, duplicate suppression, history bounds, and A→B account isolation. GitHub Quality and Android workflows required before merge.
