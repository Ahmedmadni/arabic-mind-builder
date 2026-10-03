import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { SynapsePulse } from "../../components/SynapsePulse";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";

const exercise = getExercise("odd-one-out")!;
const ROUND_SECONDS = 45;
const GRID = 9;

type Phase = "idle" | "playing" | "result";

const SYMBOLS = ["◆", "●", "▲", "■", "★", "◉", "♦", "♥"];

interface Puzzle {
  cells: string[];
  oddIndex: number;
}

function makePuzzle(): Puzzle {
  const mainIndex = Math.floor(Math.random() * SYMBOLS.length);
  let otherIndex = Math.floor(Math.random() * (SYMBOLS.length - 1));
  if (otherIndex >= mainIndex) otherIndex += 1;
  const main = SYMBOLS[mainIndex];
  const other = SYMBOLS[otherIndex];
  const oddIndex = Math.floor(Math.random() * GRID);
  const cells = Array.from({ length: GRID }, (_, i) => (i === oddIndex ? other : main));
  return { cells, oddIndex };
}

export function OddOneOutGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle());
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);

  // Refs are updated synchronously: React may batch touch events before rendering.
  const phaseRef = useRef<Phase>("idle");
  const scoreRef = useRef(0);
  const deadlineRef = useRef(0);
  const responseLockedRef = useRef(false);
  const generationRef = useRef(0);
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

  useEffect(() => setBest(getBest("odd-one-out")), [getBest]);
  const finish = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      phaseRef.current = "result";
      responseLockedRef.current = true;
      generationRef.current += 1;
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
      feedbackTimer.current = null;
      const newBest = submitScore("odd-one-out", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("odd-one-out", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const { timeLeft, startTimer } = useDeadlineTimer(ROUND_SECONDS, () => finish(scoreRef.current));

  const start = useCallback(() => {
    if (document.hidden) return;
    generationRef.current += 1;
    finishedRef.current = false;
    phaseRef.current = "playing";
    responseLockedRef.current = false;
    scoreRef.current = 0;
    deadlineRef.current = Date.now() + ROUND_SECONDS * 1000;
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = null;
    setScore(0);
    setIsNewBest(false);
    setFeedback(null);
    setPuzzle(makePuzzle());
    setPhase("playing");
    startTimer();
  }, [startTimer]);

  const handleTap = useCallback(
    (i: number) => {
      if (phaseRef.current !== "playing" || finishedRef.current || document.hidden) return;
      // A throttled timer must never allow post-deadline points.
      if (Date.now() >= deadlineRef.current) {
        finish(scoreRef.current);
        return;
      }
      if (responseLockedRef.current) return;
      responseLockedRef.current = true;
      const correct = i === puzzle.oddIndex;
      scoreRef.current = Math.max(0, scoreRef.current + (correct ? 1 : -1));
      setScore(scoreRef.current);
      setFeedback(correct ? "correct" : "wrong");
      if (correct) setPulseKey((k) => k + 1);
      play(correct ? "correct" : "wrong");
      const generation = generationRef.current;
      feedbackTimer.current = setTimeout(() => {
        if (finishedRef.current || generation !== generationRef.current) return;
        setPuzzle(makePuzzle());
        setFeedback(null);
        responseLockedRef.current = false;
        feedbackTimer.current = null;
      }, 250);
    },
    [finish, puzzle.oddIndex],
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
              في كل شبكة رمز مختلف عن الباقي — اضغط عليه بأسرع وقت. عندك {ROUND_SECONDS} ثانية.
              الإجابة الخطأ بتنقّص نقطة.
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
          <div
            className={`relative grid grid-cols-3 gap-2 rounded-3xl bg-paper-raised p-3 shadow-card transition-colors ${
              feedback === "wrong" ? "ring-2 ring-coral-500" : ""
            }`}
          >
            <SynapsePulse pulseKey={pulseKey} tone="teal" />
            {puzzle.cells.map((sym, i) => (
              <button
                key={i}
                onClick={() => handleTap(i)}
                disabled={feedback !== null}
                aria-label={`الرمز ${i + 1}`}
                className="flex aspect-square items-center justify-center rounded-2xl bg-teal-50 text-4xl text-teal-900 transition-colors hover:bg-teal-100"
              >
                {sym}
              </button>
            ))}
          </div>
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
