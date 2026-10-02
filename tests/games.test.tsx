import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMentalMath } from "../src/games/mentalMath/useMentalMath";
import { useStroop } from "../src/games/stroop/useStroop";
import { useDigitSpan } from "../src/games/digitSpan/useDigitSpan";
import { useSequence } from "../src/games/sequence/useSequence";
import { NBackGame } from "../src/games/nBack/NBackGame";
import { ReactionTimeGame } from "../src/games/reactionTime/ReactionTimeGame";
import { SchulteGame } from "../src/games/schulte/SchulteGame";
import { useDeadlineTimer } from "../src/hooks/useDeadlineTimer";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useHistory } from "../src/store/useHistory";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({ StatsBar: () => null }));
vi.mock("../src/components/SynapsePulse", () => ({ SynapsePulse: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output>{score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  useHistory.setState({ history: {} });
  useDifficulty.setState({ difficulty: "medium" });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("round completion", () => {
  it("retains N-Back hits in the final result and records only once", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    render(
      <StrictMode>
        <NBackGame />
      </StrictMode>,
    );
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    for (let i = 1; i < 20; i++) {
      act(() => vi.advanceTimersByTime(2200));
      fireEvent.click(screen.getByText("مطابق للسابق"));
    }
    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByRole("status").textContent).toBe("19");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("n-back", 19, { isNewBest: true });
  });

  it("records the last mental math score once in StrictMode", () => {
    const { result } = renderHook(() => useMentalMath(), { wrapper: StrictMode });
    act(() => result.current.start());
    for (const digit of String(result.current.problem.answer)) {
      act(() => result.current.inputDigit(Number(digit)));
    }
    act(() => result.current.submit());
    act(() => vi.advanceTimersByTime(60000));
    expect(result.current.phase).toBe("result");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("mental-math", 1, { isNewBest: true });
    act(() => vi.advanceTimersByTime(60000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("records a timed Stroop round only once", () => {
    const { result } = renderHook(() => useStroop(), { wrapper: StrictMode });
    act(() => result.current.start());
    act(() => result.current.answer(result.current.inkId));
    act(() => vi.advanceTimersByTime(30000));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("stroop", 1, { isNewBest: true });
  });
});

describe("fair timing across app visibility changes", () => {
  it("expires a deadline from wall-clock time after background throttling", () => {
    vi.setSystemTime(new Date("2026-10-02T12:00:00Z"));
    const onExpire = vi.fn();
    const { result } = renderHook(() => useDeadlineTimer(10, onExpire));

    act(() => result.current.startTimer());
    act(() => vi.advanceTimersByTime(3500));
    expect(result.current.timeLeft).toBe(7);

    vi.setSystemTime(new Date("2026-10-02T12:00:11Z"));
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.timeLeft).toBe(0);
    expect(onExpire).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(20000));
    expect(onExpire).toHaveBeenCalledOnce();
  });

  it("restarts a hidden reaction-time round without penalizing the player", () => {
    render(<ReactionTimeGame />);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(screen.getByText("تابع الجولة")).toBeTruthy();

    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByText("تابع الجولة"));
    expect(screen.getByText("استنى...")).toBeTruthy();
  });

  it("pauses the Schulte clock while the app is hidden", () => {
    render(<SchulteGame />);
    fireEvent.click(screen.getByText("ابدأ التمرين"));
    act(() => vi.advanceTimersByTime(1250));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    act(() => vi.advanceTimersByTime(10000));

    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    fireEvent.click(screen.getByText("متابعة التمرين"));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("2s")).toBeTruthy();
  });
});

describe("memory round transitions", () => {
  it("blocks digit input between completed and next rounds", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.2);
    const { result } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2850));
    for (let i = 0; i < 3; i++) act(() => result.current.inputDigit(2));
    expect(result.current.phase).toBe("showing");
    act(() => result.current.inputDigit(9));
    expect(recordCompletion).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(4300));
    expect(result.current.phase).toBe("input");
  });

  it("blocks sequence input during the inter-round delay", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.2);
    const { result } = renderHook(() => useSequence());
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(750));
    act(() => result.current.pressPad(0));
    expect(result.current.phase).toBe("showing");
    act(() => result.current.pressPad(3));
    expect(recordCompletion).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(2200));
    expect(result.current.phase).toBe("input");
  });

  it("cancels digit reveal timers when leaving a game", () => {
    const { result, unmount } = renderHook(() => useDigitSpan());
    act(() => result.current.start());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(recordCompletion).not.toHaveBeenCalled();
  });
});
