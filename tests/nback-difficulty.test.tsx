import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NBackGame } from "../src/games/nBack/NBackGame";
import { useDifficulty } from "../src/store/useDifficulty";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/ResultCard", () => ({ ResultCard: () => null }));
vi.mock("../src/components/SynapsePulse", () => ({ SynapsePulse: () => null }));

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("N-back difficulty UI", () => {
  it("uses 1-back on easy", () => {
    useDifficulty.setState({ difficulty: "easy" });
    render(<NBackGame />);
    expect(screen.getByText(/الحرف السابق مباشرة/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    expect(screen.getByRole("button", { name: "مطابق للسابق" })).toBeTruthy();
  });

  it("uses 2-back on medium", () => {
    useDifficulty.setState({ difficulty: "medium" });
    render(<NBackGame />);
    expect(screen.getByText(/قبل خطوتين/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    expect(screen.getByRole("button", { name: "مطابق قبل خطوتين" })).toBeTruthy();
  });

  it("uses 3-back on hard", () => {
    useDifficulty.setState({ difficulty: "hard" });
    render(<NBackGame />);
    expect(screen.getByText(/قبل 3 خطوات/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    expect(screen.getByRole("button", { name: "مطابق قبل 3 خطوات" })).toBeTruthy();
  });
});
