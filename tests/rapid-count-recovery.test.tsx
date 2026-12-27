import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RapidCountGame } from "../src/games/rapidCount/RapidCountGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({
  StatsBar: ({ level, score }: { level: number; score: number }) => (
    <><output data-testid="round">{level}</output><output data-testid="score">{score}</output></>
  ),
}));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="result">{score}</output>,
}));

function start() {
  render(<RapidCountGame />);
  fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
}
function reveal() {
  act(() => vi.advanceTimersByTime(1000));
}
function answer(value = "3") {
  fireEvent.click(screen.getByRole("button", { name: value, exact: true }));
}
function hide() {
  act(() => window.dispatchEvent(new Event("pagehide")));
}
function resume() {
  fireEvent.click(screen.getByRole("button", { name: /إعادة عرض الجولة|متابعة التمرين/ }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useDifficulty.setState({ difficulty: "easy" });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Rapid Count accepted-answer recovery", () => {
  it("never replays a scored round when backgrounded during feedback", () => {
    start();
    reveal();
    const choice = screen.getByRole("button", { name: "3", exact: true });
    act(() => { fireEvent.click(choice); fireEvent.click(choice); });
    expect(screen.getByTestId("score").textContent).toBe("1");
    hide();
    resume();
    expect(screen.getByTestId("round").textContent).toBe("2");
    expect(screen.getByTestId("score").textContent).toBe("1");
    for (let i = 1; i < 10; i++) {
      reveal();
      answer();
      act(() => vi.advanceTimersByTime(420));
    }
    expect(screen.getByTestId("result").textContent).toBe("10");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("rapid-count", 10, { isNewBest: true });
  });

  it("preserves a wrong answer as an accepted round on resume", () => {
    start();
    reveal();
    const wrong = screen.getAllByRole("button").find((el) => /^\d+$/.test(el.textContent ?? "") && el.textContent !== "3");
    expect(wrong).toBeTruthy();
    fireEvent.click(wrong!);
    hide();
    resume();
    expect(screen.getByTestId("round").textContent).toBe("2");
    expect(screen.getByTestId("score").textContent).toBe("0");
  });

  it("replays an unanswered round without awarding points", () => {
    start();
    hide();
    resume();
    expect(screen.getByTestId("round").textContent).toBe("1");
    expect(screen.getByTestId("score").textContent).toBe("0");
    reveal();
    answer();
    expect(screen.getByTestId("score").textContent).toBe("1");
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("records the tenth answer immediately, before a reload or background event", () => {
    start();
    for (let i = 0; i < 9; i++) {
      reveal();
      answer();
      act(() => vi.advanceTimersByTime(420));
    }
    reveal();
    answer();
    // No advancing the cosmetic feedback timer: the session is already complete.
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("rapid-count", 10, { isNewBest: true });
    hide();
    act(() => vi.advanceTimersByTime(1000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("result").textContent).toBe("10");
  });
});
