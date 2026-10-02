import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";
import { AuthProvider } from "../src/components/AuthProvider";
import { useAuthSession } from "../src/hooks/useAuthSession";
import { activateProgressAccount, useProgressAccount } from "../src/lib/progressAccount";
import { useBestScores } from "../src/store/useBestScores";

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
}));
vi.mock("../src/integrations/supabase/client", () => ({ supabase: { auth } }));
let emit: (event: string, session: Session | null) => void;
const session = (id: string) => ({ user: { id } }) as Session;
function Consumer({ name = "auth" }: { name?: string }) {
  const { user, loading, error, retry } = useAuthSession();
  return (
    <>
      <output aria-label={name}>
        {loading ? "loading" : error ? "error" : (user?.id ?? "signed-out")}
      </output>
      <button onClick={retry}>retry</button>
    </>
  );
}
beforeEach(async () => {
  await activateProgressAccount(null);
  localStorage.clear();
  auth.getSession.mockReset();
  auth.onAuthStateChange.mockReset().mockImplementation((callback) => {
    emit = callback;
    return { data: { subscription: { unsubscribe: auth.unsubscribe } } };
  });
  auth.unsubscribe.mockReset();
});
afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  await activateProgressAccount(null);
});

it("shares one subscription across multiple consumers and cleans it up", async () => {
  auth.getSession.mockResolvedValue({ data: { session: session("account-a") }, error: null });
  const { unmount } = render(
    <AuthProvider>
      <Consumer name="one" />
      <Consumer name="two" />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.getByLabelText("one").textContent).toBe("account-a"));
  expect(screen.getByLabelText("two").textContent).toBe("account-a");
  expect(auth.onAuthStateChange).toHaveBeenCalledTimes(1);
  expect(useProgressAccount.getState()).toEqual({ userId: "account-a", ready: true });
  unmount();
  expect(auth.unsubscribe).toHaveBeenCalledTimes(1);
});

it("shows a recoverable error when session lookup rejects", async () => {
  auth.getSession.mockRejectedValueOnce(new Error("offline"));
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe("error"));
  auth.getSession.mockResolvedValue({ data: { session: session("account-a") }, error: null });
  fireEvent.click(screen.getByText("retry"));
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe("account-a"));
});

it("leaves loading after a stalled request", async () => {
  vi.useFakeTimers();
  auth.getSession.mockReturnValue(new Promise(() => {}));
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await act(async () => {
    vi.advanceTimersByTime(15000);
  });
  expect(screen.getByRole("status").textContent).toBe("error");
});

it("ignores stale bootstrap data after a sign-out event and clears progress", async () => {
  let resolve!: (value: unknown) => void;
  auth.getSession.mockReturnValue(
    new Promise((r) => {
      resolve = r;
    }),
  );
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await act(async () => {
    emit("SIGNED_IN", session("account-a"));
  });
  useBestScores.getState().submitScore("mental-math", 15, "higher");
  await act(async () => {
    emit("SIGNED_OUT", null);
  });
  await act(async () => {
    resolve({ data: { session: session("account-a") }, error: null });
  });
  expect(screen.getByRole("status").textContent).toBe("signed-out");
  expect(useBestScores.getState().bestScores).toEqual({});
  expect(useProgressAccount.getState()).toEqual({ userId: null, ready: true });
});
