import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Header } from "../components/Header";
import { EXERCISES } from "../lib/exercises";
import { ExerciseTile } from "../components/ExerciseTile";
import { DifficultyPicker } from "../components/DifficultyPicker";

export const Route = createFileRoute("/exercises")({
  head: () => ({
    meta: [
      { title: "كل التمارين الذهنية — Brainy Neural Lab" },
      { name: "description", content: "استعرض كل تمارين تنشيط الذاكرة والانتباه وسرعة الاستجابة، مرتّبة حسب المهارة المعرفية." },
      { property: "og:title", content: "كل التمارين الذهنية — Brainy Neural Lab" },
      { property: "og:description", content: "استعرض كل تمارين تنشيط الذاكرة والانتباه وسرعة الاستجابة، مرتّبة حسب المهارة المعرفية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExercisesPage,
});

function ExercisesPage() {
  const categories = useMemo(
    () => ["الكل", ...Array.from(new Set(EXERCISES.map((e) => e.category)))],
    [],
  );
  const [active, setActive] = useState("الكل");
  const list = active === "الكل" ? EXERCISES : EXERCISES.filter((e) => e.category === active);

  return (
    <div className="min-h-dvh">
      <Header backTo="/" title="كل التمارين" />

      <main className="mx-auto max-w-4xl px-5 pb-20 pt-6">
        <section className="mb-6 flex flex-col gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-teal-900 sm:text-3xl">مكتبة التمارين</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
              {EXERCISES.length} تمرينًا لتنشيط الذاكرة والانتباه وسرعة الاستجابة — اختر المهارة اللي عايز تقوّيها.
            </p>
          </div>
          <DifficultyPicker />
        </section>

        <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActive(c)}
              className={[
                "shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors",
                active === c
                  ? "border-teal-500/40 bg-teal-500/15 text-teal-900"
                  : "border-white/10 bg-white/[0.03] text-ink-soft hover:bg-white/[0.06]",
              ].join(" ")}
            >
              {c}
            </button>
          ))}
        </div>

        <motion.div
          layout
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {list.map((ex, i) => (
            <motion.div
              key={ex.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i * 0.04, 0.3), ease: [0.22, 1, 0.36, 1] }}
            >
              <ExerciseTile exercise={ex} />
            </motion.div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
