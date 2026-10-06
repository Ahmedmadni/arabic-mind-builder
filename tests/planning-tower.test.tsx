import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlanningTowerGame } from "../src/games/planningTower/PlanningTowerGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({
  StatsBar: ({ score }: { score: number }) => <output>moves {score}</output>,
}));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score, onRetry }: { score: number; onRetry: () => void }) => (
    <div><output role="status">result {score}</output><button onClick={onRetry}>حاول تاني</button></div>
  ),
}));

beforeEach(() => {
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
  useDifficulty.setState({ difficulty: "easy" });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function peg(number: 1 | 2 | 3) {
  return screen.getByRole("button", { name: new RegExp("^العمود " + number) });
}
function move(from: 1 | 2 | 3, to: 1 | 2 | 3) {
  fireEvent.click(peg(from));
  fireEvent.click(peg(to));
}

describe("planning tower game", () => {
  it("solves the three-disk puzzle in the seven-move optimum and records once", () => {
    render(<PlanningTowerGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    move(1, 3);
    move(1, 2);
    move(3, 2);
    move(1, 3);
    move(2, 1);
    move(2, 3);
    move(1, 3);

    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("planning-tower", 7, { isNewBest: true });
    expect(screen.getByText("result 7")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "حاول تاني" }));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("does not count an illegal larger-on-smaller move", () => {
    render(<PlanningTowerGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    move(1, 2);
    expect(screen.getByText("moves 1")).toBeTruthy();

    fireEvent.click(peg(1));
    fireEvent.click(peg(2));

    expect(screen.getByText("moves 1")).toBeTruthy();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("reset returns the current difficulty puzzle to zero moves", () => {
    render(<PlanningTowerGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    move(1, 3);
    expect(screen.getByText("moves 1")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "إعادة البداية" }));
    expect(screen.getByText("moves 0")).toBeTruthy();
    expect(peg(1).getAttribute("aria-label")).toContain("القرص العلوي رقم 1");
  });
});
