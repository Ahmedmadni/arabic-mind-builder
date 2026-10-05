import { describe, expect, it } from "vitest";
import { choicesForAnswer, createSymbolMap, symbolCountForDifficulty } from "./logic";

describe("symbol code logic", () => {
  it("scales symbol count with difficulty", () => {
    expect(symbolCountForDifficulty("easy")).toBe(4);
    expect(symbolCountForDifficulty("medium")).toBe(5);
    expect(symbolCountForDifficulty("hard")).toBe(6);
  });

  it("creates distinct digit mappings", () => {
    const map = createSymbolMap(6, () => 0.4);
    const digits = Object.values(map);
    expect(Object.keys(map)).toHaveLength(6);
    expect(new Set(digits).size).toBe(6);
    expect(digits.every((n) => n >= 1 && n <= 9)).toBe(true);
  });

  it("always includes exactly one correct answer among four choices", () => {
    const choices = choicesForAnswer(7, () => 0.3);
    expect(choices).toHaveLength(4);
    expect(choices.filter((n) => n === 7)).toHaveLength(1);
    expect(new Set(choices).size).toBe(4);
  });
});
