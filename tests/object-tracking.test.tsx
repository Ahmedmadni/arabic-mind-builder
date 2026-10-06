import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObjectTrackingGame } from "../src/games/objectTracking/ObjectTrackingGame";
import { createTrackingRound, trackingConfig } from "../src/games/objectTracking/logic";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: ({ level, score }: { level: string; score: number }) => <output>round {level} points {score}</output> }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output role="status">النتيجة {score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.12);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
  useDifficulty.setState({ difficulty: "easy" });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function finishMotion() {
  const config = trackingConfig("easy");
  act(() => vi.advanceTimersByTime(config.previewMs + (config.steps + 1) * config.stepMs + 150));
}

function chooseTargets() {
  const board = createTrackingRound("easy", () => 0.12);
  const finalPositions = board.frames[board.frames.length - 1];
  for (const id of board.targetIds) {
    fireEvent.click(screen.getByRole("button", { name: "الموقع " + (finalPositions[id] + 1) }));
  }
  fireEvent.click(screen.getByRole("button", { name: "تأكيد الاختيار" }));
}

describe("object tracking game lifecycle", () => {
  it("records one completed five-round session with bounded score", () => {
    render(<ObjectTrackingGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    for (let i = 0; i < 5; i++) {
      finishMotion();
      expect(screen.getByRole("button", { name: "تأكيد الاختيار" })).toHaveProperty("disabled", true);
      chooseTargets();
      if (i < 4) act(() => vi.advanceTimersByTime(1200));
    }
    act(() => vi.advanceTimersByTime(1200));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("object-tracking", 10, { isNewBest: true });
    expect(screen.getByText("النتيجة 10")).toBeTruthy();
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("pauses hidden motion and replays safely without recording partial results", () => {
    render(<ObjectTrackingGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(3000));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(screen.getByRole("button", { name: "متابعة التمرين" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(60000));
    expect(recordCompletion).not.toHaveBeenCalled();
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByRole("button", { name: "متابعة التمرين" }));
    finishMotion();
    expect(screen.getByRole("button", { name: "تأكيد الاختيار" })).toBeTruthy();
  });

  it("does not double-count a submitted round after pagehide during feedback", () => {
    render(<ObjectTrackingGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    finishMotion();
    chooseTargets();
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(screen.getByRole("button", { name: "متابعة التمرين" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "متابعة التمرين" }));
    finishMotion();
    chooseTargets();
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.getByText("round 3 / 5 points 4")).toBeTruthy();
    expect(recordCompletion).not.toHaveBeenCalled();
  });
});
