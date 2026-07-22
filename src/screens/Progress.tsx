import { Link } from "@tanstack/react-router";
import { Header } from "../components/Header";
import { TrendChart } from "../components/TrendChart";
import { EXERCISE_ICONS } from "../components/Icons";
import { EXERCISES } from "../lib/exercises";
import { useHistory } from "../store/useHistory";
import { useBestScores } from "../store/useBestScores";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { NeuralSkillMap } from "../components/brain/NeuralSkillMap";

export function Progress() {
  const history = useHistory((s) => s.history);
  const bestScores = useBestScores((s) => s.bestScores);
  const streak = useDailyChallenge((s) => s.streak);

  const totalSessions = Object.values(history).reduce((sum, arr) => sum + (arr?.length ?? 0), 0);
  const totalSkills = Object.keys(history).length;
  const level = Math.max(1, Math.floor(totalSessions / 5) + 1);

  return (
    <div className="min-h-dvh">
      <Header backTo="/" title="خريطة تطور عقلك" />

      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8">
        {/* Overview */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "المستوى", value: level, hint: "كل 5 محاولات = مستوى" },
            { label: "السلسلة", value: `${streak} يوم`, hint: "أيام متتالية" },
            { label: "التمارين", value: totalSessions, hint: "إجمالي المحاولات" },
            { label: "المهارات", value: `${totalSkills}/${EXERCISES.length}`, hint: "مهارات نشطة" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">{s.label}</p>
              <p className="font-numeric mt-1 text-2xl font-bold text-teal-900">{s.value}</p>
              <p className="mt-0.5 text-[10px] text-ink-soft/70">{s.hint}</p>
            </div>
          ))}
        </div>

        {/* Neural skill map */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-teal-900">شبكتك العصبية</h2>
            <span className="text-xs text-ink-soft">كل نقطة = مهارة</span>
          </div>
          <p className="text-xs text-ink-soft">
            كل ما تلعب تمرين أكتر، النقطة الخاصة به تلمع أقوى وتتصل بالمهارات المجاورة.
          </p>
          <div className="mt-4 flex justify-center">
            <NeuralSkillMap history={history} bestScores={bestScores} />
          </div>
        </div>

        {/* Per-exercise trend */}
        {EXERCISES.map((exercise) => {
          const records = history[exercise.id] ?? [];
          const Icon = EXERCISE_ICONS[exercise.icon];

          return (
            <div key={exercise.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-900/40 to-teal-500/15 text-teal-900 ring-1 ring-teal-500/25">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-teal-900">{exercise.title}</h3>
                    <p className="text-xs text-ink-soft">{records.length} محاولة مسجّلة</p>
                  </div>
                </div>
                <Link
                  to={`/play/${exercise.id}`}
                  className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-bold text-teal-800 transition-colors hover:bg-white/[0.06]"
                >
                  العب ←
                </Link>
              </div>

              <div className="mt-4">
                {records.length >= 2 ? (
                  <TrendChart data={records} direction={exercise.scoreDirection} />
                ) : (
                  <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-5 text-center text-sm text-ink-soft">
                    العب مرتين على الأقل عشان يبدأ يظهر منحنى التقدّم.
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
