import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WordRecallGame } from "../src/games/wordRecall/WordRecallGame";
import { useDeadlineTimer } from "../src/hooks/useDeadlineTimer";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output role="status">{score}</output>,
}));

const hidden = (v: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value: v });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-02T12:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0.1);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Word Recall visible memorization time", () => {
  it("pauses the 20-second word display while the tab is hidden", () => {
    render(<StrictMode><WordRecallGame /></StrictMode>);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("15s")).toBeTruthy();
    hidden(true);
    expect(screen.getByText("متابعة الحفظ")).toBeTruthy();
    act(() => vi.advanceTimersByTime(80000));
    expect(screen.queryByPlaceholderText("اكتب هنا...")).toBeNull();
    expect(recordCompletion).not.toHaveBeenCalled();
    hidden(false);
    fireEvent.click(screen.getByText("متابعة الحفظ"));
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.queryByPlaceholderText("اكتب هنا...")).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByPlaceholderText("اكتب هنا...")).toBeTruthy();
    fireEvent.click(screen.getByText("تأكيد الإجابة"));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("word-recall", 0, { isNewBest: true });
  });

  it("preserves existing wall-clock rules for ordinary timed games", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDeadlineTimer(5, callback));
    act(() => result.current.startTimer());
    act(() => vi.advanceTimersByTime(1200));
    hidden(true);
    act(() => vi.advanceTimersByTime(4000));
    expect(callback).toHaveBeenCalledOnce();
  });

  it("resumes an opt-in timer from its stored remainder without restarting it", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useDeadlineTimer(10, callback, { pauseWhenHidden: true }));
    act(() => result.current.startTimer());
    act(() => vi.advanceTimersByTime(3200));
    hidden(true);
    act(() => vi.advanceTimersByTime(20000));
    expect(callback).not.toHaveBeenCalled();
    expect(result.current.timeLeft).toBe(7);
    hidden(false);
    act(() => result.current.resumeTimer());
    act(() => vi.advanceTimersByTime(6500));
    expect(callback).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(500));
    expect(callback).toHaveBeenCalledOnce();
  });
});
