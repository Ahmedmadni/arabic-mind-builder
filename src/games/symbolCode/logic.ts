export const SYMBOLS = ["◆", "●", "▲", "■", "★", "✦"] as const;

export function symbolCountForDifficulty(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 4;
  if (difficulty === "hard") return 6;
  return 5;
}

export function createSymbolMap(count: number, random = Math.random): Record<string, number> {
  const symbols = SYMBOLS.slice(0, Math.max(2, Math.min(SYMBOLS.length, Math.floor(count))));
  const digits = Array.from({ length: 9 }, (_, i) => i + 1);
  for (let i = digits.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return Object.fromEntries(symbols.map((symbol, index) => [symbol, digits[index]]));
}

export function choicesForAnswer(answer: number, random = Math.random): number[] {
  const pool = Array.from({ length: 9 }, (_, i) => i + 1).filter((n) => n !== answer);
  for (let i = pool.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const choices = [answer, ...pool.slice(0, 3)];
  for (let i = choices.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}
