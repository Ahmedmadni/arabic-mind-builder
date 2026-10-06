import { beforeEach, describe, expect, it } from "vitest";
import {
  normalizeScoreScopeForExercise,
  scoreScopeForExercise,
} from "../src/lib/scoreScope";
import {
  normalizeScopedBestScores,
  useBestScores,
} from "../src/store/useBestScores";
import {
  normalizeHistory,
  useHistory,
} from "../src/store/useHistory";
import { normalizePendingSessions } from "../src/store/useSyncQueue";
import { useDifficulty } from "../src/store/useDifficulty";

describe("difficulty-scoped scoring", () => {
  beforeEach(() => {
    useDifficulty.setState({ difficulty: "medium" });
    useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
    useHistory.setState({ history: {} });
  });

  it("uses one fixed scope for fixed-rule games and separate levels for difficulty-sensitive games", () => {
    expect(scoreScopeForExercise("reaction-time", "easy")).toBe("fixed");
    expect(scoreScopeForExercise("reaction-time", "hard")).toBe("fixed");
    expect(scoreScopeForExercise("planning-tower", "easy")).toBe("easy");
    expect(scoreScopeForExercise("planning-tower", "hard")).toBe("hard");
  });

  it("preserves old fixed-game data while keeping unknown difficulty data legacy", () => {
    expect(normalizeScoreScopeForExercise("reaction-time", undefined)).toBe("fixed");
    expect(normalizeScoreScopeForExercise("reaction-time", "legacy")).toBe("fixed");
    expect(normalizeScoreScopeForExercise("planning-tower", undefined)).toBe("legacy");
    expect(normalizeScoreScopeForExercise("planning-tower", "legacy")).toBe("legacy");
  });

  it("keeps easy and hard personal bests independent", () => {
    const store = useBestScores.getState();

    expect(store.submitScore("planning-tower", 7, "lower", "easy")).toBe(true);
    expect(store.submitScore("planning-tower", 31, "lower", "hard")).toBe(true);

    expect(useBestScores.getState().getBest("planning-tower", "easy")).toBe(7);
    expect(useBestScores.getState().getBest("planning-tower", "hard")).toBe(31);
    // Kept only for old-client compatibility; new UI never displays this as
    // the hard-level best.
    expect(useBestScores.getState().bestScores["planning-tower"]).toBe(7);
  });

  it("shares a comparable best across global difficulty changes for fixed games", () => {
    const store = useBestScores.getState();
    expect(store.submitScore("reaction-time", 300, "lower", "fixed")).toBe(true);
    expect(store.submitScore("reaction-time", 250, "lower", "fixed")).toBe(true);
    expect(useBestScores.getState().getBest("reaction-time", "fixed")).toBe(250);
  });

  it("normalizes historical scoped maps safely", () => {
    const normalized = normalizeScopedBestScores({
      "reaction-time": { legacy: 280 },
      "planning-tower": { legacy: 12, easy: 7, hard: 31 },
      unknown: { easy: 1 },
    });
    expect(normalized["reaction-time"]).toEqual({ fixed: 280 });
    expect(normalized["planning-tower"]).toEqual({ legacy: 12, easy: 7, hard: 31 });
    expect((normalized as Record<string, unknown>).unknown).toBeUndefined();
  });

  it("filters adaptive recent history by score scope", () => {
    const history = useHistory.getState();
    history.recordSession("digit-span", 4, "e1", 1000, "easy");
    history.recordSession("digit-span", 7, "h1", 2000, "hard");
    history.recordSession("digit-span", 5, "e2", 3000, "easy");

    expect(useHistory.getState().getRecent("digit-span", 5, "easy").map((r) => r.score)).toEqual([4, 5]);
    expect(useHistory.getState().getRecent("digit-span", 5, "hard").map((r) => r.score)).toEqual([7]);
  });

  it("migrates old history and pending queue items without inventing unknown difficulty", () => {
    const fixedHistory = normalizeHistory({
      "reaction-time": [{ id: "r1", score: 300, timestamp: 1000 }],
    });
    const variableHistory = normalizeHistory({
      "planning-tower": [{ id: "p1", score: 7, timestamp: 1000 }],
    });
    expect(fixedHistory["reaction-time"]?.[0].scoreScope).toBe("fixed");
    expect(variableHistory["planning-tower"]?.[0].scoreScope).toBe("legacy");

    const pending = normalizePendingSessions([
      { id: "r1", exerciseId: "reaction-time", score: 300, timestamp: 1000 },
      { id: "p1", exerciseId: "planning-tower", score: 7, timestamp: 1000 },
    ]);
    expect(pending.map((item) => item.scoreScope)).toEqual(["fixed", "legacy"]);
  });
});
