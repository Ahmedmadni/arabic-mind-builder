import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NBackGame } from "../src/games/nBack/NBackGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/SynapsePulse", () => ({ SynapsePulse: () => null }));
vi.mock("../src/components/StatsBar", () => ({
  StatsBar: ({ score, level }: { score: number; level: string }) => (
    <div><output data-testid="score">{score}</output><output data-testid="trial">{level}</output></div>
  ),
}));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="final">{score}</output>,
}));

const toggleHidden = (hidden: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.1); // all later trials match
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("N-Back tab visibility fairness", () => {
  it("holds the current trial while hidden and resumes the identical trial", () => {
    render(<StrictMode><NBackGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    expect(screen.getByTestId("trial").textContent).toBe("1/20");
    act(() => vi.advanceTimersByTime(1100));
    toggleHidden(true);
    expect(screen.getByRole("button", { name: "متابعة نفس المحاولة" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(99000));
    expect(recordCompletion).not.toHaveBeenCalled();
    toggleHidden(false);
    fireEvent.click(screen.getByRole("button", { name: "متابعة نفس المحاولة" }));
    expect(screen.getByTestId("trial").textContent).toBe("1/20");
    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByTestId("trial").textContent).toBe("2/20");
    expect(screen.getByTestId("score").textContent).toBe("0");
  });

  it("does not award a second point for a trial answered before it was hidden", () => {
    render(<NBackGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByTestId("trial").textContent).toBe("2/20");
    fireEvent.click(screen.getByRole("button", { name: "مطابق للسابق" }));
    expect(screen.getByTestId("score").textContent).toBe("1");
    toggleHidden(true);
    toggleHidden(false);
    fireEvent.click(screen.getByRole("button", { name: "متابعة نفس المحاولة" }));
    fireEvent.click(screen.getByRole("button", { name: "مطابق للسابق" }));
    expect(screen.getByTestId("score").textContent).toBe("1");
    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByTestId("score").textContent).toBe("1");
  });

  it("ignores hidden input, preserves the total 20 trials and records once", () => {
    render(<StrictMode><NBackGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    toggleHidden(true);
    act(() => vi.advanceTimersByTime(20000));
    expect(recordCompletion).not.toHaveBeenCalled();
    toggleHidden(false);
    fireEvent.click(screen.getByRole("button", { name: "متابعة نفس المحاولة" }));
    for (let i = 0; i < 20; i++) {
      act(() => vi.advanceTimersByTime(2200));
      if (i < 19) fireEvent.click(screen.getByRole("button", { name: "مطابق للسابق" }));
    }
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("n-back", 19, { isNewBest: true });
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("cleans up a paused trial timer on unmount", () => {
    const { unmount } = render(<NBackGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    toggleHidden(true);
    toggleHidden(false);
    fireEvent.click(screen.getByRole("button", { name: "متابعة نفس المحاولة" }));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
