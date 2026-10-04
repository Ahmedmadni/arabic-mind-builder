export interface LeaderboardEntry {
  place: number;
  sessions_count: number;
  active_days: number;
  is_me: boolean;
}
export interface LeaderboardResult {
  rows: LeaderboardEntry[];
}
/** Per-week position is not a stable identifier. */
export function getLeaderboardLabel(entry: LeaderboardEntry): string {
  return entry.is_me ? "أنت" : `متدرّب ${entry.place}`;
}

/** Present weekly active days as real values with correct Arabic wording. */
export function formatActiveDays(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 7) return "عدد الأيام غير متاح";
  if (value === 0) return "لا توجد أيام نشطة هذا الأسبوع";
  if (value === 1) return "يوم نشط واحد خلال الأسبوع";
  if (value === 2) return "يومان نشطان خلال الأسبوع";
  return `${value} أيام نشطة خلال الأسبوع`;
}
