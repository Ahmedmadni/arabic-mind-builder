import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type BrainState = "idle" | "focus" | "training" | "success" | "error" | "completed";

interface BrainStateContextValue {
  state: BrainState;
  setState: (state: BrainState) => void;
}

const BrainStateContext = createContext<BrainStateContextValue | undefined>(undefined);

export function BrainStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BrainState>("idle");
  const value = useMemo(() => ({ state, setState }), [state]);
  return <BrainStateContext.Provider value={value}>{children}</BrainStateContext.Provider>;
}

export function useBrainState() {
  const ctx = useContext(BrainStateContext);
  if (!ctx) return { state: "idle" as BrainState, setState: () => {} };
  return ctx;
}
