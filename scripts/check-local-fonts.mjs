import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const weights = ["Regular", "Medium", "SemiBold", "Bold"];
const android = process.argv.includes("--android");

function load(path) {
  return readFileSync(resolve(root, path));
}

function digest(data) {
  return createHash("sha256").update(data).digest("hex");
}

for (const weight of weights) {
  const name = `IBMPlexSansArabic-${weight}.woff2`;
  const web = load(`public/fonts/${name}`);
  const fallback = load(`www/fonts/${name}`);
  if (web.length < 10000 || web.subarray(0, 4).toString("ascii") !== "wOF2") {
    throw new Error(`Invalid IBM Plex WOFF2 web asset: ${name}`);
  }
  if (digest(web) !== digest(fallback)) {
    throw new Error(`Android fallback font differs from the website font: ${name}`);
  }
  if (android) {
    const packed = load(`android/app/src/main/assets/public/fonts/${name}`);
    if (digest(packed) !== digest(web)) {
      throw new Error(`Capacitor did not bundle the expected IBM Plex font: ${name}`);
    }
  }
}

const license = load("public/fonts/OFL.txt");
if (!license.toString("utf8").includes("SIL OPEN FONT LICENSE")) {
  throw new Error("The IBM Plex license file is absent or invalid");
}
if (digest(license) !== digest(load("www/fonts/OFL.txt"))) {
  throw new Error("The Android and web font licenses differ");
}

const css = load("src/styles.css").toString("utf8");
const rootPage = load("src/routes/__root.tsx").toString("utf8");
for (const weight of weights) {
  if (!css.includes(`/fonts/IBMPlexSansArabic-${weight}.woff2`)) {
    throw new Error(`The IBM Plex weight ${weight} is not declared in CSS`);
  }
}
if (rootPage.includes("fonts.googleapis.com") || rootPage.includes("fonts.gstatic.com")) {
  throw new Error("The app still loads an external Google Fonts stylesheet");
}
for (const page of ["index.html", "offline.html"]) {
  const html = load(`www/${page}`).toString("utf8");
  if (!html.includes('font-family:"IBM Plex Sans Arabic"')) {
    throw new Error(`The Android ${page} page does not use its local IBM Plex font`);
  }
}
console.log(`IBM Plex Sans Arabic: 4 self-hosted weights and license verified${android ? " inside Capacitor Android assets" : ""}.`);
