export const TRACKING_BALLS = 6;
export const TRACKING_TARGETS = 2;
export const TRACKING_ROUNDS = 5;

export type TrackingDifficulty = "easy" | "medium" | "hard";
export interface TrackingConfig { previewMs: number; stepMs: number; steps: number }
export interface TrackingRound {
  initialPositions: number[];
  targetIds: number[];
  frames: number[][];
}
export function trackingConfig(difficulty: TrackingDifficulty): TrackingConfig {
  switch (difficulty) {
    case "easy": return { previewMs: 2300, stepMs: 760, steps: 6 };
    case "hard": return { previewMs: 1400, stepMs: 430, steps: 13 };
    default: return { previewMs: 1800, stepMs: 580, steps: 9 };
  }
}
function indexOfRandom(length: number, random: () => number): number {
  const n = random();
  return Math.floor(Math.min(0.999999999, Math.max(0, Number.isFinite(n) ? n : 0)) * length);
}
function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = indexOfRandom(i + 1, random);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function adjacentCells(a: number, b: number): boolean {
  return a >= 0 && a < 9 && b >= 0 && b < 9 &&
    Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) +
      Math.abs(a % 3 - b % 3) === 1;
}

/**
 * Six indistinguishable balls slide into vacant neighboring 3x3 cells.
 * One ball moves at a time; no overlap, teleporting or impossible crossing.
 * Identity persists by array index and is never written onto the ball UI.
 */
export function createTrackingRound(
  difficulty: TrackingDifficulty,
  random: () => number = Math.random,
): TrackingRound {
  const positions = shuffle(Array.from({ length: 9 }, (_, i) => i), random).slice(0, TRACKING_BALLS);
  const targetIds = shuffle(Array.from({ length: TRACKING_BALLS }, (_, i) => i), random)
    .slice(0, TRACKING_TARGETS);
  const initialPositions = [...positions];
  const frames: number[][] = [];
  let previousId = -1;
  let previousPosition = -1;
  for (let step = 0; step < trackingConfig(difficulty).steps; step++) {
    const occupied = new Set(positions);
    const legal: Array<{ id: number; to: number }> = [];
    positions.forEach((from, id) => {
      for (const to of [from - 3, from + 3, from - 1, from + 1]) {
        if (adjacentCells(from, to) && !occupied.has(to)) legal.push({ id, to });
      }
    });
    const withoutUndo = legal.filter(({ id, to }) => id !== previousId || to !== previousPosition);
    const choices = withoutUndo.length ? withoutUndo : legal;
    if (!choices.length) throw new Error("Tracking board has no legal slides");
    const move = choices[indexOfRandom(choices.length, random)];
    previousId = move.id;
    previousPosition = positions[move.id];
    positions[move.id] = move.to;
    frames.push([...positions]);
  }
  return { initialPositions, targetIds, frames };
}
