import { describe, expect, it } from "vitest";
import {
  isNewBuildAvailable,
  parsePublishedBuildVersion,
} from "../src/lib/buildVersion";

const installed = "0123456789abcdef";
const deployed = "fedcba9876543210";

describe("stable update detection", () => {
  it("never shows a new-version banner for an identical source fingerprint", () => {
    expect(isNewBuildAvailable(installed, { version: installed })).toBe(false);
    expect(isNewBuildAvailable(installed, { version: deployed })).toBe(true);
  });

  it("ignores invalid HTML fallback, missing build file and corrupt fingerprints", () => {
    for (const bad of [null, undefined, "", "<html>Error</html>", {}, [], { version: 12 },
      { version: "another deployment" }, { version: installed.toUpperCase() }]) {
      expect(parsePublishedBuildVersion(bad)).toBeNull();
      expect(isNewBuildAvailable(installed, bad)).toBe(false);
    }
  });

  it("does not claim updates for prebuild or invalid installed versions", () => {
    expect(isNewBuildAvailable("", { version: deployed })).toBe(false);
    expect(isNewBuildAvailable("dev", { version: deployed })).toBe(false);
  });
});
