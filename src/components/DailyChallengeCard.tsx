import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { getExercise } from "../lib/exercises";
import { getExerciseForDay, getVisibleStreak } from "../lib/dailyChallenge";
import { useLocalDay } from "../hooks/useLocalDay";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { EXERCISE_ICONS, IconBell, IconFlame } from "./Icons";
import { unlockAudio, play } from "../lib/neuralAudio";
import { preloadGame } from "../lib/gameRegistry";

export function DailyChallengeCard() {
  const day = useLocalDay();
  const exercise = getExercise(getExerciseForDay(day))!;
  const Icon = EXERCISE_ICONS[exercise.icon];
  const { lastCompletedDate, streak, reminderEnabled, setReminderEnabled } = useDailyChallenge();
  const activeStreak = getVisibleStreak(lastCompletedDate, streak, day);
  const isDoneToday = lastCompletedDate === day;
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  function handleReminderToggle() {
    if (reminderEnabled) {
      setReminderEnabled(false);
      return;
    }
    setReminderEnabled(true);
    setNotice("هيظهر لك تنبيه داخل بطاقة تحدي اليوم في الرئيسية، من غير إشعارات للهاتف.");
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-teal-500/25 bg-gradient-to-br from-[rgba(15,58,50,0.6)] via-[rgba(20,50,45,0.4)] to-[rgba(245,182,74,0.08)] p-6 backdrop-blur-xl">
      {/* Neural line overlay */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="none">
        <defs>
          <linearGradient id="dc-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6bf0d6" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f5b64a" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path d="M0,60 Q80,20 200,60 T400,60" fill="none" stroke="url(#dc-line)" strokeWidth="1" />
        <path d="M0,100 Q120,140 240,100 T480,100" fill="none" stroke="url(#dc-line)" strokeWidth="0.8" strokeDasharray="2 4" />
      </svg>

      <div className="relative flex items-start justify-between gap-3">
        <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider text-teal-900">
          تحدّي اليوم
        </span>
        <div className="flex items-center gap-2">
          {activeStreak > 0 && (
            <span className="flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">
              <IconFlame className="size-3.5" />
              <span className="font-numeric">{activeStreak}</span> يوم
            </span>
          )}
          <button
            type="button"
            onClick={handleReminderToggle}
            aria-pressed={reminderEnabled}
            aria-label="إظهار تذكير داخل التطبيق"
            className={`flex min-h-11 items-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition-colors ${
              reminderEnabled ? "bg-amber-500 text-teal-950" : "border border-white/15 bg-white/[0.05] text-teal-900 hover:bg-white/[0.1]"
            }`}
          >
            <IconBell className="size-3.5" />
            {reminderEnabled ? "التذكير ظاهر" : "ذكّرني"}
          </button>
        </div>
      </div>

      <div className="relative mt-5 flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-teal-900 ring-1 ring-teal-500/30">
          <Icon className="size-7" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-800/80">{exercise.category}</p>
          <h3 className="font-display text-xl font-extrabold text-teal-900">{exercise.title}</h3>
          <p className="mt-0.5 text-sm text-ink-soft">{exercise.description}</p>
        </div>
      </div>

      <div className="relative mt-5 flex items-center gap-3">
        <Link
          to="/play/$id" params={{ id: exercise.id }}
          onPointerEnter={() => { void preloadGame(exercise.id).catch(() => undefined); }}
          onFocus={() => { void preloadGame(exercise.id).catch(() => undefined); }}
          onClick={() => { unlockAudio(); play("tap"); }}
          className="min-h-12 rounded-2xl bg-amber-500 px-5 py-2.5 font-display text-sm font-bold text-teal-950 shadow-[0_10px_30px_-10px_rgba(245,182,74,0.5)] transition-transform hover:scale-[1.02]"
        >
          {isDoneToday ? "العب تاني" : "ابدأ تحدّي اليوم"}
        </Link>
        {isDoneToday && (
          <span className="text-sm font-semibold text-teal-800">تم إنجاز تحدّي اليوم ✓</span>
        )}
      </div>

      {reminderEnabled && !isDoneToday && (
        <p className="relative mt-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-ink-soft" role="status">
          تحدّي اليوم مستنيك — ابدأ وقت ما يناسبك.
        </p>
      )}
      {notice && <p aria-live="polite" className="relative mt-3 text-xs text-ink-soft">{notice}</p>}
    </div>
  );
}
