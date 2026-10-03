import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ACHIEVEMENTS, type AchievementId } from "../lib/achievements";
import { nonNegativeInt, storedRecord } from "../lib/persistValidation";

interface AchievementsState {
  unlocked: Partial<Record<AchievementId, number>>;
  totalNewBests: number;
  pendingToast: AchievementId[];
  unlock: (ids: AchievementId[]) => AchievementId[];
  incrementNewBests: () => number;
  shiftToast: () => AchievementId | undefined;
  isUnlocked: (id: AchievementId) => boolean;
}

export function normalizeUnlockedAchievements(raw: unknown): Partial<Record<AchievementId, number>> {
  const valid = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
  const unlocked: Partial<Record<AchievementId, number>> = {};
  for (const [id, timestamp] of Object.entries(storedRecord(raw))) {
    if (
      valid.has(id as AchievementId) &&
      typeof timestamp === "number" && Number.isSafeInteger(timestamp) &&
      timestamp > 0 && timestamp <= 8_640_000_000_000_000
    ) unlocked[id as AchievementId] = timestamp;
  }
  return unlocked;
}

export const useAchievements = create<AchievementsState>()(
  persist(
    (set, get) => ({
      unlocked: {},
      totalNewBests: 0,
      pendingToast: [],
      unlock: (ids) => {
        const now = Date.now();
        const state = get();
        const fresh = ids.filter((id) => !state.unlocked[id]);
        if (fresh.length === 0) return [];
        set({
          unlocked: {
            ...state.unlocked,
            ...Object.fromEntries(fresh.map((id) => [id, now])),
          },
          pendingToast: [...state.pendingToast, ...fresh],
        });
        return fresh;
      },
      incrementNewBests: () => {
        const next = get().totalNewBests + 1;
        set({ totalNewBests: next });
        return next;
      },
      shiftToast: () => {
        const [head, ...rest] = get().pendingToast;
        if (!head) return undefined;
        set({ pendingToast: rest });
        return head;
      },
      isUnlocked: (id) => Boolean(get().unlocked[id]),
    }),
    {
      ...accountPersistence<AchievementsState>("focus-lab-achievements"),
      merge: (persisted, current) => {
        const source = storedRecord(persisted);
        return {
          ...current,
          unlocked: normalizeUnlockedAchievements(source.unlocked),
          totalNewBests: nonNegativeInt(source.totalNewBests),
          // Toasts are ephemeral and should never be replayed from an older session.
          pendingToast: [],
        };
      },
    },
  ),
);
