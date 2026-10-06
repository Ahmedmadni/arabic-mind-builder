import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getExercise, type ExerciseId } from "../lib/exercises";
import {
  isScoreScope,
  normalizeScoreScopeForExercise,
  scoreScopeForExercise,
  type ScoreScope,
} from "../lib/scoreScope";

export interface SessionRecord {
  id?: string;
  score: number;
  timestamp: number;
  /** Missing only on old in-memory objects; normalization maps fixed-rule history to "fixed" and unknown variable-rule history to "legacy". */
  scoreScope?: ScoreScope;
}

export const MAX_RECORDS_PER_EXERCISE = 50;

export function getSessionScoreScope(
  record: SessionRecord,
  exerciseId?: ExerciseId,
): ScoreScope {
  if (exerciseId) return normalizeScoreScopeForExercise(exerciseId, record.scoreScope);
  return isScoreScope(record.scoreScope) ? record.scoreScope : "legacy";
}

/** Repair valid JSON with wrong history fields without resetting other account stores. */
export function normalizeHistory(raw: unknown): Partial<Record<ExerciseId, SessionRecord[]>> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const history: Partial<Record<ExerciseId, SessionRecord[]>> = {};
  for (const [id, value] of Object.entries(raw)) {
    const exercise = getExercise(id);
    if (!exercise || !Array.isArray(value)) continue;
    const records: SessionRecord[] = [];
    for (const entry of value) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const record = entry as Record<string, unknown>;
      if (
        typeof record.score !== "number" || !Number.isFinite(record.score) ||
        typeof record.timestamp !== "number" || !Number.isSafeInteger(record.timestamp) ||
        record.timestamp <= 0 || record.timestamp > 8_640_000_000_000_000 ||
        (record.id !== undefined &&
          (typeof record.id !== "string" || record.id.length === 0 || record.id.length > 128)) ||
        (record.scoreScope !== undefined && !isScoreScope(record.scoreScope))
      ) continue;
      records.push({
        ...(typeof record.id === "string" ? { id: record.id } : {}),
        score: record.score,
        timestamp: record.timestamp,
        scoreScope: normalizeScoreScopeForExercise(exercise.id, record.scoreScope),
      });
    }
    history[exercise.id] = records.slice(-MAX_RECORDS_PER_EXERCISE);
  }
  return history;
}

interface HistoryState {
  history: Partial<Record<ExerciseId, SessionRecord[]>>;
  recordSession: (
    id: ExerciseId,
    score: number,
    sessionId?: string,
    timestamp?: number,
    scoreScope?: ScoreScope,
  ) => void;
  getRecent: (id: ExerciseId, count?: number, scoreScope?: ScoreScope) => SessionRecord[];
}

export const useHistory = create<HistoryState>()(
  persist(
    (set, get) => ({
      history: {},
      recordSession: (
        id,
        score,
        sessionId = crypto.randomUUID(),
        timestamp = Date.now(),
        explicitScope,
      ) => {
        const scoreScope = explicitScope ?? scoreScopeForExercise(id);
        set((state) => {
          const existing = state.history[id] ?? [];
          const next = [...existing, { id: sessionId, score, timestamp, scoreScope }].slice(
            -MAX_RECORDS_PER_EXERCISE,
          );
          return { history: { ...state.history, [id]: next } };
        });
      },
      getRecent: (id, count = 5, explicitScope) => {
        const scope = explicitScope ?? scoreScopeForExercise(id);
        const records = (get().history[id] ?? []).filter(
          (record) => getSessionScoreScope(record, id) === scope,
        );
        return records.slice(-count);
      },
    }),
    {
      ...accountPersistence<HistoryState>("focus-lab-history"),
      merge: (persisted, current) => ({
        ...current,
        history: normalizeHistory((persisted as Partial<HistoryState> | null)?.history),
      }),
    },
  ),
);
