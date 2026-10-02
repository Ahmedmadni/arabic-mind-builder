import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";

const exercise = getExercise("mental-rotation")!;
const ROUND_SECONDS = 60;

type Phase = "idle" | "playing" | "result";

// Asymmetric shape drawn once; second is same shape rotated OR mirrored.
function Shape({ rotate, mirror, size = 120 }: { rotate: number; mirror: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-50 -50 100 100"
      style={{ transform: `rotate(${rotate}deg) scaleX(${mirror ? -1 : 1})` }}
    >
      <path
        d="M -30 -20 L 10 -30 L 30 -5 L 15 10 L 25 30 L -10 25 L -30 5 Z"
        fill="#50dcc8"
        stroke="#0e5b52"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="-15" r="4" fill="#0e5b52" />
    </svg>
  );
}

interface Puzzle {
  leftRot: number;
  rightRot: number;
  mirrored: boolean;
}

function makePuzzle(): Puzzle {
  const mirrored = Math.random() < 0.5;
  const leftRot = Math.floor(Math.random() * 4) * 45;
  const rightRot = leftRot + (Math.floor(Math.random() * 6) + 1) * 60;
  return { leftRot, rightRot: rightRot % 360, mirrored };
}

export function MentalRotationGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle());
  const [flash, setFlash] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const finishedRef = useRef(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    [],
  );

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("mental-rotation")), [getBest]);

  const finish = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
      const newBest = submitScore("mental-rotation", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("mental-rotation", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const start = useCallback(() => {
    finishedRef.current = false;
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setIsNewBest(false);
    setFlash(null);
    setPuzzle(makePuzzle());
    setPhase("playing");
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    if (timeLeft === 0) {
      finish(score);
      return;
    }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timeLeft, finish, score]);

  const answer = useCallback(
    (same: boolean) => {
      if (phase !== "playing" || flash) return;
      const correct = same !== puzzle.mirrored;
      if (correct) {
        setScore((s) => s + 1);
        setFlash("correct");
        play("correct");
      } else {
        setScore((s) => Math.max(0, s - 1));
        setFlash("wrong");
        play("wrong");
      }
      feedbackTimer.current = setTimeout(() => {
        setFlash(null);
        setPuzzle(makePuzzle());
      }, 300);
    },
    [phase, flash, puzzle],
  );

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "playing" && (
          <StatsBar score={score} scoreLabel="نقاط" time={timeLeft} timeUrgent={timeLeft <= 10} />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              شكلين — تخيّل تدوير الشكل التاني. هل هم نفس الشكل بس مدوَّر؟ ولا واحد منهم انعكاس
              (صورة مرآة) للتاني؟ عندك {ROUND_SECONDS} ثانية.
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

        {phase === "playing" && (
          <>
            <div
              className={`grid grid-cols-2 gap-3 rounded-3xl bg-paper-raised p-5 shadow-card transition-colors ${
                flash === "wrong"
                  ? "ring-2 ring-coral-500"
                  : flash === "correct"
                    ? "ring-2 ring-teal-500"
                    : ""
              }`}
            >
              <div className="flex aspect-square items-center justify-center rounded-2xl bg-teal-50">
                <Shape rotate={puzzle.leftRot} mirror={false} />
              </div>
              <div className="flex aspect-square items-center justify-center rounded-2xl bg-teal-50">
                <Shape rotate={puzzle.rightRot} mirror={puzzle.mirrored} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={() => answer(true)} variant="primary">
                نفس الشكل
              </Button>
              <Button onClick={() => answer(false)} variant="ghost">
                انعكاس
              </Button>
            </div>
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
