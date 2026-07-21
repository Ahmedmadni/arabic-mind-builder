import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { getExercise } from "../lib/exercises";
import { getTodayExerciseId, todayKey } from "../lib/dailyChallenge";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { EXERCISE_ICONS, IconBell, IconFlame } from "./Icons";

export function DailyChallengeCard() {
  const exercise = getExercise(getTodayExerciseId())!;
  const Icon = EXERCISE_ICONS[exercise.icon];
  const { lastCompletedDate, streak, reminderEnabled, setReminderEnabled } = useDailyChallenge();
  const isDoneToday = lastCompletedDate === todayKey();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  async function handleReminderToggle() {
    if (reminderEnabled) {
      setReminderEnabled(false);
      return;
    }

    setReminderEnabled(true);
    setNotice("هيفكّرك جوّه التطبيق كل ما تفتحه ولحد ما تخلّص تحدي اليوم.");

    if (typeof Notification === "undefined") return;
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        new Notification("معمل التركيز", { body: "تم تفعيل التذكير اليومي 🎉" });
      }
    } catch {
      // Notification permission is best-effort; the in-app banner still works either way.
    }
  }

  return (
    <div className="motion-safe:animate-fade-up relative overflow-hidden rounded-3xl bg-teal-900 p-6 text-paper shadow-card">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-paper/15 px-3 py-1 text-xs font-bold">تحدّي اليوم</span>
        <div className="flex items-center gap-3">
          {streak > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-500">
              <IconFlame className="size-3.5" />
              <span className="font-numeric">{streak}</span> يوم متتالي
            </span>
          )}
          <button
            type="button"
            onClick={handleReminderToggle}
            aria-pressed={reminderEnabled}
            aria-label="تذكير يومي"
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition-colors ${
              reminderEnabled ? "bg-amber-500 text-teal-950" : "bg-paper/15 text-paper hover:bg-paper/25"
            }`}
          >
            <IconBell className="size-3.5" />
            {reminderEnabled ? "التذكير شغّال" : "ذكّرني يوميًا"}
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-paper/10">
          <Icon className="size-6" />
        </span>
        <div>
          <h3 className="font-display text-xl font-extrabold text-paper">{exercise.title}</h3>
          <p className="mt-0.5 text-sm text-paper/75">{exercise.description}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <Link
          to={`/play/${exercise.id}`}
          className="rounded-2xl bg-amber-500 px-5 py-2.5 font-display text-sm font-bold text-teal-950 transition-colors hover:bg-amber-600"
        >
          {isDoneToday ? "العب تاني" : "ابدأ تحدّي اليوم"}
        </Link>
        {isDoneToday && (
          <span className="text-sm font-semibold text-amber-500">تم إنجاز تحدّي اليوم ✓</span>
        )}
      </div>

      {notice && <p className="mt-3 text-xs text-paper/70">{notice}</p>}
    </div>
  );
}
