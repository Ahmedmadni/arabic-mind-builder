import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchLeaderboard } from "../src/lib/cloudSync";
import { getLeaderboardLabel } from "../src/lib/leaderboard";

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../src/integrations/supabase/client", () => ({ supabase: { rpc: mock.rpc } }));
beforeEach(() => mock.rpc.mockReset());

describe("anonymous weekly leaderboard", () => {
  it("returns only aggregate fields using v2", async () => {
    const rows = [{ place: 1, sessions_count: 7, active_days: 3, is_me: true }];
    mock.rpc.mockResolvedValue({ data: rows, error: null });
    const data = await fetchLeaderboard("private-user-uuid");
    expect(mock.rpc).toHaveBeenCalledExactlyOnceWith("get_leaderboard_weekly_v2");
    expect(data).toEqual({ rows, compatibilityMode: false });
    expect(JSON.stringify(data)).not.toContain("private-user-uuid");
    expect(getLeaderboardLabel(rows[0])).toBe("أنت");
    expect(getLeaderboardLabel({ ...rows[0], place: 2, is_me: false })).toBe("متدرّب 2");
  });

  it("sanitizes the old RPC response only for a missing v2 deployment", async () => {
    mock.rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } })
      .mockResolvedValueOnce({ data: [
        { user_id: "someone-else-uuid", sessions_count: 9, total_score: 1234, last_session_at: "2026-10-01" },
        { user_id: "mine", sessions_count: 2, total_score: 44, last_session_at: "2026-10-02" },
      ], error: null });
    const result = await fetchLeaderboard("mine");
    expect(result).toEqual({
      compatibilityMode: true,
      rows: [
        { place: 1, sessions_count: 9, active_days: 0, is_me: false },
        { place: 2, sessions_count: 2, active_days: 0, is_me: true },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("someone-else-uuid");
    expect(mock.rpc).toHaveBeenCalledTimes(2);
  });

  it("does not downgrade unauthorized or failed v2 calls", async () => {
    mock.rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    await expect(fetchLeaderboard("mine")).rejects.toMatchObject({ code: "42501" });
    expect(mock.rpc).toHaveBeenCalledTimes(1);
  });

  it("does not fetch public data without an authenticated user ID", async () => {
    expect(await fetchLeaderboard("")).toEqual({ rows: [], compatibilityMode: false });
    expect(mock.rpc).not.toHaveBeenCalled();
  });
});
