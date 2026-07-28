import type { ExerciseId } from "./exercises";
import { useHistory } from "../store/useHistory";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { getTodayExerciseId } from "./dailyChallenge";
import { useActivityStreak } from "../store/useActivityStreak";
import { useAchievements } from "../store/useAchievements";
import { evaluateAchievements } from "./achievements";
import {
  pushSession,
  pushBestScore,
  pushAchievements,
  pushUserStats,
} from "./cloudSync";

export function recordCompletion(
  exerciseId: ExerciseId,
  score: number,
  opts: { isNewBest?: boolean } = {},
) {
  useHistory.getState().recordSession(exerciseId, score);
  useDailyChallenge.getState().completeIfToday(exerciseId, getTodayExerciseId());
  useActivityStreak.getState().markActiveToday();

  const achievementsStore = useAchievements.getState();
  const totalNewBests = opts.isNewBest
    ? achievementsStore.incrementNewBests()
    : achievementsStore.totalNewBests;

  const unlocked = evaluateAchievements({
    history: useHistory.getState().history,
    streak: useActivityStreak.getState().streak,
    isNewBest: Boolean(opts.isNewBest),
    totalNewBests,
  });
  const fresh = achievementsStore.unlock(unlocked);

  // Fire-and-forget cloud sync (offline-safe: errors are swallowed).
  void (async () => {
    try {
      await pushSession(exerciseId, score);
      if (opts.isNewBest) await pushBestScore(exerciseId, score);
      if (fresh.length) await pushAchievements(fresh);
      await pushUserStats();
    } catch {
      /* ignore — local state is source of truth */
    }
  })();
}
