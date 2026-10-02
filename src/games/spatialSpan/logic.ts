import type { Difficulty } from "../../store/useDifficulty";

/** Nine visually separated locations; no identical consecutive steps. */
export const SPATIAL_PAD_COUNT = 9;
export const MAX_SPAN = 8;
export const INITIAL_SPAN = 2;

export function appendSpatialStep(sequence: readonly number[], random = Math.random): number[] {
  const previous = sequence[sequence.length - 1];
  const value = Math.min(0.999999999, Math.max(0, random()));
  const offset = Math.floor(value * (previous === undefined ? SPATIAL_PAD_COUNT : SPATIAL_PAD_COUNT - 1));
  const next = previous === undefined || offset < previous ? offset : offset + 1;
  return [...sequence, next];
}

export function spatialSequence(length: number, random = Math.random): number[] {
  let result: number[] = [];
  for (let i = 0; i < length; i++) result = appendSpatialStep(result, random);
  return result;
}

export function spatialDisplayMs(difficulty: Difficulty): number {
  return difficulty === "easy" ? 900 : difficulty === "hard" ? 510 : 680;
}
