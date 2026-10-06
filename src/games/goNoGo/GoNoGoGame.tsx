import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";

const exercise = getExercise("go-no-go")!;
const ROUND_SECONDS = 30;
const STIM_INTERVAL = 1100;

type Phase = "idle" | "playing" | "interrupted" | "result";
type Stim = { kind: "go" | "nogo"; id: number } | null;

export function GoNoGoGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const updatePhase = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const adjustScore = (delta: number) => {
    scoreRef.current = Math.max(0, scoreRef.current + delta);
    setScore(scoreRef.current);
  };
  const [stim, setStim] = useState<Stim>(null);
  const [flash, setFlash] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const stimRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentStim = useRef<Stim>(null);
  const answered = useRef(false);

  const finishedRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("go-no-go")), [getBest]);
  const stopStim = useCallback(() => {
    if (stimRef.current !== null) clearInterval(stimRef.current);
    stimRef.current = null;
  }, []);
  useEffect(() => () => stopStim(), [stopStim]);

  const interrupt = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    finishedRef.current = true;
    stopStim();
    currentStim.current = null;
    answered.current = false;
    setStim(null);
    setFlash(null);
    updatePhase("interrupted");
  }, [stopStim]);

  const finish = useCallback(() => {
    // Unseen prompts may never generate points, and hidden-time
    // expiration must not save a partially hidden attempt.
    if (finishedRef.current || phaseRef.current !== "playing") return;
    if (document.hidden) {
      interrupt();
      return;
    }
    finishedRef.current = true;
    stopStim();
    const finalScore = scoreRef.current;
    const newBest = submitScore("go-no-go", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("go-no-go", finalScore, { isNewBest: newBest });
    updatePhase("result");
  }, [stopStim, submitScore, interrupt]);

  const { timeLeft, startTimer, stopTimer } = useDeadlineTimer(ROUND_SECONDS, finish);

  useEffect(() => {
    const abortIfHidden = () => {
      if (document.hidden && phaseRef.current === "playing") {
        interrupt();
        stopTimer();
      }
    };
    document.addEventListener("visibilitychange", abortIfHidden);
    window.addEventListener("pagehide", abortIfHidden);
    return () => {
      document.removeEventListener("visibilitychange", abortIfHidden);
      window.removeEventListener("pagehide", abortIfHidden);
    };
  }, [interrupt, stopTimer]);

  const nextStim = useCallback(() => {
    if (phaseRef.current !== "playing" || document.hidden || finishedRef.current) return;
    const previous = currentStim.current;
    if (previous && !answered.current) {
      adjustScore(previous.kind === "nogo" ? 1 : -1);
    }
    answered.current = false;
    const kind: "go" | "nogo" = Math.random() < 0.7 ? "go" : "nogo";
    const upcoming = { kind, id: Date.now() + Math.random() };
    currentStim.current = upcoming;
    setStim(upcoming);
    setFlash(null);
  }, []);

  const start = useCallback(() => {
    if (document.hidden) return;
    stopTimer();
    stopStim();
    finishedRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setIsNewBest(false);
    setFlash(null);
    currentStim.current = null;
    answered.current = false;
    updatePhase("playing");
    nextStim();
    stimRef.current = setInterval(nextStim, STIM_INTERVAL);
    startTimer();
  }, [nextStim, startTimer, stopTimer, stopStim]);

  const handleTap = useCallback(() => {
    if (
      phaseRef.current !== "playing" || document.hidden ||
      finishedRef.current || !currentStim.current || answered.current
    ) return;
    answered.current = true;
    const correct = currentStim.current.kind === "go";
    adjustScore(correct ? 1 : -1);
    setFlash(correct ? "correct" : "wrong");
    play(correct ? "correct" : "wrong");
  }, []);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "playing" && (
          <StatsBar score={score} scoreLabel="نقاط" time={timeLeft} timeUrgent={timeLeft <= 5} />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              اضغط بسرعة لو ظهرت إشارة <span className="font-bold text-teal-800">✓ الخضراء</span> —
              ومتضغطش لو ظهرت إشارة <span className="font-bold text-coral-500">× الحمراء</span>.
              اللون والرمز بيقدموا نفس الإشارة، وعندك {ROUND_SECONDS} ثانية.
            </p>
            <Button
              onClick={() => {
                unlockAudio();
                play("start");
                start();
              }}
            >
              ابدأ التمرين
            </Button>
          </div>
        )}

        {phase === "interrupted" && (
          <section className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <h2 className="font-display text-xl font-bold text-teal-900">تم إيقاف الجولة</h2>
            <p className="text-sm leading-7 text-ink-soft">
              خرجت من التطبيق أثناء ظهور الإشارات؛ لن نحتسب نقاطًا لإشارات لم تشاهدها،
              ولن نسجل هذه المحاولة. تقدر تبدأ جولة جديدة كاملة.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ جولة جديدة</Button>
          </section>
        )}

        {phase === "playing" && stim && (
          <button
            type="button"
            onClick={handleTap}
            aria-label={stim.kind === "go" ? "إشارة خضراء، اضغط" : "إشارة حمراء، امتنع عن الضغط"}
            className={`relative flex aspect-square w-full items-center justify-center rounded-3xl bg-paper-raised shadow-card transition-colors ${
              flash === "wrong"
                ? "ring-4 ring-coral-500"
                : flash === "correct"
                  ? "ring-4 ring-teal-500"
                  : ""
            }`}
          >
            <span
              key={stim.id}
              aria-hidden="true"
              className={`flex size-40 items-center justify-center text-6xl font-black text-teal-950 transition-transform ${
                stim.kind === "go"
                  ? "rounded-full bg-teal-500"
                  : "rounded-[2.25rem] bg-coral-500"
              }`}
              style={{ boxShadow: `0 0 60px ${stim.kind === "go" ? "#50dcc8aa" : "#ff5a6eaa"}` }}
            >
              {stim.kind === "go" ? "✓" : "×"}
            </span>
          </button>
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
