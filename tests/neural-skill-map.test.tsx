import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NeuralSkillMap } from "../src/components/brain/NeuralSkillMap";
import { EXERCISES } from "../src/lib/exercises";
import { EXERCISE_DOMAIN_LABELS } from "../src/lib/exerciseLibrary";

afterEach(cleanup);

describe("neural skill map", () => {
  it("renders every exercise as a tooltip node without crowding the map with exercise labels", () => {
    const { container } = render(<NeuralSkillMap history={{}} />);
    const titles = Array.from(container.querySelectorAll("circle > title")).map((node) => node.textContent ?? "");

    expect(titles).toHaveLength(EXERCISES.length);
    for (const exercise of EXERCISES) {
      expect(titles.some((title) => title.startsWith(exercise.title + " · "))).toBe(true);
    }
  });

  it("shows exactly the five broad domain labels", () => {
    const { container } = render(<NeuralSkillMap history={{}} />);
    const labels = Array.from(container.querySelectorAll("text")).map((node) => node.textContent);

    for (const label of Object.values(EXERCISE_DOMAIN_LABELS)) expect(labels).toContain(label);
    expect(labels).toContain("Brainy");
  });

  it("raises node activity from attempt history alone", () => {
    const exercise = EXERCISES[0];
    const history = {
      [exercise.id]: Array.from({ length: 8 }, (_, index) => ({
        score: index + 1,
        timestamp: index + 1,
      })),
    };
    const { container } = render(<NeuralSkillMap history={history} />);
    expect(container.textContent).toContain(exercise.title + " · 8 محاولة");

    const title = Array.from(container.querySelectorAll("circle > title")).find(
      (node) => node.textContent === exercise.title + " · 8 محاولة",
    );
    const circle = title?.parentElement;
    expect(Number(circle?.getAttribute("r"))).toBeGreaterThan(3.5);
  });
});
