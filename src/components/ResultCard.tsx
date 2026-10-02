import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { ExerciseMeta } from "../lib/exercises";
import { getEncouragement } from "../lib/encouragement";
import { Button } from "./Button";
import { IconStar } from "./Icons";
import { InteractiveBrain } from "./brain/InteractiveBrain";
import { useEffect } from "react";
import { useBrainState } from "./brain/BrainStateContext";
import { play } from "../lib/neuralAudio";
import { useBestScores } from "../store/useBestScores";

interface ResultCardProps {
  exercise: ExerciseMeta;
  score: number;
  best: number | undefined;
  isNewBest: boolean;
  onRetry: () => void;
}

export function ResultCard({ exercise, score, best, isNewBest, onRetry }: ResultCardProps) {
  const storedBest = useBestScores((s) => s.bestScores[exercise.id]);
  const displayedBest = storedBest ?? best;
  const message = getEncouragement(isNewBest);
  const { setState } = useBrainState();

  useEffect(() => {
    setState("completed");
    play("complete");
    return () => setState("idle");
  }, [setState]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto flex w-full max-w-md flex-col items-center gap-6 overflow-hidden rounded-3xl border border-teal-500/25 bg-white/[0.03] p-7 text-center backdrop-blur-xl"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 -z-0 opacity-70">
        <InteractiveBrain
          size={220}
          interactive={false}
          stateOverride="completed"
          className="mx-auto"
        />
      </div>
      <div className="relative z-10 flex w-full flex-col items-center gap-6 pt-24">
        {isNewBest && (
          <span className="flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-bold text-amber-500">
            <IconStar className="size-3.5" />
            رقم قياسي جديد
          </span>
        )}

        <div>
          <p className="text-sm font-semibold text-ink-soft">{exercise.scoreLabel}</p>
          <p className="font-numeric text-6xl font-bold text-teal-900">{score}</p>
          <p className="text-sm text-ink-soft">{exercise.scoreUnit}</p>
        </div>

        <p className="font-display text-lg font-bold text-teal-900">{message}</p>

        {displayedBest !== undefined && (
          <p className="text-sm text-ink-soft">
            أفضل نتيجة ليك:{" "}
            <span className="font-numeric font-semibold text-teal-800">{displayedBest}</span>{" "}
            {exercise.scoreUnit}
          </p>
        )}

        <div className="w-full rounded-2xl border border-white/5 bg-white/[0.03] p-4 text-right">
          <p className="text-xs font-bold text-teal-800">هل تعلم؟</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{exercise.tip}</p>
          <p className="mt-3 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-ink-soft/75">
            نتائج التمارين لقياس أدائك في اللعبة ومتابعة تطورك فيها، وليست اختبار ذكاء أو تقييمًا طبيًا.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row-reverse">
          <Button variant="primary" className="flex-1" onClick={onRetry}>
            حاول تاني
          </Button>
          <Link
            to="/"
            className="flex flex-1 items-center justify-center rounded-2xl border border-white/10 px-6 py-3 font-display font-bold text-teal-900"
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
