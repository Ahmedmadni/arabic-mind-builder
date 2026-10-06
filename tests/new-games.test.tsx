import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpatialSpanGame } from "../src/games/spatialSpan/SpatialSpanGame";
import { TrailSwitchGame } from "../src/games/trailSwitch/TrailSwitchGame";
import { INITIAL_SPAN, MAX_SPAN, appendSpatialStep, spatialSequence } from "../src/games/spatialSpan/logic";
import { randomTrailPositions, scoreTrail, TRAIL_SIZE, trailNodes } from "../src/games/trailSwitch/logic";
import { recordCompletion } from "../src/lib/recordCompletion";
import { getExerciseForDay } from "../src/lib/dailyChallenge";
import { useBestScores } from "../src/store/useBestScores";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output role="status">{score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.1);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
  useDifficulty.setState({ difficulty: "medium" });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Spatial Span logic", () => {
  it("generates legal paths with no consecutive duplicate positions", () => {
    expect(INITIAL_SPAN).toBe(2);
    expect(MAX_SPAN).toBe(8);
    for (let n = 2; n <= 8; n++) {
      const path = spatialSequence(n, () => 0.1);
      expect(path).toHaveLength(n);
      expect(path.every((step) => step >= 0 && step < 9)).toBe(true);
      expect(path.slice(1).every((x, i) => x !== path[i])).toBe(true);
    }
  });
  it("supports the final pad and retains the previous path", () => {
    expect(appendSpatialStep([8], () => 0.99)).toEqual([8, 7]);
    expect(appendSpatialStep([0], () => 0)).toEqual([0, 1]);
  });
});

describe("Trail Switch logic", () => {
  it("contains eight alternating digit/Arabic-letter pairs", () => {
    expect(trailNodes()).toHaveLength(TRAIL_SIZE);
    expect(trailNodes()[0].label).toBe("1");
    expect(trailNodes()[1].label).toBe("أ");
    expect(trailNodes()[15].label).toBe("ح");
    expect(new Set(randomTrailPositions()).size).toBe(16);
  });
  it("scores mistakes as two seconds each", () => {
    expect(scoreTrail(10420, 2)).toBe(14.4);
    expect(scoreTrail(5200, 0)).toBe(5.2);
  });
});

describe("new games, recording and visibility", () => {
  it("counts only the last completed spatial sequence and records once", () => {
    render(<StrictMode><SpatialSpanGame /></StrictMode>);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByRole("button", { name: "الموقع 1" }));
    fireEvent.click(screen.getByRole("button", { name: "الموقع 2" }));
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.click(screen.getByRole("button", { name: "الموقع 5" }));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("spatial-span", 2, { isNewBest: true });
    act(() => vi.advanceTimersByTime(10000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("replays the same spatial round after the tab is hidden", () => {
    render(<SpatialSpanGame />);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(screen.getByText("متابعة الجولة")).toBeTruthy();
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).not.toHaveBeenCalled();
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByText("متابعة الجولة"));
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole("button", { name: "الموقع 1" }).hasAttribute("disabled")).toBe(false);
  });

  it("saves a complete trail score only once despite extra taps", () => {
    render(<StrictMode><TrailSwitchGame /></StrictMode>);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    act(() => vi.advanceTimersByTime(3100));
    trailNodes().forEach((node) => {
      fireEvent.click(screen.getByRole("button", { name: `${node.kind === "number" ? "رقم" : "حرف"} ${node.label}` }));
    });
    expect(recordCompletion).toHaveBeenCalledTimes(1);
    expect(recordCompletion).toHaveBeenCalledWith("trail-switch", 3.1, { isNewBest: true });
  });

  it("does not include hidden-app time in a trail completion", () => {
    render(<TrailSwitchGame />);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    act(() => vi.advanceTimersByTime(2000));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    act(() => vi.advanceTimersByTime(120000));
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByText("متابعة الجولة"));
    act(() => vi.advanceTimersByTime(1300));
    trailNodes().forEach((node) => {
      fireEvent.click(screen.getByRole("button", { name: `${node.kind === "number" ? "رقم" : "حرف"} ${node.label}` }));
    });
    expect(recordCompletion).toHaveBeenCalledWith("trail-switch", 3.3, { isNewBest: true });
  });
});

describe("daily rotation compatibility", () => {
  it("does not reassign a challenge just because new games were appended", () => {
    const day = "2026-10-02";
    const epoch = Math.floor(Date.UTC(2026, 9, 2) / 86400000);
    const original = [
      "digit-span", "sequence", "card-match", "stroop", "mental-math",
      "reaction-time", "word-recall", "n-back", "schulte", "odd-one-out",
      "go-no-go", "mental-rotation", "anagram",
    ];
    expect(getExerciseForDay(day)).toBe(original[epoch % 13]);
  });
});
