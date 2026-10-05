import { describe, expect, it } from "vitest";
import { EXERCISES, type ExerciseId } from "../src/lib/exercises";
import {
  EXERCISE_DOMAIN,
  countByDomain,
  filterExercises,
  type ExerciseDomain,
} from "../src/lib/exerciseLibrary";

describe("exercise library organization", () => {
  it("assigns every exercise to exactly one broad domain", () => {
    expect(Object.keys(EXERCISE_DOMAIN)).toHaveLength(EXERCISES.length);
    for (const exercise of EXERCISES) {
      expect(["memory", "attention", "speed", "flexibility", "reasoning"]).toContain(
        EXERCISE_DOMAIN[exercise.id],
      );
    }
    expect(Object.values(countByDomain(EXERCISES)).reduce((a, b) => a + b, 0)).toBe(EXERCISES.length);
  });

  it("filters by domain without changing catalog order", () => {
    const memory = filterExercises(EXERCISES, { domain: "memory" });
    expect(memory.length).toBeGreaterThan(0);
    expect(memory.every((exercise) => EXERCISE_DOMAIN[exercise.id] === "memory")).toBe(true);
    expect(memory.map((x) => x.id)).toEqual(
      EXERCISES.filter((x) => EXERCISE_DOMAIN[x.id] === "memory").map((x) => x.id),
    );
  });

  it("searches normalized Arabic title/category/description content", () => {
    expect(filterExercises(EXERCISES, { query: "الذاكره" }).some((x) => x.id === "digit-span")).toBe(true);
    expect(filterExercises(EXERCISES, { query: "الاستدلال" }).some((x) => x.id === "rule-discovery")).toBe(true);
    expect(filterExercises(EXERCISES, { query: "كرات" }).map((x) => x.id)).toContain("object-tracking");
  });

  it("filters played and unplayed exercises from history-derived ids", () => {
    const played = new Set<ExerciseId>(["digit-span", "planning-tower"]);
    const playedList = filterExercises(EXERCISES, { status: "played", playedIds: played });
    const unplayedList = filterExercises(EXERCISES, { status: "unplayed", playedIds: played });

    expect(playedList.map((x) => x.id)).toEqual(["digit-span", "planning-tower"]);
    expect(unplayedList).toHaveLength(EXERCISES.length - 2);
    expect(unplayedList.some((x) => x.id === "digit-span")).toBe(false);
  });

  it("can combine query, domain and status filters", () => {
    const domains: ExerciseDomain[] = ["memory", "attention", "speed", "flexibility", "reasoning"];
    for (const domain of domains) {
      const result = filterExercises(EXERCISES, {
        domain,
        status: "unplayed",
        query: "",
        playedIds: new Set<ExerciseId>(["digit-span"]),
      });
      expect(result.every((x) => EXERCISE_DOMAIN[x.id] === domain && x.id !== "digit-span")).toBe(true);
    }
  });
});
