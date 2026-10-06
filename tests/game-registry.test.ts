import { describe, expect, it } from "vitest";
import { EXERCISES } from "../src/lib/exercises";
import { GAME_COMPONENTS } from "../src/lib/gameRegistry";

describe("lazy game registry", () => {
  it("covers every catalog exercise exactly once", () => {
    expect(Object.keys(GAME_COMPONENTS).sort()).toEqual(
      EXERCISES.map((exercise) => exercise.id).sort(),
    );
  });

  it("stores lazy React components without eagerly invoking game modules", () => {
    for (const exercise of EXERCISES) {
      const component = GAME_COMPONENTS[exercise.id];
      expect(component).toBeTruthy();
      expect(typeof component).toBe("object");
    }
  });
});
