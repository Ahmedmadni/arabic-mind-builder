export const TRAIL_PAIRS = 8;
export const TRAIL_SIZE = TRAIL_PAIRS * 2;
const LETTERS = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح"] as const;

export type TrailNode = { id: number; label: string; kind: "number" | "letter" };

export function trailNodes(): TrailNode[] {
  return Array.from({ length: TRAIL_SIZE }, (_, i) =>
    i % 2 === 0
      ? { id: i, label: String(i / 2 + 1), kind: "number" as const }
      : { id: i, label: LETTERS[(i - 1) / 2], kind: "letter" as const },
  );
}

/** Shuffle only locations, never the target ordering of the 16 nodes. */
export function randomTrailPositions(random = Math.random): number[] {
  const indices = Array.from({ length: TRAIL_SIZE }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const n = Math.min(0.999999999, Math.max(0, random()));
    const j = Math.floor(n * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

/** Every wrong tap carries a 2-second penalty; board length is fixed for comparable runs. */
export function scoreTrail(elapsedMs: number, mistakes: number): number {
  return Math.round((Math.max(0, elapsedMs) / 1000 + Math.max(0, mistakes) * 2) * 10) / 10;
}
