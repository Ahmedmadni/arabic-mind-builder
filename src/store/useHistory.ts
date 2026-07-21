import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExerciseId } from "../lib/exercises";

export interface SessionRecord {
  score: number;
  timestamp: number;
}

const MAX_RECORDS_PER_EXERCISE = 50;

interface HistoryState {
  history: Partial<Record<ExerciseId, SessionRecord[]>>;
  recordSession: (id: ExerciseId, score: number) => void;
  getRecent: (id: ExerciseId, count?: number) => SessionRecord[];
}

export const useHistory = create<HistoryState>()(
  persist(
    (set, get) => ({
      history: {},
      recordSession: (id, score) => {
        set((state) => {
          const existing = state.history[id] ?? [];
          const next = [...existing, { score, timestamp: Date.now() }].slice(
            -MAX_RECORDS_PER_EXERCISE
          );
          return { history: { ...state.history, [id]: next } };
        });
      },
      getRecent: (id, count = 5) => {
        const records = get().history[id] ?? [];
        return records.slice(-count);
      },
    }),
    { name: "focus-lab-history" }
  )
);
