import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { storedRecord } from "../lib/persistValidation";

export type Difficulty = "easy" | "medium" | "hard";

interface DifficultyState {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
}

export function normalizeDifficulty(raw: unknown): Difficulty {
  return raw === "easy" || raw === "medium" || raw === "hard" ? raw : "medium";
}

export const useDifficulty = create<DifficultyState>()(
  persist(
    (set) => ({
      difficulty: "medium",
      setDifficulty: (difficulty) => set({ difficulty: normalizeDifficulty(difficulty) }),
    }),
    {
      ...accountPersistence<DifficultyState>("brainy-difficulty"),
      merge: (persisted, current) => ({
        ...current,
        difficulty: normalizeDifficulty(storedRecord(persisted).difficulty),
      }),
    },
  ),
);

/** Numeric multiplier applied to starting sequence/round lengths and math tier shifts. */
export function difficultyFactor(d: Difficulty): number {
  if (d === "easy") return 0.7;
  if (d === "hard") return 1.4;
  return 1;
}

/** Additive offset applied to starting base parameters. */
export function difficultyOffset(d: Difficulty): number {
  if (d === "easy") return -1;
  if (d === "hard") return 2;
  return 0;
}
