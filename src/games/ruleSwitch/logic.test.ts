import { describe, expect, it } from "vitest";
import { correctChoice, createTrial, ruleForTrial, switchInterval } from "./logic";

describe("rule switch logic", () => {
  it("switches rules more frequently on harder settings", () => {
    expect(switchInterval("easy")).toBe(5);
    expect(switchInterval("medium")).toBe(3);
    expect(switchInterval("hard")).toBe(2);
  });

  it("alternates rule blocks deterministically", () => {
    expect(ruleForTrial(0, "medium")).toBe("color");
    expect(ruleForTrial(2, "medium")).toBe("color");
    expect(ruleForTrial(3, "medium")).toBe("shape");
    expect(ruleForTrial(6, "medium")).toBe("color");
  });

  it("returns the correct answer for the active rule", () => {
    expect(correctChoice({ rule: "color", color: "teal", shape: "square" })).toBe("teal");
    expect(correctChoice({ rule: "shape", color: "coral", shape: "circle" })).toBe("circle");
  });

  it("creates a complete trial", () => {
    expect(createTrial(3, "medium", () => 0.2)).toEqual({
      rule: "shape",
      color: "teal",
      shape: "circle",
    });
  });
});
