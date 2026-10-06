import type { ExerciseId } from "./exercises";
import { useHistory } from "../store/useHistory";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { getTodayExerciseId } from "./dailyChallenge";
import { useActivityStreak } from "../store/useActivityStreak";
import { useAchievements } from "../store/useAchievements";
import { evaluateAchievements } from "./achievements";
import { syncProgress } from "./cloudSync";
import { getAccountScope } from "./accountStorage";
import { useProgressAccount } from "./progressAccount";
import { useSyncQueue } from "../store/useSyncQueue";
import { scoreScopeForExercise } from "./scoreScope";

export function recordCompletion(
  exerciseId: ExerciseId,
  score: number,
  opts: { isNewBest?: boolean } = {},
) {
  if (!getAccountScope().userId || !useProgressAccount.getState().ready || !Number.isFinite(score))
    return;
  const scoreScope = scoreScopeForExercise(exerciseId);
  const session = { id: crypto.randomUUID(), exerciseId, score, timestamp: Date.now(), scoreScope };
  useHistory.getState().recordSession(exerciseId, score, session.id, session.timestamp, scoreScope);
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
  achievementsStore.unlock(unlocked);
  useSyncQueue.getState().enqueue(session);
  void syncProgress();
}
