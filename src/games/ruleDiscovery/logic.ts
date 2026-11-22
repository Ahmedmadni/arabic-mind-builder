export type ReasoningDifficulty = "easy" | "medium" | "hard";

export interface ReasoningRound {
  values: number[];
  answer: number;
  choices: number[];
  rule: "arithmetic" | "alternating" | "multiply" | "growing-step";
}

function unit(random: () => number): number {
  const n = random();
  return Math.min(0.999999999, Math.max(0, Number.isFinite(n) ? n : 0));
}

function int(min: number, max: number, random: () => number): number {
  return min + Math.floor(unit(random) * (max - min + 1));
}

function shuffled<T>(values: T[], random: () => number): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(unit(random) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createChoices(answer: number, random: () => number = Math.random): number[] {
  const offsets = shuffled([1, 2, 3, 4, 5, 6, 8, 10], random);
  const candidates = new Set<number>([answer]);
  for (const offset of offsets) {
    if (candidates.size >= 4) break;
    const sign = unit(random) < 0.5 ? -1 : 1;
    const candidate = answer + sign * offset;
    if (candidate >= 0) candidates.add(candidate);
    if (candidates.size < 4 && answer - sign * offset >= 0) candidates.add(answer - sign * offset);
  }
  while (candidates.size < 4) candidates.add(answer + candidates.size + 1);
  return shuffled([...candidates].slice(0, 4), random);
}

function arithmetic(random: () => number): Omit<ReasoningRound, "choices"> {
  const start = int(1, 12, random);
  const step = int(2, 7, random);
  const values = Array.from({ length: 5 }, (_, index) => start + index * step);
  return { values, answer: start + 5 * step, rule: "arithmetic" };
}

function alternating(random: () => number): Omit<ReasoningRound, "choices"> {
  const start = int(2, 10, random);
  const a = int(1, 5, random);
  let b = int(2, 7, random);
  if (a === b) b = b === 7 ? 6 : b + 1;
  const values = [start];
  for (let index = 0; index < 5; index++) {
    values.push(values[values.length - 1] + (index % 2 === 0 ? a : b));
  }
  return { values: values.slice(0, 5), answer: values[5], rule: "alternating" };
}

function multiply(random: () => number): Omit<ReasoningRound, "choices"> {
  const start = int(1, 4, random);
  const factor = int(2, 3, random);
  const values = Array.from({ length: 4 }, (_, index) => start * factor ** index);
  return { values, answer: start * factor ** 4, rule: "multiply" };
}

function growingStep(random: () => number): Omit<ReasoningRound, "choices"> {
  const start = int(1, 7, random);
  const firstStep = int(1, 3, random);
  const growth = int(1, 3, random);
  const values = [start];
  let step = firstStep;
  for (let index = 0; index < 4; index++) {
    values.push(values[values.length - 1] + step);
    step += growth;
  }
  return { values, answer: values[values.length - 1] + step, rule: "growing-step" };
}

export function createReasoningRound(
  difficulty: ReasoningDifficulty,
  random: () => number = Math.random,
): ReasoningRound {
  const roll = unit(random);
  const base =
    difficulty === "easy"
      ? arithmetic(random)
      : difficulty === "medium"
        ? (roll < 0.5 ? arithmetic(random) : alternating(random))
        : roll < 0.34
          ? alternating(random)
          : roll < 0.67
            ? multiply(random)
            : growingStep(random);
  return { ...base, choices: createChoices(base.answer, random) };
}

export function isValidReasoningRound(round: ReasoningRound): boolean {
  return round.values.length >= 4 &&
    round.values.every(Number.isFinite) &&
    Number.isFinite(round.answer) &&
    round.choices.length === 4 &&
    new Set(round.choices).size === 4 &&
    round.choices.includes(round.answer) &&
    round.choices.every((value) => Number.isFinite(value) && value >= 0);
}
