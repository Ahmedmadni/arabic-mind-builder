import type { ExerciseId } from "./exercises";
import { EXERCISES } from "./exercises";
import type { SessionRecord } from "../store/useHistory";

export type AchievementId =
  | "first-step"
  | "explorer-5"
  | "explorer-all"
  | "sessions-10"
  | "sessions-50"
  | "sessions-100"
  | "streak-3"
  | "streak-7"
  | "streak-30"
  | "perfect-session"
  | "record-breaker"
  | "focused-day-3";

export interface AchievementMeta {
  id: AchievementId;
  title: string;
  description: string;
  emoji: string;
}

export const ACHIEVEMENTS: AchievementMeta[] = [
  { id: "first-step", title: "الخطوة الأولى", description: "أوّل تمرين تكمّله في المعمل.", emoji: "✨" },
  { id: "explorer-5", title: "مستكشف", description: "جرّب 5 تمارين مختلفة.", emoji: "🧭" },
  { id: "explorer-all", title: "خريطة كاملة", description: "جرّب كل التمارين مرة على الأقل.", emoji: "🗺️" },
  { id: "sessions-10", title: "10 جلسات", description: "أكملت 10 جلسات تدريبية.", emoji: "🔟" },
  { id: "sessions-50", title: "50 جلسة", description: "أكملت 50 جلسة تدريبية.", emoji: "🎯" },
  { id: "sessions-100", title: "100 جلسة", description: "أكملت 100 جلسة تدريبية.", emoji: "💯" },
  { id: "streak-3", title: "سلسلة 3 أيام", description: "3 أيام متتالية من التدريب.", emoji: "🔥" },
  { id: "streak-7", title: "أسبوع من الاستمرارية", description: "7 أيام متتالية من التدريب.", emoji: "🌟" },
  { id: "streak-30", title: "شهر من الاستمرارية", description: "30 يومًا متتاليًا من التدريب.", emoji: "🏆" },
  { id: "perfect-session", title: "أفضل أداء جديد", description: "حققت رقمًا شخصيًا جديدًا في تمرين.", emoji: "⚡" },
  { id: "record-breaker", title: "كاسر الأرقام", description: "5 أرقام قياسية شخصية.", emoji: "🚀" },
  { id: "focused-day-3", title: "يوم مركّز", description: "3 تمارين مختلفة في يوم واحد.", emoji: "🧠" },
];

export function getAchievement(id: AchievementId): AchievementMeta | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export interface AchievementContext {
  history: Partial<Record<ExerciseId, SessionRecord[]>>;
  streak: number;
  isNewBest: boolean;
  totalNewBests: number;
}

export function evaluateAchievements(ctx: AchievementContext): AchievementId[] {
  const unlocked: AchievementId[] = [];
  // Recovery can leave known exercise keys with empty arrays. These are not
  // completed games and must not trigger session/exploration achievements.
  const played = EXERCISES.map(({ id }) => (ctx.history[id] ?? []).filter(
    (record) => record && Number.isFinite(record.score) &&
      Number.isFinite(record.timestamp) && record.timestamp > 0,
  ));
  const totalSessions = played.reduce((sum, records) => sum + records.length, 0);
  const distinctExercises = played.filter((records) => records.length > 0).length;

  if (totalSessions >= 1) unlocked.push("first-step");
  if (distinctExercises >= 5) unlocked.push("explorer-5");
  if (distinctExercises >= EXERCISES.length) unlocked.push("explorer-all");
  if (totalSessions >= 10) unlocked.push("sessions-10");
  if (totalSessions >= 50) unlocked.push("sessions-50");
  if (totalSessions >= 100) unlocked.push("sessions-100");
  if (ctx.streak >= 3) unlocked.push("streak-3");
  if (ctx.streak >= 7) unlocked.push("streak-7");
  if (ctx.streak >= 30) unlocked.push("streak-30");
  if (ctx.isNewBest) unlocked.push("perfect-session");
  if (ctx.totalNewBests >= 5) unlocked.push("record-breaker");

  // Focused day: 3 distinct exercises today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStartMs = todayStart.getTime();
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextDayMs = tomorrow.getTime();
  const distinctToday = new Set<ExerciseId>();
  for (const exercise of EXERCISES) {
    if ((ctx.history[exercise.id] ?? []).some(
      (record) => record && Number.isFinite(record.score) &&
        Number.isFinite(record.timestamp) &&
        record.timestamp >= todayStartMs && record.timestamp < nextDayMs,
    )) distinctToday.add(exercise.id);
  }
  if (distinctToday.size >= 3) unlocked.push("focused-day-3");

  return unlocked;
}
