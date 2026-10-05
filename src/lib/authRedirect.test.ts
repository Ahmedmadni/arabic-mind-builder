import { describe, expect, it } from "vitest";
import { resolveAuthRedirect } from "./authRedirect";

describe("resolveAuthRedirect", () => {
  it("uses the configured HTTPS origin when present", () => {
    expect(resolveAuthRedirect(" https://app.brainy.example ", "https://fallback.example"))
      .toBe("https://app.brainy.example");
  });

  it("falls back to the current HTTPS origin", () => {
    expect(resolveAuthRedirect(undefined, "https://brainy.example"))
      .toBe("https://brainy.example");
  });

  it("allows localhost HTTP for development", () => {
    expect(resolveAuthRedirect(undefined, "http://localhost:3000"))
      .toBe("http://localhost:3000");
  });

  it.each([
    "http://brainy.example",
    "https://user:pass@brainy.example",
    "https://brainy.example/auth",
    "https://brainy.example/?next=1",
    "https://brainy.example/#token",
  ])("rejects unsafe callback origin %s", (value) => {
    expect(() => resolveAuthRedirect(value, "https://fallback.example")).toThrow();
  });
});
