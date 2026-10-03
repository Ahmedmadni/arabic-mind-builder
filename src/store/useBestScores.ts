import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getExercise, type ExerciseId, type ScoreDirection } from "../lib/exercises";
import { storedRecord } from "../lib/persistValidation";

interface BestScoresState {
  bestScores: Partial<Record<ExerciseId, number>>;
  submitScore: (id: ExerciseId, score: number, direction: ScoreDirection) => boolean;
  getBest: (id: ExerciseId) => number | undefined;
}

/** Keep finite scores with known exercise IDs; malformed saved values must not crash getBest. */
export function normalizeBestScores(raw: unknown): Partial<Record<ExerciseId, number>> {
  const result: Partial<Record<ExerciseId, number>> = {};
  for (const [id, value] of Object.entries(storedRecord(raw))) {
    const exercise = getExercise(id);
    if (exercise && typeof value === "number" && Number.isFinite(value)) {
      result[exercise.id] = value;
    }
  }
  return result;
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
    {
      ...accountPersistence<BestScoresState>("focus-lab-best-scores"),
      merge: (persisted, current) => ({
        ...current,
        bestScores: normalizeBestScores(storedRecord(persisted).bestScores),
      }),
    },
  ),
);
