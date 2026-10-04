# Android app resume and offline sync status — 2026-10-04

The existing `ProgressSync` restored cloud progress on mount, online, and window focus but not reliably on Android WebView page restoration. It also displayed “جارٍ مزامنة” for pending sessions even if offline or not actively syncing.

Changes:
- React view tracks online/offline events and distinguishes **offline queued**, **queued idle**, **actively syncing**, and **error**.
- Trigger background sync when the visible application returns via `pageshow`, `visibilitychange`, `focus`, or `online`; skip network attempts while hidden/offline.
- Periodic 30-second retry runs only when visible and network appears available, with failures or pending entries. Existing `syncProgress` single-flight and account-scope guards remain authoritative.
- Remove all lifecycle listeners and timer on unmount; avoid leaking sync callbacks across authenticated account switches.
- When local storage throws, retain prominent storage failure text instead of promising offline results were safely persisted.
- Four regression tests verify lifecycle events, retry cadence, offline banner and storage-failure priority.

Caveat: `navigator.onLine` is a connectivity hint and does not prove that Supabase is reachable. The sync engine still handles transport failures and maintains queued sessions for retries. Device testing remains a separate release gate.
