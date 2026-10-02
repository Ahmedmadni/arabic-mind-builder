import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoNoGoGame } from "../src/games/goNoGo/GoNoGoGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({
  StatsBar: ({ score }: { score: number }) => <output data-testid="score">{score}</output>,
}));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="final-score">{score}</output>,
}));

const hide = (value: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-02T12:00:00Z"));
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Go/No-Go interruption and duplicate scoring", () => {
  it("does not award unseen red circles and discards the hidden attempt", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99); // Every signal is red/no-go.
    render(<StrictMode><GoNoGoGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(1100));
    expect(screen.getByTestId("score").textContent).toBe("1");
    hide(true);
    expect(screen.getByText("تم إيقاف الجولة")).toBeTruthy();
    act(() => vi.advanceTimersByTime(60000));
    expect(recordCompletion).not.toHaveBeenCalled();
    hide(false);
    expect(screen.getByRole("button", { name: "ابدأ جولة جديدة" })).toBeTruthy();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("counts a signal only once when tapped repeatedly", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1); // Every signal is green/go.
    render(<GoNoGoGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    const button = screen.getByRole("button", { name: "إشارة خضراء، اضغط" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(screen.getByTestId("score").textContent).toBe("1");
    act(() => vi.advanceTimersByTime(1100));
    expect(screen.getByTestId("score").textContent).toBe("1");
  });

  it("starts a clean 30-second round after interruption and saves exactly once", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    render(<StrictMode><GoNoGoGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    hide(true);
    hide(false);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ جولة جديدة" }));
    expect(screen.getByTestId("score").textContent).toBe("0");
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
    expect(recordCompletion).toHaveBeenCalledWith("go-no-go", expect.any(Number), { isNewBest: true });
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("does not score a hidden prompt if expiration runs while backgrounded", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    render(<GoNoGoGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    hide(true);
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).not.toHaveBeenCalled();
  });
});
