import { describe, expect, it } from "vitest";
import { createDigitSequence, expectedReverse, reverseSpanDisplayMs, reverseSpanStartLength } from "./logic";

describe("reverse span logic", () => {
  it("starts with longer spans on harder difficulty", () => {
    expect(reverseSpanStartLength("easy")).toBe(3);
    expect(reverseSpanStartLength("medium")).toBe(4);
    expect(reverseSpanStartLength("hard")).toBe(5);
  });

  it("shows digits faster on harder difficulty", () => {
    expect(reverseSpanDisplayMs("easy")).toBeGreaterThan(reverseSpanDisplayMs("medium"));
    expect(reverseSpanDisplayMs("medium")).toBeGreaterThan(reverseSpanDisplayMs("hard"));
  });

  it("creates bounded digits", () => {
    expect(createDigitSequence(4, () => 0.99999)).toEqual([9, 9, 9, 9]);
  });

  it("reverses the expected answer without mutating the source", () => {
    const source = [2, 8, 1, 5];
    expect(expectedReverse(source)).toEqual([5, 1, 8, 2]);
    expect(source).toEqual([2, 8, 1, 5]);
  });
});
