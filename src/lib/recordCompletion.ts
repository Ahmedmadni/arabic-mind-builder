import type { ExerciseId } from "./exercises";
import { useHistory } from "../store/useHistory";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { getTodayExerciseId } from "./dailyChallenge";

export function recordCompletion(exerciseId: ExerciseId, score: number) {
  useHistory.getState().recordSession(exerciseId, score);
  useDailyChallenge.getState().completeIfToday(exerciseId, getTodayExerciseId());
}
