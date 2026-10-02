import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InteractiveBrain } from "../src/components/brain/InteractiveBrain";

vi.mock("../src/components/brain/BrainStateContext", () => ({
  useBrainState: () => ({ state: "idle" }),
}));
const observe = vi.fn();
const disconnect = vi.fn();
let onIntersection: IntersectionObserverCallback | null = null;
class MockObserver {
  constructor(callback: IntersectionObserverCallback) { onIntersection = callback; }
  observe = observe;
  disconnect = disconnect;
}
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockObserver);
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 123));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("pointer: fine"),
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  onIntersection = null;
  observe.mockClear();
  disconnect.mockClear();
});

describe("brain animation budget and touch scrolling", () => {
  it("does not start a continuous tilt loop on mount and allows page scrolling", () => {
    const { container } = render(<InteractiveBrain />);
    expect(observe).toHaveBeenCalledOnce();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.touchAction).toBe("pan-y");
  });

  it("does not intercept gestures in non-interactive result mode", () => {
    const { container } = render(<InteractiveBrain interactive={false} stateOverride="completed" />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.touchAction).toBe("auto");
    fireEvent.pointerDown(wrapper, { clientX: 10, clientY: 10, pointerId: 1 });
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("suspends animations offscreen and in hidden tabs", () => {
    const { container } = render(<InteractiveBrain />);
    const wrapper = container.firstElementChild as HTMLElement;
    act(() => onIntersection?.([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect((container.querySelector("img") as HTMLImageElement).style.animation).toBe("");
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect((container.querySelector("img") as HTMLImageElement).style.animation).toBe("");
    fireEvent.pointerMove(wrapper, { clientX: 15, clientY: 20 });
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });
});
