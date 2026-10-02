import { StrictMode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCardMatch } from "../src/games/cardMatch/useCardMatch";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));

const pairs = (cards: { id: number; symbol: string }[]) => {
  const groups = new Map<string, number[]>();
  for (const card of cards) groups.set(card.symbol, [...(groups.get(card.symbol) ?? []), card.id]);
  return [...groups.values()];
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.25);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Card Match atomic turns", () => {
  it("accepts two cards from the same event batch and counts exactly one move", () => {
    const { result } = renderHook(() => useCardMatch(), { wrapper: StrictMode });
    act(() => result.current.start());
    const [first, second] = pairs(result.current.cards)[0];
    act(() => {
      result.current.flipCard(first);
      result.current.flipCard(second);
    });
    expect(result.current.moves).toBe(1);
    expect(result.current.isResolving).toBe(true);
    act(() => vi.advanceTimersByTime(350));
    expect(result.current.matchedCount).toBe(1);
    expect(result.current.isResolving).toBe(false);
  });

  it("ignores third card and repeated first-card tap while a pair resolves", () => {
    const { result } = renderHook(() => useCardMatch());
    act(() => result.current.start());
    const ids = result.current.cards.map((card) => card.id);
    act(() => {
      result.current.flipCard(ids[0]);
      result.current.flipCard(ids[0]);
      result.current.flipCard(ids[1]);
      result.current.flipCard(ids[2]);
    });
    expect(result.current.moves).toBe(1);
    expect(result.current.cards.filter((card) => card.flipped).length).toBe(2);
    act(() => vi.advanceTimersByTime(800));
    expect(result.current.moves).toBe(1);
    expect(result.current.matchedCount).toBeLessThanOrEqual(1);
  });

  it("records exactly one score after all eight pairs in StrictMode", () => {
    const { result } = renderHook(() => useCardMatch(), { wrapper: StrictMode });
    act(() => result.current.start());
    for (const [first, second] of pairs(result.current.cards)) {
      act(() => {
        result.current.flipCard(first);
        result.current.flipCard(second);
      });
      act(() => vi.advanceTimersByTime(350));
    }
    expect(result.current.matchedCount).toBe(8);
    expect(result.current.moves).toBe(8);
    expect(recordCompletion).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(500));
    expect(result.current.phase).toBe("result");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("card-match", 8, { isNewBest: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("clears pending resolution on restart and never leaks old results", () => {
    const { result } = renderHook(() => useCardMatch());
    act(() => result.current.start());
    const [first, second] = pairs(result.current.cards)[0];
    act(() => { result.current.flipCard(first); result.current.flipCard(second); });
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.phase).toBe("playing");
    expect(result.current.moves).toBe(0);
    expect(result.current.matchedCount).toBe(0);
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("prevents hidden card input and clears timers on unmount", () => {
    const { result, unmount } = renderHook(() => useCardMatch());
    act(() => result.current.start());
    const [first, second] = pairs(result.current.cards)[0];
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => result.current.flipCard(first));
    expect(result.current.cards.some((card) => card.flipped)).toBe(false);
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    act(() => { result.current.flipCard(first); result.current.flipCard(second); });
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
