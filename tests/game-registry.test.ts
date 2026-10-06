import { describe, expect, it } from "vitest";
import { EXERCISES } from "../src/lib/exercises";
import { GAME_COMPONENTS, GAME_LOADERS } from "../src/lib/gameRegistry";

describe("lazy game registry", () => {
  it("covers every catalog exercise exactly once", () => {
    const ids = EXERCISES.map((exercise) => exercise.id).sort();
    expect(Object.keys(GAME_COMPONENTS).sort()).toEqual(ids);
    expect(Object.keys(GAME_LOADERS).sort()).toEqual(ids);
  });

  it("stores lazy React components without eagerly invoking game modules", () => {
    for (const exercise of EXERCISES) {
      const component = GAME_COMPONENTS[exercise.id];
      expect(component).toBeTruthy();
      expect(typeof component).toBe("object");
    }
  });
});
