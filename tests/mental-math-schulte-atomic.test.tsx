import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMentalMath } from "../src/games/mentalMath/useMentalMath";
import { SchulteGame } from "../src/games/schulte/SchulteGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useHistory } from "../src/store/useHistory";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="final">{score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-03T10:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  useHistory.setState({ history: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("mental math atomic submissions", () => {
  it("does not count two submissions before state render and persists the last score at deadline", () => {
    const { result } = renderHook(() => useMentalMath());
    act(() => result.current.start());
    const answer = String(result.current.problem.answer);
    act(() => {
      for (const digit of answer) result.current.inputDigit(Number(digit));
      result.current.submit();
      result.current.submit();
    });
    expect(result.current.score).toBe(1);
    act(() => vi.advanceTimersByTime(60000));
    expect(result.current.phase).toBe("result");
    expect(result.current.score).toBe(1);
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("mental-math", 1, { isNewBest: true });
  });

  it("supports rapid digit inputs without losing characters while React batches updates", () => {
    const { result } = renderHook(() => useMentalMath());
    act(() => {
      result.current.start();
      result.current.inputDigit(1);
      result.current.inputDigit(2);
      result.current.inputDigit(3);
    });
    expect(result.current.input).toBe("123");
    act(() => { result.current.backspace(); result.current.inputDigit(4); });
    expect(result.current.input).toBe("124");
  });

  it("rejects hidden inputs and post-deadline answers, and ignores stale timers on retry", () => {
    const { result } = renderHook(() => useMentalMath());
    act(() => result.current.start());
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => result.current.inputDigit(3));
    expect(result.current.input).toBe("");
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    act(() => {
      vi.setSystemTime(Date.now() + 60001);
      result.current.inputDigit(7);
    });
    expect(result.current.phase).toBe("result");
    expect(result.current.score).toBe(0);
    expect(recordCompletion).toHaveBeenCalledTimes(1);
    act(() => result.current.start());
    expect(result.current.input).toBe("");
    expect(result.current.score).toBe(0);
    act(() => vi.advanceTimersByTime(501));
    expect(result.current.phase).toBe("playing");
  });
});

describe("Schulte final-tap and pause integrity", () => {
  it("records completion once even if the final cell receives a rapid duplicate tap", () => {
    render(<SchulteGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    for (let n = 1; n < 25; n++) fireEvent.click(screen.getByRole("button", { name: String(n) }));
    const final = screen.getByRole("button", { name: "25" });
    act(() => { fireEvent.click(final); fireEvent.click(final); });
    expect(recordCompletion).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("final")).toBeTruthy();
  });

  it("pauses on pagehide even if visibilitychange never fires", () => {
    render(<SchulteGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => { vi.advanceTimersByTime(1300); window.dispatchEvent(new Event("pagehide")); });
    expect(screen.getByText("متابعة التمرين")).toBeTruthy();
    act(() => vi.advanceTimersByTime(9000));
    expect(recordCompletion).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "متابعة التمرين" }));
    expect(screen.getByText(/التالي:/)).toBeTruthy();
  });
});
