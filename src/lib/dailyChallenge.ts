import { EXERCISES, type ExerciseId } from "./exercises";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar date key, e.g. "2026-07-21". */
export function todayKey(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function epochDay(date = new Date()): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

/** Deterministic exercise-of-the-day, same for everyone on a given calendar date. */
export function getTodayExerciseId(date = new Date()): ExerciseId {
  const index = epochDay(date) % EXERCISES.length;
  return EXERCISES[index].id;
}

/** True if `key` (YYYY-MM-DD) is exactly one calendar day before today. */
export function isYesterday(key: string, date = new Date()): boolean {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return key === todayKey(yesterday);
}
