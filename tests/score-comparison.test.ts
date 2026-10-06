import { describe, expect, it } from "vitest";
import { compareScores, formatScoreMagnitude } from "../src/lib/scoreComparison";

describe("score comparison", () => {
  it("treats a larger score as improvement for higher-is-better games", () => {
    expect(compareScores(9, 6, "higher")).toEqual({ trend: "improved", magnitude: 3 });
    expect(compareScores(4, 6, "higher")).toEqual({ trend: "declined", magnitude: 2 });
  });

  it("treats a smaller score as improvement for lower-is-better games", () => {
    const improved = compareScores(12.4, 15.1, "lower");
    expect(improved?.trend).toBe("improved");
    expect(improved?.magnitude).toBeCloseTo(2.7);
    expect(compareScores(18, 15, "lower")).toEqual({ trend: "declined", magnitude: 3 });
  });

  it("handles ties and invalid values", () => {
    expect(compareScores(7, 7, "higher")).toEqual({ trend: "same", magnitude: 0 });
    expect(compareScores(Number.NaN, 7, "higher")).toBeNull();
  });

  it("formats decimal deltas without noisy trailing zeroes", () => {
    expect(formatScoreMagnitude(3)).toBe("3");
    expect(formatScoreMagnitude(2.5)).toBe("2.5");
    expect(formatScoreMagnitude(2.345)).toBe("2.35");
  });
});
