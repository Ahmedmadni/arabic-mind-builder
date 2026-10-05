export interface RapidCountConfig {
  min: number;
  max: number;
  displayMs: number;
}

export function rapidCountConfig(difficulty: "easy" | "medium" | "hard"): RapidCountConfig {
  if (difficulty === "easy") return { min: 3, max: 7, displayMs: 1000 };
  if (difficulty === "hard") return { min: 6, max: 13, displayMs: 520 };
  return { min: 4, max: 10, displayMs: 720 };
}

export function createRapidCount(
  difficulty: "easy" | "medium" | "hard",
  random = Math.random,
): number {
  const { min, max } = rapidCountConfig(difficulty);
  const n = Math.min(0.999999999, Math.max(0, random()));
  return min + Math.floor(n * (max - min + 1));
}

export function createDotCells(count: number, random = Math.random): number[] {
  const safeCount = Math.max(1, Math.min(20, Math.floor(count)));
  const cells = Array.from({ length: 30 }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, safeCount);
}

export function countChoices(answer: number, random = Math.random): number[] {
  const pool = new Set<number>();
  for (let delta = 1; delta <= 5; delta++) {
    if (answer - delta >= 1) pool.add(answer - delta);
    pool.add(answer + delta);
  }
  const values = [...pool];
  for (let i = values.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  const choices = [answer, ...values.slice(0, 3)];
  for (let i = choices.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}
