import { Link } from "@tanstack/react-router";
import type { ExerciseMeta } from "../lib/exercises";
import { EXERCISE_ICONS } from "./Icons";
import { useBestScores } from "../store/useBestScores";

export function ExerciseCard({ exercise, index }: { exercise: ExerciseMeta; index: number }) {
  const Icon = EXERCISE_ICONS[exercise.icon];
  const best = useBestScores((s) => s.getBest(exercise.id));

  return (
    <Link
      to={`/play/${exercise.id}`}
      style={{ animationDelay: `${index * 60}ms` }}
      className="group motion-safe:animate-fade-up flex flex-col gap-4 rounded-3xl bg-paper-raised p-5 shadow-card transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-card-hover"
    >
      <div className="flex items-start justify-between">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-900 text-paper transition-transform duration-300 group-hover:scale-105">
          <Icon className="size-5.5" />
        </span>
        {best !== undefined && (
          <span className="font-numeric rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-600">
            أفضل نتيجة {best}
          </span>
        )}
      </div>

      <div>
        <p className="text-xs font-semibold text-teal-700">{exercise.category}</p>
        <h3 className="mt-0.5 font-display text-lg font-bold text-teal-900">{exercise.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{exercise.description}</p>
      </div>

      <span className="mt-auto flex items-center gap-1 text-sm font-bold text-teal-800">
        ابدأ التمرين
        <span className="transition-transform duration-300 group-hover:-translate-x-1 rtl:group-hover:translate-x-1">
          ←
        </span>
      </span>
    </Link>
  );
}
