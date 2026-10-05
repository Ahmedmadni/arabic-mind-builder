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
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";
import { correctChoice, createTrial, type RuleSwitchTrial } from "./logic";

const exercise = getExercise("rule-switch")!;
const ROUND_SECONDS = 45;
type Phase = "idle" | "playing" | "interrupted" | "result";

const LABELS: Record<string, string> = {
  teal: "أخضر",
  coral: "أحمر",
  circle: "دائرة",
  square: "مربع",
};

export function RuleSwitchGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [trial, setTrial] = useState<RuleSwitchTrial>(() => createTrial(0, "medium"));
  const [trialIndex, setTrialIndex] = useState(0);
  const trialIndexRef = useRef(0);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const finishedRef = useRef(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const setStatus = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = null;
  }, []);

  const nextTrial = useCallback(() => {
    if (phaseRef.current !== "playing" || document.hidden || finishedRef.current) return;
    const nextIndex = trialIndexRef.current + 1;
    trialIndexRef.current = nextIndex;
    setTrialIndex(nextIndex);
    setTrial(createTrial(nextIndex, useDifficulty.getState().difficulty));
    setFeedback(null);
  }, []);

  const interrupt = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    finishedRef.current = true;
    clearFeedbackTimer();
    setStatus("interrupted");
  }, [clearFeedbackTimer]);

  const finish = useCallback(() => {
    if (finishedRef.current || phaseRef.current !== "playing") return;
    if (document.hidden) {
      interrupt();
      return;
    }
    finishedRef.current = true;
    clearFeedbackTimer();
    const finalScore = scoreRef.current;
    const newBest = submitScore("rule-switch", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("rule-switch", finalScore, { isNewBest: newBest });
    setStatus("result");
  }, [clearFeedbackTimer, interrupt, submitScore]);

  const { timeLeft, startTimer, stopTimer } = useDeadlineTimer(ROUND_SECONDS, finish);

  useEffect(() => {
    setBest(getBest("rule-switch"));
    return clearFeedbackTimer;
  }, [getBest, clearFeedbackTimer]);

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden && phaseRef.current === "playing") {
        interrupt();
        stopTimer();
      }
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onHidden);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onHidden);
    };
  }, [interrupt, stopTimer]);

  const start = useCallback(() => {
    if (document.hidden) return;
    stopTimer();
    clearFeedbackTimer();
    finishedRef.current = false;
    scoreRef.current = 0;
    trialIndexRef.current = 0;
    setScore(0);
    setMistakes(0);
    setTrialIndex(0);
    setIsNewBest(false);
    setFeedback(null);
    setTrial(createTrial(0, useDifficulty.getState().difficulty));
    setStatus("playing");
    startTimer();
    play("start");
  }, [clearFeedbackTimer, startTimer, stopTimer]);

  const answer = (choice: string) => {
    if (phaseRef.current !== "playing" || finishedRef.current || feedback || document.hidden) return;
    const correct = choice === correctChoice(trial);
    if (correct) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    } else {
      setMistakes((n) => n + 1);
    }
    setFeedback(correct ? "correct" : "wrong");
    play(correct ? "correct" : "wrong");
    clearFeedbackTimer();
    feedbackTimer.current = setTimeout(nextTrial, 260);
  };

  const options = trial.rule === "color"
    ? ["teal", "coral"]
    : ["circle", "square"];

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-900">
              مرونة معرفية + انتباه
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">تبديل القاعدة</h1>
            <p className="text-sm leading-7 text-ink-soft">
              ركّز على القاعدة المعروضة أعلى الشكل. أحيانًا اختَر حسب اللون، وأحيانًا حسب الشكل. القاعدة تتبدل أثناء الجولة.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {phase === "interrupted" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <h2 className="font-display text-xl font-bold text-teal-900">تم إيقاف الجولة</h2>
            <p className="text-sm leading-7 text-ink-soft">
              خرجت من التطبيق أثناء الجولة، لذلك لن نسجل محاولة بزمن غير عادل.
            </p>
            <Button onClick={start}>ابدأ جولة جديدة</Button>
          </section>
        )}

        {phase === "playing" && (
          <>
            <StatsBar score={score} scoreLabel="صحيح" time={timeLeft} timeUrgent={timeLeft <= 8} />

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-center">
              <p className="text-xs font-semibold text-ink-soft">القاعدة الحالية</p>
              <p className="mt-1 font-display text-xl font-black text-amber-500">
                {trial.rule === "color" ? "اختَر حسب اللون" : "اختَر حسب الشكل"}
              </p>
            </div>

            <section className={"flex min-h-64 flex-col items-center justify-center gap-5 rounded-3xl bg-paper-raised p-6 shadow-card " + (
              feedback === "wrong" ? "ring-2 ring-coral-500" : feedback === "correct" ? "ring-2 ring-teal-500" : ""
            )}>
              <div
                aria-label={(trial.color === "teal" ? "أخضر" : "أحمر") + " " + (trial.shape === "circle" ? "دائرة" : "مربع")}
                className={
                  (trial.shape === "circle" ? "rounded-full " : "rounded-2xl ") +
                  (trial.color === "teal" ? "bg-teal-500 " : "bg-coral-500 ") +
                  "size-36 shadow-[0_0_45px_rgba(80,220,200,.18)]"
                }
              />
              <p className="text-xs text-ink-soft">الجولة {trialIndex + 1}</p>
            </section>

            <div className="grid grid-cols-2 gap-3">
              {options.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={!!feedback}
                  onClick={() => answer(option)}
                  className="rounded-2xl border border-teal-500/25 bg-teal-900/10 px-4 py-4 text-base font-black text-teal-900 transition hover:bg-teal-500/20 active:scale-95 disabled:opacity-60"
                >
                  {LABELS[option]}
                </button>
              ))}
            </div>
            <p className="text-center text-xs text-ink-soft">أخطاء: {mistakes}</p>
          </>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
