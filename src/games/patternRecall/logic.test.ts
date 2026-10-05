import { describe, expect, it } from "vitest";
import { createPattern, matchesPattern, patternCountForLevel, patternDisplayMs } from "./logic";

describe("pattern recall logic", () => {
  it("increases pattern size with level and caps it", () => {
    expect(patternCountForLevel(1)).toBe(4);
    expect(patternCountForLevel(4)).toBe(7);
    expect(patternCountForLevel(99)).toBe(10);
  });

  it("creates unique in-range cells", () => {
    const pattern = createPattern(6, () => 0.5);
    expect(pattern).toHaveLength(6);
    expect(new Set(pattern).size).toBe(6);
    expect(pattern.every((n) => n >= 0 && n < 16)).toBe(true);
  });

  it("matches regardless of selection order", () => {
    expect(matchesPattern([1, 4, 9], [9, 1, 4])).toBe(true);
    expect(matchesPattern([1, 4, 9], [1, 4, 8])).toBe(false);
  });

  it("shortens display time as difficulty rises", () => {
    expect(patternDisplayMs("easy")).toBeGreaterThan(patternDisplayMs("medium"));
    expect(patternDisplayMs("medium")).toBeGreaterThan(patternDisplayMs("hard"));
  });
});
