import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnagramGame } from "../src/games/anagram/AnagramGame";
import { makeAnagramPuzzle } from "../src/games/anagram/puzzle";
import { TrailSwitchGame } from "../src/games/trailSwitch/TrailSwitchGame";
import { trailNodes } from "../src/games/trailSwitch/logic";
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
  vi.setSystemTime(new Date("2026-10-03T13:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  vi.mocked(recordCompletion).mockClear();
  useBestScores.setState({ bestScores: {} });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

function beginAnagram() {
  const first = makeAnagramPuzzle(undefined, () => 0);
  const next = makeAnagramPuzzle(first.target, () => 0);
  render(<StrictMode><AnagramGame /></StrictMode>);
  fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
  return next.target;
}

describe("anagram score integrity on Android-style timers", () => {
  it("records latest correct answer once when timer expires", () => {
    const target = beginAnagram();
    const button = screen.getByRole("button", { name: target });
    act(() => { fireEvent.click(button); fireEvent.click(button); });
    expect(screen.getByTestId("score").textContent).toBe("1");
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByTestId("final").textContent).toBe("1");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("anagram", 1, { isNewBest: true });
    act(() => vi.advanceTimersByTime(1500));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("refuses hidden and post-deadline taps rather than adding unearned points", () => {
    const target = beginAnagram();
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    fireEvent.click(screen.getByRole("button", { name: target }));
    expect(screen.getByTestId("score").textContent).toBe("0");
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    vi.setSystemTime(Date.now() + 60001);
    fireEvent.click(screen.getByRole("button", { name: target }));
    expect(screen.getByTestId("final").textContent).toBe("0");
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("clears old feedback and starts a new answer round on retry", () => {
    const target = beginAnagram();
    fireEvent.click(screen.getByRole("button", { name: target }));
    act(() => vi.advanceTimersByTime(60000));
    fireEvent.click(screen.getByRole("button", { name: "إعادة التجربة" }));
    expect(screen.getByTestId("score").textContent).toBe("0");
    expect(screen.queryByTestId("final")).toBeNull();
  });
});

describe("trail-switch App background lifecycle", () => {
  it("pauses on pagehide even when document.hidden is false", () => {
    render(<TrailSwitchGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(2000));
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(screen.getByRole("button", { name: "متابعة الجولة" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(120000));
    expect(recordCompletion).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "متابعة الجولة" }));
    act(() => vi.advanceTimersByTime(1000));
    for (const n of trailNodes())
      fireEvent.click(screen.getByRole("button", { name: `${n.kind === "number" ? "رقم" : "حرف"} ${n.label}` }));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("trail-switch", 3, { isNewBest: true });
  });

  it("ignores taps while hidden, including without the visibilitychange event", () => {
    render(<TrailSwitchGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    fireEvent.click(screen.getByRole("button", { name: "رقم 1" }));
    expect(screen.getByText("0/16")).toBeTruthy();
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByRole("button", { name: "رقم 1" }));
    expect(screen.getByText("1/16")).toBeTruthy();
  });
});
