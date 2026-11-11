import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../../scripts/validate-android-release-env.mjs", import.meta.url));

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
