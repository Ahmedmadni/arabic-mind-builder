import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TrendChart } from "../src/components/TrendChart";

afterEach(cleanup);

const rows = (scores: number[]) =>
  scores.map((score, index) => ({
    id: `s-${index}`,
    score,
    timestamp: 1_700_000_000_000 + index * 1_000,
  }));

function pointYValues(): number[] {
  const svg = screen.getByRole("img");
  return [...svg.querySelectorAll("circle")].map((circle) =>
    Number(circle.getAttribute("cy")),
  );
}

describe("TrendChart direction semantics", () => {
  it("draws higher-is-better improvement upward", () => {
    render(<TrendChart data={rows([2, 3, 5])} direction="higher" unit="نقطة" />);
    const ys = pointYValues();

    expect(ys[ys.length - 1]!).toBeLessThan(ys[0]!);
    expect(screen.getByText("▲ في تحسّن")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("التحسن يظهر لأعلى بصريًا");
  });

  it("also draws lower-is-better improvement upward", () => {
    render(<TrendChart data={rows([520, 410, 300])} direction="lower" unit="ملّي ثانية" />);
    const ys = pointYValues();

    expect(ys[ys.length - 1]!).toBeLessThan(ys[0]!);
    expect(screen.getByText("▲ في تحسّن")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("300 ملّي ثانية");
  });

  it("draws a decline downward regardless of score direction", () => {
    render(<TrendChart data={rows([250, 320, 410])} direction="lower" unit="ملّي ثانية" />);
    const ys = pointYValues();

    expect(ys[ys.length - 1]!).toBeGreaterThan(ys[0]!);
    expect(screen.getByText("▼ محتاج تدريب")).toBeTruthy();
  });
});
