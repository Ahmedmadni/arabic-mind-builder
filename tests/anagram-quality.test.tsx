import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAnagramPuzzle } from "../src/games/anagram/puzzle";
import { AnagramGame } from "../src/games/anagram/AnagramGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output role="status">{score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("anagram puzzle quality", () => {
  it("always makes three distinct same-length options and an actually scrambled word", () => {
    for (let n = 0; n <= 20; n++) {
      const p = makeAnagramPuzzle(undefined, () => n / 20);
      expect(p.options).toHaveLength(3);
      expect(new Set(p.options).size).toBe(3);
      expect(p.options).toContain(p.target);
      expect(p.options.every((w) => w.length === p.target.length)).toBe(true);
      expect(p.scrambled.join("")).not.toBe(p.target);
      expect([...p.scrambled].sort()).toEqual([...p.target].sort());
    }
  });

  it("cannot freeze when randomness is always identical", () => {
    const first = makeAnagramPuzzle(undefined, () => 0);
    const next = makeAnagramPuzzle(first.target, () => 0);
    expect(next.target).not.toBe(first.target);
    expect(new Set(next.options).size).toBe(3);
  });

  it("does not allow multiple scoring for taps within a single feedback interval", () => {
    const target = makeAnagramPuzzle("كتاب", () => 0).target;
    render(<AnagramGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    const option = screen.getByRole("button", { name: target });
    fireEvent.click(option);
    fireEvent.click(option);
    act(() => vi.advanceTimersByTime(60000));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("anagram", 1, { isNewBest: true });
  });
});
