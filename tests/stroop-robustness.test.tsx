import { StrictMode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeStroopRound } from "../src/games/stroop/round";
import { useStroop } from "../src/games/stroop/useStroop";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-02T12:00:00Z"));
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Stroop generator without rejection loops", () => {
  it("always makes different word and ink colors, never repeats the previous ink", () => {
    for (const random of [() => 0, () => 0.25, () => 0.99999]) {
      let previous = -1;
      for (let index = 0; index < 30; index++) {
        const round = makeStroopRound(previous, random);
        expect(round.wordId).not.toBe(round.inkId);
        expect(round.inkId).not.toBe(previous);
        expect(round.inkId).toBeGreaterThanOrEqual(0);
        expect(round.inkId).toBeLessThan(4);
        previous = round.inkId;
      }
    }
  });

  it("cannot deadlock on an RNG that always returns the same value", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { result } = renderHook(() => useStroop(), { wrapper: StrictMode });
    act(() => result.current.start());
    expect(result.current.phase).toBe("playing");
    act(() => result.current.answer(result.current.inkId));
    act(() => vi.advanceTimersByTime(250));
    act(() => result.current.answer(result.current.inkId));
    expect(result.current.score).toBe(2);
  });

  it("guards repeated inputs until the next round unlocks", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { result } = renderHook(() => useStroop());
    act(() => result.current.start());
    const index = result.current.inkId;
    act(() => {
      result.current.answer(index);
      result.current.answer(index);
      result.current.answer(index);
    });
    expect(result.current.score).toBe(1);
    act(() => vi.advanceTimersByTime(250));
    act(() => result.current.answer(result.current.inkId));
    expect(result.current.score).toBe(2);
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("stroop", 2, { isNewBest: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("rejects a late click when wall-clock deadline passed but timer was throttled", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { result } = renderHook(() => useStroop());
    act(() => result.current.start());
    act(() => result.current.answer(result.current.inkId));
    vi.setSystemTime(new Date("2026-10-02T12:00:32Z"));
    act(() => result.current.answer(result.current.inkId));
    expect(result.current.phase).toBe("result");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("stroop", 1, { isNewBest: true });
  });
});
