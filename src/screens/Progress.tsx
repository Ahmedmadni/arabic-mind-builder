import { Link } from "@tanstack/react-router";
import { Header } from "../components/Header";
import { TrendChart } from "../components/TrendChart";
import { EXERCISE_ICONS } from "../components/Icons";
import { EXERCISES } from "../lib/exercises";
import { useHistory } from "../store/useHistory";

export function Progress() {
  const history = useHistory((s) => s.history);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title="لوحة التقدّم" />

      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-5 py-8">
        <p className="text-center text-sm leading-relaxed text-ink-soft">
          كل تمرين بيتسجّل نتيجته بعد كل محاولة، وده بيساعدك تشوف تطوّر كل قدرة معرفية مع الوقت.
        </p>

        {EXERCISES.map((exercise) => {
          const records = history[exercise.id] ?? [];
          const Icon = EXERCISE_ICONS[exercise.icon];

          return (
            <div key={exercise.id} className="rounded-3xl bg-paper-raised p-5 shadow-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-teal-900 text-paper">
                    <Icon className="size-4.5" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-teal-900">{exercise.title}</h3>
                    <p className="text-xs text-ink-soft">
                      {records.length} محاولة مسجّلة
                    </p>
                  </div>
                </div>
                <Link
                  to={`/play/${exercise.id}`}
                  className="rounded-xl px-3 py-1.5 text-xs font-bold text-teal-800 transition-colors hover:bg-teal-50"
                >
                  العب الآن ←
                </Link>
              </div>

              <div className="mt-4">
                {records.length >= 2 ? (
                  <TrendChart data={records} direction={exercise.scoreDirection} />
                ) : (
                  <p className="rounded-2xl bg-teal-50 px-4 py-5 text-center text-sm text-ink-soft">
                    العب التمرين مرتين على الأقل عشان يبدأ يظهر ليك منحنى التقدّم.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
