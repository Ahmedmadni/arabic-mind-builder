import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { activateProgressAccount } from "../src/lib/progressAccount";
import { accountStorageKey } from "../src/lib/accountStorage";
import { useHistory, MAX_RECORDS_PER_EXERCISE, normalizeHistory } from "../src/store/useHistory";
import { normalizePendingSessions, useSyncQueue } from "../src/store/useSyncQueue";

const timestamp = Date.parse("2026-10-03T12:00:00Z");
const good = (id: string) => ({ id, exerciseId: "mental-math", score: 11, timestamp });

beforeEach(async () => {
  await activateProgressAccount(null);
  localStorage.clear();
});
afterEach(async () => {
  await activateProgressAccount(null);
});

describe("safe recovery of persisted account progress", () => {
  it("restores valid pending sessions, dropping malformed rows and duplicate IDs", async () => {
    const persisted = {
      state: {
        pending: [
          good("original"), good("original"), good("second"),
          { ...good("invalid-exercise"), exerciseId: "not-a-game" },
          { ...good("invalid-score"), score: "12" },
          { ...good("invalid-timestamp"), timestamp: Number.MAX_SAFE_INTEGER },
          { id: "", exerciseId: "mental-math", score: 1, timestamp },
          null,
        ],
        enqueue: "not a function",
      },
      version: 0,
    };
    localStorage.setItem(accountStorageKey("sync-queue", "account-a"), JSON.stringify(persisted));
    await activateProgressAccount("account-a");
    expect(useSyncQueue.getState().pending).toEqual([good("original"), good("second")]);
    expect(typeof useSyncQueue.getState().enqueue).toBe("function");
    useSyncQueue.getState().enqueue(good("second"));
    useSyncQueue.getState().enqueue(good("third"));
    expect(useSyncQueue.getState().pending).toHaveLength(3);
    useSyncQueue.getState().acknowledge(["second"]);
    expect(useSyncQueue.getState().pending.map((s) => s.id)).toEqual(["original", "third"]);
  });

  it("does not crash the pending count if persisted pending is a non-array", async () => {
    localStorage.setItem(
      accountStorageKey("sync-queue", "account-a"),
      JSON.stringify({ state: { pending: null }, version: 0 }),
    );
    await activateProgressAccount("account-a");
    expect(useSyncQueue.getState().pending).toEqual([]);
    expect(() => useSyncQueue.getState().enqueue(good("new"))).not.toThrow();
    expect(useSyncQueue.getState().pending).toEqual([good("new")]);
  });

  it("repairs malformed histories without losing other valid exercise sessions", async () => {
    const persisted = {
      state: {
        history: {
          "mental-math": [
            { score: 2, timestamp },
            { id: "server-id", score: 3, timestamp: timestamp + 1 },
            { score: "bad", timestamp },
            { score: 2, timestamp: null },
            { id: {}, score: 8, timestamp },
          ],
          "invalid-game": [{ score: 100, timestamp }],
          "reaction-time": "corrupted",
        },
        getRecent: 123,
      },
      version: 0,
    };
    localStorage.setItem(
      accountStorageKey("focus-lab-history", "account-a"),
      JSON.stringify(persisted),
    );
    await activateProgressAccount("account-a");
    expect(useHistory.getState().getRecent("mental-math")).toEqual([
      { score: 2, timestamp },
      { id: "server-id", score: 3, timestamp: timestamp + 1 },
    ]);
    expect(useHistory.getState().history["reaction-time"]).toBeUndefined();
    expect(typeof useHistory.getState().recordSession).toBe("function");
    useHistory.getState().recordSession("mental-math", 4, "new", timestamp + 2);
    expect(useHistory.getState().getRecent("mental-math").at(-1)?.id).toBe("new");
  });

  it("keeps the newest fifty valid history records and accepts legacy records without IDs", () => {
    const input = Array.from({ length: 70 }, (_, i) => ({ score: i, timestamp: timestamp + i }));
    const repaired = normalizeHistory({ "mental-math": input });
    expect(repaired["mental-math"]).toHaveLength(MAX_RECORDS_PER_EXERCISE);
    expect(repaired["mental-math"]?.[0]).toEqual(input[20]);
    expect(repaired["mental-math"]?.at(-1)).toEqual(input[69]);
  });

  it("never imports progress from one account while activating another", async () => {
    localStorage.setItem(
      accountStorageKey("sync-queue", "account-a"),
      JSON.stringify({ state: { pending: [good("a-only")] }, version: 0 }),
    );
    localStorage.setItem(
      accountStorageKey("sync-queue", "account-b"),
      JSON.stringify({ state: { pending: [good("b-only")] }, version: 0 }),
    );
    await activateProgressAccount("account-a");
    expect(useSyncQueue.getState().pending.map((s) => s.id)).toEqual(["a-only"]);
    await activateProgressAccount("account-b");
    expect(useSyncQueue.getState().pending.map((s) => s.id)).toEqual(["b-only"]);
    await activateProgressAccount(null);
    expect(useSyncQueue.getState().pending).toEqual([]);
    expect(normalizePendingSessions({ pending: [good("should-not-import")] })).toEqual([]);
  });
});
