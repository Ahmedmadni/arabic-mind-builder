import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";

const exercise = getExercise("go-no-go")!;
const ROUND_SECONDS = 30;
const STIM_INTERVAL = 1100;

type Phase = "idle" | "playing" | "result";
type Stim = { kind: "go" | "nogo"; id: number } | null;

export function GoNoGoGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [stim, setStim] = useState<Stim>(null);
  const [flash, setFlash] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stimRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentStim = useRef<Stim>(null);
  const answered = useRef(false);

  const finishedRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("go-no-go")), [getBest]);
  useEffect(
    () => () => {
      if (clockRef.current) clearInterval(clockRef.current);
      if (stimRef.current) clearInterval(stimRef.current);
    },
    [],
  );

  const finish = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (clockRef.current) clearInterval(clockRef.current);
      if (stimRef.current) clearInterval(stimRef.current);
      const newBest = submitScore("go-no-go", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("go-no-go", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const nextStim = useCallback(() => {
    // Judge previous stim before showing next
    const prev = currentStim.current;
    if (prev && !answered.current) {
      if (prev.kind === "nogo") {
        setScore((s) => s + 1); // correct rejection
      } else {
        setScore((s) => Math.max(0, s - 1)); // miss
      }
    }
    answered.current = false;
    const kind: "go" | "nogo" = Math.random() < 0.7 ? "go" : "nogo";
    const s = { kind, id: Date.now() + Math.random() };
    currentStim.current = s;
    setStim(s);
    setFlash(null);
  }, []);

  const start = useCallback(() => {
    finishedRef.current = false;
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setIsNewBest(false);
    setFlash(null);
    currentStim.current = null;
    answered.current = false;
    setPhase("playing");

    nextStim();
    if (stimRef.current) clearInterval(stimRef.current);
    stimRef.current = setInterval(nextStim, STIM_INTERVAL);

    if (clockRef.current) clearInterval(clockRef.current);
    clockRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (clockRef.current) clearInterval(clockRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [nextStim]);

  useEffect(() => {
    if (phase === "playing" && timeLeft === 0) {
      finish(score);
    }
  }, [timeLeft, phase, finish, score]);

  const handleTap = useCallback(() => {
    if (phase !== "playing" || !stim || answered.current) return;
    answered.current = true;
    if (stim.kind === "go") {
      setScore((s) => s + 1);
      setFlash("correct");
      play("correct");
    } else {
      setScore((s) => Math.max(0, s - 1));
      setFlash("wrong");
      play("wrong");
    }
  }, [phase, stim]);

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
              اضغط بسرعة لو ظهرت دائرة <span className="font-bold text-teal-800">خضراء</span> —
              ومتضغطش لو ظهرت دائرة <span className="font-bold text-coral-500">حمراء</span>. عندك{" "}
              {ROUND_SECONDS} ثانية.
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

        {phase === "playing" && stim && (
          <button
            onClick={handleTap}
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
              className={`size-40 rounded-full transition-transform ${
                stim.kind === "go" ? "bg-teal-500" : "bg-coral-500"
              }`}
              style={{ boxShadow: `0 0 60px ${stim.kind === "go" ? "#50dcc8aa" : "#ff5a6eaa"}` }}
            />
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
