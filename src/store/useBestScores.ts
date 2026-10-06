import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getExercise, type ExerciseId, type ScoreDirection } from "../lib/exercises";
import { storedRecord } from "../lib/persistValidation";
import {
  isScoreScope,
  normalizeScoreScopeForExercise,
  scoreScopeForExercise,
  type ScoreScope,
} from "../lib/scoreScope";

export type ScopedBestScores = Partial<
  Record<ExerciseId, Partial<Record<ScoreScope, number>>>
>;

interface BestScoresState {
  /**
   * Aggregate legacy-compatible best per exercise. New UI should use getBest(),
   * which is score-scope aware; this flat map is retained for old-client cloud
   * compatibility and activity visualizations.
   */
  bestScores: Partial<Record<ExerciseId, number>>;
  scopedBestScores: ScopedBestScores;
  submitScore: (
    id: ExerciseId,
    score: number,
    direction: ScoreDirection,
    scope?: ScoreScope,
  ) => boolean;
  getBest: (id: ExerciseId, scope?: ScoreScope) => number | undefined;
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

export function normalizeScopedBestScores(raw: unknown): ScopedBestScores {
  const result: ScopedBestScores = {};
  for (const [id, scopes] of Object.entries(storedRecord(raw))) {
    const exercise = getExercise(id);
    if (!exercise || !scopes || typeof scopes !== "object" || Array.isArray(scopes)) continue;
    const clean: Partial<Record<ScoreScope, number>> = {};
    for (const [scope, value] of Object.entries(scopes as Record<string, unknown>)) {
      if (isScoreScope(scope) && typeof value === "number" && Number.isFinite(value)) {
        const normalizedScope = normalizeScoreScopeForExercise(exercise.id, scope);
        if (improves(exercise.scoreDirection, clean[normalizedScope], value)) {
          clean[normalizedScope] = value;
        }
      }
    }
    if (Object.keys(clean).length > 0) result[exercise.id] = clean;
  }
  return result;
}

function improves(
  current: number | undefined,
  candidate: number,
  direction: ScoreDirection,
): boolean {
  return current === undefined ||
    (direction === "higher" ? candidate > current : candidate < current);
}

export const useBestScores = create<BestScoresState>()(
  persist(
    (set, get) => ({
      bestScores: {},
      scopedBestScores: {},
      submitScore: (id, score, direction, explicitScope) => {
        if (!Number.isFinite(score)) return false;
        const scope = explicitScope ?? scoreScopeForExercise(id);
        const currentScoped = get().scopedBestScores[id]?.[scope];
        const isNewBest = improves(currentScoped, score, direction);

        const currentAggregate = get().bestScores[id];
        const improvesAggregate = improves(currentAggregate, score, direction);
        if (!isNewBest && !improvesAggregate) return false;

        set((state) => {
          const nextScoped = isNewBest
            ? {
                ...state.scopedBestScores,
                [id]: {
                  ...(state.scopedBestScores[id] ?? {}),
                  [scope]: score,
                },
              }
            : state.scopedBestScores;
          const nextAggregate = improvesAggregate
            ? { ...state.bestScores, [id]: score }
            : state.bestScores;
          return { scopedBestScores: nextScoped, bestScores: nextAggregate };
        });
        return isNewBest;
      },
      getBest: (id, explicitScope) => {
        const scope = explicitScope ?? scoreScopeForExercise(id);
        return get().scopedBestScores[id]?.[scope];
      },
    }),
    {
      ...accountPersistence<BestScoresState>("focus-lab-best-scores"),
      merge: (persisted, current) => {
        const saved = storedRecord(persisted);
        const aggregate = normalizeBestScores(saved.bestScores);
        const scoped = normalizeScopedBestScores(saved.scopedBestScores);

        // Preserve pre-scope local bests without pretending we know which
        // difficulty generated them.
        for (const [id, score] of Object.entries(aggregate)) {
          const exerciseId = id as ExerciseId;
          const historicalScope = normalizeScoreScopeForExercise(exerciseId, "legacy");
          const exercise = getExercise(exerciseId)!;
          const current = scoped[exerciseId]?.[historicalScope];
          if (improves(exercise.scoreDirection, current, score)) {
            scoped[exerciseId] = {
              ...(scoped[exerciseId] ?? {}),
              [historicalScope]: score,
            };
          }
        }

        return {
          ...current,
          bestScores: aggregate,
          scopedBestScores: scoped,
        };
      },
    },
  ),
);
