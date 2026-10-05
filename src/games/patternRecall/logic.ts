export const PATTERN_GRID_SIZE = 16;
export const PATTERN_START_COUNT = 4;
export const PATTERN_MAX_COUNT = 10;

export function patternCountForLevel(level: number): number {
  return Math.min(PATTERN_MAX_COUNT, PATTERN_START_COUNT + Math.max(0, level - 1));
}

export function patternDisplayMs(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 1800;
  if (difficulty === "hard") return 900;
  return 1300;
}

export function createPattern(count: number, random = Math.random): number[] {
  const safeCount = Math.max(1, Math.min(PATTERN_GRID_SIZE, Math.floor(count)));
  const cells = Array.from({ length: PATTERN_GRID_SIZE }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, safeCount).sort((a, b) => a - b);
}

export function matchesPattern(target: number[], selected: number[]): boolean {
  if (target.length !== selected.length) return false;
  const a = [...target].sort((x, y) => x - y);
  const b = [...selected].sort((x, y) => x - y);
  return a.every((value, index) => value === b[index]);
}
