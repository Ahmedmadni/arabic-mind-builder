import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../integrations/supabase/client";
import { AuthSessionContext } from "../hooks/useAuthSession";
import { activateProgressAccount } from "../lib/progressAccount";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({
    session: null as Session | null,
    loading: true,
    error: false,
  });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let mounted = true;
    let authEvents = 0;
    let unsubscribe = () => {};
    setState((s) => ({ ...s, loading: true, error: false }));
    const publish = (session: Session | null) => {
      if (!mounted) return;
      void activateProgressAccount(session?.user.id ?? null);
      setState({ session, loading: false, error: false });
    };
    const fail = () => {
      if (!mounted || authEvents > 0) return;
      void activateProgressAccount(null);
      setState({ session: null, loading: false, error: true });
    };
    const timeout = setTimeout(fail, 15000);
    try {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        authEvents += 1;
        clearTimeout(timeout);
        // Only synchronous local state changes here; network sync runs in a React effect.
        publish(session);
      });
      unsubscribe = () => data.subscription.unsubscribe();
      const version = authEvents;
      void supabase.auth
        .getSession()
        .then(({ data: result, error }) => {
          if (!mounted || authEvents !== version) return;
          clearTimeout(timeout);
          if (error) fail();
          else publish(result.session);
        })
        .catch(fail);
    } catch {
      fail();
    }
    return () => {
      mounted = false;
      clearTimeout(timeout);
      unsubscribe();
    };
  }, [attempt]);

  return (
    <AuthSessionContext.Provider value={{ ...state, retry }}>
      {children}
    </AuthSessionContext.Provider>
  );
}
