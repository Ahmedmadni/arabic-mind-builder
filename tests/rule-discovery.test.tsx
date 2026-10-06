import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RuleDiscoveryGame } from "../src/games/ruleDiscovery/RuleDiscoveryGame";
import { recordCompletion } from "../src/lib/recordCompletion";
import { useBestScores } from "../src/store/useBestScores";
import { useDifficulty } from "../src/store/useDifficulty";

vi.mock("../src/lib/recordCompletion", () => ({ recordCompletion: vi.fn() }));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn(), unlockAudio: vi.fn() }));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/components/StatsBar", () => ({
  StatsBar: ({ level, score }: { level: string; score: number }) => <output>question {level} score {score}</output>,
}));
vi.mock("../src/components/ResultCard", () => ({
  ResultCard: ({ score, onRetry }: { score: number; onRetry: () => void }) => (
    <div><output role="status">result {score}</output><button onClick={onRetry}>حاول تاني</button></div>
  ),
}));

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.1);
  useBestScores.setState({ bestScores: {}, scopedBestScores: {} });
  useDifficulty.setState({ difficulty: "easy" });
  vi.mocked(recordCompletion).mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("rule discovery game", () => {
  it("records one perfect ten-question easy session", () => {
    render(<RuleDiscoveryGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    for (let index = 0; index < 10; index++) {
      expect(screen.getByText("question " + (index + 1) + " / 10 score " + index)).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "12" }));
      if (index < 9) fireEvent.click(screen.getByRole("button", { name: "السؤال التالي" }));
    }

    fireEvent.click(screen.getByRole("button", { name: "عرض النتيجة" }));
    expect(recordCompletion).toHaveBeenCalledExactlyOnceWith("rule-discovery", 10, { isNewBest: true });
    expect(screen.getByText("result 10")).toBeTruthy();
  });

  it("locks a question after the first answer and does not award a wrong choice", () => {
    render(<RuleDiscoveryGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    const choices = screen.getAllByRole("button").filter((button) => /^\d+$/.test(button.textContent ?? ""));
    const wrong = choices.find((button) => button.textContent !== "12");
    expect(wrong).toBeTruthy();
    fireEvent.click(wrong!);

    expect(screen.getByText("الإجابة الصحيحة: 12")).toBeTruthy();
    expect(screen.getByText("question 1 / 10 score 0")).toBeTruthy();
    for (const choice of choices) expect(choice).toHaveProperty("disabled", true);
    expect(recordCompletion).not.toHaveBeenCalled();
  });

  it("retry starts a fresh session without duplicating the previous completion", () => {
    render(<RuleDiscoveryGame />);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ التمرين" }));

    for (let index = 0; index < 10; index++) {
      fireEvent.click(screen.getByRole("button", { name: "12" }));
      fireEvent.click(screen.getByRole("button", { name: index === 9 ? "عرض النتيجة" : "السؤال التالي" }));
    }

    expect(recordCompletion).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "حاول تاني" }));
    expect(screen.getByText("question 1 / 10 score 0")).toBeTruthy();
    expect(recordCompletion).toHaveBeenCalledTimes(1);
  });
});
