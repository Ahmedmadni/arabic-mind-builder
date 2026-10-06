import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../src/components/Button";
import { DifficultyPicker } from "../src/components/DifficultyPicker";
import { SequenceGame } from "../src/games/sequence/SequenceGame";
import { useDifficulty } from "../src/store/useDifficulty";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/ResultCard", () => ({ ResultCard: () => null }));
vi.mock("../src/components/SynapsePulse", () => ({ SynapsePulse: () => null }));

beforeEach(() => {
  vi.useFakeTimers();
  useDifficulty.setState({ difficulty: "medium" });
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("mobile and visual accessibility controls", () => {
  it("explains difficulty scope and keeps three explicit radio choices", () => {
    render(<DifficultyPicker />);
    expect(screen.getByText(/يؤثر الاختيار على 13 من 23 تمرينًا/)).toBeTruthy();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(radios.every((radio) => radio.className.includes("min-h-12"))).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: /صعب/ }));
    expect(useDifficulty.getState().difficulty).toBe("hard");
  });

  it("keeps shared action buttons at a comfortable minimum touch height", () => {
    render(<Button>ابدأ</Button>);
    expect(screen.getByRole("button", { name: "ابدأ" }).className).toContain("min-h-12");
  });

  it("gives sequence pads non-color visual cues without changing their input labels", () => {
    render(<SequenceGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    const pads = [1, 2, 3, 4].map((number) =>
      screen.getByRole("button", { name: "لون " + number }),
    );
    expect(pads.map((pad) => pad.textContent)).toEqual(["●", "▲", "■", "◆"]);
  });
});
