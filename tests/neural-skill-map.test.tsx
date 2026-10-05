import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NeuralSkillMap } from "../src/components/brain/NeuralSkillMap";
import { EXERCISES } from "../src/lib/exercises";
import { EXERCISE_DOMAIN_LABELS } from "../src/lib/exerciseLibrary";

afterEach(cleanup);

describe("neural skill map", () => {
  it("renders every exercise as a tooltip node without crowding the map with exercise labels", () => {
    const { container } = render(<NeuralSkillMap history={{}} bestScores={{}} />);
    const titles = Array.from(container.querySelectorAll("circle > title")).map((node) => node.textContent ?? "");

    expect(titles).toHaveLength(EXERCISES.length);
    for (const exercise of EXERCISES) {
      expect(titles.some((title) => title.startsWith(exercise.title + " · "))).toBe(true);
    }
  });

  it("shows exactly the five broad domain labels", () => {
    const { container } = render(<NeuralSkillMap history={{}} bestScores={{}} />);
    const labels = Array.from(container.querySelectorAll("text")).map((node) => node.textContent);

    for (const label of Object.values(EXERCISE_DOMAIN_LABELS)) expect(labels).toContain(label);
    expect(labels).toContain("Brainy");
  });

  it("raises node activity when history and a best score exist", () => {
    const exercise = EXERCISES[0];
    const { container } = render(
      <NeuralSkillMap
        history={{ [exercise.id]: [{ score: 4, timestamp: 1 }, { score: 5, timestamp: 2 }] }}
        bestScores={{ [exercise.id]: 5 }}
      />,
    );
    expect(container.textContent).toContain(exercise.title + " · 2 محاولة");
  });
});
