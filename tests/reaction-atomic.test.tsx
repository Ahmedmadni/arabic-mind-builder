import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReactionTimeGame } from "../src/games/reactionTime/ReactionTimeGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score }: { score: number }) => <output data-testid="final">{score}</output>,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0); // 900ms wait to show green.
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  useBestScores.setState({ bestScores: {} });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const hide = (hidden: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};

describe("reaction game atomic rounds", () => {
  it("does not count a rapid double-click as two reaction trials", () => {
    render(<StrictMode><ReactionTimeGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(900));
    const go = screen.getByRole("button", { name: "اضغط الآن!" });
    act(() => {
      fireEvent.click(go);
      fireEvent.click(go);
    });
    expect(screen.getByText("الجولة 2 من 5")).toBeTruthy();
    expect((screen.getByRole("button", { name: "استعد للجولة التالية..." }) as HTMLButtonElement).disabled).toBe(true);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByRole("button", { name: "استنى..." })).toBeTruthy();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("requires deliberate acknowledgement of a premature tap", () => {
    render(<ReactionTimeGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    fireEvent.click(screen.getByRole("button", { name: "استنى..." }));
    fireEvent.click(screen.getByRole("button", { name: "بدري! اضغط للمتابعة" }));
    expect(screen.getByText("الجولة 1 من 5")).toBeTruthy();
    act(() => vi.advanceTimersByTime(250));
    fireEvent.click(screen.getByRole("button", { name: "بدري! اضغط للمتابعة" }));
    expect(screen.getByText("الجولة 2 من 5")).toBeTruthy();
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("finishes 5 completed trials once with the average of actual reaction times", () => {
    render(<StrictMode><ReactionTimeGame /></StrictMode>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    for (let i = 0; i < 5; i++) {
      act(() => vi.advanceTimersByTime(900));
      act(() => vi.advanceTimersByTime(200));
      fireEvent.click(screen.getByRole("button", { name: "اضغط الآن!" }));
      if (i < 4) act(() => vi.advanceTimersByTime(400));
    }
    expect(screen.getByTestId("final").textContent).toBe("200");
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("reaction-time", 200, { isNewBest: true });
    act(() => vi.advanceTimersByTime(20000));
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });

  it("pauses correctly when hidden in the gap after a successful trial", () => {
    render(<ReactionTimeGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    act(() => vi.advanceTimersByTime(900));
    fireEvent.click(screen.getByRole("button", { name: "اضغط الآن!" }));
    hide(true);
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByRole("button", { name: "تابع الجولة" })).toBeTruthy();
    expect(screen.getByText("الجولة 2 من 5")).toBeTruthy();
    expect(recordCompletion).not.toHaveBeenCalled();
    hide(false);
    fireEvent.click(screen.getByRole("button", { name: "تابع الجولة" }));
    expect(screen.getByRole("button", { name: "استنى..." })).toBeTruthy();
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByRole("button", { name: "اضغط الآن!" })).toBeTruthy();
  });

  it("removes pending timers when the component unmounts", () => {
    const { unmount } = render(<ReactionTimeGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
