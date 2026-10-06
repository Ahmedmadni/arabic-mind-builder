import { describe, expect, it } from "vitest";
import { isNBackMatch, nBackLevel, pickNBackLetter } from "./logic";

describe("N-back difficulty logic", () => {
  it("maps global difficulty to 1/2/3-back", () => {
    expect(nBackLevel("easy")).toBe(1);
    expect(nBackLevel("medium")).toBe(2);
    expect(nBackLevel("hard")).toBe(3);
  });

  it("matches the item exactly N positions back", () => {
    const history = ["ا", "ب", "ت", "ج"];
    expect(isNBackMatch(history, "ج", 1)).toBe(true);
    expect(isNBackMatch(history, "ت", 2)).toBe(true);
    expect(isNBackMatch(history, "ب", 3)).toBe(true);
    expect(isNBackMatch(history, "ا", 2)).toBe(false);
  });

  it("cannot match before enough history exists", () => {
    expect(isNBackMatch(["ا"], "ا", 2)).toBe(false);
    expect(pickNBackLetter(["ا"], 2, true, () => 0)).not.toBe("");
  });

  it("can force a real match and prevents accidental matches otherwise", () => {
    const history = ["ا", "ب", "ت", "ج"];
    expect(pickNBackLetter(history, 2, true, () => 0.8)).toBe("ت");
    const nonMatch = pickNBackLetter(history, 2, false, () => 2 / 12);
    expect(nonMatch).not.toBe("ت");
    expect(isNBackMatch(history, nonMatch, 2)).toBe(false);
  });
});
