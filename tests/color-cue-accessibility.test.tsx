import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoNoGoGame } from "../src/games/goNoGo/GoNoGoGame";
import { StroopGame } from "../src/games/stroop/StroopGame";
import { STROOP_COLORS } from "../src/games/stroop/colors";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/ResultCard", () => ({ ResultCard: () => null }));
vi.mock("../src/components/SynapsePulse", () => ({ SynapsePulse: () => null }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("non-color visual cues", () => {
  it("shows a visible go symbol in addition to green", () => {
    render(<GoNoGoGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    const stimulus = screen.getByRole("button", { name: "إشارة خضراء، اضغط" });
    expect(stimulus.textContent).toContain("✓");
  });

  it("labels every Stroop answer button with visible text", () => {
    render(<StroopGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    for (const color of STROOP_COLORS) {
      const button = screen.getByRole("button", { name: color.name });
      expect(button.textContent).toContain(color.name);
    }
  });
});
