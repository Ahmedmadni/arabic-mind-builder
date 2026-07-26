import type { SessionRecord } from "../store/useHistory";
import { useDifficulty, difficultyFactor, difficultyOffset } from "../store/useDifficulty";

const MIN_SESSIONS_TO_ADAPT = 2;

function average(records: SessionRecord[]): number {
  return records.reduce((sum, r) => sum + r.score, 0) / records.length;
}

function currentDifficulty() {
  return useDifficulty.getState().difficulty;
}

/** Starting sequence length for Digit Span, calibrated to recent performance. */
export function getDigitSpanStartLength(recent: SessionRecord[], base = 3): number {
  const d = currentDifficulty();
  const adjustedBase = Math.max(2, base + difficultyOffset(d));
  if (recent.length < MIN_SESSIONS_TO_ADAPT) return adjustedBase;
  const avg = average(recent) * difficultyFactor(d);
  return Math.min(20, Math.max(adjustedBase, Math.round(avg)));
}

/** Starting round count for the Sequence game, calibrated to recent performance. */
export function getSequenceStartRounds(recent: SessionRecord[], base = 1): number {
  const d = currentDifficulty();
  const adjustedBase = Math.max(1, base + Math.max(0, difficultyOffset(d)));
  if (recent.length < MIN_SESSIONS_TO_ADAPT) return adjustedBase;
  const avg = average(recent) * difficultyFactor(d);
  return Math.min(15, Math.max(adjustedBase, Math.round(avg * 0.7)));
}

export type MathTier = "easy" | "medium" | "hard";

/** Mental Math difficulty tier, calibrated to recent correct-answer counts. */
export function getMentalMathTier(recent: SessionRecord[]): MathTier {
  const d = currentDifficulty();
  if (recent.length < MIN_SESSIONS_TO_ADAPT) return d;
  const avg = average(recent);
  let tier: MathTier;
  if (avg < 8) tier = "easy";
  else if (avg > 18) tier = "hard";
  else tier = "medium";
  // Shift by difficulty preference
  if (d === "easy" && tier === "hard") return "medium";
  if (d === "easy" && tier === "medium") return "easy";
  if (d === "hard" && tier === "easy") return "medium";
  if (d === "hard" && tier === "medium") return "hard";
  return tier;
}
