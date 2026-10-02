import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";

export interface AuthSessionState {
  session: Session | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
}

export const AuthSessionContext = createContext<AuthSessionState | null>(null);

export function useAuthSession() {
  const state = useContext(AuthSessionContext);
  if (!state) throw new Error("useAuthSession requires AuthProvider");
  return { ...state, user: state.session?.user ?? null };
}
