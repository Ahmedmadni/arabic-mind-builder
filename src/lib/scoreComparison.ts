import type { ScoreDirection } from "./exercises";

export type PerformanceTrend = "improved" | "same" | "declined";

export interface ScoreComparison {
  trend: PerformanceTrend;
  magnitude: number;
}

export function compareScores(
  current: number,
  previous: number,
  direction: ScoreDirection,
): ScoreComparison | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  const signed = direction === "higher" ? current - previous : previous - current;
  const magnitude = Math.abs(signed);
  if (magnitude < 1e-9) return { trend: "same", magnitude: 0 };
  return { trend: signed > 0 ? "improved" : "declined", magnitude };
}

export function formatScoreMagnitude(value: number): string {
  if (!Number.isFinite(value)) return "";
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
