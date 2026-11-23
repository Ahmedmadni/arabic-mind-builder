import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (path) => readFileSync(resolve(path), "utf8");
const manifest = read("android/app/src/main/AndroidManifest.xml");
const activity = read("android/app/src/main/java/com/ahmedelmadni/brainy/MainActivity.java");
const playPage = read("src/screens/PlayPage.tsx");
const styles = read("src/styles.css");
const fallback = read("www/splash.css");

if (!manifest.includes('android:screenOrientation="unspecified"') ||
    !manifest.includes('android:resizeableActivity="true"') ||
    manifest.includes('android:screenOrientation="portrait"')) {
  throw new Error("AndroidManifest blocks landscape or tablet window resizing");
}
for (const token of [
  "smallestScreenWidthDp",
  "TABLET_MIN_WIDTH_DP = 600",
  "ActivityInfo.SCREEN_ORIENTATION_USER",
  "ActivityInfo.SCREEN_ORIENTATION_PORTRAIT",
  "super.onCreate(savedInstanceState)",
]) {
  if (!activity.includes(token)) throw new Error(`Missing adaptive Android orientation policy: ${token}`);
}
if (!playPage.includes('className="brainy-game-viewport"')) {
  throw new Error("Game screens are not wrapped in a tablet-responsive viewport");
}
if (!styles.includes("@media (min-width: 800px) and (orientation: landscape)") ||
    !styles.includes(".brainy-game-viewport main.page-x") ||
    !styles.includes(".brainy-splash__content")) {
  throw new Error("Hosted game or launch screen lacks tablet landscape CSS");
}
if (!fallback.includes("@media (min-width: 800px) and (orientation: landscape)") ||
    !fallback.includes(".emblem { grid-column: 1;")) {
  throw new Error("Native offline/startup fallback lacks tablet landscape layout");
}
console.log("Brainy Android: portrait phones; user-rotatable tablets >= 600dp; responsive landscape web, splash and fallback verified.");
