import { accountPersistence } from "../lib/accountStorage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AchievementId } from "../lib/achievements";

interface AchievementsState {
  unlocked: Partial<Record<AchievementId, number>>;
  totalNewBests: number;
  pendingToast: AchievementId[];
  unlock: (ids: AchievementId[]) => AchievementId[];
  incrementNewBests: () => number;
  shiftToast: () => AchievementId | undefined;
  isUnlocked: (id: AchievementId) => boolean;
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
    accountPersistence<AchievementsState>("focus-lab-achievements"),
  ),
);
