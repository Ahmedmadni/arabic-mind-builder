import { readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";

const marker = "__BRAINY_ANDROID_RETRY_ORIGIN__";
const paths = { config: "capacitor.config.json", html: "public/offline.html" };

function getOrigin(configText) {
  const url = new URL(JSON.parse(configText).server?.url);
  if (
    url.protocol !== "https:" || !url.hostname || url.username || url.password ||
    url.port || url.pathname !== "/" || url.search || url.hash
  ) {
    throw Error("Android retry requires a clean configured HTTPS origin.");
  }
  return url.origin;
}
function check(configText, htmlText) {
  const origin = getOrigin(configText);
  if (htmlText.includes(marker) || htmlText.includes("location.reload") ||
      !htmlText.includes(`class="retry" href="${origin}/"`)) {
    throw Error("Android offline retry does not reconnect to the packaged app origin.");
  }
  console.log("Android offline retry matches packaged HTTPS app origin.");
}
function fileText(assetRoot, path) {
  return readFileSync(join(assetRoot, path), "utf8");
}

// Capacitor's copy runs before Gradle; update only copied, ignored Android assets,
// never the source template and never the remote website.
const mode = process.argv[2];
if (mode === "--apk") {
  const apkPath = process.argv[3];
  const extract = (path) => execFileSync("unzip", ["-p", apkPath, `assets/${path}`], { encoding: "utf8" });
  check(extract(paths.config), extract(paths.html));
} else if (!process.env.CAPACITOR_PLATFORM_NAME || process.env.CAPACITOR_PLATFORM_NAME === "android") {
  const assetRoot = resolve(process.argv[3] || "android/app/src/main/assets");
  const configText = fileText(assetRoot, paths.config);
  if (mode === "--verify") {
    check(configText, fileText(assetRoot, paths.html));
  } else {
    const template = fileText(assetRoot, paths.html);
    if (template.split(marker).length !== 2) {
      throw Error("Expected one Android retry placeholder after Capacitor copy.");
    }
    const result = template.replace(marker, `${getOrigin(configText)}/`);
    check(configText, result);
    writeFileSync(join(assetRoot, paths.html), result, "utf8");
  }
}
