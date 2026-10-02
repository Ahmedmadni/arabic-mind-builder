import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExerciseId, ScoreDirection } from "../lib/exercises";

interface BestScoresState {
  bestScores: Partial<Record<ExerciseId, number>>;
  submitScore: (id: ExerciseId, score: number, direction: ScoreDirection) => boolean;
  getBest: (id: ExerciseId) => number | undefined;
}

export const useBestScores = create<BestScoresState>()(
  persist(
    (set, get) => ({
      bestScores: {},
      submitScore: (id, score, direction) => {
        const current = get().bestScores[id];
        const isNewBest =
          current === undefined || (direction === "higher" ? score > current : score < current);
        if (isNewBest) {
          set((state) => ({ bestScores: { ...state.bestScores, [id]: score } }));
        }
        return isNewBest;
      },
      getBest: (id) => get().bestScores[id],
    }),
    accountPersistence<BestScoresState>("focus-lab-best-scores"),
  ),
);
