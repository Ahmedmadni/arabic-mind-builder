import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXERCISE_DIFFICULTY } from "../src/lib/exerciseLibrary";

const migration = readFileSync(
  new URL("../supabase/migrations/20261006073000_difficulty_scoped_scores.sql", import.meta.url),
  "utf8",
);

function occurrences(value: string): number {
  return migration.split(`'${value}'`).length - 1;
}

describe("difficulty-scoped score migration invariants", () => {
  it("keeps the SQL fixed-game list exactly aligned with application metadata", () => {
    for (const [exerciseId, behavior] of Object.entries(EXERCISE_DIFFICULTY)) {
      // The fixed list intentionally appears twice in the migration:
      // once for historical sessions and once for legacy best-score backfill.
      expect(occurrences(exerciseId)).toBe(behavior === "fixed" ? 2 : 0);
    }
  });

  it("accepts every application score scope and defaults old clients to legacy", () => {
    for (const scope of ["legacy", "fixed", "easy", "medium", "hard"]) {
      expect(migration).toContain(`'${scope}'`);
    }
    expect(migration).toContain("score_scope text NOT NULL DEFAULT 'legacy'");
  });

  it("keeps the new scoped-best table protected by authenticated RLS", () => {
    expect(migration).toContain("ALTER TABLE public.best_scores_by_difficulty ENABLE ROW LEVEL SECURITY");
    expect(migration).toContain("TO authenticated");
    expect(migration).toContain("USING (auth.uid() = user_id)");
    expect(migration).toContain("WITH CHECK (auth.uid() = user_id)");
    expect(migration).toContain("REVOKE ALL ON TABLE public.best_scores_by_difficulty FROM PUBLIC, anon");
  });
});
