import { describe, expect, it } from "vitest";
import { resolveAndroidHost } from "../src/lib/androidHost";

describe("Android release host policy", () => {
  it("keeps legacy hosted preview working in test-only debug builds", () => {
    expect(resolveAndroidHost()).toBe("https://brainy-arabic-boost.lovable.app");
  });
  it("requires an independent owned origin for release", () => {
    expect(() => resolveAndroidHost(undefined, true)).toThrow(/independent/);
    expect(() => resolveAndroidHost("https://brainy-arabic-boost.lovable.app", true)).toThrow(/independent/);
    expect(() => resolveAndroidHost("https://preview.lovable.app", true)).toThrow(/independent/);
  });
  it("accepts configured HTTPS origin with no extra components", () => {
    expect(resolveAndroidHost("https://brainy.example.com", true)).toBe("https://brainy.example.com");
  });
  it("rejects insecure, credentialed or malformed URLs", () => {
    for (const url of ["http://brainy.example.com", "https://foo:pass@brainy.example.com", "https://brainy.example.com/path", "https://brainy.example.com/?token=foo", "https://brainy.example.com:8443", "not-a-url"]) {
      expect(() => resolveAndroidHost(url, true)).toThrow();
    }
  });
});
