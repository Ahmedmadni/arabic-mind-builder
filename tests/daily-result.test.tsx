import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { ResultCard } from "../src/components/ResultCard";
import { getExercise } from "../src/lib/exercises";
import { createDailyTrainingPlan } from "../src/lib/dailyTrainingPlan";
import { useHistory, type SessionRecord } from "../src/store/useHistory";
import { useBestScores } from "../src/store/useBestScores";

const day = "2026-10-02";
const start = new Date(`${day}T00:00:00`).getTime();

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params }: { children: ReactNode; to: string; params?: { id: string } }) =>
    <a href={to === "/play/$id" ? `/play/${params?.id}` : to}>{children}</a>,
}));
vi.mock("framer-motion", () => ({
  motion: { div: ({ children }: { children: ReactNode }) => <div>{children}</div> },
}));
vi.mock("../src/components/brain/InteractiveBrain", () => ({ InteractiveBrain: () => null }));
vi.mock("../src/components/brain/BrainStateContext", () => ({
  useBrainState: () => ({ setState: vi.fn() }),
}));
vi.mock("../src/lib/neuralAudio", () => ({ play: vi.fn() }));
vi.mock("../src/hooks/useLocalDay", () => ({ useLocalDay: () => day }));

beforeEach(() => {
  useHistory.setState({ history: {} });
  useBestScores.setState({ bestScores: {} });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function record(): SessionRecord {
  return { id: "test", score: 1, timestamp: start + 1000 };
}

function resultFor(exerciseId: string) {
  const exercise = getExercise(exerciseId);
  if (!exercise) throw new Error("Missing fixture exercise");
  return (
    <ResultCard
      exercise={exercise}
      score={1}
      best={1}
      isNewBest={false}
      onRetry={() => undefined}
    />
  );
}

describe("daily plan continuation in result cards", () => {
  it("offers the next incomplete exercise after an on-plan completion", () => {
    const steps = createDailyTrainingPlan({}, day);
    useHistory.setState({ history: { [steps[0].exerciseId]: [record()] } });
    render(resultFor(steps[0].exerciseId));

    const next = getExercise(steps[1].exerciseId)!;
    const link = screen.getByRole("link", { name: `متابعة الخطة: ${next.title} ←` });
    expect(link.getAttribute("href")).toBe(`/play/${next.id}`);
    expect(screen.getByText("خطتك اليومية · 1 من 3")).toBeTruthy();
  });

  it("shows a progress link after all three plan steps are complete", () => {
    const steps = createDailyTrainingPlan({}, day);
    const history = Object.fromEntries(steps.map((s) => [s.exerciseId, [record()]]));
    useHistory.setState({ history });
    render(resultFor(steps[2].exerciseId));

    expect(screen.getByRole("link", { name: "عرض التقدم ←" }).getAttribute("href")).toBe("/progress");
    expect(screen.getByText("خطتك اليومية · 3 من 3")).toBeTruthy();
  });

  it("keeps the regular result card unchanged for games outside today's plan", () => {
    const ids = new Set(createDailyTrainingPlan({}, day).map((s) => s.exerciseId));
    const outside = ["digit-span", "trail-switch", "mental-math", "anagram"].find((id) => !ids.has(id));
    if (!outside) throw new Error("No outside fixture");
    render(resultFor(outside));

    expect(screen.queryByText(/خطتك اليومية ·/)).toBeNull();
    expect(screen.getByRole("link", { name: "الرئيسية" })).toBeTruthy();
  });
});
