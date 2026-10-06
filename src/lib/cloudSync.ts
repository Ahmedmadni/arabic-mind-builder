import { supabase } from "../integrations/supabase/client";
import type { TablesInsert } from "../integrations/supabase/types";
import { getExercise, type ExerciseId } from "./exercises";
import { ACHIEVEMENTS, type AchievementId } from "./achievements";
import { useHistory, MAX_RECORDS_PER_EXERCISE, type SessionRecord } from "../store/useHistory";
import { useBestScores } from "../store/useBestScores";
import { useAchievements } from "../store/useAchievements";
import { useActivityStreak } from "../store/useActivityStreak";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { useSyncQueue, useSyncStatus } from "../store/useSyncQueue";
import { getAccountScope, isCurrentScope, type AccountScope } from "./accountStorage";
import { useProgressAccount } from "./progressAccount";
import type { LeaderboardResult } from "./leaderboard";
import { isScoreScope, normalizeScoreScopeForExercise, type ScoreScope } from "./scoreScope";

function improves(direction: "higher" | "lower", current: number | undefined, candidate: number) {
  return current === undefined || (direction === "higher" ? candidate > current : candidate < current);
}

function assertCurrent(scope: AccountScope) {
  if (!scope.userId || !isCurrentScope(scope)) throw new Error("Account changed");
}

async function request<T>(
  scope: AccountScope,
  query: () => PromiseLike<{ data: T; error: unknown }>,
): Promise<T> {
  assertCurrent(scope);
  const result = await query();
  assertCurrent(scope);
  if (result.error) throw result.error;
  return result.data;
}

export function mergeDatedStreak(
  localDate: string | null,
  localStreak: number,
  cloudDate: string | null,
  cloudStreak: number,
) {
  if (!cloudDate || (localDate && localDate > cloudDate))
    return { date: localDate, streak: localStreak };
  if (!localDate || cloudDate > localDate) return { date: cloudDate, streak: cloudStreak };
  return { date: localDate, streak: Math.max(localStreak, cloudStreak) };
}

/** Read first, then merge only if all requests succeeded and the account is unchanged. */
export async function hydrateFromCloud(scope = getAccountScope()) {
  assertCurrent(scope);
  const userId = scope.userId!;
  const [bestRows, scopedBestRows, achievementRows, stats, sessions] = await Promise.all([
    request(scope, () =>
      supabase
        .from("best_scores")
        .select("exercise_id, score")
        .eq("user_id", userId)
        .abortSignal(AbortSignal.timeout(15000)),
    ),
    request(scope, () =>
      supabase
        .from("best_scores_by_difficulty")
        .select("exercise_id, score_scope, score")
        .eq("user_id", userId)
        .abortSignal(AbortSignal.timeout(15000)),
    ),
    request(scope, () =>
      supabase
        .from("achievements")
        .select("achievement_id, unlocked_at")
        .eq("user_id", userId)
        .abortSignal(AbortSignal.timeout(15000)),
    ),
    request(scope, () =>
      supabase
        .from("user_stats")
        .select("*")
        .eq("user_id", userId)
        .abortSignal(AbortSignal.timeout(15000))
        .maybeSingle(),
    ),
    request(scope, () =>
      supabase
        .from("sessions")
        .select("id, exercise_id, score, score_scope, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(500)
        .abortSignal(AbortSignal.timeout(15000)),
    ),
  ]);
  assertCurrent(scope);

  const bestState = useBestScores.getState();
  const best = { ...bestState.bestScores };
  const scopedBest = Object.fromEntries(
    Object.entries(bestState.scopedBestScores).map(([id, scopes]) => [id, { ...(scopes ?? {}) }]),
  ) as typeof bestState.scopedBestScores;

  // Legacy flat scores remain readable during the staged cutover. Fixed-rule
  // games can safely map them into "fixed"; difficulty-sensitive games keep
  // them in "legacy" because the originating level is unknowable.
  for (const row of bestRows ?? []) {
    const exercise = getExercise(row.exercise_id);
    const score = Number(row.score);
    if (!exercise || !Number.isFinite(score)) continue;
    if (improves(exercise.scoreDirection, best[exercise.id], score)) best[exercise.id] = score;

    const historicalScope = normalizeScoreScopeForExercise(exercise.id, "legacy");
    const localScoped = scopedBest[exercise.id]?.[historicalScope];
    if (improves(exercise.scoreDirection, localScoped, score)) {
      scopedBest[exercise.id] = {
        ...(scopedBest[exercise.id] ?? {}),
        [historicalScope]: score,
      };
    }
  }

  // New clients render and compare only scores from the same score scope.
  for (const row of scopedBestRows ?? []) {
    const exercise = getExercise(row.exercise_id);
    const score = Number(row.score);
    if (!exercise || !Number.isFinite(score) || !isScoreScope(row.score_scope)) continue;
    const scope = normalizeScoreScopeForExercise(exercise.id, row.score_scope);
    const local = scopedBest[exercise.id]?.[scope];
    if (improves(exercise.scoreDirection, local, score)) {
      scopedBest[exercise.id] = { ...(scopedBest[exercise.id] ?? {}), [scope]: score };
    }
    if (improves(exercise.scoreDirection, best[exercise.id], score)) best[exercise.id] = score;
  }
  useBestScores.setState({ bestScores: best, scopedBestScores: scopedBest });

  const unlocked = { ...useAchievements.getState().unlocked };
  for (const row of achievementRows ?? []) {
    if (!ACHIEVEMENTS.some((a) => a.id === row.achievement_id)) continue;
    const id = row.achievement_id as AchievementId;
    const time = Date.parse(row.unlocked_at);
    if (Number.isFinite(time)) unlocked[id] = Math.min(unlocked[id] ?? time, time);
  }
  useAchievements.setState({ unlocked });

  if (stats) {
    const activity = useActivityStreak.getState();
    const daily = useDailyChallenge.getState();
    const active = mergeDatedStreak(
      activity.lastActiveDate,
      activity.streak,
      stats.last_active_date,
      stats.streak,
    );
    const challenge = mergeDatedStreak(
      daily.lastCompletedDate,
      daily.streak,
      stats.daily_last_completed,
      stats.daily_streak,
    );
    useActivityStreak.setState({
      lastActiveDate: active.date,
      streak: active.streak,
      longestStreak: Math.max(activity.longestStreak, stats.longest_streak),
      totalActiveDays: Math.max(activity.totalActiveDays, stats.total_active_days),
    });
    useDailyChallenge.setState({ lastCompletedDate: challenge.date, streak: challenge.streak });
    useAchievements.setState({
      totalNewBests: Math.max(useAchievements.getState().totalNewBests, stats.total_new_bests),
    });
  }

  const history = { ...useHistory.getState().history };
  const grouped: Partial<Record<ExerciseId, SessionRecord[]>> = {};
  for (const row of sessions ?? []) {
    const exercise = getExercise(row.exercise_id);
    const timestamp = Date.parse(row.created_at);
    if (!exercise || !Number.isFinite(Number(row.score)) || !Number.isFinite(timestamp)) continue;
    (grouped[exercise.id] ??= []).push({
      id: row.id,
      score: Number(row.score),
      timestamp,
      scoreScope: normalizeScoreScopeForExercise(exercise.id, row.score_scope),
    });
  }
  for (const [id, records] of Object.entries(grouped)) {
    const exerciseId = id as ExerciseId;
    const byId = new Map<string, SessionRecord>();
    for (const record of [...(history[exerciseId] ?? []), ...records]) {
      byId.set(record.id ?? `legacy:${record.timestamp}:${record.score}`, record);
    }
    history[exerciseId] = [...byId.values()]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-MAX_RECORDS_PER_EXERCISE);
  }
  useHistory.setState({ history });
}

function statsSnapshot(userId: string): TablesInsert<"user_stats"> {
  const activity = useActivityStreak.getState();
  const daily = useDailyChallenge.getState();
  return {
    user_id: userId,
    streak: activity.streak,
    longest_streak: activity.longestStreak,
    total_active_days: activity.totalActiveDays,
    last_active_date: activity.lastActiveDate,
    total_new_bests: useAchievements.getState().totalNewBests,
    daily_streak: daily.streak,
    daily_last_completed: daily.lastCompletedDate,
    updated_at: new Date().toISOString(),
  };
}

async function pushStats(scope: AccountScope, local: TablesInsert<"user_stats">) {
  const remote = await request(scope, () =>
    supabase
      .from("user_stats")
      .select("*")
      .eq("user_id", scope.userId!)
      .abortSignal(AbortSignal.timeout(15000))
      .maybeSingle(),
  );
  if (!remote) {
    const inserted = await request(scope, () =>
      supabase
        .from("user_stats")
        .upsert(local, { onConflict: "user_id", ignoreDuplicates: true })
        .select("user_id")
        .abortSignal(AbortSignal.timeout(15000)),
    );
    if (!inserted?.length) throw new Error("Stats changed; retry sync");
    return;
  }
  const active = mergeDatedStreak(
    local.last_active_date ?? null,
    local.streak ?? 0,
    remote.last_active_date,
    remote.streak,
  );
  const daily = mergeDatedStreak(
    local.daily_last_completed ?? null,
    local.daily_streak ?? 0,
    remote.daily_last_completed,
    remote.daily_streak,
  );
  const merged: TablesInsert<"user_stats"> = {
    ...local,
    last_active_date: active.date,
    streak: active.streak,
    daily_last_completed: daily.date,
    daily_streak: daily.streak,
    longest_streak: Math.max(local.longest_streak ?? 0, remote.longest_streak),
    total_active_days: Math.max(local.total_active_days ?? 0, remote.total_active_days),
    total_new_bests: Math.max(local.total_new_bests ?? 0, remote.total_new_bests),
    updated_at: new Date(Math.max(Date.now(), Date.parse(remote.updated_at) + 1)).toISOString(),
  };
  // Compare-and-set: another device's newer stats must not be overwritten.
  const updated = await request(scope, () =>
    supabase
      .from("user_stats")
      .update(merged)
      .eq("user_id", scope.userId!)
      .eq("updated_at", remote.updated_at)
      .select("user_id")
      .abortSignal(AbortSignal.timeout(15000)),
  );
  if (!updated?.length) throw new Error("Stats changed; retry sync");
}

const running = new Map<number, Promise<void>>();

/** Single flight per account generation. Stable session IDs make every retry idempotent. */
export function syncProgress(): Promise<void> {
  const scope = getAccountScope();
  if (!scope.userId || !useProgressAccount.getState().ready) return Promise.resolve();
  const existing = running.get(scope.generation);
  if (existing) return existing;
  const task = (async () => {
    useSyncStatus.setState({ phase: "syncing" });
    try {
      await hydrateFromCloud(scope);
      while (isCurrentScope(scope) && useSyncQueue.getState().pending.length > 0) {
        const pending = useSyncQueue.getState().pending.slice(0, 100);
        const bestState = useBestScores.getState();
        const best = { ...bestState.bestScores };
        const scopedBest = bestState.scopedBestScores;
        const achievements = { ...useAchievements.getState().unlocked };
        const stats = statsSnapshot(scope.userId!);
        await request(scope, () =>
          supabase
            .from("sessions")
            .upsert(
              pending.map((s) => ({
                id: s.id,
                user_id: scope.userId!,
                exercise_id: s.exerciseId,
                score: s.score,
                score_scope: s.scoreScope,
                created_at: new Date(s.timestamp).toISOString(),
              })),
              { onConflict: "id", ignoreDuplicates: true },
            )
            .abortSignal(AbortSignal.timeout(15000)),
        );

        const syncedScopes = new Set<string>();
        for (const session of pending) {
          const key = `${session.exerciseId}\u0000${session.scoreScope}`;
          if (syncedScopes.has(key)) continue;
          syncedScopes.add(key);

          const exerciseId = session.exerciseId;
          const scoreScope: ScoreScope = session.scoreScope;
          const score = scopedBest[exerciseId]?.[scoreScope];
          const exercise = getExercise(exerciseId);
          if (score === undefined || !Number.isFinite(score) || !exercise) continue;

          const row = {
            user_id: scope.userId!,
            exercise_id: exerciseId,
            score_scope: scoreScope,
            score,
            updated_at: new Date().toISOString(),
          };
          await request(scope, () =>
            supabase
              .from("best_scores_by_difficulty")
              .upsert(row, {
                onConflict: "user_id,exercise_id,score_scope",
                ignoreDuplicates: true,
              })
              .abortSignal(AbortSignal.timeout(15000)),
          );
          await request(scope, () => {
            const update = supabase
              .from("best_scores_by_difficulty")
              .update({ score, updated_at: row.updated_at })
              .eq("user_id", scope.userId!)
              .eq("exercise_id", exerciseId)
              .eq("score_scope", scoreScope);
            return (
              exercise.scoreDirection === "higher"
                ? update.lt("score", score)
                : update.gt("score", score)
            ).abortSignal(AbortSignal.timeout(15000));
          });
        }

        // Keep the legacy aggregate table updated so an old deployed client
        // remains usable during the staged cutover. New UI never uses this
        // cross-difficulty value as its personal best.
        for (const exerciseId of new Set(pending.map((s) => s.exerciseId))) {
          const score = best[exerciseId];
          const exercise = getExercise(exerciseId);
          if (score === undefined || !Number.isFinite(score) || !exercise) continue;
          const row = {
            user_id: scope.userId!,
            exercise_id: exerciseId,
            score,
            updated_at: new Date().toISOString(),
          };
          await request(scope, () =>
            supabase
              .from("best_scores")
              .upsert(row, { onConflict: "user_id,exercise_id", ignoreDuplicates: true })
              .abortSignal(AbortSignal.timeout(15000)),
          );
          // Only improve the server value, even when two devices write concurrently.
          await request(scope, () => {
            const update = supabase
              .from("best_scores")
              .update({ score, updated_at: row.updated_at })
              .eq("user_id", scope.userId!)
              .eq("exercise_id", exerciseId);
            return (
              exercise.scoreDirection === "higher"
                ? update.lt("score", score)
                : update.gt("score", score)
            ).abortSignal(AbortSignal.timeout(15000));
          });
        }
        const rows = Object.entries(achievements).map(([id, time]) => ({
          user_id: scope.userId!,
          achievement_id: id,
          unlocked_at: new Date(time!).toISOString(),
        }));
        if (rows.length)
          await request(scope, () =>
            supabase
              .from("achievements")
              .upsert(rows, { onConflict: "user_id,achievement_id", ignoreDuplicates: true })
              .abortSignal(AbortSignal.timeout(15000)),
          );
        await pushStats(scope, stats);
        assertCurrent(scope);
        useSyncQueue.getState().acknowledge(pending.map((s) => s.id));
      }
      if (isCurrentScope(scope))
        useSyncStatus.setState({ phase: "idle", lastSyncedAt: Date.now() });
    } catch {
      if (isCurrentScope(scope)) useSyncStatus.setState({ phase: "error" });
    } finally {
      running.delete(scope.generation);
    }
  })();
  running.set(scope.generation, task);
  return task;
}

/** Only invoke the privacy-preserving V2 RPC; never download raw leaderboard user IDs. */
export async function fetchLeaderboard(userId: string): Promise<LeaderboardResult> {
  if (!userId) return { rows: [] };
  const v2 = await supabase.rpc("get_leaderboard_weekly_v2");
  if (v2.error) throw v2.error;
  return {
    rows: (v2.data ?? []).map(({ place, sessions_count, active_days, is_me }) => ({
      place, sessions_count, active_days, is_me,
    })),
  };
}
