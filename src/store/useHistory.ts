import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExerciseId } from "../lib/exercises";

export interface SessionRecord {
  id?: string;
  score: number;
  timestamp: number;
}

export const MAX_RECORDS_PER_EXERCISE = 50;

interface HistoryState {
  history: Partial<Record<ExerciseId, SessionRecord[]>>;
  recordSession: (id: ExerciseId, score: number, sessionId?: string, timestamp?: number) => void;
  getRecent: (id: ExerciseId, count?: number) => SessionRecord[];
}

export const useHistory = create<HistoryState>()(
  persist(
    (set, get) => ({
      history: {},
      recordSession: (id, score, sessionId = crypto.randomUUID(), timestamp = Date.now()) => {
        set((state) => {
          const existing = state.history[id] ?? [];
          const next = [...existing, { id: sessionId, score, timestamp }].slice(
            -MAX_RECORDS_PER_EXERCISE,
          );
          return { history: { ...state.history, [id]: next } };
        });
      },
      getRecent: (id, count = 5) => {
        const records = get().history[id] ?? [];
        return records.slice(-count);
      },
    }),
    accountPersistence<HistoryState>("focus-lab-history"),
  ),
);
