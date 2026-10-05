import { Link } from "@tanstack/react-router";
import { EXERCISES, getExercise, type ExerciseId } from "../lib/exercises";
import { ExerciseTile } from "./ExerciseTile";

const HOME_PREVIEW_IDS: ExerciseId[] = [
  "digit-span",
  "stroop",
  "reaction-time",
  "rule-switch",
  "planning-tower",
  "object-tracking",
];

/**
 * Home-page preview: a short cross-domain sample instead of scrolling through
 * the full library. The complete searchable/filterable catalog lives at /exercises.
 */
export function ExerciseRail() {
  const preview = HOME_PREVIEW_IDS
    .map((id) => getExercise(id))
    .filter((exercise): exercise is NonNullable<typeof exercise> => Boolean(exercise));

  return (
    <div className="relative">
      <div className="page-rail flex snap-x snap-mandatory gap-4 pb-4 sm:hidden">
        {preview.map((exercise) => (
          <div key={exercise.id} className="w-[min(78vw,300px)] shrink-0 snap-start">
            <ExerciseTile exercise={exercise} compact />
          </div>
        ))}
      </div>

      <div className="hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {preview.map((exercise) => (
          <ExerciseTile key={exercise.id} exercise={exercise} />
        ))}
      </div>

      <div className="mt-5 flex flex-col items-center gap-2">
        <p className="text-xs text-ink-soft">مختارات من مجموعات تدريب مختلفة</p>
        <Link
          to="/exercises"
          className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-3 font-display text-sm font-bold text-teal-900 transition-colors hover:bg-white/[0.06]"
        >
          ابحث في كل التمارين ({EXERCISES.length}) ←
        </Link>
      </div>
    </div>
  );
}
