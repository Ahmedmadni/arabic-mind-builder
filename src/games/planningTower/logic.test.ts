import { describe, expect, it } from "vitest";
import {
  canMove,
  diskCountForDifficulty,
  initialTower,
  isSolved,
  isValidTower,
  moveDisk,
  optimalMovesForDisks,
  type TowerState,
} from "./logic";

describe("planning tower logic", () => {
  it("scales puzzle size by difficulty", () => {
    expect(diskCountForDifficulty("easy")).toBe(3);
    expect(diskCountForDifficulty("medium")).toBe(4);
    expect(diskCountForDifficulty("hard")).toBe(5);
  });

  it("builds a valid ordered start state", () => {
    const state = initialTower(4);
    expect(state).toEqual([[4, 3, 2, 1], [], []]);
    expect(isValidTower(state, 4)).toBe(true);
  });

  it("allows only smaller disks on larger disks", () => {
    let state = initialTower(3);
    expect(canMove(state, 0, 1)).toBe(true);
    state = moveDisk(state, 0, 1);
    expect(state).toEqual([[3, 2], [1], []]);
    expect(canMove(state, 0, 1)).toBe(false);
    expect(moveDisk(state, 0, 1)).toEqual(state);
    expect(isValidTower(state, 3)).toBe(true);
  });

  it("recognizes a solved tower", () => {
    const solved: TowerState = [[], [], [3, 2, 1]];
    expect(isSolved(solved, 3)).toBe(true);
    expect(isSolved([[1], [], [3, 2]], 3)).toBe(false);
  });

  it("reports the mathematical minimum moves for each size", () => {
    expect(optimalMovesForDisks(3)).toBe(7);
    expect(optimalMovesForDisks(4)).toBe(15);
    expect(optimalMovesForDisks(5)).toBe(31);
  });
});
