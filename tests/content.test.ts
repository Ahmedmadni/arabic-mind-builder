import { describe, expect, it } from "vitest";
import { EXERCISES } from "../src/lib/exercises";

describe("exercise content integrity", () => {
  it("has complete and unique metadata for the 20 available games", () => {
    expect(EXERCISES).toHaveLength(20);
    expect(new Set(EXERCISES.map((x) => x.id)).size).toBe(EXERCISES.length);
    for (const game of EXERCISES) {
      expect(game.title.trim().length).toBeGreaterThan(2);
      expect(game.tip.trim().length).toBeGreaterThan(20);
      expect(["higher", "lower"]).toContain(game.scoreDirection);
    }
  });

  it("avoids unsupported medical and broad intelligence promises", () => {
    const tips = EXERCISES.map((game) => game.tip).join(" ");
    for (const claim of ["أثبتت الدراسات", "بتقوّي الذكاء", "بيدرّب القشرة", "من أقوى التمارين", "الذكاء السائل", "يمنع الزهايمر"]) {
      expect(tips).not.toContain(claim);
    }
  });
});
