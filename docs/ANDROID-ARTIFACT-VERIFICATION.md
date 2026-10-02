# Android artifact verification (2026-10-02)

The Build Android APK workflow now:
1. Chooses a monotonically increasing per-workflow build number via GitHub run number (Gradle default 1 for local builds).
2. Builds a debug APK by default; when dispatching a signed release, builds both a signed APK and Android App Bundle.
3. Checks the APK cryptographic signature using official Android SDK `apksigner verify --verbose --print-certs`.
4. Extracts Android manifest metadata with `aapt dump badging` and refuses packages other than `com.ahmedelmadni.brainy`, min SDK 24, target SDK 36 or the expected version.
5. Validates release AAB signature with `jarsigner -verify`.
6. Exports `BUILD-INFO.txt` and checksums for downloadable artifacts.

Important: This is still a network-dependent webview because of `CapacitorConfig.server.url` and the TanStack Start SSR build. No claims of a complete offline application or Play acceptance. Real-device and upload-key testing require external resources.
