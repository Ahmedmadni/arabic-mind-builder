import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (path) => readFileSync(resolve(process.cwd(), path), "utf8");
const css = read("src/styles.css");
const packageJson = JSON.parse(read("package.json"));
const lock = JSON.parse(read("package-lock.json"));

if (packageJson.devDependencies["@lovable.dev/vite-tanstack-config"] !==
    lock.packages[""].devDependencies["@lovable.dev/vite-tanstack-config"]) {
  throw new Error("Lovable dependency is out of sync with package-lock; npm ci and Android will fail");
}

const palette = {
  "--color-paper": "#020719",
  "--color-paper-raised": "rgba(8, 27, 62, 0.62)",
  "--color-ink": "#eef7ff",
  "--color-ink-soft": "#9db4cf",
  "--color-teal-900": "#79f7ff",
  "--color-teal-800": "#33efff",
  "--color-teal-500": "#00d4d5",
  "--color-amber-500": "#9574ff",
  "--color-coral-500": "#ff6f56",
  "--background": "#020719",
  "--foreground": "#eef7ff",
  "--primary": "#33efff",
  "--primary-foreground": "#020719",
  "--secondary": "#a78bff",
  "--secondary-foreground": "#020719",
  "--card": "#081b3e",
  "--ring": "#79f7ff",
};
for (const [key, value] of Object.entries(palette)) {
  if (!css.includes(`${key}: ${value};`)) {
    throw new Error(`Neural design token drift: ${key} should be ${value}`);
  }
}
function luminance(hex) {
  const c = hex.replace("#", "").match(/../g)?.map((byte) => {
    const n = parseInt(byte, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  if (!c || c.length !== 3) throw new Error(`Invalid contrast-test hex: ${hex}`);
  return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
}
function contrast(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}
for (const [foreground, background, label] of [
  ["#eef7ff", "#020719", "body copy on navy"],
  ["#9db4cf", "#020719", "muted text on navy"],
  ["#33efff", "#020719", "primary cyan on navy"],
  ["#9574ff", "#020719", "violet accent on navy"],
  ["#020719", "#79f7ff", "CTA dark text on cyan"],
  ["#020719", "#9574ff", "CTA dark text on violet"],
]) {
  const ratio = contrast(foreground, background);
  if (ratio < 4.5) throw new Error(`Insufficient WCAG AA normal-text contrast for ${label}: ${ratio.toFixed(2)}`);
}

const sunsetPalette = /#(?:50dcc8|6bf0d6|f5b64a|0e5b52)|rgba\(80,220,200|rgba\(245,182,74|rgba\(15,58,50/i;
for (const path of [
  "src/components/AchievementToast.tsx",
  "src/components/DailyChallengeCard.tsx",
  "src/components/TrendChart.tsx",
  "src/components/brain/NeuralSkillMap.tsx",
  "src/components/brain/InteractiveBrain.tsx",
  "src/components/Header.tsx",
  "src/components/SiteFooter.tsx",
  "src/games/mentalRotation/MentalRotationGame.tsx",
  "src/games/goNoGo/GoNoGoGame.tsx",
]) {
  if (sunsetPalette.test(read(path))) {
    throw new Error(`Legacy green/gold visual color remains in ${path}`);
  }
}
const toast = read("src/components/AchievementToast.tsx");
if (toast.includes("from-teal-900/95 to-slate-900/95") ||
    !toast.includes("text-ink/75")) {
  throw new Error("Achievement popup must have consistent high-contrast dark glass surface");
}
const brain = read("src/components/brain/InteractiveBrain.tsx");
for (const marker of ['training: "#9574ff"', 'success: "#39f6b5"', 'error: "#ff6f56"']) {
  if (!brain.includes(marker)) throw new Error("Brain status colors must retain distinct meanings");
}
const manifest = JSON.parse(read("public/manifest.webmanifest"));
const head = read("src/routes/__root.tsx");
const nativeColors = read("android/app/src/main/res/values/colors.xml");
if (manifest.theme_color !== "#07142f" ||
    !manifest.icons.some((icon) => icon.src === "/brainy-brand.svg") ||
    !head.includes('content: "#07142f"') ||
    !nativeColors.includes("#07142F")) {
  throw new Error("Browser/Android brand palette and app icon are out of sync");
}
console.log("Brainy: cyan/navy/violet identity, WCAG AA token contrast, semantic feedback, web/Android branding and reproducible dependencies verified.");
