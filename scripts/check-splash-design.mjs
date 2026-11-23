import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const load = (path) => readFileSync(path, "utf8");
const required = [
  "src/components/BrainySplashScreen.tsx",
  "www/index.html", "www/offline.html", "www/splash.css",
  "www/brainy-brand.svg", "public/brainy-brand.svg",
  "android/app/src/main/res/values/styles.xml",
  "android/app/src/main/res/drawable/brainy_neural_foreground.xml",
  "android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml",
  "android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml",
  "android/app/src/main/res/mipmap-anydpi-v24/ic_launcher.xml",
];
for (const path of required) if (!existsSync(path)) throw Error(`Missing startup asset: ${path}`);

const splash = load("src/components/BrainySplashScreen.tsx");
if (!splash.includes("StartupSplashGate") ||
    !splash.includes("aria-valuetext") ||
    !splash.includes('src="/brainy-brand.svg"')) {
  throw Error("Startup gate, SVG identity, or accessible indeterminate loader missing");
}
const root = load("src/routes/__root.tsx");
if (!root.includes("<StartupSplashGate ready={error || ready}>")) {
  throw Error("Splash is not tied to actual auth readiness");
}
const css = load("src/styles.css");
const fallbackCss = load("www/splash.css");
if (!css.includes("brainy-splash--leaving") ||
    !css.includes(".brainy-splash__logo{width:100%;height:100%;object-fit:contain") ||
    !fallbackCss.includes(".logo{display:block;width:100%;height:100%;object-fit:contain")) {
  throw Error("Startup transition or full-size uncropped brand mark is missing");
}
for (const page of ["index.html", "offline.html"]) {
  const html = load(`www/${page}`);
  if (!html.includes("/splash.css") ||
      !html.includes("/brainy-brand.svg") ||
      !html.includes('font-family:"IBM Plex Sans Arabic"')) {
    throw Error(`Incomplete local Android startup: ${page}`);
  }
}
if (!load("www/offline.html").includes("إعادة المحاولة")) throw Error("Offline retry is missing");

const native = load("android/app/src/main/res/values/styles.xml");
if (!native.includes("@color/brainySplashBackground") ||
    !native.includes('name="windowSplashScreenAnimatedIcon">@drawable/brainy_neural_foreground') ||
    native.includes("@drawable/splash") ||
    native.includes('name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher')) {
  throw Error("Native Android splash is still using the old square launcher image");
}
const launcher = load("android/app/src/main/res/drawable/brainy_neural_foreground.xml");
if (!launcher.includes('android:viewportWidth="108"') ||
    !launcher.includes('strokeColor="#53D3FFFF"')) {
  throw Error("The new neural icon VectorDrawable is missing or invalid");
}
for (const path of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
  const xml = load(`android/app/src/main/res/mipmap-anydpi-v26/${path}`);
  if (!xml.includes("@drawable/brainy_neural_foreground") || 
      !xml.includes("@color/brainySplashBackground") ||
      xml.includes("@mipmap/ic_launcher_foreground")) {
    throw Error(`Android adaptive launcher uses old foreground: ${path}`);
  }
}
const cryptoHash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
if (cryptoHash("public/brainy-brand.svg") !== cryptoHash("www/brainy-brand.svg")) {
  throw Error("Android embedded vector brand differs from web brand");
}
const logo = load("public/brainy-brand.svg");
if (!logo.includes('viewBox="0 0 512 512"') ||
    !logo.includes('id="left-brain"')) {
  throw Error("Approved neural network icon is missing");
}
const webManifest = JSON.parse(load("public/manifest.webmanifest"));
if (webManifest.orientation !== "any" ||
    !webManifest.icons.some((icon) => icon.src === "/brainy-brand.svg")) {
  throw Error("Web app brand or tablet orientation support is inconsistent");
}
if (process.argv.includes("--android")) {
  for (const path of ["brainy-brand.svg", "splash.css"]) {
    const packed = `android/app/src/main/assets/public/${path}`;
    if (!existsSync(packed)) throw Error(`Native Capacitor package missing ${path}`);
  }
  if (cryptoHash("public/brainy-brand.svg") !==
      cryptoHash("android/app/src/main/assets/public/brainy-brand.svg")) {
    throw Error("Native Capacitor splash mark differs from the website mark");
  }
}
console.log("Brainy premium neural logo: web, offline, adaptive launcher and native splash verified.");
