import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrainySplashScreen, StartupSplashGate } from "../src/components/BrainySplashScreen";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Brainy premium splash", () => {
  it("renders real Brainy brand, Arabic loading copy, and indeterminate progress", () => {
    render(<BrainySplashScreen />);
    expect(screen.getByRole("heading", { name: "بريني" })).toBeTruthy();
    expect(screen.getByText("تدريب عقلي تفاعلي")).toBeTruthy();
    expect(screen.getByText("استعد لتمرين تركيزك وذاكرتك")).toBeTruthy();
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBeNull();
    expect(screen.getByRole("img", { hidden: true })).toBeFalsy();
  });

  it("keeps the first frame visible for minimum dwell and fades out on readiness", () => {
    render(<StartupSplashGate ready={true}><div>التطبيق جاهز</div></StartupSplashGate>);
    expect(screen.queryByText("التطبيق جاهز")).toBeNull();
    act(() => vi.advanceTimersByTime(1099));
    expect(screen.queryByText("التطبيق جاهز")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("التطبيق جاهز")).toBeNull();
    act(() => vi.advanceTimersByTime(380));
    expect(screen.getByText("التطبيق جاهز")).toBeTruthy();
  });

  it("never dismisses the screen before application is actually ready", () => {
    const { rerender } = render(<StartupSplashGate ready={false}><div>الواجهة</div></StartupSplashGate>);
    act(() => vi.advanceTimersByTime(45000));
    expect(screen.queryByText("الواجهة")).toBeNull();
    rerender(<StartupSplashGate ready={true}><div>الواجهة</div></StartupSplashGate>);
    act(() => vi.advanceTimersByTime(380));
    expect(screen.getByText("الواجهة")).toBeTruthy();
  });
});
