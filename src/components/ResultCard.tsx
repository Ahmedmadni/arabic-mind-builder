import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { ExerciseMeta } from "../lib/exercises";
import { getEncouragement } from "../lib/encouragement";
import { Button } from "./Button";
import { IconStar } from "./Icons";
import { InteractiveBrain } from "./brain/InteractiveBrain";
import { useEffect, useMemo } from "react";
import { useBrainState } from "./brain/BrainStateContext";
import { play } from "../lib/neuralAudio";
import { useBestScores } from "../store/useBestScores";
import { getSessionScoreScope, useHistory } from "../store/useHistory";
import { useLocalDay } from "../hooks/useLocalDay";
import { createDailyTrainingPlan } from "../lib/dailyTrainingPlan";
import { getExercise } from "../lib/exercises";
import { compareScores, formatScoreMagnitude } from "../lib/scoreComparison";
import { scoreScopeForExercise, scoreScopeLabel } from "../lib/scoreScope";
import { preloadGame } from "../lib/gameRegistry";
import { useDifficulty } from "../store/useDifficulty";

interface ResultCardProps {
  exercise: ExerciseMeta;
  score: number;
  best: number | undefined;
  isNewBest: boolean;
  onRetry: () => void;
}

export function ResultCard({ exercise, score, best, isNewBest, onRetry }: ResultCardProps) {
  const selectedDifficulty = useDifficulty((s) => s.difficulty);
  const scoreScope = scoreScopeForExercise(exercise.id, selectedDifficulty);
  const storedBest = useBestScores((s) => s.getBest(exercise.id, scoreScope));
  const legacyBest = useBestScores((s) => s.scopedBestScores[exercise.id]?.legacy);
  const displayedBest = storedBest ?? best;
  const message = getEncouragement(isNewBest);
  const { setState } = useBrainState();
  const day = useLocalDay();
  const history = useHistory((s) => s.history);
  const trainingPlan = useMemo(() => createDailyTrainingPlan(history, day), [day, history]);
  const exerciseRecords = (history[exercise.id] ?? []).filter(
    (record) => getSessionScoreScope(record, exercise.id) === scoreScope,
  );
  const latestRecord = exerciseRecords[exerciseRecords.length - 1];
  const previousRecord = latestRecord?.score === score
    ? exerciseRecords[exerciseRecords.length - 2]
    : latestRecord;
  const comparison = previousRecord
    ? compareScores(score, previousRecord.score, exercise.scoreDirection)
    : null;
  const onDailyPlan = trainingPlan.some((step) => step.exerciseId === exercise.id);
  const nextStep = trainingPlan.find((step) => !step.completed);
  const nextExercise = nextStep ? getExercise(nextStep.exerciseId) : undefined;
  const completedCount = trainingPlan.filter((step) => step.completed).length;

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
            {scoreScope === "fixed" ? "أفضل نتيجة ليك" : `أفضل نتيجة — ${scoreScopeLabel(scoreScope)}`}:{" "}
            <span className="font-numeric font-semibold text-teal-800">{displayedBest}</span>{" "}
            {exercise.scoreUnit}
          </p>
        )}

        {displayedBest === undefined && legacyBest !== undefined && (
          <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-6 text-ink-soft">
            عندك نتيجة قديمة <span className="font-numeric font-bold text-teal-800">{legacyBest}</span>{" "}
            {exercise.scoreUnit} من قبل فصل مستويات الصعوبة. أول محاولة جديدة هتبدأ سجلًا مستقلًا لهذا المستوى.
          </p>
        )}

        {comparison && (
          <p
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
              comparison.trend === "improved"
                ? "border-teal-500/30 bg-teal-500/10 text-teal-800"
                : comparison.trend === "declined"
                  ? "border-coral-500/25 bg-coral-500/10 text-coral-500"
                  : "border-white/10 bg-white/[0.03] text-ink-soft"
            }`}
          >
            {comparison.trend === "improved"
              ? `تحسّن عن المحاولة السابقة بـ ${formatScoreMagnitude(comparison.magnitude)} ${exercise.scoreUnit}`
              : comparison.trend === "declined"
                ? `تراجع عن المحاولة السابقة بفارق ${formatScoreMagnitude(comparison.magnitude)} ${exercise.scoreUnit}`
                : "نفس نتيجة المحاولة السابقة"}
          </p>
        )}

        <div className="w-full rounded-2xl border border-white/5 bg-white/[0.03] p-4 text-right">
          <p className="text-xs font-bold text-teal-800">هل تعلم؟</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{exercise.tip}</p>
          <p className="mt-3 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-ink-soft/75">
            نتائج التمارين لقياس أدائك في اللعبة ومتابعة تطورك فيها، وليست اختبار ذكاء أو تقييمًا طبيًا.
          </p>
        </div>

        {onDailyPlan && (
          <section className="w-full rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-right" aria-label="تقدم خطتك اليومية">
            <p className="text-xs font-bold text-teal-900">خطتك اليومية · {completedCount} من {trainingPlan.length}</p>
            <p className="mt-1 text-xs leading-6 text-ink-soft">
              {nextExercise
                ? `تم تسجيل محاولتك. التمرين المقترح التالي: ${nextExercise.title}.`
                : "أتممت تمارين خطتك المقترحة لليوم. يمكنك الاطلاع على سجل تقدمك."}
            </p>
            {nextExercise ? (
              <Link
                to="/play/$id"
                params={{ id: nextExercise.id }}
                onPointerEnter={() => { void preloadGame(nextExercise.id).catch(() => undefined); }}
                onFocus={() => { void preloadGame(nextExercise.id).catch(() => undefined); }}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-teal-950 transition-colors hover:bg-amber-400"
              >
                متابعة الخطة: {nextExercise.title} ←
              </Link>
            ) : (
              <Link to="/progress" className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-teal-500 px-4 py-2 text-sm font-bold text-teal-950">
                عرض التقدم ←
              </Link>
            )}
          </section>
        )}

        <div className="flex w-full flex-col gap-3 sm:flex-row-reverse">
          <Button variant="primary" className="flex-1" onClick={onRetry}>
            حاول تاني
          </Button>
          <Link
            to="/"
            className="flex min-h-12 flex-1 items-center justify-center rounded-2xl border border-white/10 px-6 py-3 font-display font-bold text-teal-900"
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
