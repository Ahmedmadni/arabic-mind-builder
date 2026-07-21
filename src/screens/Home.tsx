import { Header } from "../components/Header";
import { ExerciseCard } from "../components/ExerciseCard";
import { DailyChallengeCard } from "../components/DailyChallengeCard";
import { EXERCISES } from "../lib/exercises";
import { IconBrain } from "../components/Icons";

export function Home() {
  return (
    <div className="min-h-dvh bg-paper">
      <Header showProgressLink />

      <main className="mx-auto max-w-3xl px-5 pb-16">
        <section className="motion-safe:animate-fade-up flex flex-col items-center gap-4 py-10 text-center sm:py-14">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-teal-900 text-paper shadow-card">
            <IconBrain className="size-7" />
          </span>
          <h1 className="font-display text-3xl font-extrabold text-teal-900 sm:text-4xl">
            معمل التركيز
          </h1>
          <p className="max-w-lg text-base leading-relaxed text-ink-soft">
            خمس تمارين قصيرة مبنية على مبدأ <span className="font-semibold text-teal-800">اللدونة العصبية</span>:
            كل تمرين بيبدأ سهل وبيزيد صعوبة تدريجيًا، وده اللي بيخلي دماغك يبني مسارات جديدة مع كل تكرار.
          </p>
          <p className="max-w-md text-xs leading-relaxed text-ink-soft/80">
            التطبيق أداة تدريب ذهني للمتعة والتنشيط اليومي، وليس بديلاً عن تشخيص أو استشارة طبية.
          </p>
        </section>

        <section className="pb-6">
          <DailyChallengeCard />
        </section>

        <section className="grid gap-4 sm:grid-cols-2" aria-label="التمارين المعرفية">
          {EXERCISES.map((exercise, index) => (
            <ExerciseCard key={exercise.id} exercise={exercise} index={index} />
          ))}
        </section>
      </main>
    </div>
  );
}
