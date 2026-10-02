import type { ExerciseId } from "./exercises";

/** Stable original challenge rotation. Adding games must not retroactively reassign
 * a day's exercise or diverge clients using the original 13-game schedule.
 * New games remain in the catalog until a deliberate, versioned rotation rollout.
 */
const DAILY_ROTATION: readonly ExerciseId[] = [
  "digit-span", "sequence", "card-match", "stroop", "mental-math",
  "reaction-time", "word-recall", "n-back", "schulte", "odd-one-out",
  "go-no-go", "mental-rotation", "anagram",
];



function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar date key, e.g. "2026-07-21". */
export function todayKey(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Stable daily exercise for a local calendar key, without depending on the current clock. */
export function getExerciseForDay(dayKey: string): ExerciseId {
  const [year, month, day] = dayKey.split("-").map(Number);
  const epoch = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  const index = ((epoch % DAILY_ROTATION.length) + DAILY_ROTATION.length) % DAILY_ROTATION.length;
  return DAILY_ROTATION[index];
}

/** Deterministic exercise of the day for the user's local calendar date. */
export function getTodayExerciseId(date = new Date()): ExerciseId {
  return getExerciseForDay(todayKey(date));
}

/** A run is still current on its last active day and the following day only.
 * Historical and longest records stay stored even after a missed day. */
export function getVisibleStreak(lastDate: string | null, streak: number, calendarDay = todayKey()): number {
  if (!lastDate || !Number.isFinite(streak) || streak <= 0) return 0;
  const today = Date.parse(`${calendarDay}T00:00:00Z`);
  const last = Date.parse(`${lastDate}T00:00:00Z`);
  if (!Number.isFinite(today) || !Number.isFinite(last)) return 0;
  const differenceInDays = (today - last) / 86400000;
  return differenceInDays === 0 || differenceInDays === 1 ? Math.floor(streak) : 0;
}

/** True if `key` (YYYY-MM-DD) is exactly one calendar day before today. */
export function isYesterday(key: string, date = new Date()): boolean {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return key === todayKey(yesterday);
}
