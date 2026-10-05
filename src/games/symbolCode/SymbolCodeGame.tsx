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
import { choicesForAnswer, createSymbolMap, symbolCountForDifficulty } from "./logic";

const exercise = getExercise("symbol-code")!;
const ROUND_SECONDS = 45;
type Phase = "idle" | "playing" | "interrupted" | "result";

export function SymbolCodeGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const mappingRef = useRef<Record<string, number>>({});
  const [symbol, setSymbol] = useState("");
  const [choices, setChoices] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [attempts, setAttempts] = useState(0);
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

  const nextPrompt = useCallback(() => {
    if (phaseRef.current !== "playing" || document.hidden || finishedRef.current) return;
    const keys = Object.keys(mappingRef.current);
    const next = keys[Math.floor(Math.random() * keys.length)];
    const answer = mappingRef.current[next];
    setSymbol(next);
    setChoices(choicesForAnswer(answer));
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
    const newBest = submitScore("symbol-code", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("symbol-code", finalScore, { isNewBest: newBest });
    setStatus("result");
  }, [clearFeedbackTimer, interrupt, submitScore]);

  const { timeLeft, startTimer, stopTimer } = useDeadlineTimer(ROUND_SECONDS, finish);

  useEffect(() => {
    setBest(getBest("symbol-code"));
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
    setScore(0);
    setAttempts(0);
    setIsNewBest(false);
    const count = symbolCountForDifficulty(useDifficulty.getState().difficulty);
    const nextMap = createSymbolMap(count);
    mappingRef.current = nextMap;
    setMapping(nextMap);
    setStatus("playing");
    const keys = Object.keys(nextMap);
    const first = keys[Math.floor(Math.random() * keys.length)];
    setSymbol(first);
    setChoices(choicesForAnswer(nextMap[first]));
    setFeedback(null);
    startTimer();
    play("start");
  }, [clearFeedbackTimer, startTimer, stopTimer]);

  const answer = (value: number) => {
    if (phaseRef.current !== "playing" || finishedRef.current || feedback || document.hidden) return;
    const correct = mappingRef.current[symbol] === value;
    if (correct) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }
    setAttempts((n) => n + 1);
    setFeedback(correct ? "correct" : "wrong");
    play(correct ? "correct" : "wrong");
    clearFeedbackTimer();
    feedbackTimer.current = setTimeout(nextPrompt, 260);
  };

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-500">
              سرعة معالجة + ربط بصري
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">شفرة الرموز</h1>
            <p className="text-sm leading-7 text-ink-soft">
              استخدم جدول الشفرة لاختيار الرقم المرتبط بكل رمز. حاول تجمع أكبر عدد من الإجابات الصحيحة خلال {ROUND_SECONDS} ثانية.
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
            <div className="grid grid-cols-3 gap-2 rounded-3xl bg-paper-raised p-4 shadow-card">
              {Object.entries(mapping).map(([key, value]) => (
                <div key={key} className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-2xl text-teal-900">{key}</span>
                  <span className="font-numeric text-sm font-black text-amber-500">{value}</span>
                </div>
              ))}
            </div>

            <section className={"flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl bg-paper-raised p-6 shadow-card " + (
              feedback === "wrong" ? "ring-2 ring-coral-500" : feedback === "correct" ? "ring-2 ring-teal-500" : ""
            )}>
              <span className="text-xs font-semibold text-ink-soft">ما الرقم المقابل لهذا الرمز؟</span>
              <span className="text-7xl text-teal-900" aria-label={"الرمز " + symbol}>{symbol}</span>
            </section>

            <div className="grid grid-cols-4 gap-3">
              {choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  disabled={!!feedback}
                  onClick={() => answer(choice)}
                  className="font-numeric rounded-2xl border border-teal-500/25 bg-teal-900/10 px-4 py-4 text-xl font-black text-teal-900 transition hover:bg-teal-500/20 active:scale-95 disabled:opacity-60"
                >
                  {choice}
                </button>
              ))}
            </div>
            <p className="text-center text-xs text-ink-soft">محاولات: {attempts}</p>
          </>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
