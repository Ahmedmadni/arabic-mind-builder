import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProgressSync } from "../src/components/ProgressSync";
import { useSyncQueue, useSyncStatus } from "../src/store/useSyncQueue";
import { useStorageHealth } from "../src/lib/accountStorage";

const mocks = vi.hoisted(() => ({ syncProgress: vi.fn(() => Promise.resolve()) }));
vi.mock("../src/lib/cloudSync", () => ({ syncProgress: mocks.syncProgress }));

const setNetwork = (connected: boolean) => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: connected });
  act(() => window.dispatchEvent(new Event(connected ? "online" : "offline")));
};
const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  mocks.syncProgress.mockClear();
  useSyncQueue.setState({ pending: [] });
  useSyncStatus.setState({ phase: "idle", lastSyncedAt: null });
  useStorageHealth.setState({ failed: false });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("account sync across Android WebView lifecycle", () => {
  it("syncs initially and on visible, pageshow and focus, but never while hidden", () => {
    const { unmount } = render(<ProgressSync />);
    expect(mocks.syncProgress).toHaveBeenCalledTimes(1);
    setHidden(true);
    act(() => {
      window.dispatchEvent(new Event("focus"));
      window.dispatchEvent(new Event("pageshow"));
      vi.advanceTimersByTime(30000);
    });
    expect(mocks.syncProgress).toHaveBeenCalledTimes(1);

    setHidden(false);
    expect(mocks.syncProgress).toHaveBeenCalledTimes(2);
    act(() => window.dispatchEvent(new Event("pageshow")));
    act(() => window.dispatchEvent(new Event("focus")));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(4);
    unmount();
    act(() => window.dispatchEvent(new Event("pageshow")));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(4);
  });

  it("explains queued offline sessions instead of falsely saying they are syncing", () => {
    useSyncQueue.setState({
      pending: [{ id: "session-1", exerciseId: "mental-math", score: 4, timestamp: 1760000000000 }],
    });
    const { unmount } = render(<ProgressSync />);
    expect(screen.getByRole("status").textContent).toContain("في انتظار المزامنة");
    setNetwork(false);
    expect(screen.getByRole("status").textContent).toContain("غير متصل بالإنترنت");
    expect(screen.getByRole("status").textContent).not.toContain("جارٍ مزامنة");
    act(() => vi.advanceTimersByTime(90000));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(1);
    setNetwork(true);
    expect(mocks.syncProgress).toHaveBeenCalledTimes(2);
    unmount();
  });

  it("retries pending or failed sync at most once per interval when usable", () => {
    useSyncQueue.setState({
      pending: [{ id: "s", exerciseId: "anagram", score: 2, timestamp: 1760000000000 }],
    });
    render(<ProgressSync />);
    act(() => vi.advanceTimersByTime(30000));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(2);
    useSyncQueue.setState({ pending: [] });
    act(() => vi.advanceTimersByTime(30000));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(2);
    act(() => useSyncStatus.setState({ phase: "error" }));
    act(() => vi.advanceTimersByTime(30000));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
    expect(mocks.syncProgress).toHaveBeenCalledTimes(4);
  });

  it("shows a local storage failure warning without claiming the data is safe offline", () => {
    useStorageHealth.setState({ failed: true });
    render(<ProgressSync />);
    expect(screen.getByRole("status").textContent).toContain("تعذّر الحفظ على هذا الجهاز");
  });
});
