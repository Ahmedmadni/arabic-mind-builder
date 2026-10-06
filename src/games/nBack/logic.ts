import type { Difficulty } from "../../store/useDifficulty";

export const N_BACK_LETTERS = ["ا", "ب", "ت", "ج", "ح", "د", "ر", "س", "ط", "ف", "ك", "م"] as const;

export function nBackLevel(difficulty: Difficulty): 1 | 2 | 3 {
  if (difficulty === "easy") return 1;
  if (difficulty === "hard") return 3;
  return 2;
}

function randomIndex(length: number, random: () => number): number {
  const value = random();
  const safe = Math.min(0.999999999, Math.max(0, Number.isFinite(value) ? value : 0));
  return Math.floor(safe * length);
}

export function isNBackMatch(history: readonly string[], current: string, n: number): boolean {
  if (!Number.isInteger(n) || n < 1 || history.length < n) return false;
  return history[history.length - n] === current;
}

export function pickNBackLetter(
  history: readonly string[],
  n: number,
  forceMatch: boolean,
  random: () => number = Math.random,
): string {
  const target = Number.isInteger(n) && n >= 1 && history.length >= n
    ? history[history.length - n]
    : null;

  if (target && forceMatch) return target;

  let index = randomIndex(N_BACK_LETTERS.length, random);
  let letter: string = N_BACK_LETTERS[index];
  if (target && letter === target) {
    index = (index + 1) % N_BACK_LETTERS.length;
    letter = N_BACK_LETTERS[index];
  }
  return letter;
}
