# Brainy — Android APK build and delivery

## Build status and important limitations
The Android Capacitor 8 project is already present in `android/`. GitHub Actions workflow `Build Android APK` compiles and uploads **an installable debug-signed APK** with a SHA-256 checksum after Android source changes. The artifact persists for 30 days.

**Online-only test shell:** This web application uses server-rendered TanStack Start. The current Capacitor config loads `https://brainy-arabic-boost.lovable.app` at runtime. APKs depend on that host and internet connectivity; `www/index.html` and `www/offline.html` are packaged placeholder/error pages, **not a full offline version of the games**. Capacitor documents that `server.url` is for development/live reload, not a production app distribution solution. A production storefront release needs a safe local-bundle architecture or a separately audited web-based packaging strategy.

## Get the debug APK
1. Open GitHub → **Actions** → **Build Android APK**.
2. Select a successful run (prefer `main`) and download the `brainy-android-debug-...` **Artifact**.
3. Unzip the artifact and verify `SHA256SUMS.txt` against `Brainy-Android-debug.apk`.
4. On an Android phone (API 24+), sideload APK allowing installations from the chosen source; enable internet.
5. Check auth/login, all games, background/foreground behavior, back button, errors and app links on actual hardware.

A debug-signed APK is for testing, not Play Store distribution.

## Optional signing of release APK
Create a stable release keystore locally and store it safely off GitHub, then set these repository **Actions secrets**:
- `BRAINY_ANDROID_KEYSTORE_BASE64`: base64 of the keystore bytes as one line
- `BRAINY_ANDROID_KEYSTORE_PASSWORD`
- `BRAINY_ANDROID_KEY_ALIAS`
- `BRAINY_ANDROID_KEY_PASSWORD`

Run **Actions → Build Android APK → Run workflow**, select `release`. If secrets are not present, the workflow fails explicitly without producing an unsigned file. Back up signing key: an update APK must retain the same signing identity. Play Store prefers a signed **AAB**, app signing setup, and compliance verification; signed APK alone does not establish store readiness.

## Local build
Use Node 22+ (CI uses 24), Java 21, and Android SDK API 36:

```bash
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

Result: `android/app/build/outputs/apk/debug/app-debug.apk`. Do not commit keystores or APK binaries to Git.
