import { describe, expect, it } from "vitest";
import { countChoices, createDotCells, createRapidCount, rapidCountConfig } from "./logic";

describe("rapid count logic", () => {
  it("scales range and display time by difficulty", () => {
    expect(rapidCountConfig("easy").max).toBeLessThan(rapidCountConfig("hard").max);
    expect(rapidCountConfig("easy").displayMs).toBeGreaterThan(rapidCountConfig("hard").displayMs);
  });

  it("creates an in-range target count", () => {
    expect(createRapidCount("medium", () => 0)).toBe(4);
    expect(createRapidCount("medium", () => 0.999999)).toBe(10);
  });

  it("creates unique dot cells", () => {
    const cells = createDotCells(12, () => 0.45);
    expect(cells).toHaveLength(12);
    expect(new Set(cells).size).toBe(12);
    expect(cells.every((n) => n >= 0 && n < 30)).toBe(true);
  });

  it("offers four unique choices with the answer exactly once", () => {
    const choices = countChoices(8, () => 0.4);
    expect(choices).toHaveLength(4);
    expect(new Set(choices).size).toBe(4);
    expect(choices.filter((n) => n === 8)).toHaveLength(1);
  });
});
