import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { ExerciseMeta } from "../lib/exercises";
import { EXERCISE_ICONS } from "./Icons";
import { useBestScores } from "../store/useBestScores";
import { unlockAudio, play } from "../lib/neuralAudio";

export function ExerciseCard({ exercise, index }: { exercise: ExerciseMeta; index: number }) {
  const Icon = EXERCISE_ICONS[exercise.icon];
  const best = useBestScores((s) => s.getBest(exercise.id));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={`/play/${exercise.id}`}
        onClick={() => { unlockAudio(); play("tap"); }}
        className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 ease-out hover:-translate-y-1 hover:border-teal-500/30 hover:bg-white/[0.05] hover:shadow-card-hover"
      >
        {/* Ambient glow */}
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-8 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: "radial-gradient(circle at 30% 20%, rgba(80,220,200,0.15), transparent 55%)" }}
        />

        <div className="relative flex items-start justify-between">
          <span className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-900/40 to-teal-500/15 text-teal-900 ring-1 ring-teal-500/25 transition-transform duration-300 group-hover:scale-105">
            <Icon className="size-6" />
            <span className="pointer-events-none absolute inset-0 rounded-2xl bg-teal-500/10 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100" />
          </span>
          {best !== undefined && (
            <span className="font-numeric rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-500">
              أفضل {best}
            </span>
          )}
        </div>

        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-800/80">{exercise.category}</p>
          <h3 className="mt-1 font-display text-lg font-bold text-teal-900">{exercise.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{exercise.description}</p>
        </div>

        <span className="relative mt-auto flex items-center gap-1 text-sm font-bold text-teal-800">
          ابدأ التمرين
          <span className="transition-transform duration-300 group-hover:-translate-x-1 rtl:group-hover:translate-x-1">
            ←
          </span>
        </span>
      </Link>
    </motion.div>
  );
}
