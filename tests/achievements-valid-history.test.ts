import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluateAchievements } from "../src/lib/achievements";
import { EXERCISES, type ExerciseId } from "../src/lib/exercises";
import type { SessionRecord } from "../src/store/useHistory";

afterEach(() => vi.useRealTimers());

const row = (at: number): SessionRecord => ({ score: 2, timestamp: at });
const ctx = (history: Partial<Record<ExerciseId, SessionRecord[]>>) => ({
  history, streak: 0, isNewBest: false, totalNewBests: 0,
});

describe("achievement qualification after restoring history", () => {
  it("does not award Explorer from empty restored exercise buckets", () => {
    const empty = Object.fromEntries(EXERCISES.map((e) => [e.id, []])) as Partial<Record<ExerciseId, SessionRecord[]>>;
    expect(evaluateAchievements(ctx(empty))).not.toContain("explorer-5");
    expect(evaluateAchievements(ctx(empty))).not.toContain("explorer-all");
    expect(evaluateAchievements(ctx(empty))).not.toContain("first-step");
    for (const e of EXERCISES.slice(0, 4)) empty[e.id] = [row(123456789)];
    expect(evaluateAchievements(ctx(empty))).not.toContain("explorer-5");
    empty[EXERCISES[4].id] = [row(123456789)];
    expect(evaluateAchievements(ctx(empty))).toContain("explorer-5");
  });

  it("does not count future sessions toward today's three-exercise challenge", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-04T12:00:00"));
    const tomorrow = new Date("2026-10-05T12:00:00").getTime();
    const today = new Date("2026-10-04T08:00:00").getTime();
    const three = EXERCISES.slice(0, 3).map((e) => e.id);
    const progress = {
      [three[0]]: [row(today)],
      [three[1]]: [row(tomorrow)],
      [three[2]]: [row(tomorrow)],
    };
    expect(evaluateAchievements(ctx(progress))).not.toContain("focused-day-3");
    progress[three[1]] = [row(today)];
    progress[three[2]] = [row(today)];
    expect(evaluateAchievements(ctx(progress))).toContain("focused-day-3");
  });

  it("ignores unknown games when counting milestone sessions", () => {
    const unknown = { "unknown-game": Array.from({ length: 120 }, () => row(123456789)) } as unknown as Partial<Record<ExerciseId, SessionRecord[]>>;
    expect(evaluateAchievements(ctx(unknown))).not.toContain("sessions-10");
    expect(evaluateAchievements(ctx(unknown))).not.toContain("explorer-all");
  });
});
