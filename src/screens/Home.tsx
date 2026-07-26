import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { Header } from "../components/Header";
import { ExerciseCard } from "../components/ExerciseCard";
import { DailyChallengeCard } from "../components/DailyChallengeCard";
import { EXERCISES } from "../lib/exercises";
import { InteractiveBrain } from "../components/brain/InteractiveBrain";
import { DifficultyPicker } from "../components/DifficultyPicker";
import { getTodayExerciseId } from "../lib/dailyChallenge";
import { unlockAudio, play } from "../lib/neuralAudio";

export function Home() {
  const todayId = getTodayExerciseId();

  return (
    <div className="min-h-dvh">
      <Header showProgressLink />

      <main className="mx-auto max-w-4xl px-5 pb-20">
        {/* Hero */}
        <section className="relative flex flex-col items-center gap-6 py-8 text-center sm:py-14">
          <div className="relative">
            <InteractiveBrain size={340} />
            <div className="pointer-events-none absolute inset-0 -z-10 rounded-full blur-3xl" style={{
              background: "radial-gradient(circle, rgba(80,220,200,0.28) 0%, transparent 60%)",
            }} />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-4"
          >
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold tracking-widest text-teal-800">
              NEUROPLASTICITY · LAB
            </span>
            <h1 className="font-display text-4xl font-extrabold text-teal-900 sm:text-5xl">
              درّب عقلك. طوّر تركيزك.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-ink-soft">
              كل تمرين هنا هو <span className="font-semibold text-teal-800">مسار عصبي جديد</span> يتشكّل في دماغك.
              عشر تدريبات قصيرة لتنشيط الذاكرة والانتباه وسرعة الاستجابة، مصمّمة على مبدأ اللدونة العصبية.
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/play/${todayId}`}
                onClick={() => { unlockAudio(); play("tap"); }}
                className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-900 to-teal-500 px-6 py-3.5 font-display text-sm font-bold text-paper shadow-[0_10px_40px_-10px_rgba(80,220,200,0.55)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <span className="relative z-10">ابدأ تمرين اليوم ←</span>
                <span className="absolute inset-0 bg-white/10 opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
              <a
                href="#exercises"
                onClick={() => { unlockAudio(); }}
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-3.5 font-display text-sm font-bold text-teal-900 transition-colors hover:bg-white/[0.06]"
              >
                استكشف التمارين
              </a>
            </div>

            <div className="mt-3">
              <DifficultyPicker />
            </div>

            <p className="mt-2 max-w-md text-xs leading-relaxed text-ink-soft/70">
              أداة تدريب ذهني للتنشيط اليومي، وليست بديلاً عن تشخيص أو استشارة طبية.
            </p>
          </motion.div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="pb-8"
        >
          <DailyChallengeCard />
        </motion.section>

        <section id="exercises" className="pt-2" aria-label="التمارين المعرفية">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-teal-900">مسارات التدريب</h2>
            <span className="text-xs text-ink-soft">{EXERCISES.length} تمارين</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {EXERCISES.map((exercise, index) => (
              <ExerciseCard key={exercise.id} exercise={exercise} index={index} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
