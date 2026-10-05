import { EXERCISES, type ExerciseId } from "./exercises";
import { getExerciseForDay } from "./dailyChallenge";
import type { SessionRecord } from "../store/useHistory";

/** Grouping for training variety, not a clinical classification or diagnosis. */
type TrainingGroup = "memory" | "attention" | "flexibility";
const GROUP: Record<ExerciseId, TrainingGroup> = {
  "digit-span": "memory",
  "sequence": "memory",
  "card-match": "memory",
  "stroop": "attention",
  "mental-math": "attention",
  "reaction-time": "attention",
  "word-recall": "memory",
  "n-back": "memory",
  "schulte": "attention",
  "odd-one-out": "attention",
  "go-no-go": "attention",
  "mental-rotation": "flexibility",
  "anagram": "flexibility",
  "spatial-span": "memory",
  "trail-switch": "flexibility",
  "pattern-recall": "memory",
  "symbol-code": "attention",
  "rule-switch": "flexibility",
  "rapid-count": "attention",
  "reverse-span": "memory",
  "object-tracking": "attention",
  "planning-tower": "flexibility",
  "rule-discovery": "flexibility",
};

export interface TrainingStep {
  exerciseId: ExerciseId;
  reason: string;
  completed: boolean;
}

type History = Partial<Record<ExerciseId, SessionRecord[]>>;

function localDayIndex(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

/** A stable tie-breaker that varies by date without using Math.random or comparing game scores. */
function dailyTie(id: ExerciseId, day: string): number {
  let hash = 2166136261;
  for (const character of `${id}/${day}`) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function isValidRecord(record: SessionRecord): boolean {
  return Number.isFinite(record.timestamp) && record.timestamp > 0 && Number.isFinite(record.score);
}

/**
 * Select a fixed three-step mix for the calendar day:
 * 1. The existing daily challenge (never reassigned).
 * 2–3. Activities from different skill groups, preferring never-tried and
 * less-recent exercises, considering score direction only *within* a game.
 *
 * Today's results are excluded when ranking candidates so completing a step
 * cannot reshuffle the day's remaining recommendations.
 */
export function createDailyTrainingPlan(history: History, day: string): TrainingStep[] {
  const midnight = new Date(`${day}T00:00:00`);
  if (!Number.isFinite(midnight.getTime())) return [];
  const tomorrow = new Date(midnight);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayStart = midnight.getTime();
  const dayEnd = tomorrow.getTime();
  const currentCalendarIndex = localDayIndex(midnight);

  const todayId = getExerciseForDay(day);
  const candidates = EXERCISES.map((exercise) => {
    const all = (history[exercise.id] ?? []).filter(isValidRecord);
    const earlier = all.filter((r) => r.timestamp < dayStart).sort((a, b) => a.timestamp - b.timestamp);
    const latest = earlier[earlier.length - 1];
    const daysSince = latest
      ? Math.max(0, currentCalendarIndex - localDayIndex(new Date(latest.timestamp)))
      : 90;

    // Only relative *within-exercise* direction is used; unrelated score units
    // are never combined into a global intelligence / skill number.
    let stalled = false;
    if (earlier.length >= 6) {
      const six = earlier.slice(-6);
      const firstMean = six.slice(0, 3).reduce((a, r) => a + r.score, 0) / 3;
      const lastMean = six.slice(3).reduce((a, r) => a + r.score, 0) / 3;
      stalled = exercise.scoreDirection === "higher"
        ? lastMean <= firstMean
        : lastMean >= firstMean;
    }

    const priority = (earlier.length === 0 ? 150 : 0)
      + Math.min(daysSince, 30) * 2
      + 24 / (earlier.length + 1)
      + (stalled ? 12 : 0)
      + dailyTie(exercise.id, day);

    const reason = exercise.id === todayId
      ? "تحدي اليوم"
      : earlier.length === 0
        ? "مهارة لم تجرّبها بعد"
        : daysSince >= 7
          ? "لم تلعبها منذ فترة"
          : stalled
            ? "فرصة للتدرّب مرة أخرى"
            : "تنويع التمارين";

    return {
      exerciseId: exercise.id,
      group: GROUP[exercise.id],
      priority,
      reason,
      completed: all.some((r) => r.timestamp >= dayStart && r.timestamp < dayEnd),
    };
  });

  const selected: typeof candidates = [];
  const challenge = candidates.find((c) => c.exerciseId === todayId);
  if (!challenge) return [];
  selected.push(challenge);

  while (selected.length < 3 && selected.length < candidates.length) {
    const used = new Set(selected.map((s) => s.group));
    const available = candidates.filter((c) => !selected.some((s) => s.exerciseId === c.exerciseId));
    const diverse = available.filter((c) => !used.has(c.group));
    const pool = diverse.length > 0 ? diverse : available;
    if (pool.length === 0) break;
    pool.sort((a, b) => b.priority - a.priority || a.exerciseId.localeCompare(b.exerciseId));
    selected.push(pool[0]);
  }
  return selected.map(({ exerciseId, reason, completed }) => ({ exerciseId, reason, completed }));
}
