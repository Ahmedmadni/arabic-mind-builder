import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { activateProgressAccount } from "../src/lib/progressAccount";
import { accountStorageKey, useStorageHealth } from "../src/lib/accountStorage";
import { useHistory } from "../src/store/useHistory";
import { useBestScores } from "../src/store/useBestScores";
import { useAchievements } from "../src/store/useAchievements";
import { useActivityStreak } from "../src/store/useActivityStreak";
import { useDailyChallenge } from "../src/store/useDailyChallenge";
import { useDifficulty } from "../src/store/useDifficulty";
import { useSyncQueue, useSyncStatus } from "../src/store/useSyncQueue";
import { hydrateFromCloud, syncProgress, mergeDatedStreak } from "../src/lib/cloudSync";
import { recordCompletion } from "../src/lib/recordCompletion";

type Row = Record<string, unknown>;
interface Query {
  table: string;
  op: string;
  values?: Row | Row[];
  options?: Row;
  filters: [string, string, unknown][];
  single: boolean;
  ordered?: boolean;
  limit?: number;
}
const db = vi.hoisted(() => ({
  execute: vi.fn<(query: Query) => Promise<{ data: unknown; error: unknown }>>(),
}));
vi.mock("../src/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const query: Query = { table, op: "read", filters: [], single: false };
      const builder = {
        select: () => builder,
        upsert: (values: Row | Row[], options: Row) => {
          Object.assign(query, { op: "upsert", values, options });
          return builder;
        },
        update: (values: Row) => {
          Object.assign(query, { op: "update", values });
          return builder;
        },
        eq: (column: string, value: unknown) => {
          query.filters.push([column, "eq", value]);
          return builder;
        },
        lt: (column: string, value: unknown) => {
          query.filters.push([column, "lt", value]);
          return builder;
        },
        gt: (column: string, value: unknown) => {
          query.filters.push([column, "gt", value]);
          return builder;
        },
        order: (_column: string, options: { ascending: boolean }) => {
          query.ordered = options.ascending;
          return builder;
        },
        limit: (count: number) => {
          query.limit = count;
          return builder;
        },
        maybeSingle: () => {
          query.single = true;
          return builder;
        },
        abortSignal: () => builder,
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          db.execute(query).then(resolve, reject),
      };
      return builder;
    },
  },
}));

let rows: Record<string, Row[]>;
function matches(row: Row, query: Query) {
  return query.filters.every(([key, op, value]) =>
    op === "eq"
      ? row[key] === value
      : op === "lt"
        ? Number(row[key]) < Number(value)
        : Number(row[key]) > Number(value),
  );
}
async function execute(query: Query) {
  const table = rows[query.table];
  if (query.op === "read") {
    let data = table.filter((row) => matches(row, query));
    if (query.ordered !== undefined)
      data = data.toSorted(
        (a, b) =>
          String(a.created_at).localeCompare(String(b.created_at)) * (query.ordered ? 1 : -1),
      );
    if (query.limit) data = data.slice(0, query.limit);
    return { data: structuredClone(query.single ? (data[0] ?? null) : data), error: null };
  }
  const changed: Row[] = [];
  if (query.op === "upsert") {
    const values = Array.isArray(query.values) ? query.values : [query.values!];
    const keys = String(query.options?.onConflict).split(",");
    for (const value of values) {
      const found = table.find((row) => keys.every((k) => row[k] === value[k]));
      if (found && query.options?.ignoreDuplicates) continue;
      if (found) Object.assign(found, value);
      else table.push(structuredClone(value));
      changed.push(value);
    }
  } else {
    for (const row of table.filter((r) => matches(r, query))) {
      Object.assign(row, query.values);
      changed.push(row);
    }
  }
  return { data: structuredClone(changed), error: null };
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const session = (id = "session-1") => ({
  id,
  exerciseId: "mental-math" as const,
  score: 9,
  timestamp: Date.parse("2026-10-02T08:00:00Z"),
});
function queue(id = "session-1") {
  const item = session(id);
  useSyncQueue.getState().enqueue(item);
  useHistory.getState().recordSession(item.exerciseId, item.score, item.id, item.timestamp);
  useBestScores.getState().submitScore(item.exerciseId, item.score, "higher");
}

beforeEach(async () => {
  await activateProgressAccount(null);
  localStorage.clear();
  useStorageHealth.setState({ failed: false });
  rows = { sessions: [], best_scores: [], achievements: [], user_stats: [] };
  db.execute.mockReset().mockImplementation(execute);
  await activateProgressAccount("account-a");
});
afterEach(async () => {
  await activateProgressAccount(null);
  vi.restoreAllMocks();
});

describe("account isolation", () => {
  it("restores each account's progress, preferences and pending uploads independently", async () => {
    queue();
    useActivityStreak.setState({ streak: 4, lastActiveDate: "2026-10-02" });
    useAchievements.setState({ totalNewBests: 7 });
    useDailyChallenge.setState({ reminderEnabled: true });
    useDifficulty.getState().setDifficulty("hard");
    await activateProgressAccount("account-b");
    expect(useHistory.getState().history).toEqual({});
    expect(useBestScores.getState().bestScores).toEqual({});
    expect(useSyncQueue.getState().pending).toEqual([]);
    expect(useAchievements.getState().totalNewBests).toBe(0);
    expect(useActivityStreak.getState().streak).toBe(0);
    expect(useDailyChallenge.getState().reminderEnabled).toBe(false);
    expect(useDifficulty.getState().difficulty).toBe("medium");
    useBestScores.getState().submitScore("mental-math", 3, "higher");
    await activateProgressAccount("account-a");
    expect(useBestScores.getState().bestScores["mental-math"]).toBe(9);
    expect(useSyncQueue.getState().pending[0].id).toBe("session-1");
    expect(useDifficulty.getState().difficulty).toBe("hard");
    await activateProgressAccount(null);
    expect(useHistory.getState().history).toEqual({});
    expect(useSyncQueue.getState().pending).toEqual([]);
  });

  it("preserves unowned legacy progress without assigning it to a new login", async () => {
    const legacy = JSON.stringify({ state: { bestScores: { "mental-math": 900 } }, version: 0 });
    localStorage.setItem("focus-lab-best-scores", legacy);
    await activateProgressAccount("account-b");
    expect(useBestScores.getState().bestScores).toEqual({});
    expect(localStorage.getItem("focus-lab-best-scores")).toBe(legacy);
  });

  it("ignores late cloud reads after an A → B → A account switch", async () => {
    const gate = deferred();
    db.execute.mockImplementation(async (q) => {
      await gate.promise;
      return execute(q);
    });
    rows.best_scores.push({ user_id: "account-a", exercise_id: "mental-math", score: 80 });
    const task = hydrateFromCloud();
    const rejected = expect(task).rejects.toThrow("Account changed");
    await activateProgressAccount("account-b");
    await activateProgressAccount("account-a");
    gate.resolve();
    await rejected;
    expect(useBestScores.getState().bestScores).toEqual({});
  });

  it("does not crash when local storage writes are unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => queue()).not.toThrow();
    expect(useStorageHealth.getState().failed).toBe(true);
    expect(useSyncQueue.getState().pending).toHaveLength(1);
  });

  it("recovers from corrupt stored JSON without touching another account", async () => {
    localStorage.setItem(accountStorageKey("focus-lab-history", "account-b"), "{broken");
    await activateProgressAccount("account-b");
    expect(useHistory.getState().history).toEqual({});
    expect(useStorageHealth.getState().failed).toBe(true);
  });
});

describe("cloud restoration", () => {
  it("chooses better results using each exercise's score direction", async () => {
    useBestScores.setState({ bestScores: { "mental-math": 5, "reaction-time": 200, schulte: 40 } });
    rows.best_scores.push(
      { user_id: "account-a", exercise_id: "mental-math", score: 12 },
      { user_id: "account-a", exercise_id: "reaction-time", score: 350 },
      { user_id: "account-a", exercise_id: "schulte", score: 20 },
    );
    await hydrateFromCloud();
    expect(useBestScores.getState().bestScores).toEqual({
      "mental-math": 12,
      "reaction-time": 200,
      schulte: 20,
    });
  });

  it("merges recent cloud history with local sessions, deduplicates IDs and bounds history", async () => {
    useHistory.getState().recordSession("mental-math", 99, "local", Date.parse("2026-12-01"));
    for (let i = 0; i < 60; i++)
      rows.sessions.push({
        user_id: "account-a",
        id: `cloud-${i}`,
        exercise_id: "mental-math",
        score: i,
        created_at: new Date(Date.parse("2026-10-01") + i * 1000).toISOString(),
      });
    await hydrateFromCloud();
    await hydrateFromCloud();
    const history = useHistory.getState().history["mental-math"]!;
    expect(history).toHaveLength(50);
    expect(history.at(-1)?.id).toBe("local");
    expect(history[0].id).toBe("cloud-11");
    expect(new Set(history.map((r) => r.id)).size).toBe(50);
    expect(db.execute.mock.calls.find(([q]) => q.table === "sessions")?.[0].ordered).toBe(false);
  });

  it("does not combine a stale streak with a newer activity date", () => {
    expect(mergeDatedStreak("2026-09-01", 20, "2026-10-02", 2)).toEqual({
      date: "2026-10-02",
      streak: 2,
    });
    expect(mergeDatedStreak("2026-10-02", 2, "2026-09-01", 20)).toEqual({
      date: "2026-10-02",
      streak: 2,
    });
  });

  it("leaves local data intact when any read fails", async () => {
    queue();
    rows.best_scores.push({ user_id: "account-a", exercise_id: "mental-math", score: 100 });
    db.execute.mockImplementation((q) =>
      q.table === "achievements"
        ? Promise.resolve({ data: null, error: new Error("offline") })
        : execute(q),
    );
    await syncProgress();
    expect(useBestScores.getState().bestScores["mental-math"]).toBe(9);
    expect(useSyncQueue.getState().pending).toHaveLength(1);
    expect(useSyncStatus.getState().phase).toBe("error");
  });
});

describe("reliable upload", () => {
  it("keeps the faster server time when a slower offline result arrives", async () => {
    useSyncQueue.getState().enqueue({ ...session(), exerciseId: "reaction-time", score: 400 });
    useBestScores.setState({ bestScores: { "reaction-time": 400 } });
    rows.best_scores.push({ user_id: "account-a", exercise_id: "reaction-time", score: 200 });
    await syncProgress();
    expect(rows.best_scores[0].score).toBe(200);
    expect(useBestScores.getState().bestScores["reaction-time"]).toBe(200);
    expect(useSyncQueue.getState().pending).toHaveLength(0);
  });

  it("retains the pending session when another device wins a stats update", async () => {
    queue();
    rows.user_stats.push({
      user_id: "account-a",
      streak: 1,
      longest_streak: 1,
      total_active_days: 1,
      last_active_date: "2026-10-02",
      total_new_bests: 1,
      daily_streak: 1,
      daily_last_completed: "2026-10-02",
      updated_at: "2026-10-02T08:00:00Z",
    });
    let conflict = true;
    db.execute.mockImplementation(async (q) => {
      if (conflict && q.table === "user_stats" && q.op === "update") {
        rows.user_stats[0].updated_at = "2026-10-02T09:00:00Z";
        rows.user_stats[0].total_new_bests = 20;
        conflict = false;
      }
      return execute(q);
    });
    await syncProgress();
    expect(useSyncStatus.getState().phase).toBe("error");
    expect(useSyncQueue.getState().pending).toHaveLength(1);
    expect(rows.user_stats[0].total_new_bests).toBe(20);
    await syncProgress();
    expect(rows.sessions).toHaveLength(1);
    expect(rows.user_stats[0].total_new_bests).toBe(20);
    expect(useSyncQueue.getState().pending).toHaveLength(0);
  });

  it("retries a partial write after restoring the account without duplicating the session", async () => {
    queue();
    let fail = true;
    db.execute.mockImplementation((q) => {
      if (fail && q.table === "best_scores" && q.op === "upsert")
        return Promise.resolve({ data: null, error: new Error("network") });
      return execute(q);
    });
    await syncProgress();
    expect(rows.sessions).toHaveLength(1);
    expect(useSyncQueue.getState().pending).toHaveLength(1);
    await activateProgressAccount(null);
    await activateProgressAccount("account-a");
    fail = false;
    await syncProgress();
    expect(rows.sessions).toHaveLength(1);
    expect(rows.sessions[0].created_at).toBe("2026-10-02T08:00:00.000Z");
    expect(useSyncQueue.getState().pending).toHaveLength(0);
    expect(useSyncStatus.getState().phase).toBe("idle");
  });

  it("uses one in-flight sync and includes sessions completed while it is running", async () => {
    queue();
    const gate = deferred();
    let notify!: () => void;
    const started = new Promise<void>((r) => {
      notify = r;
    });
    let first = true;
    db.execute.mockImplementation(async (q) => {
      if (first && q.table === "sessions" && q.op === "upsert") {
        first = false;
        notify();
        await gate.promise;
      }
      return execute(q);
    });
    const firstSync = syncProgress();
    expect(syncProgress()).toBe(firstSync);
    await started;
    queue("session-2");
    gate.resolve();
    await firstSync;
    expect(rows.sessions).toHaveLength(2);
    expect(useSyncQueue.getState().pending).toHaveLength(0);
  });

  it("stops old-account writes and preserves its queue after an account switch", async () => {
    queue();
    const gate = deferred();
    let notify!: () => void;
    const started = new Promise<void>((r) => {
      notify = r;
    });
    db.execute.mockImplementation(async (q) => {
      if (q.table === "sessions" && q.op === "upsert") {
        notify();
        await gate.promise;
      }
      return execute(q);
    });
    const task = syncProgress();
    await started;
    await activateProgressAccount("account-b");
    gate.resolve();
    await task;
    expect(useSyncStatus.getState().phase).toBe("idle");
    expect(useSyncQueue.getState().pending).toHaveLength(0);
    expect(db.execute.mock.calls.filter(([q]) => q.op !== "read")).toHaveLength(1);
    expect(rows.sessions[0].user_id).toBe("account-a");
    await activateProgressAccount("account-a");
    expect(useSyncQueue.getState().pending).toHaveLength(1);
  });

  it("does not overwrite a better score written by another device during upload", async () => {
    queue();
    db.execute.mockImplementation(async (q) => {
      if (q.table === "sessions" && q.op === "upsert")
        rows.best_scores.push({ user_id: "account-a", exercise_id: "mental-math", score: 100 });
      return execute(q);
    });
    await syncProgress();
    expect(rows.best_scores[0].score).toBe(100);
  });

  it("queues real completions with the same ID in history and upload", async () => {
    db.execute.mockRejectedValue(new Error("offline"));
    recordCompletion("mental-math", 7);
    await syncProgress();
    const item = useSyncQueue.getState().pending[0];
    expect(item.score).toBe(7);
    expect(useHistory.getState().history["mental-math"]?.[0].id).toBe(item.id);
    await activateProgressAccount(null);
    recordCompletion("mental-math", 10);
    expect(useSyncQueue.getState().pending).toHaveLength(0);
  });
});
