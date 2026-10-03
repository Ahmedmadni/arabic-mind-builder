import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isYesterday, todayKey } from "../lib/dailyChallenge";
import { nonNegativeInt, storedDayKey, storedRecord } from "../lib/persistValidation";

interface ActivityStreakState {
  lastActiveDate: string | null;
  streak: number;
  longestStreak: number;
  totalActiveDays: number;
  markActiveToday: () => { streakBefore: number; streakAfter: number; newDay: boolean };
}

export const useActivityStreak = create<ActivityStreakState>()(
  persist(
    (set, get) => ({
      lastActiveDate: null,
      streak: 0,
      longestStreak: 0,
      totalActiveDays: 0,
      markActiveToday: () => {
        const today = todayKey();
        const { lastActiveDate, streak, longestStreak, totalActiveDays } = get();
        if (lastActiveDate === today) {
          return { streakBefore: streak, streakAfter: streak, newDay: false };
        }
        const nextStreak = lastActiveDate && isYesterday(lastActiveDate) ? streak + 1 : 1;
        const nextLongest = Math.max(longestStreak, nextStreak);
        set({
          lastActiveDate: today,
          streak: nextStreak,
          longestStreak: nextLongest,
          totalActiveDays: totalActiveDays + 1,
        });
        return { streakBefore: streak, streakAfter: nextStreak, newDay: true };
      },
    }),
    {
      ...accountPersistence<ActivityStreakState>("focus-lab-activity-streak"),
      merge: (persisted, current) => {
        const source = storedRecord(persisted);
        const lastActiveDate = storedDayKey(source.lastActiveDate);
        const streak = lastActiveDate ? nonNegativeInt(source.streak) : 0;
        return {
          ...current,
          lastActiveDate,
          streak,
          longestStreak: Math.max(streak, nonNegativeInt(source.longestStreak)),
          totalActiveDays: nonNegativeInt(source.totalActiveDays),
        };
      },
    },
  ),
);
