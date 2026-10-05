import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { StatsBar } from "../../components/StatsBar";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { recordCompletion } from "../../lib/recordCompletion";
import { useBestScores } from "../../store/useBestScores";
import { useDifficulty } from "../../store/useDifficulty";
import { createReasoningRound, type ReasoningRound } from "./logic";

const exercise = getExercise("rule-discovery")!;
const TOTAL_ROUNDS = 10;
type Phase = "idle" | "playing" | "result";

export function RuleDiscoveryGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState<ReasoningRound>(() => createReasoningRound("medium"));
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const finishedRef = useRef(false);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => {
    setBest(getBest("rule-discovery"));
  }, [getBest]);

  const makeRound = useCallback(() => {
    return createReasoningRound(useDifficulty.getState().difficulty);
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const finalScore = scoreRef.current;
    const newBest = submitScore("rule-discovery", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("rule-discovery", finalScore, { isNewBest: newBest });
    setPhase("result");
  }, [submitScore]);

  const start = useCallback(() => {
    finishedRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setRoundIndex(0);
    setSelectedAnswer(null);
    setIsNewBest(false);
    setRound(makeRound());
    setPhase("playing");
    play("start");
  }, [makeRound]);

  const answer = (value: number) => {
    if (phase !== "playing" || selectedAnswer !== null || finishedRef.current) return;
    setSelectedAnswer(value);
    if (value === round.answer) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      play("correct");
    } else {
      play("wrong");
    }
  };

  const next = () => {
    if (phase !== "playing" || selectedAnswer === null || finishedRef.current) return;
    if (roundIndex + 1 >= TOTAL_ROUNDS) {
      finish();
      return;
    }
    setRoundIndex((index) => index + 1);
    setRound(makeRound());
    setSelectedAnswer(null);
  };

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-lg flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="mx-auto flex w-full max-w-md flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-900">
              الاستدلال واكتشاف الأنماط
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">اكتشف القاعدة</h1>
            <p className="text-sm leading-7 text-ink-soft">
              شوف تسلسل الأرقام واكتشف القاعدة اللي بتربطها، ثم اختَر الرقم التالي. عندك {TOTAL_ROUNDS} أسئلة،
              وكل سؤال له إجابة واحدة فقط.
            </p>
            <p className="text-xs leading-6 text-ink-soft">
              الصعوبة الأعلى تضيف قواعد متبادلة، مضاعفات، وخطوات متزايدة.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {phase === "playing" && (
          <>
            <StatsBar
              level={(roundIndex + 1) + " / " + TOTAL_ROUNDS}
              score={score}
              scoreLabel="إجابات صحيحة"
            />

            <section className="rounded-3xl bg-paper-raised p-5 shadow-card sm:p-7">
              <p className="mb-4 text-center text-xs font-bold text-ink-soft">ما الرقم التالي؟</p>
              <div
                dir="ltr"
                className="flex flex-wrap items-center justify-center gap-2"
                aria-label={"التسلسل " + round.values.join("، ") + "، ثم علامة استفهام"}
              >
                {round.values.map((value, index) => (
                  <span
                    key={index}
                    className="font-numeric flex min-h-14 min-w-14 items-center justify-center rounded-2xl border border-teal-500/20 bg-teal-900/10 px-3 text-xl font-black text-teal-900"
                  >
                    {value}
                  </span>
                ))}
                <span className="font-numeric flex min-h-14 min-w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3 text-2xl font-black text-amber-500">
                  ؟
                </span>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3">
              {round.choices.map((choice) => {
                const answered = selectedAnswer !== null;
                const chosen = selectedAnswer === choice;
                const correct = choice === round.answer;
                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={answered}
                    onClick={() => answer(choice)}
                    className={
                      "font-numeric min-h-14 rounded-2xl border px-4 py-3 text-xl font-black transition active:scale-[0.98] " +
                      (!answered
                        ? "border-teal-500/25 bg-teal-900/10 text-teal-900 hover:bg-teal-500/20 "
                        : correct
                          ? "border-teal-400 bg-teal-500/20 text-teal-900 ring-2 ring-teal-400/25 "
                          : chosen
                            ? "border-coral-500 bg-coral-500/15 text-coral-500 "
                            : "border-white/10 bg-white/[0.02] text-ink-soft opacity-60")
                    }
                  >
                    {choice}
                  </button>
                );
              })}
            </div>

            {selectedAnswer !== null && (
              <section
                role="status"
                aria-live="polite"
                className={
                  "rounded-2xl border px-4 py-4 text-center " +
                  (selectedAnswer === round.answer
                    ? "border-teal-500/25 bg-teal-500/10"
                    : "border-coral-500/25 bg-coral-500/10")
                }
              >
                <p className="font-display font-bold text-teal-900">
                  {selectedAnswer === round.answer ? "إجابة صحيحة" : "الإجابة الصحيحة: " + round.answer}
                </p>
                <Button className="mt-3 w-full" onClick={next}>
                  {roundIndex + 1 >= TOTAL_ROUNDS ? "عرض النتيجة" : "السؤال التالي"}
                </Button>
              </section>
            )}
          </>
        )}

        {phase === "result" && (
          <ResultCard
            exercise={exercise}
            score={score}
            best={best}
            isNewBest={isNewBest}
            onRetry={start}
          />
        )}
      </main>
    </div>
  );
}
