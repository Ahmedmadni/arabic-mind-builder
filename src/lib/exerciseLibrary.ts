import type { ExerciseId, ExerciseMeta } from "./exercises";

export type ExerciseDomain = "memory" | "attention" | "speed" | "flexibility" | "reasoning";
export type ExerciseStatusFilter = "all" | "played" | "unplayed";
export type DifficultyBehavior = "adaptive" | "manual" | "fixed";


export const EXERCISE_DIFFICULTY: Record<ExerciseId, DifficultyBehavior> = {
  "digit-span": "adaptive",
  sequence: "adaptive",
  "card-match": "fixed",
  stroop: "fixed",
  "mental-math": "adaptive",
  "reaction-time": "fixed",
  "word-recall": "fixed",
  "n-back": "manual",
  schulte: "fixed",
  "odd-one-out": "fixed",
  "go-no-go": "fixed",
  "mental-rotation": "fixed",
  anagram: "fixed",
  "spatial-span": "manual",
  "trail-switch": "fixed",
  "pattern-recall": "manual",
  "symbol-code": "manual",
  "rule-switch": "manual",
  "rapid-count": "manual",
  "reverse-span": "manual",
  "object-tracking": "manual",
  "planning-tower": "manual",
  "rule-discovery": "manual",
};

export function difficultyControlledCount(): number {
  return Object.values(EXERCISE_DIFFICULTY).filter((mode) => mode !== "fixed").length;
}

export function difficultyLabel(id: ExerciseId): string {
  const behavior = EXERCISE_DIFFICULTY[id];
  if (behavior === "adaptive") return "الصعوبة تتكيف مع مستواك";
  if (behavior === "manual") return "يتأثر بمستوى الصعوبة";
  return "قواعد صعوبة ثابتة";
}

export const EXERCISE_DOMAIN_LABELS: Record<ExerciseDomain, string> = {
  memory: "الذاكرة",
  attention: "الانتباه",
  speed: "السرعة",
  flexibility: "المرونة",
  reasoning: "الاستدلال",
};

export const EXERCISE_DOMAIN: Record<ExerciseId, ExerciseDomain> = {
  "digit-span": "memory",
  sequence: "memory",
  "card-match": "memory",
  stroop: "attention",
  "mental-math": "speed",
  "reaction-time": "speed",
  "word-recall": "memory",
  "n-back": "memory",
  schulte: "attention",
  "odd-one-out": "attention",
  "go-no-go": "attention",
  "mental-rotation": "flexibility",
  anagram: "flexibility",
  "spatial-span": "memory",
  "trail-switch": "flexibility",
  "pattern-recall": "memory",
  "symbol-code": "speed",
  "rule-switch": "flexibility",
  "rapid-count": "speed",
  "reverse-span": "memory",
  "object-tracking": "attention",
  "planning-tower": "reasoning",
  "rule-discovery": "reasoning",
};

export interface ExerciseLibraryFilter {
  query?: string;
  domain?: ExerciseDomain | "all";
  status?: ExerciseStatusFilter;
  playedIds?: ReadonlySet<ExerciseId>;
}

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("ar")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ");
}

export function filterExercises(
  exercises: readonly ExerciseMeta[],
  filter: ExerciseLibraryFilter,
): ExerciseMeta[] {
  const query = normalizeSearch(filter.query ?? "");
  const domain = filter.domain ?? "all";
  const status = filter.status ?? "all";
  const played = filter.playedIds ?? new Set<ExerciseId>();

  return exercises.filter((exercise) => {
    if (domain !== "all" && EXERCISE_DOMAIN[exercise.id] !== domain) return false;

    const hasPlayed = played.has(exercise.id);
    if (status === "played" && !hasPlayed) return false;
    if (status === "unplayed" && hasPlayed) return false;

    if (!query) return true;
    const haystack = normalizeSearch(
      [exercise.title, exercise.category, exercise.description, exercise.tip].join(" "),
    );
    return haystack.includes(query);
  });
}

export function countByDomain(exercises: readonly ExerciseMeta[]): Record<ExerciseDomain, number> {
  const counts: Record<ExerciseDomain, number> = {
    memory: 0,
    attention: 0,
    speed: 0,
    flexibility: 0,
    reasoning: 0,
  };
  for (const exercise of exercises) counts[EXERCISE_DOMAIN[exercise.id]] += 1;
  return counts;
}
