import { Link } from "@tanstack/react-router";
import { Header } from "../components/Header";
import { TrendChart } from "../components/TrendChart";
import { EXERCISE_ICONS } from "../components/Icons";
import { EXERCISES } from "../lib/exercises";
import { getSessionScoreScope, useHistory } from "../store/useHistory";
import { useBestScores } from "../store/useBestScores";
import { useDailyChallenge } from "../store/useDailyChallenge";
import { useActivityStreak } from "../store/useActivityStreak";
import { useAchievements } from "../store/useAchievements";
import { ACHIEVEMENTS } from "../lib/achievements";
import { NeuralSkillMap } from "../components/brain/NeuralSkillMap";
import { getVisibleStreak } from "../lib/dailyChallenge";
import { useLocalDay } from "../hooks/useLocalDay";
import { scoreScopeForExercise, scoreScopeLabel } from "../lib/scoreScope";
import { preloadGame } from "../lib/gameRegistry";
import { useDifficulty } from "../store/useDifficulty";
import { DifficultyPicker } from "../components/DifficultyPicker";

export function Progress() {
  const day = useLocalDay();
  const lastCompletedDate = useDailyChallenge((s) => s.lastCompletedDate);
  const lastActiveDate = useActivityStreak((s) => s.lastActiveDate);
  const history = useHistory((s) => s.history);
  const selectedDifficulty = useDifficulty((s) => s.difficulty);
  const bestScores = useBestScores((s) => s.bestScores);
  const dailyStreak = getVisibleStreak(lastCompletedDate, useDailyChallenge((s) => s.streak), day);
  const activityStreak = getVisibleStreak(lastActiveDate, useActivityStreak((s) => s.streak), day);
  const longestStreak = useActivityStreak((s) => s.longestStreak);
  const unlocked = useAchievements((s) => s.unlocked);

  const totalSessions = Object.values(history).reduce((sum, arr) => sum + (arr?.length ?? 0), 0);
  const playedExercises = EXERCISES.filter((exercise) => (history[exercise.id]?.length ?? 0) > 0);
  const totalSkills = playedExercises.length;
  const level = Math.max(1, Math.floor(totalSessions / 5) + 1);
  const unlockedCount = Object.keys(unlocked).length;

  return (
    <div className="min-h-dvh">
      <Header backTo="/" title="خريطة تطور عقلك" />

      <main className="page-x page-bottom-safe mx-auto flex max-w-3xl flex-col gap-6 pt-8">
        <Link
          to="/leaderboard"
          className="flex items-center justify-between rounded-3xl border border-teal-500/30 bg-gradient-to-br from-teal-900/25 to-teal-500/10 p-4 backdrop-blur-xl transition-transform hover:scale-[1.01]"
        >
          <div>
            <p className="font-display text-base font-bold text-teal-900">🏆 لوحة الصدارة الأسبوعية</p>
            <p className="text-xs text-ink-soft">شوف ترتيبك بين متدربي العقل هذا الأسبوع</p>
          </div>
          <span className="text-teal-800">←</span>
        </Link>

        {/* Overview */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "المستوى", value: level, hint: "كل 5 محاولات = مستوى" },
            { label: "سلسلة النشاط", value: `${activityStreak} يوم`, hint: `الأطول: ${longestStreak} يوم` },
            { label: "تحدي اليوم", value: `${dailyStreak} يوم`, hint: "تمرين اليوم متتالي" },
            { label: "الشارات", value: `${unlockedCount}/${ACHIEVEMENTS.length}`, hint: "إنجازات مفتوحة" },
            { label: "التمارين", value: totalSessions, hint: "إجمالي المحاولات" },
            { label: "تمارين نشطة", value: `${totalSkills}/${EXERCISES.length}`, hint: "لعبتها مرة على الأقل" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">{s.label}</p>
              <p className="font-numeric mt-1 text-2xl font-bold text-teal-900">{s.value}</p>
              <p className="mt-0.5 text-[10px] text-ink-soft/70">{s.hint}</p>
            </div>
          ))}
        </div>

        {/* Achievements */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-teal-900">الشارات والإنجازات</h2>
            <span className="text-xs text-ink-soft">{unlockedCount} / {ACHIEVEMENTS.length}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {ACHIEVEMENTS.map((a) => {
              const isOpen = Boolean(unlocked[a.id]);
              return (
                <div
                  key={a.id}
                  className={`flex items-start gap-3 rounded-2xl border p-3 transition-all ${
                    isOpen
                      ? "border-teal-500/40 bg-gradient-to-br from-teal-900/25 to-teal-500/10 shadow-[0_10px_30px_-15px_rgba(80,220,200,0.6)]"
                      : "border-white/5 bg-white/[0.02] opacity-55"
                  }`}
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-xl ring-1 ${
                      isOpen ? "bg-teal-500/20 ring-teal-500/40" : "bg-white/[0.03] ring-white/10 grayscale"
                    }`}
                  >
                    {a.emoji}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-teal-900">{a.title}</p>
                    <p className="text-[11px] leading-relaxed text-ink-soft">{a.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>



        {/* Neural skill map */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-teal-900">شبكتك العصبية</h2>
            <span className="text-xs text-ink-soft">كل نقطة = تمرين</span>
          </div>
          <p className="text-xs text-ink-soft">
            الخريطة مقسمة إلى خمس مجموعات تدريب. كل تمرين يظهر كنقطة داخل مجموعته ويزيد سطوعه مع تكرار المحاولات.
          </p>
          <div className="mt-4 flex justify-center">
            <NeuralSkillMap history={history} bestScores={bestScores} />
          </div>
        </div>

        <section
          aria-labelledby="progress-difficulty-title"
          className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
            <div>
              <h2 id="progress-difficulty-title" className="font-display text-base font-bold text-teal-900">
                مستوى المقارنة في منحنيات التقدم
              </h2>
              <p className="mt-1 text-xs leading-6 text-ink-soft">
                الألعاب التي تتغير قواعدها حسب الصعوبة تعرض محاولات المستوى المختار فقط، حتى تظل المقارنة عادلة.
                الألعاب ذات القواعد الثابتة تحتفظ بمنحنى واحد.
              </p>
            </div>
            <DifficultyPicker />
          </div>
        </section>

        {/* Per-exercise trend */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-teal-900">تقدّمك في التمارين</h2>
            <p className="mt-1 text-xs text-ink-soft">
              بنعرض هنا التمارين اللي لعبتها فعلًا بدل ما نزحم الصفحة بتمارين لسه ما بدأتش فيها.
            </p>
          </div>
          <Link
            to="/exercises"
            className="min-h-11 shrink-0 rounded-xl border border-teal-500/25 bg-teal-500/10 px-3 py-2 text-xs font-bold text-teal-800 transition-colors hover:bg-teal-500/15"
          >
            كل التمارين ←
          </Link>
        </div>

        {playedExercises.length === 0 && (
          <section className="rounded-3xl border border-white/10 bg-white/[0.025] px-5 py-9 text-center">
            <p className="font-display text-lg font-bold text-teal-900">ابدأ أول تمرين عشان يظهر تقدمك هنا</p>
            <p className="mt-2 text-sm text-ink-soft">بعد أول محاولتين لأي تمرين هيبدأ منحنى التقدم يظهر تلقائيًا.</p>
            <Link
              to="/exercises"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl bg-teal-500 px-5 py-3 text-sm font-bold text-teal-950"
            >
              استكشف التمارين
            </Link>
          </section>
        )}

        {playedExercises.map((exercise) => {
          const allRecords = history[exercise.id] ?? [];
          const scoreScope = scoreScopeForExercise(exercise.id, selectedDifficulty);
          const records = allRecords.filter(
            (record) => getSessionScoreScope(record, exercise.id) === scoreScope,
          );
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
                    <p className="text-xs text-ink-soft">
                      {records.length} محاولة {scoreScope === "fixed" ? "مسجّلة" : `على مستوى ${scoreScopeLabel(scoreScope)}`}
                      {allRecords.length > records.length ? ` · ${allRecords.length} إجمالي` : ""}
                    </p>
                  </div>
                </div>
                <Link
                  to="/play/$id" params={{ id: exercise.id }}
                  onPointerEnter={() => { void preloadGame(exercise.id).catch(() => undefined); }}
                  onFocus={() => { void preloadGame(exercise.id).catch(() => undefined); }}
                  className="min-h-11 shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-bold text-teal-800 transition-colors hover:bg-white/[0.06]"
                >
                  العب ←
                </Link>
              </div>

              <div className="mt-4">
                {records.length >= 2 ? (
                  <TrendChart data={records} direction={exercise.scoreDirection} unit={exercise.scoreUnit} />
                ) : (
                  <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-5 text-center text-sm text-ink-soft">
                    {records.length === 0 && allRecords.length > 0 && scoreScope !== "fixed"
                      ? `لسه مفيش محاولة على مستوى ${scoreScopeLabel(scoreScope)}. سجل محاولتين على المستوى ده عشان يظهر منحنى مستقل.`
                      : "العب مرتين على الأقل عشان يبدأ يظهر منحنى التقدّم."}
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
