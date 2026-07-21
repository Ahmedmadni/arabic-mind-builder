import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { ExerciseMeta } from "../lib/exercises";
import { getEncouragement } from "../lib/encouragement";
import { Button } from "./Button";
import { IconStar } from "./Icons";

interface ResultCardProps {
  exercise: ExerciseMeta;
  score: number;
  best: number | undefined;
  isNewBest: boolean;
  onRetry: () => void;
}

export function ResultCard({ exercise, score, best, isNewBest, onRetry }: ResultCardProps) {
  const message = getEncouragement(isNewBest);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto flex w-full max-w-sm flex-col items-center gap-6 rounded-3xl bg-paper-raised p-7 text-center shadow-card"
    >
      {isNewBest && (
        <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-600">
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

      {best !== undefined && (
        <p className="text-sm text-ink-soft">
          أفضل نتيجة ليك: <span className="font-numeric font-semibold text-teal-800">{best}</span>{" "}
          {exercise.scoreUnit}
        </p>
      )}

      <div className="w-full rounded-2xl bg-teal-50 p-4 text-right">
        <p className="text-xs font-bold text-teal-800">هل تعلم؟</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{exercise.tip}</p>
      </div>

      <div className="flex w-full flex-col gap-3 sm:flex-row-reverse">
        <Button variant="primary" className="flex-1" onClick={onRetry}>
          حاول تاني
        </Button>
        <Link to="/" className="flex-1">
          <Button variant="ghost" className="w-full">
            الرئيسية
          </Button>
        </Link>
      </div>
    </motion.div>
  );
}
