# Brainy mobile QA: Anagram and Trail Switch

Android lifecycle audit addressed two more game integrity issues:

- Anagram now keeps the latest score in a synchronous ref and checks a real wall-clock deadline before processing input. It ignores hidden page taps, locks duplicate answers, prevents stale feedback from modifying a finished/restarted round, and submits completion once.
- Trail Switch now pauses on Android WebView `pagehide` as well as `visibilitychange`. It refuses touches while hidden, updates elapsed time immediately on pause and blocks invisible starts/resumes.
- Android APK GitHub CI now listens to `src/**`, `public/**`, and the branding scanner, in addition to native files. Every relevant app-source change produces a new debug test artifact.

The APK is still network-dependent and not a complete offline build. Confirm production deployment URL, physical Android screen/background testing, signed release keys and third-party platform badge settings before final Play publication.
