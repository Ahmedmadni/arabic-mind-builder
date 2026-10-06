import { create } from "zustand";
import { persist } from "zustand/middleware";
import { accountPersistence } from "../lib/accountStorage";
import { getExercise, type ExerciseId } from "../lib/exercises";
import { isScoreScope, normalizeScoreScopeForExercise, type ScoreScope } from "../lib/scoreScope";

export interface PendingSession {
  id: string;
  exerciseId: ExerciseId;
  score: number;
  timestamp: number;
  scoreScope: ScoreScope;
}

/** Only restore well-formed local sessions. Syntax-valid JSON may still contain a corrupt shape.
 * Keep valid entries in their original order, dropping duplicate IDs so retries stay idempotent.
 * Pre-scope queue entries are preserved: fixed-rule games map to fixed, while unknown variable-rule difficulty stays legacy.
 */
export function normalizePendingSessions(value: unknown): PendingSession[] {
  if (!Array.isArray(value)) return [];
  const pending: PendingSession[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    if (
      typeof item.id !== "string" || item.id.length === 0 || item.id.length > 128 ||
      seen.has(item.id) ||
      typeof item.exerciseId !== "string" || !getExercise(item.exerciseId) ||
      typeof item.score !== "number" || !Number.isFinite(item.score) ||
      typeof item.timestamp !== "number" || !Number.isSafeInteger(item.timestamp) ||
      item.timestamp <= 0 || item.timestamp > 8_640_000_000_000_000 ||
      (item.scoreScope !== undefined && !isScoreScope(item.scoreScope))
    ) continue;
    seen.add(item.id);
    pending.push({
      id: item.id,
      exerciseId: item.exerciseId as ExerciseId,
      score: item.score,
      timestamp: item.timestamp,
      scoreScope: normalizeScoreScopeForExercise(item.exerciseId as ExerciseId, item.scoreScope),
    });
  }
  return pending;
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
      enqueue: (session) => set((s) => {
        const normalized = normalizePendingSessions([session]);
        if (normalized.length === 0 || s.pending.some((item) => item.id === session.id))
          return s;
        return { pending: [...s.pending, normalized[0]] };
      }),
      acknowledge: (ids) => {
        const completed = new Set(ids);
        set((s) => ({ pending: s.pending.filter((item) => !completed.has(item.id)) }));
      },
    }),
    {
      ...accountPersistence<SyncQueueState>("sync-queue"),
      // Do not spread unknown persisted state over actions or trust pending.length.
      merge: (persisted, current) => ({
        ...current,
        pending: normalizePendingSessions(
          (persisted as Partial<SyncQueueState> | null)?.pending,
        ),
      }),
    },
  ),
);

export const useSyncStatus = create(() => ({
  phase: "idle" as "idle" | "syncing" | "error",
  lastSyncedAt: null as number | null,
}));
