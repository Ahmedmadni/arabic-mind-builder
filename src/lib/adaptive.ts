import type { SessionRecord } from "../store/useHistory";

const MIN_SESSIONS_TO_ADAPT = 2;

function average(records: SessionRecord[]): number {
  return records.reduce((sum, r) => sum + r.score, 0) / records.length;
}

/** Starting sequence length for Digit Span, calibrated to recent performance. */
export function getDigitSpanStartLength(recent: SessionRecord[], base = 3): number {
  if (recent.length < MIN_SESSIONS_TO_ADAPT) return base;
  const avg = average(recent);
  return Math.min(20, Math.max(base, Math.round(avg)));
}

/** Starting round count for the Sequence game, calibrated to recent performance. */
export function getSequenceStartRounds(recent: SessionRecord[], base = 1): number {
  if (recent.length < MIN_SESSIONS_TO_ADAPT) return base;
  const avg = average(recent);
  return Math.min(15, Math.max(base, Math.round(avg * 0.7)));
}

export type MathTier = "easy" | "medium" | "hard";

/** Mental Math difficulty tier, calibrated to recent correct-answer counts. */
export function getMentalMathTier(recent: SessionRecord[]): MathTier {
  if (recent.length < MIN_SESSIONS_TO_ADAPT) return "medium";
  const avg = average(recent);
  if (avg < 8) return "easy";
  if (avg > 18) return "hard";
  return "medium";
}
