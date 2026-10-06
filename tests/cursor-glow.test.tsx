import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CursorGlow } from "../src/components/brain/CursorGlow";

describe("cursor glow scheduling", () => {
  const requestAnimationFrame = vi.fn(() => 1);
  const cancelAnimationFrame = vi.fn();

  beforeEach(() => {
    requestAnimationFrame.mockClear();
    cancelAnimationFrame.mockClear();
    vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
    vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrame);
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query === "(pointer: fine)",
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("does not run a permanent animation frame loop while idle", () => {
    render(<CursorGlow />);
    expect(requestAnimationFrame).not.toHaveBeenCalled();

    fireEvent.pointerMove(window, { clientX: 700, clientY: 400 });
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
  });
});
