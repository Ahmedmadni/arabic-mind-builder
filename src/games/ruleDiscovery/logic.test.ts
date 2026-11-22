import { describe, expect, it } from "vitest";
import { createChoices, createReasoningRound, isValidReasoningRound } from "./logic";

function repeating(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

describe("rule discovery logic", () => {
  it("creates four unique choices containing the answer", () => {
    const choices = createChoices(24, repeating([0.1, 0.8, 0.3, 0.7, 0.2]));
    expect(choices).toHaveLength(4);
    expect(new Set(choices).size).toBe(4);
    expect(choices).toContain(24);
    expect(choices.every((value) => value >= 0)).toBe(true);
  });

  it("keeps every generated difficulty round valid", () => {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      for (const seed of [0, 0.12, 0.49, 0.72, 0.999999]) {
        const round = createReasoningRound(difficulty, () => seed);
        expect(isValidReasoningRound(round)).toBe(true);
      }
    }
  });

  it("uses only arithmetic patterns on easy", () => {
    for (const seed of [0, 0.5, 0.999999]) {
      expect(createReasoningRound("easy", () => seed).rule).toBe("arithmetic");
    }
  });

  it("exposes multiple harder rule families", () => {
    expect(createReasoningRound("hard", () => 0.1).rule).toBe("alternating");
    expect(createReasoningRound("hard", () => 0.5).rule).toBe("multiply");
    expect(createReasoningRound("hard", () => 0.9).rule).toBe("growing-step");
  });
});
