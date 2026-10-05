export type Rule = "color" | "shape";
export type StimulusColor = "teal" | "coral";
export type StimulusShape = "circle" | "square";

export interface RuleSwitchTrial {
  rule: Rule;
  color: StimulusColor;
  shape: StimulusShape;
}

export function switchInterval(difficulty: "easy" | "medium" | "hard"): number {
  if (difficulty === "easy") return 5;
  if (difficulty === "hard") return 2;
  return 3;
}

export function ruleForTrial(
  trialIndex: number,
  difficulty: "easy" | "medium" | "hard",
): Rule {
  const interval = switchInterval(difficulty);
  return Math.floor(Math.max(0, trialIndex) / interval) % 2 === 0 ? "color" : "shape";
}

export function createTrial(
  trialIndex: number,
  difficulty: "easy" | "medium" | "hard",
  random = Math.random,
): RuleSwitchTrial {
  return {
    rule: ruleForTrial(trialIndex, difficulty),
    color: random() < 0.5 ? "teal" : "coral",
    shape: random() < 0.5 ? "circle" : "square",
  };
}

export function correctChoice(trial: RuleSwitchTrial): string {
  return trial.rule === "color" ? trial.color : trial.shape;
}
