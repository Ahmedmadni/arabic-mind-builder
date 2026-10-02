import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExerciseId } from "../lib/exercises";
import { isYesterday, todayKey } from "../lib/dailyChallenge";

interface DailyChallengeState {
  lastCompletedDate: string | null;
  streak: number;
  reminderEnabled: boolean;
  completeIfToday: (exerciseId: ExerciseId, todayExerciseId: ExerciseId) => void;
  setReminderEnabled: (enabled: boolean) => void;
}

export const useDailyChallenge = create<DailyChallengeState>()(
  persist(
    (set, get) => ({
      lastCompletedDate: null,
      streak: 0,
      reminderEnabled: false,
      completeIfToday: (exerciseId, todayExerciseId) => {
        if (exerciseId !== todayExerciseId) return;
        const today = todayKey();
        const { lastCompletedDate, streak } = get();
        if (lastCompletedDate === today) return;
        const nextStreak = lastCompletedDate && isYesterday(lastCompletedDate) ? streak + 1 : 1;
        set({ lastCompletedDate: today, streak: nextStreak });
      },
      setReminderEnabled: (enabled) => set({ reminderEnabled: enabled }),
    }),
    accountPersistence<DailyChallengeState>("focus-lab-daily-challenge"),
  ),
);
