export type PegIndex = 0 | 1 | 2;
export type TowerState = [number[], number[], number[]];

export function diskCountForDifficulty(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 3;
  if (difficulty === "hard") return 5;
  return 4;
}

export function optimalMovesForDisks(disks: number): number {
  const safe = Math.max(1, Math.min(12, Math.floor(disks)));
  return 2 ** safe - 1;
}

/** Disk 1 is the smallest; each peg stores disks from bottom to top. */
export function initialTower(disks: number): TowerState {
  const safe = Math.max(1, Math.min(8, Math.floor(disks)));
  return [
    Array.from({ length: safe }, (_, index) => safe - index),
    [],
    [],
  ];
}

export function topDisk(state: TowerState, peg: PegIndex): number | undefined {
  const stack = state[peg];
  return stack[stack.length - 1];
}

export function canMove(state: TowerState, from: PegIndex, to: PegIndex): boolean {
  if (from === to) return false;
  const moving = topDisk(state, from);
  if (moving === undefined) return false;
  const target = topDisk(state, to);
  return target === undefined || moving < target;
}

export function moveDisk(state: TowerState, from: PegIndex, to: PegIndex): TowerState {
  if (!canMove(state, from, to)) return [
    [...state[0]],
    [...state[1]],
    [...state[2]],
  ];
  const next: TowerState = [[...state[0]], [...state[1]], [...state[2]]];
  const moving = next[from].pop();
  if (moving !== undefined) next[to].push(moving);
  return next;
}

export function isSolved(state: TowerState, disks: number): boolean {
  if (state[0].length !== 0 || state[1].length !== 0 || state[2].length !== disks) return false;
  return state[2].every((disk, index, stack) => index === 0 || stack[index - 1] > disk);
}

export function isValidTower(state: TowerState, disks: number): boolean {
  const all = [...state[0], ...state[1], ...state[2]];
  if (all.length !== disks) return false;
  if (new Set(all).size !== disks) return false;
  if (!all.every((disk) => Number.isInteger(disk) && disk >= 1 && disk <= disks)) return false;
  return state.every((peg) => peg.every((disk, index) => index === 0 || peg[index - 1] > disk));
}
