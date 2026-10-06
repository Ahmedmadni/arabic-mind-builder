import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Header } from "../components/Header";
import { EXERCISES, type ExerciseId } from "../lib/exercises";
import { ExerciseTile } from "../components/ExerciseTile";
import { DifficultyPicker } from "../components/DifficultyPicker";
import {
  EXERCISE_DOMAIN_LABELS,
  countByDomain,
  filterExercises,
  type ExerciseDomain,
  type ExerciseStatusFilter,
} from "../lib/exerciseLibrary";
import { useHistory } from "../store/useHistory";

export const Route = createFileRoute("/exercises")({
  head: () => ({
    meta: [
      { title: "كل التمارين الذهنية — Brainy Neural Lab" },
      { name: "description", content: "استعرض تمارين Brainy وابحث فيها حسب الذاكرة والانتباه والسرعة والمرونة والاستدلال." },
      { property: "og:title", content: "كل التمارين الذهنية — Brainy Neural Lab" },
      { property: "og:description", content: "استعرض تمارين Brainy وابحث فيها حسب المهارة وحالة تجربتك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExercisesPage,
});

const DOMAINS: Array<ExerciseDomain | "all"> = [
  "all",
  "memory",
  "attention",
  "speed",
  "flexibility",
  "reasoning",
];
const STATUS_OPTIONS: Array<{ id: ExerciseStatusFilter; label: string }> = [
  { id: "all", label: "كل التمارين" },
  { id: "played", label: "جربتها" },
  { id: "unplayed", label: "لسه ما جربتهاش" },
];

function ExercisesPage() {
  const history = useHistory((state) => state.history);
  const [domain, setDomain] = useState<ExerciseDomain | "all">("all");
  const [status, setStatus] = useState<ExerciseStatusFilter>("all");
  const [query, setQuery] = useState("");

  const playedIds = useMemo(
    () => new Set<ExerciseId>(
      EXERCISES
        .filter((exercise) => (history[exercise.id]?.length ?? 0) > 0)
        .map((exercise) => exercise.id),
    ),
    [history],
  );
  const domainCounts = useMemo(() => countByDomain(EXERCISES), []);
  const list = useMemo(
    () => filterExercises(EXERCISES, { query, domain, status, playedIds }),
    [domain, playedIds, query, status],
  );

  const hasFilters = query.trim().length > 0 || domain !== "all" || status !== "all";
  const clearFilters = () => {
    setQuery("");
    setDomain("all");
    setStatus("all");
  };

  return (
    <div className="min-h-dvh">
      <Header backTo="/" title="كل التمارين" />

      <main className="page-x page-bottom-safe mx-auto max-w-5xl pt-6">
        <section className="mb-6 flex flex-col gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-teal-900 sm:text-3xl">مكتبة التمارين</h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
              {EXERCISES.length} تمرينًا موزعين على خمس مجموعات واضحة. ابحث عن تمرين أو اختَر نوع التدريب وحالة تجربتك.
            </p>
          </div>
          <DifficultyPicker />
        </section>

        <section className="mb-6 rounded-3xl border border-white/10 bg-white/[0.025] p-3 backdrop-blur-xl sm:p-4" aria-label="فلترة التمارين">
          <label className="relative block">
            <span className="sr-only">ابحث في التمارين</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث باسم التمرين أو المهارة…"
              className="min-h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-teal-900 outline-none placeholder:text-ink-soft/65 focus:border-teal-500/40 focus:ring-2 focus:ring-teal-500/15"
            />
          </label>

          <div className="mt-3">
            <p className="mb-2 text-[11px] font-bold text-ink-soft">نوع التدريب</p>
            <div className="page-rail flex gap-2 pb-1">
              {DOMAINS.map((item) => {
                const label = item === "all" ? "الكل" : EXERCISE_DOMAIN_LABELS[item];
                const count = item === "all" ? EXERCISES.length : domainCounts[item];
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDomain(item)}
                    aria-pressed={domain === item}
                    className={[
                      "min-h-11 shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors",
                      domain === item
                        ? "border-teal-500/40 bg-teal-500/15 text-teal-900"
                        : "border-white/10 bg-white/[0.03] text-ink-soft hover:bg-white/[0.06]",
                    ].join(" ")}
                  >
                    {label} <span className="font-numeric opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setStatus(option.id)}
                aria-pressed={status === option.id}
                className={[
                  "min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition-colors",
                  status === option.id
                    ? "border-amber-500/35 bg-amber-500/10 text-teal-900"
                    : "border-white/10 bg-white/[0.025] text-ink-soft hover:bg-white/[0.06]",
                ].join(" ")}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-ink-soft">
            ظاهر <span className="font-numeric font-bold text-teal-900">{list.length}</span> من {EXERCISES.length}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-11 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-bold text-teal-800 hover:bg-white/[0.06]"
            >
              مسح الفلاتر
            </button>
          )}
        </div>

        {list.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((exercise, index) => (
              <motion.div
                layout
                key={exercise.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.025, 0.2), ease: [0.22, 1, 0.36, 1] }}
              >
                <ExerciseTile exercise={exercise} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <section className="rounded-3xl border border-white/10 bg-white/[0.025] px-5 py-10 text-center">
            <p className="font-display text-lg font-bold text-teal-900">مفيش تمرين مطابق للفلاتر دي</p>
            <p className="mt-2 text-sm text-ink-soft">غيّر كلمة البحث أو ارجع لعرض كل التمارين.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-12 rounded-2xl bg-teal-500 px-5 py-3 text-sm font-bold text-teal-950"
            >
              عرض كل التمارين
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
