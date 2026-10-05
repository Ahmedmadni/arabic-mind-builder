import { describe, expect, it } from "vitest";
import {
  TRACKING_BALLS, TRACKING_ROUNDS, TRACKING_TARGETS,
  adjacentCells, createTrackingRound, trackingConfig,
} from "./logic";

describe("multiple-object tracking rules", () => {
  it("keeps the score scale fixed and difficulty changes motion", () => {
    expect(TRACKING_ROUNDS).toBe(5);
    expect(TRACKING_TARGETS).toBe(2);
    expect(trackingConfig("easy").steps).toBeLessThan(trackingConfig("hard").steps);
    expect(trackingConfig("easy").stepMs).toBeGreaterThan(trackingConfig("hard").stepMs);
  });

  it("moves exactly one ball into an empty adjacent cell per frame", () => {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      for (const seed of [0, 0.13, 0.5, 0.999999]) {
        const round = createTrackingRound(difficulty, () => seed);
        expect(round.initialPositions).toHaveLength(TRACKING_BALLS);
        expect(new Set(round.initialPositions).size).toBe(TRACKING_BALLS);
        expect(round.targetIds).toHaveLength(TRACKING_TARGETS);
        expect(new Set(round.targetIds).size).toBe(TRACKING_TARGETS);
        expect(round.frames).toHaveLength(trackingConfig(difficulty).steps);
        let before = round.initialPositions;
        for (const frame of round.frames) {
          expect(frame).toHaveLength(TRACKING_BALLS);
          expect(new Set(frame).size).toBe(TRACKING_BALLS);
          expect(frame.every((p) => p >= 0 && p < 9)).toBe(true);
          const changed = frame.map((pos, i) => i).filter((id) => frame[id] !== before[id]);
          expect(changed).toHaveLength(1);
          expect(adjacentCells(before[changed[0]], frame[changed[0]])).toBe(true);
          expect(before).not.toContain(frame[changed[0]]);
          before = frame;
        }
      }
    }
  });

  it("does not wrap across grid rows", () => {
    expect(adjacentCells(2, 3)).toBe(false);
    expect(adjacentCells(0, 3)).toBe(true);
    expect(adjacentCells(8, 5)).toBe(true);
  });

  it("keeps every generated board occupancy collision-free", () => {
    const round = createTrackingRound("hard", () => 0.73);
    expect(new Set(round.initialPositions).size).toBe(TRACKING_BALLS);
    for (const frame of round.frames) expect(new Set(frame).size).toBe(TRACKING_BALLS);
  });

  it("does not mutate the initial state when frames are generated", () => {
    const round = createTrackingRound("medium", () => 0.3);
    const original = [...round.initialPositions];
    round.frames[0][0] = 99;
    expect(round.initialPositions).toEqual(original);
  });
});
