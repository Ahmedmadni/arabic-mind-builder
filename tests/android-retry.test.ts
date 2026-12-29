import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const script = resolve(process.cwd(), "scripts/prepare-android-retry.mjs");
const template = readFileSync(resolve(process.cwd(), "www/offline.html"), "utf8");

function withAssets(url: string, run: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "brainy-retry-"));
  try {
    mkdirSync(join(dir, "public"));
    writeFileSync(join(dir, "capacitor.config.json"), JSON.stringify({server: {url}}));
    writeFileSync(join(dir, "public/offline.html"), template);
    run(dir);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
}
function runScript(dir: string, mode = "--prepare") {
  return spawnSync(process.execPath, [script, mode, dir], {
    encoding: "utf8",
    env: {...process.env, CAPACITOR_PLATFORM_NAME: "android"},
  });
}

describe("Android offline fallback recovery", () => {
  it.each(["https://brainy-arabic-boost.lovable.app", "https://brainy.example"])("reconnects to the actual packaged origin %s", (origin) => {
    withAssets(origin, (dir) => {
      expect(runScript(dir).status).toBe(0);
      const page = readFileSync(join(dir, "public/offline.html"), "utf8");
      expect(page).toContain(`href="${origin}/"`);
      expect(page).not.toContain("location.reload");
      expect(page).not.toContain("__BRAINY_ANDROID_RETRY_ORIGIN__");
      expect(runScript(dir, "--verify").status).toBe(0);
      // A changed package configuration cannot silently retain an obsolete link.
      writeFileSync(join(dir, "capacitor.config.json"), JSON.stringify({server:{url:"https://changed.example"}}));
      expect(runScript(dir, "--verify").status).not.toBe(0);
    });
  });
  it.each(["http://brainy.example", "https://brainy.example/other", "https://name@brainy.example"])("rejects an invalid packaged retry origin %s", (origin) => {
    withAssets(origin, (dir) => {
      expect(runScript(dir).status).not.toBe(0);
    });
  });
});
