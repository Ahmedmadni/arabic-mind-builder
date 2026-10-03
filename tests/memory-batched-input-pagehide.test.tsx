import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDigitSpan } from "../src/games/digitSpan/useDigitSpan";
import { useSequence } from "../src/games/sequence/useSequence";
import { WordRecallGame } from "../src/games/wordRecall/WordRecallGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useHistory } from "../src/store/useHistory";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="score">{score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-03T14:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0.2);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  useHistory.setState({ history: {} });
  useDifficulty.setState({ difficulty: "medium" });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("fast mobile input in memory games", () => {
  it("recognizes a complete three-digit answer in one React event batch", () => {
    const { result } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2850));
    expect(result.current.phase).toBe("input");
    act(() => {
      result.current.inputDigit(2);
      result.current.inputDigit(2);
      result.current.inputDigit(2);
      result.current.inputDigit(9);
    });
    expect(result.current.score).toBe(3);
    expect(result.current.currentLength).toBe(4);
    expect(result.current.phase).toBe("showing");
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("advances the exact two-color pattern when two taps share a render batch", () => {
    const { result } = renderHook(() => useSequence());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(750));
    act(() => result.current.pressPad(0));
    expect(result.current.score).toBe(1);
    act(() => vi.advanceTimersByTime(2200));
    expect(result.current.phase).toBe("input");
    act(() => {
      result.current.pressPad(0);
      result.current.pressPad(0);
      result.current.pressPad(3);
    });
    expect(result.current.score).toBe(2);
    expect(result.current.phase).toBe("showing");
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("ignores hidden inputs even if visibilitychange did not fire", () => {
    const { result } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2850));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => result.current.inputDigit(2));
    expect(result.current.userInput).toEqual([]);
    expect(recordCompletion).not.toHaveBeenCalled();
  });
});

describe("WebView pagehide while memorizing", () => {
  it("pauses Digit Span and replays the same sequence", () => {
    const { result } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    const before = [...result.current.sequence];
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(result.current.phase).toBe("paused");
    act(() => vi.advanceTimersByTime(30000));
    expect(result.current.phase).toBe("paused");
    act(() => result.current.resume());
    expect(result.current.sequence).toEqual(before);
  });

  it("pauses Sequence before the prompt is replaced", () => {
    const { result } = renderHook(() => useSequence());
    act(() => result.current.start());
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(result.current.phase).toBe("paused");
    act(() => vi.advanceTimersByTime(15000));
    expect(recordCompletion).not.toHaveBeenCalled();
    act(() => result.current.resume());
    expect(result.current.round).toBe(1);
  });

  it("preserves memorization time after Word Recall pagehide", () => {
    render(<WordRecallGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(5000));
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(screen.getByRole("button", { name: "متابعة الحفظ" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.queryByPlaceholderText("اكتب هنا...")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "متابعة الحفظ" }));
    act(() => vi.advanceTimersByTime(15000));
    expect(screen.getByPlaceholderText("اكتب هنا...")).toBeTruthy();
  });
});
