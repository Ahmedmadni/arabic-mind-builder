import { StrictMode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLocalDay } from "../src/hooks/useLocalDay";
import { getExerciseForDay, getTodayExerciseId, getVisibleStreak, todayKey } from "../src/lib/dailyChallenge";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 2, 23, 59, 58));
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("calendar rollover", () => {
  it("changes the local day across midnight without navigation", () => {
    const { result } = renderHook(() => useLocalDay(), { wrapper: StrictMode });
    expect(result.current).toBe("2026-10-02");
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current).toBe("2026-10-03");
  });

  it("corrects a suspended tab when visible again after multiple days", () => {
    const { result } = renderHook(useLocalDay);
    vi.setSystemTime(new Date(2026, 9, 6, 11, 0));
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current).toBe("2026-10-06");
  });

  it("does not keep running after unmount", () => {
    const { result, unmount } = renderHook(useLocalDay);
    const initial = result.current;
    unmount();
    act(() => vi.advanceTimersByTime(90000000));
    expect(initial).toBe("2026-10-02");
  });

  it("selects the same exercise for any time on the same local date", () => {
    expect(getExerciseForDay("2026-10-02")).toBe(getTodayExerciseId(new Date(2026, 9, 2, 1)));
    expect(getExerciseForDay("2026-10-02")).toBe(getTodayExerciseId(new Date(2026, 9, 2, 23, 59)));
    expect(todayKey(new Date(2026, 9, 3, 0))).toBe("2026-10-03");
  });
});

describe("visible streaks", () => {
  it("keeps today's and yesterday's streak active", () => {
    expect(getVisibleStreak("2026-10-02", 7, "2026-10-02")).toBe(7);
    expect(getVisibleStreak("2026-10-01", 7, "2026-10-02")).toBe(7);
  });

  it("shows zero after a missed day without modifying the stored record", () => {
    expect(getVisibleStreak("2026-09-30", 30, "2026-10-02")).toBe(0);
    expect(getVisibleStreak("2026-10-04", 30, "2026-10-02")).toBe(0);
    expect(getVisibleStreak(null, 30, "2026-10-02")).toBe(0);
  });

  it("handles leap year and month rollover as calendar days", () => {
    expect(getVisibleStreak("2024-02-29", 4, "2024-03-01")).toBe(4);
    expect(getVisibleStreak("2025-12-31", 5, "2026-01-01")).toBe(5);
    expect(getVisibleStreak("2026-02-28", 5, "2026-03-02")).toBe(0);
  });

  it("rejects invalid stored counters and dates", () => {
    expect(getVisibleStreak("invalid", 9, "2026-10-02")).toBe(0);
    expect(getVisibleStreak("2026-10-02", -2, "2026-10-02")).toBe(0);
    expect(getVisibleStreak("2026-10-02", Number.NaN, "2026-10-02")).toBe(0);
  });
});
