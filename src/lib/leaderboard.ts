export interface LeaderboardEntry {
  place: number;
  sessions_count: number;
  active_days: number;
  is_me: boolean;
}
export interface LeaderboardResult {
  rows: LeaderboardEntry[];
  compatibilityMode: boolean;
}
/** Per-week position is not a stable identifier. */
export function getLeaderboardLabel(entry: LeaderboardEntry): string {
  return entry.is_me ? "أنت" : `متدرّب ${entry.place}`;
}
