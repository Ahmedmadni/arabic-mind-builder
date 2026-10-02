import { StrictMode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDigitSpan } from "../src/games/digitSpan/useDigitSpan";
import { useSequence } from "../src/games/sequence/useSequence";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useHistory } from "../src/store/useHistory";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
const hidden = (value: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.2);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  useHistory.setState({ history: {} });
  useDifficulty.setState({ difficulty: "medium" });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("hidden-screen fairness in memory games", () => {
  it("pauses Digit Span mid-display and replays identical digits", () => {
    const { result } = renderHook(() => useDigitSpan(), { wrapper: StrictMode });
    act(() => result.current.start());
    const original = [...result.current.sequence];
    act(() => vi.advanceTimersByTime(300));
    hidden(true);
    expect(result.current.phase).toBe("paused");
    expect(result.current.revealIndex).toBe(-1);
    act(() => vi.advanceTimersByTime(30000));
    expect(result.current.phase).toBe("paused");
    act(() => result.current.inputDigit(9));
    expect(recordCompletion).not.toHaveBeenCalled();
    hidden(false);
    act(() => result.current.resume());
    expect(result.current.sequence).toEqual(original);
    act(() => vi.advanceTimersByTime(original.length * 950));
    expect(result.current.phase).toBe("input");
    for(const digit of original) act(() => result.current.inputDigit(digit));
    expect(result.current.score).toBe(original.length);
  });

  it("Sequence pauses at input, ignores wrong presses and replays same path", () => {
    const { result } = renderHook(() => useSequence(), { wrapper: StrictMode });
    act(() => result.current.start());
    const initial = result.current.round;
    act(() => vi.advanceTimersByTime(850));
    expect(result.current.phase).toBe("input");
    hidden(true);
    expect(result.current.phase).toBe("paused");
    act(() => result.current.pressPad(3));
    act(() => vi.advanceTimersByTime(12000));
    expect(recordCompletion).not.toHaveBeenCalled();
    hidden(false);
    act(() => result.current.resume());
    expect(result.current.round).toBe(initial);
    act(() => vi.advanceTimersByTime(initial * 750));
    expect(result.current.phase).toBe("input");
    act(() => result.current.pressPad(0));
    expect(result.current.score).toBe(1);
  });

  it("uses new Digit Span sequence when paused during transition", () => {
    const { result } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2850));
    for(let i=0;i<3;i++) act(() => result.current.inputDigit(2));
    expect(result.current.currentLength).toBe(4);
    hidden(true);
    expect(result.current.phase).toBe("paused");
    hidden(false);
    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(3800));
    expect(result.current.phase).toBe("input");
    expect(result.current.sequence).toHaveLength(4);
  });

  it("prevents duplicate session recording from multiple wrong presses", () => {
    const { result } = renderHook(() => useSequence());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(750));
    act(() => result.current.pressPad(3));
    act(() => result.current.pressPad(3));
    expect(recordCompletion).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(10000));
    expect(recordCompletion).toHaveBeenCalledOnce();
  });

  it("cleans up timers when unmounted after pausing", () => {
    const { result, unmount } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    hidden(true);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
