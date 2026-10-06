import type { ExerciseId } from "./exercises";
import { EXERCISE_DIFFICULTY } from "./exerciseLibrary";
import { useDifficulty, type Difficulty } from "../store/useDifficulty";

export type ScoreScope = Difficulty | "fixed" | "legacy";

export const SCORE_SCOPES: readonly ScoreScope[] = [
  "legacy",
  "fixed",
  "easy",
  "medium",
  "hard",
] as const;

export function isScoreScope(value: unknown): value is ScoreScope {
  return typeof value === "string" && (SCORE_SCOPES as readonly string[]).includes(value);
}

/**
 * Fixed-rule games share one comparable score pool. Games whose rules or
 * adaptive starting point depend on difficulty keep separate easy/medium/hard
 * records. Historical records created before scoped scoring are "legacy".
 */
export function scoreScopeForExercise(
  id: ExerciseId,
  difficulty: Difficulty = useDifficulty.getState().difficulty,
): ScoreScope {
  return EXERCISE_DIFFICULTY[id] === "fixed" ? "fixed" : difficulty;
}

/**
 * Pre-scope data from a fixed-rule game is still comparable and can safely
 * join the fixed pool. Historical data from difficulty-sensitive games stays
 * legacy because its original level cannot be reconstructed.
 */
export function normalizeScoreScopeForExercise(
  id: ExerciseId,
  value: unknown,
): ScoreScope {
  if (isScoreScope(value)) {
    if (value === "legacy" && EXERCISE_DIFFICULTY[id] === "fixed") return "fixed";
    return value;
  }
  return EXERCISE_DIFFICULTY[id] === "fixed" ? "fixed" : "legacy";
}

export function scoreScopeLabel(scope: ScoreScope): string {
  if (scope === "fixed") return "قواعد ثابتة";
  if (scope === "legacy") return "نتيجة قديمة";
  if (scope === "easy") return "سهل";
  if (scope === "hard") return "صعب";
  return "متوسط";
}
