import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { EXERCISE_ICONS } from "./Icons";
import { getExercise } from "../lib/exercises";
import { createDailyTrainingPlan } from "../lib/dailyTrainingPlan";
import { useLocalDay } from "../hooks/useLocalDay";
import { useHistory } from "../store/useHistory";
import { play, unlockAudio } from "../lib/neuralAudio";
import { preloadGame } from "../lib/gameRegistry";

export function DailyTrainingPlan() {
  const day = useLocalDay();
  const history = useHistory((s) => s.history);
  const steps = useMemo(() => createDailyTrainingPlan(history, day), [history, day]);
  const completedCount = steps.filter((s) => s.completed).length;
  const next = steps.find((s) => !s.completed);
  if (steps.length === 0) return null;

  return (
    <section
      aria-labelledby="daily-training-title"
      className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-bl from-teal-900/20 via-white/[0.025] to-amber-500/[0.06] p-5 shadow-card sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-teal-500/25 bg-teal-500/10 px-3 py-1 text-[11px] font-bold text-teal-800">
            3 تمارين · جلسة مقترحة
          </span>
          <h2 id="daily-training-title" className="font-display text-xl font-extrabold text-teal-900 sm:text-2xl">
            خطتك التدريبية لليوم
          </h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            تمارين متنوعة حسب سجل محاولاتك؛ تقدر تبدأ بأي تمرين، ومش مطلوب تخلصها بالترتيب.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 self-start rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
          <span className="font-numeric text-2xl font-extrabold text-teal-900">{completedCount}/{steps.length}</span>
          <span className="text-xs font-semibold text-ink-soft">تمارين<br/>مكتملة</span>
        </div>
      </div>

      <div
        className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-label="تقدم جلسة اليوم"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={completedCount}
      >
        <div
          className="h-full rounded-full bg-gradient-to-l from-teal-500 to-amber-500 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${Math.round((completedCount / steps.length) * 100)}%` }}
        />
      </div>

      <ol className="mt-5 grid gap-3 md:grid-cols-3">
        {steps.map((step, index) => {
          const exercise = getExercise(step.exerciseId);
          if (!exercise) return null;
          const Icon = EXERCISE_ICONS[exercise.icon];
          return (
            <li key={step.exerciseId} className={`flex min-w-0 flex-col rounded-2xl border p-4 ${step.completed ? "border-teal-500/35 bg-teal-500/10" : "border-white/10 bg-white/[0.035]"}`}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-xl border border-teal-500/20 bg-teal-500/10 text-teal-800">
                  <Icon className="size-5" />
                </span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${step.completed ? "bg-teal-500/20 text-teal-800" : "bg-white/10 text-ink-soft"}`}>
                  {step.completed ? "✓ مكتمل" : `التمرين ${index + 1}`}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-amber-500">{step.reason}</p>
              <h3 className="mt-1 font-display text-base font-extrabold text-teal-900">{exercise.title}</h3>
              <p className="mt-1 flex-1 text-xs leading-6 text-ink-soft">{exercise.description}</p>
              <Link
                to="/play/$id"
                params={{ id: exercise.id }}
                onPointerEnter={() => { void preloadGame(exercise.id).catch(() => undefined); }}
                onFocus={() => { void preloadGame(exercise.id).catch(() => undefined); }}
                onClick={() => { unlockAudio(); play("tap"); }}
                className="mt-4 flex min-h-11 items-center justify-center rounded-xl border border-teal-500/35 bg-teal-900/20 px-3 py-2 text-sm font-bold text-teal-800 transition-colors hover:bg-teal-500/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                aria-label={`${step.completed ? "إعادة" : "بدء"} تمرين ${exercise.title}`}
              >
                {step.completed ? "العب مرة أخرى" : "ابدأ التمرين"} <span aria-hidden="true" className="ms-1">←</span>
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-6 text-ink-soft">
          {completedCount === steps.length
            ? "ممتاز! أتممت جلسة اليوم المقترحة. يمكنك إعادة أي تمرين وقتما تشاء."
            : "يُحسب التمرين مكتملًا بعد تسجيل نتيجة واحدة فيه اليوم. لا تُعدّ هذه الخطة تقييمًا طبيًا."}
        </p>
        {next ? (
          <Link
            to="/play/$id"
            params={{ id: next.exerciseId }}
            onPointerEnter={() => { void preloadGame(next.exerciseId).catch(() => undefined); }}
            onFocus={() => { void preloadGame(next.exerciseId).catch(() => undefined); }}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-500 px-5 py-2 text-sm font-extrabold text-teal-950 hover:bg-amber-400"
            onClick={() => { unlockAudio(); play("tap"); }}
          >
            {completedCount ? "متابعة الخطة" : "ابدأ خطتي"} <span aria-hidden="true" className="ms-1">←</span>
          </Link>
        ) : (
          <Link to="/progress" className="inline-flex min-h-11 items-center rounded-xl bg-teal-500 px-5 py-2 text-sm font-bold text-teal-950">
            شاهد تقدمك ←
          </Link>
        )}
      </div>
    </section>
  );
}
