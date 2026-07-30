import { Link } from "@tanstack/react-router";
import { EXERCISES } from "../lib/exercises";
import { ExerciseTile } from "./ExerciseTile";

/**
 * Home-page rail: horizontal snap carousel on mobile, tidy grid preview on desktop.
 */
export function ExerciseRail() {
  const preview = EXERCISES.slice(0, 6);

  return (
    <div className="relative">
      {/* Mobile: snap rail */}
      <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden">
        {EXERCISES.map((ex) => (
          <div key={ex.id} className="w-[78vw] max-w-[300px] shrink-0 snap-center">
            <ExerciseTile exercise={ex} compact />
          </div>
        ))}
      </div>

      {/* Desktop: grid preview */}
      <div className="hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {preview.map((ex) => (
          <ExerciseTile key={ex.id} exercise={ex} />
        ))}
      </div>

      <div className="mt-5 flex justify-center">
        <Link
          to="/exercises"
          className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-3 font-display text-sm font-bold text-teal-900 transition-colors hover:bg-white/[0.06]"
        >
          كل التمارين ({EXERCISES.length}) ←
        </Link>
      </div>
    </div>
  );
}
