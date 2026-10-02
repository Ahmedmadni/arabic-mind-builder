import { create } from "zustand";
import {
  getAccountScope,
  isCurrentScope,
  setAccountScope,
  setAccountWrites,
} from "./accountStorage";
import { useHistory } from "../store/useHistory";
import { useBestScores } from "../store/useBestScores";
import { useAchievements } from "../store/useAchievements";
import { useActivityStreak } from "../store/useActivityStreak";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { useDifficulty } from "../store/useDifficulty";
import { useSyncQueue, useSyncStatus } from "../store/useSyncQueue";

export const useProgressAccount = create(() => ({ userId: null as string | null, ready: false }));

export async function activateProgressAccount(userId: string | null) {
  if (getAccountScope().userId === userId && useProgressAccount.getState().ready) return;
  const expected = setAccountScope(userId);
  useProgressAccount.setState({ userId, ready: false });
  // Reset every store before loading the new owner's data, without overwriting it.
  setAccountWrites(false);
  try {
    useHistory.setState(useHistory.getInitialState(), true);
    useBestScores.setState(useBestScores.getInitialState(), true);
    useAchievements.setState(useAchievements.getInitialState(), true);
    useActivityStreak.setState(useActivityStreak.getInitialState(), true);
    useDailyChallenge.setState(useDailyChallenge.getInitialState(), true);
    useDifficulty.setState(useDifficulty.getInitialState(), true);
    useSyncQueue.setState(useSyncQueue.getInitialState(), true);
    useSyncStatus.setState({ phase: "idle", lastSyncedAt: null });
  } finally {
    setAccountWrites(true);
  }
  if (userId) {
    await Promise.all([
      useHistory.persist.rehydrate(),
      useBestScores.persist.rehydrate(),
      useAchievements.persist.rehydrate(),
      useActivityStreak.persist.rehydrate(),
      useDailyChallenge.persist.rehydrate(),
      useDifficulty.persist.rehydrate(),
      useSyncQueue.persist.rehydrate(),
    ]);
    if (!isCurrentScope(expected)) return;
    useAchievements.setState({ pendingToast: [] });
  }
  if (isCurrentScope(expected)) useProgressAccount.setState({ ready: true });
}
