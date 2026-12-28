# Brainy — Android APK build and delivery

## Build status and important limitations
The Android CI workflow also runs automatically when `src/**`, `public/**` and the visual branding validator change, ensuring that application fixes are followed by a new, auditable debug APK even though the current SSR-based Android shell still loads its site remotely. The Android Capacitor 8 project is already present in `android/`. GitHub Actions workflow `Build Android APK` compiles and uploads **an installable debug-signed APK**, package/signature validation, build metadata and SHA-256 checksums after Android source changes. The artifact persists for 30 days. It also builds a signed **APK and AAB together** when a manually dispatched release has a securely configured signing key.

CI increments `versionCode` and `versionName` as `1.0.<workflow run number>`; release keys must stay consistent for app upgrades. **Debug APKs built on separate ephemeral runners normally have different debug signing keys**, so installing one debug artifact over another may fail; uninstall the old debug build (this removes local app data) or use a stable signing identity for release testing.

**Online-only test shell:** This web application uses server-rendered TanStack Start. The current Capacitor config loads `https://brainy-arabic-boost.lovable.app` at runtime. APKs depend on that host and internet connectivity; `www/index.html` and `www/offline.html` are packaged placeholder/error pages, **not a full offline version of the games**. Capacitor documents that `server.url` is for development/live reload, not a production app distribution solution. A production storefront release needs a safe local-bundle architecture or a separately audited web-based packaging strategy.

## Get the debug APK
1. Open GitHub → **Actions** → **Build Android APK**.
2. Select a successful run (prefer `main`) and download the `brainy-android-debug-...` **Artifact**.
3. Unzip the artifact; inspect `BUILD-INFO.txt` and verify `SHA256SUMS.txt` against `Brainy-Android-debug.apk`. The CI build also runs Android's `apksigner verify` and `aapt dump badging` to enforce the app ID, min/target SDK, and exact version metadata.
4. On an Android phone (API 24+), sideload APK allowing installations from the chosen source; enable internet.
5. Check auth/login, all games, background/foreground behavior, back button, errors and app links on actual hardware.

A debug-signed APK is for testing, not Play Store distribution.

## Optional signing of release APK
Create a stable release keystore locally and store it safely off GitHub, then set these repository **Actions secrets**:
- `BRAINY_ANDROID_KEYSTORE_BASE64`: base64 of the keystore bytes as one line
- `BRAINY_ANDROID_KEYSTORE_PASSWORD`
- `BRAINY_ANDROID_KEY_ALIAS`
- `BRAINY_ANDROID_KEY_PASSWORD`

Run **Actions → Build Android APK → Run workflow**, select `release`. If secrets are not present, the workflow fails explicitly without producing an unsigned file. The signed artifact includes `Brainy-Android-release.apk`, `Brainy-Android-release.aab`, `SHA256SUMS.txt` and `BUILD-INFO.txt`. GitHub verifies APK signing with `apksigner` and the AAB signature with `jarsigner`. Back up your signing key: an update APK must retain the same signing identity. App bundles are for uploading to Play Console and cannot be installed directly; configure Play App Signing and complete policy/compliance checks before store release.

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

## Release-validation checklist
- Verify APK package `com.ahmedelmadni.brainy`, `minSdk=24`, `targetSdk=36`, and signed certificate fingerprint match your intended release upload key.
- Ensure the new `versionCode` exceeds the previous release and the signing key is the same. Workflow run numbers are increasing as long as workflow history is preserved.
- In **Play App Signing**, sign AAB with the registered upload key; never upload or check in a keystore.
- Manually test login (including email/OAuth), routing, Internet loss/recovery, swipe/back navigation and backgrounding on physical Android devices. The current hosted-SSR shell is not an offline production architecture.
- If you change the workflow name or reset workflow history, check that release version codes do not go backward.

## Offline recovery
Capacitor’s local error page now links to the **actual packaged HTTPS server origin** (generated in the native assets after `cap copy` / `cap sync`), not a reload of the local error page. Both debug workflows verify the destination in the APK. Device QA: while offline, launch the app, wait for the Arabic connection error, restore Internet, press Retry and confirm the hosted app reopens without clearing data. This is recovery, not full offline gameplay.
