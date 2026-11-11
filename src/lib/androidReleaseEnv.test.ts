import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Vitest transforms import.meta.url to a browser-style URL in jsdom.
// Resolve the CLI script from the repository working directory instead.
const script = resolve(process.cwd(), "scripts/validate-android-release-env.mjs");

function run(env: Record<string, string | undefined>) {
  const result = spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

describe("Android release env validator", () => {
  it("passes for one matching independent HTTPS origin", () => {
    const result = run({
      BRAINY_APP_URL: "https://brainy.example",
      VITE_BRAINY_AUTH_REDIRECT_URL: "https://brainy.example",
    });
    expect(result.status, result.output).toBe(0);
  });

  it("rejects missing auth callback", () => {
    const result = run({
      BRAINY_APP_URL: "https://brainy.example",
      VITE_BRAINY_AUTH_REDIRECT_URL: "",
    });
    expect(result.status).not.toBe(0);
  });

  it("rejects Lovable-hosted release origins", () => {
    const result = run({
      BRAINY_APP_URL: "https://brainy-arabic-boost.lovable.app",
      VITE_BRAINY_AUTH_REDIRECT_URL: "https://brainy-arabic-boost.lovable.app",
    });
    expect(result.status).not.toBe(0);
  });

  it("rejects mismatched app and auth origins", () => {
    const result = run({
      BRAINY_APP_URL: "https://brainy.example",
      VITE_BRAINY_AUTH_REDIRECT_URL: "https://auth.brainy.example",
    });
    expect(result.status).not.toBe(0);
  });
});
