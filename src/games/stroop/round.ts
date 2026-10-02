import { STROOP_COLORS } from "./colors";

export interface StroopRound {
  wordId: number;
  inkId: number;
}

/** Return a legal puzzle without indefinite RNG retries. */
export function makeStroopRound(previousInkId?: number, random: () => number = Math.random): StroopRound {
  const draw = (max: number) => {
    const value = random();
    return Math.floor(Math.max(0, Math.min(Number.isFinite(value) ? value : 0, 0.999999999)) * max);
  };
  const wordId = STROOP_COLORS[draw(STROOP_COLORS.length)].id;
  const possibleInks = STROOP_COLORS.filter(
    ({ id }) => id !== wordId && id !== previousInkId,
  );
  if (possibleInks.length === 0) throw new Error("Stroop requires at least three available colors");
  return { wordId, inkId: possibleInks[draw(possibleInks.length)].id };
}
