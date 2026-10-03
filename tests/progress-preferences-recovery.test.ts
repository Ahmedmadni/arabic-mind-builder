import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { activateProgressAccount } from "../src/lib/progressAccount";
import { accountStorageKey } from "../src/lib/accountStorage";
import { storedDayKey } from "../src/lib/persistValidation";
import { useDifficulty } from "../src/store/useDifficulty";
import { useBestScores } from "../src/store/useBestScores";
import { useAchievements } from "../src/store/useAchievements";
import { useActivityStreak } from "../src/store/useActivityStreak";
import { useDailyChallenge } from "../src/store/useDailyChallenge";

function save(name: string, state: unknown) {
  localStorage.setItem(
    accountStorageKey(name, "account-a"),
    JSON.stringify({ state, version: 0 }),
  );
}

beforeEach(async () => {
  await activateProgressAccount(null);
  localStorage.clear();
});
afterEach(async () => {
  await activateProgressAccount(null);
});

describe("resilient account-scoped preferences and statistics", () => {
  it("recovers corrupted difficulty without breaking math and memory exercise tiers", async () => {
    save("brainy-difficulty", { difficulty: "unavailable", setDifficulty: 42 });
    await activateProgressAccount("account-a");
    expect(useDifficulty.getState().difficulty).toBe("medium");
    useDifficulty.getState().setDifficulty("hard");
    expect(useDifficulty.getState().difficulty).toBe("hard");
    useDifficulty.getState().setDifficulty("invalid" as "hard");
    expect(useDifficulty.getState().difficulty).toBe("medium");
  });

  it("filters malformed and unrelated best score entries but keeps valid 0 and negative scores", async () => {
    save("focus-lab-best-scores", {
      bestScores: {
        "mental-math": 0,
        "stroop": -2,
        "reaction-time": "fast",
        "unknown-game": 100,
        "anagram": null,
      },
      submitScore: "bad",
    });
    await activateProgressAccount("account-a");
    expect(useBestScores.getState().bestScores).toEqual({ "mental-math": 0, "stroop": -2 });
    expect(useBestScores.getState().getBest("reaction-time")).toBeUndefined();
    expect(useBestScores.getState().submitScore("mental-math", 2, "higher")).toBe(true);
  });

  it("does not crash when the entire best-score record is null", async () => {
    save("focus-lab-best-scores", { bestScores: null });
    await activateProgressAccount("account-a");
    expect(useBestScores.getState().bestScores).toEqual({});
    expect(useBestScores.getState().getBest("mental-math")).toBeUndefined();
  });

  it("restores real achievements only and never replays pending old toasts", async () => {
    save("focus-lab-achievements", {
      unlocked: { "first-step": 1760000000000, "streak-3": "a", "invented": 200 },
      totalNewBests: "90",
      pendingToast: ["first-step", "invented"],
      shiftToast: null,
    });
    await activateProgressAccount("account-a");
    expect(useAchievements.getState().unlocked).toEqual({ "first-step": 1760000000000 });
    expect(useAchievements.getState().pendingToast).toEqual([]);
    expect(useAchievements.getState().totalNewBests).toBe(0);
    expect(useAchievements.getState().incrementNewBests()).toBe(1);
  });

  it("keeps a valid activity streak but rejects malformed dates and counts", async () => {
    save("focus-lab-activity-streak", {
      lastActiveDate: "2026-02-29",
      streak: "100",
      longestStreak: 8,
      totalActiveDays: 32,
    });
    save("focus-lab-daily-challenge", {
      lastCompletedDate: "2026-02-30",
      streak: 9,
      reminderEnabled: "yes",
    });
    await activateProgressAccount("account-a");
    expect(useActivityStreak.getState().lastActiveDate).toBeNull();
    expect(useActivityStreak.getState().streak).toBe(0);
    expect(useActivityStreak.getState().longestStreak).toBe(8);
    expect(useActivityStreak.getState().totalActiveDays).toBe(32);
    expect(useDailyChallenge.getState().lastCompletedDate).toBeNull();
    expect(useDailyChallenge.getState().streak).toBe(0);
    expect(useDailyChallenge.getState().reminderEnabled).toBe(false);
  });

  it("preserves valid leap dates and boolean reminders", async () => {
    expect(storedDayKey("2024-02-29")).toBe("2024-02-29");
    expect(storedDayKey("2026-02-29")).toBeNull();
    save("focus-lab-activity-streak", {
      lastActiveDate: "2024-02-29",
      streak: 3, longestStreak: 5, totalActiveDays: 10,
    });
    save("focus-lab-daily-challenge", {
      lastCompletedDate: "2024-02-29",
      streak: 2, reminderEnabled: true,
    });
    await activateProgressAccount("account-a");
    expect(useActivityStreak.getState().streak).toBe(3);
    expect(useDailyChallenge.getState().streak).toBe(2);
    expect(useDailyChallenge.getState().reminderEnabled).toBe(true);
  });

  it("does not apply previously saved settings to another account", async () => {
    save("brainy-difficulty", { difficulty: "hard" });
    save("focus-lab-best-scores", { bestScores: { "mental-math": 12 } });
    await activateProgressAccount("account-a");
    expect(useDifficulty.getState().difficulty).toBe("hard");
    await activateProgressAccount("account-b");
    expect(useDifficulty.getState().difficulty).toBe("medium");
    expect(useBestScores.getState().bestScores).toEqual({});
  });
});
