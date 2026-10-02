import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchLeaderboard } from "../src/lib/cloudSync";
import { getLeaderboardLabel } from "../src/lib/leaderboard";

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../src/integrations/supabase/client", () => ({ supabase: { rpc: mock.rpc } }));
beforeEach(() => mock.rpc.mockReset());

describe("anonymous weekly leaderboard V2", () => {
  it("returns only aggregate fields from V2 without leaking user identifiers", async () => {
    const rows = [{ place: 1, sessions_count: 7, active_days: 3, is_me: true, unexpected: "secret" }];
    mock.rpc.mockResolvedValue({ data: rows, error: null });
    const data = await fetchLeaderboard("private-user-uuid");
    expect(mock.rpc).toHaveBeenCalledExactlyOnceWith("get_leaderboard_weekly_v2");
    expect(data).toEqual({ rows: [{ place: 1, sessions_count: 7, active_days: 3, is_me: true }] });
    expect(JSON.stringify(data)).not.toContain("private-user-uuid");
    expect(JSON.stringify(data)).not.toContain("secret");
    expect(getLeaderboardLabel(data.rows[0])).toBe("أنت");
    expect(getLeaderboardLabel({ ...data.rows[0], place: 2, is_me: false })).toBe("متدرّب 2");
  });

  it.each(["PGRST202", "42883", "42501", "network"])(
    "does not downgrade to the legacy privacy-exposing RPC on error %s",
    async (code) => {
      mock.rpc.mockResolvedValue({ data: null, error: { code } });
      await expect(fetchLeaderboard("mine")).rejects.toMatchObject({ code });
      expect(mock.rpc).toHaveBeenCalledExactlyOnceWith("get_leaderboard_weekly_v2");
    },
  );

  it("does not fetch public data without an authenticated user ID", async () => {
    expect(await fetchLeaderboard("")).toEqual({ rows: [] });
    expect(mock.rpc).not.toHaveBeenCalled();
  });
});
