import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OddOneOutGame } from "../src/games/oddOneOut/OddOneOutGame";
import { MentalRotationGame } from "../src/games/mentalRotation/MentalRotationGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({
  StatsBar: ({ score }: { score: number }) => <output data-testid="score">{score}</output>,
}));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score, onRetry }: { score: number; onRetry: () => void }) => (
    <><output data-testid="final">{score}</output><button onClick={onRetry}>إعادة التجربة</button></>
  ),
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-03T10:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("atomic timed visual puzzles", () => {
  it("does not count rapid double-taps in odd-one-out, even with batched events", () => {
    render(<StrictMode><OddOneOutGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    const odd = screen.getByRole("button", { name: "الرمز 1" });
    act(() => { fireEvent.click(odd); fireEvent.click(odd); });
    expect(screen.getByTestId("score").textContent).toBe("1");
    act(() => vi.advanceTimersByTime(250));
    fireEvent.click(screen.getByRole("button", { name: "الرمز 1" }));
    expect(screen.getByTestId("score").textContent).toBe("2");
  });

  it("submits the latest odd-one-out score exactly once at expiry", () => {
    render(<OddOneOutGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    fireEvent.click(screen.getByRole("button", { name: "الرمز 1" }));
    act(() => vi.advanceTimersByTime(45000));
    expect(screen.getByTestId("final").textContent).toBe("1");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("odd-one-out", 1, { isNewBest: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("locks mental-rotation feedback and prevents duplicate answer scoring", () => {
    render(<StrictMode><MentalRotationGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    const correct = screen.getByRole("button", { name: "انعكاس" }); // random=0 -> mirrored
    act(() => { fireEvent.click(correct); fireEvent.click(correct); });
    expect(screen.getByTestId("score").textContent).toBe("1");
    act(() => vi.advanceTimersByTime(300));
    fireEvent.click(screen.getByRole("button", { name: "انعكاس" }));
    expect(screen.getByTestId("score").textContent).toBe("2");
  });

  it("saves the last rotation answer when the timer expires, once", () => {
    render(<MentalRotationGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    fireEvent.click(screen.getByRole("button", { name: "انعكاس" }));
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByTestId("final").textContent).toBe("1");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("mental-rotation", 1, { isNewBest: true });
  });

  it("ignores hidden-page taps and refuses credit after wall-clock expiration", () => {
    render(<OddOneOutGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    fireEvent.click(screen.getByRole("button", { name: "الرمز 1" }));
    expect(screen.getByTestId("score").textContent).toBe("0");
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    vi.setSystemTime(Date.now() + 45001);
    fireEvent.click(screen.getByRole("button", { name: "الرمز 1" }));
    expect(screen.getByTestId("final").textContent).toBe("0");
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("invalidates previous round callbacks on retry", () => {
    render(<OddOneOutGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    fireEvent.click(screen.getByRole("button", { name: "الرمز 1" }));
    act(() => vi.advanceTimersByTime(45000));
    fireEvent.click(screen.getByRole("button", { name: "إعادة التجربة" }));
    expect(screen.getByTestId("score").textContent).toBe("0");
    fireEvent.click(screen.getByRole("button", { name: "الرمز 1" }));
    expect(screen.getByTestId("score").textContent).toBe("1");
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });
});
