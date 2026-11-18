import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const load = (path) => readFileSync(path, "utf8");
const required = [
  "src/components/BrainySplashScreen.tsx",
  "www/index.html",
  "www/offline.html",
  "www/splash.css",
  "www/icon-192.png",
  "android/app/src/main/res/values/styles.xml",
];
for (const path of required) if (!existsSync(path)) throw Error(`Missing startup asset: ${path}`);
const splash = load("src/components/BrainySplashScreen.tsx");
if (!splash.includes("StartupSplashGate") || !splash.includes("aria-valuetext") || !splash.includes("icon-192.png")) {
  throw Error("Startup gate or accessible indeterminate loader missing");
}
const root = load("src/routes/__root.tsx");
if (!root.includes("<StartupSplashGate ready={error || ready}>")) throw Error("Splash not connected to real auth readiness");
if (!load("src/styles.css").includes("brainy-splash--leaving")) throw Error("Startup fade-out missing");
for (const page of ["index.html", "offline.html"]) {
  const html = load(`www/${page}`);
  if (!html.includes("/splash.css") || !html.includes("/icon-192.png") || !html.includes('font-family:"IBM Plex Sans Arabic"'))
    throw Error(`Incomplete local Android screen ${page}`);
}
if (!load("www/offline.html").includes("إعادة المحاولة")) throw Error("Offline retry is missing");
const native = load("android/app/src/main/res/values/styles.xml");
if (!native.includes("@color/brainySplashBackground") || !native.includes("windowSplashScreenAnimatedIcon") || native.includes("@drawable/splash"))
  throw Error("Android still uses the old splash asset");
const cryptoHash = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
if (cryptoHash("public/icon-192.png") !== cryptoHash("www/icon-192.png")) throw Error("Android logo differs from web logo");
if (process.argv.includes("--android")) {
  for (const path of ["icon-192.png", "splash.css"]) {
    if (!existsSync(`android/app/src/main/assets/public/${path}`)) throw Error(`Native package missing ${path}`);
  }
}
console.log("Premium startup splash: web, local Android assets, and native launch theme verified.");
