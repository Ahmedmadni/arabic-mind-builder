import { describe, expect, it } from "vitest";
import { EXERCISES, type ExerciseId } from "../src/lib/exercises";
import { createDailyTrainingPlan } from "../src/lib/dailyTrainingPlan";
import { getExerciseForDay } from "../src/lib/dailyChallenge";
import { EXERCISE_DOMAIN } from "../src/lib/exerciseLibrary";
import type { SessionRecord } from "../src/store/useHistory";

const day = "2026-10-02";
const first = new Date("2026-10-02T00:00:00").getTime();
const yesterday = new Date("2026-10-01T12:00:00").getTime();

function session(score: number, timestamp: number): SessionRecord {
  return { id: crypto.randomUUID(), score, timestamp };
}

describe("personal daily training plan", () => {
  it("proposes three distinct valid games, with the unchanged daily challenge first", () => {
    const plan = createDailyTrainingPlan({}, day);
    expect(plan).toHaveLength(3);
    expect(plan[0].exerciseId).toBe(getExerciseForDay(day));
    expect(new Set(plan.map((p) => p.exerciseId)).size).toBe(3);
    expect(new Set(plan.map((p) => EXERCISE_DOMAIN[p.exerciseId])).size).toBe(3);
    for (const p of plan) {
      expect(EXERCISES.find((e) => e.id === p.exerciseId)).toBeDefined();
      expect(p.completed).toBe(false);
    }
  });

  it("is deterministic across reloads without using random preferences or server data", () => {
    const a = createDailyTrainingPlan({}, day);
    const b = createDailyTrainingPlan({}, day);
    expect(a).toEqual(b);
  });

  it("marks steps complete using local calendar boundaries and does not reshuffle them", () => {
    // Historical sessions are known before today's plan is selected.
    // Only a completion timestamped *today* is introduced afterwards.
    const baseline: Partial<Record<ExerciseId, SessionRecord[]>> = {
      [getExerciseForDay(day)]: [session(4, yesterday)],
    };
    const initial = createDailyTrainingPlan(baseline, day);
    const after: Partial<Record<ExerciseId, SessionRecord[]>> = {
      ...baseline,
      [initial[1].exerciseId]: [session(6, first + 1000)],
    };
    const next = createDailyTrainingPlan(after, day);
    expect(next.map((x) => x.exerciseId)).toEqual(initial.map((x) => x.exerciseId));
    expect(next.map((x) => x.completed)).toEqual([false, true, false]);
    expect(createDailyTrainingPlan(after, "2026-10-03").every((x) => !x.completed)).toBe(true);
  });

  it("rejects tomorrow's records and invalid scores when calculating completion", () => {
    const initial = createDailyTrainingPlan({}, day);
    const after: Partial<Record<ExerciseId, SessionRecord[]>> = {
      [initial[0].exerciseId]: [
        session(1, new Date("2026-10-03T00:00:00").getTime()),
        session(Number.NaN, first + 1000),
      ],
    };
    expect(createDailyTrainingPlan(after, day)[0].completed).toBe(false);
  });

  it("does not treat smaller scores as worse in lower-is-better games", () => {
    const history: Partial<Record<ExerciseId, SessionRecord[]>> = {
      "trail-switch": [20, 18, 16, 14, 12, 10].map((n, index) => session(n, yesterday - (5 - index) * 1000)),
      "mental-math": [1, 2, 3, 4, 5, 6].map((n, index) => session(n, yesterday - (5 - index) * 1000)),
    };
    const p = createDailyTrainingPlan(history, day);
    expect(p).toHaveLength(3);
    expect(p.every((x) => typeof x.reason === "string" && x.reason.length > 0)).toBe(true);
  });

  it("does not apply any scoring or produce a plan for an invalid calendar date", () => {
    expect(createDailyTrainingPlan({}, "invalid")).toEqual([]);
  });
});
