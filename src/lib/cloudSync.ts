import { supabase } from "../integrations/supabase/client";
import type { ExerciseId } from "./exercises";
import type { AchievementId } from "./achievements";
import { useHistory } from "../store/useHistory";
import { useBestScores } from "../store/useBestScores";
import { useAchievements } from "../store/useAchievements";
import { useActivityStreak } from "../store/useActivityStreak";
import { useDailyChallenge } from "../store/useDailyChallenge";

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function pushSession(exerciseId: ExerciseId, score: number) {
  const userId = await currentUserId();
  if (!userId) return;
  await supabase.from("sessions").insert({ user_id: userId, exercise_id: exerciseId, score });
}

export async function pushBestScore(exerciseId: ExerciseId, score: number) {
  const userId = await currentUserId();
  if (!userId) return;
  await supabase
    .from("best_scores")
    .upsert(
      { user_id: userId, exercise_id: exerciseId, score, updated_at: new Date().toISOString() },
      { onConflict: "user_id,exercise_id" },
    );
}

export async function pushAchievements(ids: AchievementId[]) {
  const userId = await currentUserId();
  if (!userId || ids.length === 0) return;
  await supabase
    .from("achievements")
    .upsert(
      ids.map((id) => ({ user_id: userId, achievement_id: id })),
      { onConflict: "user_id,achievement_id", ignoreDuplicates: true },
    );
}

export async function pushUserStats() {
  const userId = await currentUserId();
  if (!userId) return;
  const activity = useActivityStreak.getState();
  const daily = useDailyChallenge.getState();
  const ach = useAchievements.getState();
  await supabase.from("user_stats").upsert(
    {
      user_id: userId,
      streak: activity.streak,
      longest_streak: activity.longestStreak,
      total_active_days: activity.totalActiveDays,
      last_active_date: activity.lastActiveDate,
      total_new_bests: ach.totalNewBests,
      daily_streak: daily.streak,
      daily_last_completed: daily.lastCompletedDate,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

/**
 * Pull cloud state and merge into local stores.
 * Local values win when they represent MORE progress (offline-first).
 */
export async function hydrateFromCloud() {
  const userId = await currentUserId();
  if (!userId) return;

  const [bestRes, achRes, statsRes, sessionsRes] = await Promise.all([
    supabase.from("best_scores").select("exercise_id, score").eq("user_id", userId),
    supabase.from("achievements").select("achievement_id, unlocked_at").eq("user_id", userId),
    supabase.from("user_stats").select("*").eq("user_id", userId).maybeSingle(),
    supabase
      .from("sessions")
      .select("exercise_id, score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(500),
  ]);

  // Best scores: merge (local may already have progress)
  if (bestRes.data) {
    const bestStore = useBestScores.getState();
    const merged = { ...bestStore.bestScores };
    for (const row of bestRes.data) {
      const local = merged[row.exercise_id as ExerciseId];
      if (local === undefined) merged[row.exercise_id as ExerciseId] = Number(row.score);
    }
    useBestScores.setState({ bestScores: merged });
  }

  // Achievements: union
  if (achRes.data) {
    const achStore = useAchievements.getState();
    const merged = { ...achStore.unlocked };
    for (const row of achRes.data) {
      const key = row.achievement_id as AchievementId;
      if (!merged[key]) merged[key] = new Date(row.unlocked_at).getTime();
    }
    useAchievements.setState({ unlocked: merged });
  }

  // Stats: take max of local vs cloud
  if (statsRes.data) {
    const activity = useActivityStreak.getState();
    const daily = useDailyChallenge.getState();
    const ach = useAchievements.getState();
    useActivityStreak.setState({
      streak: Math.max(activity.streak, statsRes.data.streak ?? 0),
      longestStreak: Math.max(activity.longestStreak, statsRes.data.longest_streak ?? 0),
      totalActiveDays: Math.max(activity.totalActiveDays, statsRes.data.total_active_days ?? 0),
      lastActiveDate: activity.lastActiveDate ?? statsRes.data.last_active_date,
    });
    useDailyChallenge.setState({
      streak: Math.max(daily.streak, statsRes.data.daily_streak ?? 0),
      lastCompletedDate: daily.lastCompletedDate ?? statsRes.data.daily_last_completed,
    });
    useAchievements.setState({
      totalNewBests: Math.max(ach.totalNewBests, statsRes.data.total_new_bests ?? 0),
    });
  }

  // Sessions: fill history if local empty
  if (sessionsRes.data && sessionsRes.data.length) {
    const historyStore = useHistory.getState();
    const isEmpty = Object.keys(historyStore.history).length === 0;
    if (isEmpty) {
      const grouped: Record<string, { score: number; timestamp: number }[]> = {};
      for (const row of sessionsRes.data) {
        (grouped[row.exercise_id] ??= []).push({
          score: Number(row.score),
          timestamp: new Date(row.created_at).getTime(),
        });
      }
      useHistory.setState({ history: grouped as never });
    }
  }
}

export interface LeaderboardRow {
  user_id: string;
  sessions_count: number;
  total_score: number;
  last_session_at: string;
}

export async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc("get_leaderboard_weekly");
  if (error || !data) return [];
  return data as LeaderboardRow[];
}
