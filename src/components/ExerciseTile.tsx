import { Link } from "@tanstack/react-router";
import type { ExerciseMeta } from "../lib/exercises";
import { EXERCISE_ICONS } from "./Icons";
import { useBestScores } from "../store/useBestScores";
import { unlockAudio, play } from "../lib/neuralAudio";
import { EXERCISE_DIFFICULTY, difficultyLabel } from "../lib/exerciseLibrary";
import { preloadGame } from "../lib/gameRegistry";
import { useDifficulty } from "../store/useDifficulty";
import { scoreScopeForExercise } from "../lib/scoreScope";

interface Props {
  exercise: ExerciseMeta;
  /** compact = used inside the horizontal rail on the home page */
  compact?: boolean;
}

export function ExerciseTile({ exercise, compact = false }: Props) {
  const Icon = EXERCISE_ICONS[exercise.icon];
  const selectedDifficulty = useDifficulty((s) => s.difficulty);
  const scoreScope = scoreScopeForExercise(exercise.id, selectedDifficulty);
  const best = useBestScores((s) => s.getBest(exercise.id, scoreScope));
  const legacyBest = useBestScores((s) => s.scopedBestScores[exercise.id]?.legacy);
  const difficulty = EXERCISE_DIFFICULTY[exercise.id];

  return (
    <Link
      to="/play/$id" params={{ id: exercise.id }}
      onPointerEnter={() => { void preloadGame(exercise.id).catch(() => undefined); }}
      onFocus={() => { void preloadGame(exercise.id).catch(() => undefined); }}
      onClick={() => { unlockAudio(); play("tap"); }}
      className={[
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10",
        "bg-white/[0.03] backdrop-blur-xl transition-all duration-300 ease-out",
        "hover:-translate-y-1 hover:border-teal-500/35 hover:bg-white/[0.06] active:scale-[0.985]",
        compact ? "gap-3 p-4" : "gap-3.5 p-5",
      ].join(" ")}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: "radial-gradient(circle at 30% 15%, rgba(80,220,200,0.16), transparent 55%)" }}
      />

      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-900/40 to-teal-500/15 text-teal-900 ring-1 ring-teal-500/25 transition-transform duration-300 group-hover:scale-105">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="min-w-0 flex-1 truncate text-[10px] font-semibold uppercase tracking-widest text-teal-800/80">
              {exercise.category}
            </p>
            {difficulty !== "fixed" && (
              <span
                title={difficultyLabel(exercise.id)}
                className="shrink-0 rounded-full border border-teal-500/20 bg-teal-500/10 px-1.5 py-0.5 text-[9px] font-bold text-teal-800"
              >
                {difficulty === "adaptive" ? "متكيّف" : "مستوى"}
              </span>
            )}
          </div>
          <h3 className="truncate font-display text-base font-bold text-teal-900">{exercise.title}</h3>
        </div>
      </div>

      <p className={["relative text-sm leading-relaxed text-ink-soft", compact ? "line-clamp-2" : "line-clamp-3"].join(" ")}>
        {exercise.description}
      </p>

      <div className="relative mt-auto flex items-center justify-between gap-2 pt-1">
        {best !== undefined ? (
          <span className="font-numeric rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-500">
            أفضل {best} {exercise.scoreUnit}
          </span>
        ) : legacyBest !== undefined ? (
          <span
            title="عندك نتيجة محفوظة من قبل فصل مستويات الصعوبة"
            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold text-ink-soft"
          >
            سجل قديم محفوظ
          </span>
        ) : (
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
            جديد
          </span>
        )}
        <span className="flex items-center gap-1 text-sm font-bold text-teal-800">
          ابدأ
          <span className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
        </span>
      </div>
    </Link>
  );
}
