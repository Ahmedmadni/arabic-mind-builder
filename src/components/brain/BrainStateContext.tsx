import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type BrainState = "idle" | "focus" | "training" | "success" | "error" | "completed";

interface BrainCtx {
  state: BrainState;
  setState: (s: BrainState) => void;
  pulse: (s: Exclude<BrainState, "idle">, revertMs?: number) => void;
}

const Ctx = createContext<BrainCtx | null>(null);

export function BrainStateProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<BrainState>("idle");
  const timer = useRef<number | null>(null);

  const setState = useCallback((s: BrainState) => {
    if (timer.current) window.clearTimeout(timer.current);
    setStateRaw(s);
  }, []);

  const pulse = useCallback((s: Exclude<BrainState, "idle">, revertMs = 900) => {
    if (timer.current) window.clearTimeout(timer.current);
    setStateRaw(s);
    timer.current = window.setTimeout(() => setStateRaw("idle"), revertMs);
  }, []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const value = useMemo(() => ({ state, setState, pulse }), [state, setState, pulse]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBrainState() {
  const ctx = useContext(Ctx);
  if (!ctx) return { state: "idle" as BrainState, setState: () => {}, pulse: () => {} };
  return ctx;
}
