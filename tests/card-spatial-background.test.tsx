import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpatialSpanGame } from "../src/games/spatialSpan/SpatialSpanGame";
import { useCardMatch } from "../src/games/cardMatch/useCardMatch";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="final">{score}</output>,
}));

const pairIds = (cards: { id: number; symbol: string }[]) => {
  const grouped = new Map<string, number[]>();
  for (const card of cards) grouped.set(card.symbol, [...(grouped.get(card.symbol) ?? []), card.id]);
  return [...grouped.values()];
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-03T16:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0.1);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  vi.mocked(recordCompletion).mockClear();
  useBestScores.setState({ bestScores: {} });
  useDifficulty.setState({ difficulty: "medium" });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("Spatial Span lifecycle", () => {
  it("restarts the pending longer path, not an already completed path, after pagehide during transition", () => {
    render(<SpatialSpanGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByRole("button", { name: "الموقع 1" }));
    fireEvent.click(screen.getByRole("button", { name: "الموقع 2" }));
    expect(screen.getByText("أحسنت! الجولة التالية…")).toBeTruthy();
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(screen.getByRole("button", { name: "متابعة الجولة" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(12000));
    expect(recordCompletion).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "متابعة الجولة" }));
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText("دورك: 0 من 3")).toBeTruthy();
  });

  it("does not accept taps if the app is hidden before visibilitychange occurs", () => {
    render(<SpatialSpanGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(3000));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    fireEvent.click(screen.getByRole("button", { name: "الموقع 1" }));
    expect(screen.getByText("دورك: 0 من 2")).toBeTruthy();
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByRole("button", { name: "الموقع 1" }));
    expect(screen.getByText("دورك: 1 من 2")).toBeTruthy();
  });

  it("does not resume a paused sequence while the document is still hidden", () => {
    render(<SpatialSpanGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => window.dispatchEvent(new Event("pagehide")));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    fireEvent.click(screen.getByRole("button", { name: "متابعة الجولة" }));
    expect(screen.getByRole("button", { name: "متابعة الجولة" })).toBeTruthy();
  });
});

describe("Card Match visibility and final pair", () => {
  it("pauses on pagehide without leaving an unmatched pair visible or silently resolving it", () => {
    const { result } = renderHook(() => useCardMatch());
    act(() => result.current.start());
    const [first, second] = pairIds(result.current.cards)[0];
    act(() => {
      result.current.flipCard(first);
      result.current.flipCard(second);
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(result.current.phase).toBe("paused");
    expect(result.current.moves).toBe(1);
    expect(result.current.cards.every((c) => c.matched || !c.flipped)).toBe(true);
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.matchedCount).toBe(0);
    expect(recordCompletion).not.toHaveBeenCalled();
    act(() => result.current.resume());
    expect(result.current.phase).toBe("playing");
    act(() => { result.current.flipCard(first); result.current.flipCard(second); });
    act(() => vi.advanceTimersByTime(350));
    expect(result.current.matchedCount).toBe(1);
    expect(result.current.moves).toBe(2);
  });

  it("completes the last pair exactly once after pagehide cancels result animation", () => {
    const { result } = renderHook(() => useCardMatch());
    act(() => result.current.start());
    for (const [first, second] of pairIds(result.current.cards)) {
      act(() => { result.current.flipCard(first); result.current.flipCard(second); });
      act(() => vi.advanceTimersByTime(350));
    }
    expect(result.current.matchedCount).toBe(8);
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(result.current.phase).toBe("paused");
    act(() => vi.advanceTimersByTime(10000));
    expect(recordCompletion).not.toHaveBeenCalled();
    act(() => result.current.resume());
    expect(result.current.phase).toBe("result");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("card-match", 8, { isNewBest: true });
    act(() => vi.advanceTimersByTime(10000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });
});
