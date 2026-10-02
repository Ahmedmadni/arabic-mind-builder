import { create } from "zustand";
import { persist } from "zustand/middleware";
import { accountPersistence } from "../lib/accountStorage";
import type { ExerciseId } from "../lib/exercises";

export interface PendingSession {
  id: string;
  exerciseId: ExerciseId;
  score: number;
  timestamp: number;
}

interface SyncQueueState {
  pending: PendingSession[];
  enqueue: (session: PendingSession) => void;
  acknowledge: (ids: string[]) => void;
}

export const useSyncQueue = create<SyncQueueState>()(
  persist(
    (set) => ({
      pending: [],
      enqueue: (session) => set((s) => ({ pending: [...s.pending, session] })),
      acknowledge: (ids) => {
        const completed = new Set(ids);
        set((s) => ({ pending: s.pending.filter((item) => !completed.has(item.id)) }));
      },
    }),
    accountPersistence<SyncQueueState>("sync-queue"),
  ),
);

export const useSyncStatus = create(() => ({
  phase: "idle" as "idle" | "syncing" | "error",
  lastSyncedAt: null as number | null,
}));
