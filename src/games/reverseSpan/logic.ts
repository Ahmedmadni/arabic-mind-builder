export function reverseSpanStartLength(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 3;
  if (difficulty === "hard") return 5;
  return 4;
}

export function reverseSpanDisplayMs(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 800;
  if (difficulty === "hard") return 560;
  return 680;
}

export function createDigitSequence(length: number, random = Math.random): number[] {
  const safeLength = Math.max(1, Math.min(14, Math.floor(length)));
  return Array.from({ length: safeLength }, () => {
    const n = Math.min(0.999999999, Math.max(0, random()));
    return Math.floor(n * 10);
  });
}

export function expectedReverse(sequence: number[]): number[] {
  return [...sequence].reverse();
}
