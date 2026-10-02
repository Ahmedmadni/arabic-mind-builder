import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";
import { makeAnagramPuzzle } from "./puzzle";

const exercise = getExercise("anagram")!;
const ROUND_SECONDS = 60;

type Phase = "idle" | "playing" | "result";

export function AnagramGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [puzzle, setPuzzle] = useState(() => makeAnagramPuzzle());
  const [flash, setFlash] = useState<{ idx: number; correct: boolean } | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const finishedRef = useRef(false);
  const answerLocked = useRef(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    [],
  );

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("anagram")), [getBest]);

  const finish = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      answerLocked.current = true;
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
      const newBest = submitScore("anagram", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("anagram", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const { timeLeft, startTimer } = useDeadlineTimer(ROUND_SECONDS, () => finish(score));

  const start = useCallback(() => {
    finishedRef.current = false;
    answerLocked.current = false;
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setScore(0);
    setIsNewBest(false);
    setFlash(null);
    setPuzzle((previous) => makeAnagramPuzzle(previous.target));
    setPhase("playing");
    startTimer();
  }, [startTimer]);

  const pick = useCallback(
    (option: string, idx: number) => {
      if (phase !== "playing" || flash || answerLocked.current || finishedRef.current) return;
      answerLocked.current = true;
      const correct = option === puzzle.target;
      if (correct) {
        setScore((s) => s + 1);
        play("correct");
      } else {
        setScore((s) => Math.max(0, s - 1));
        play("wrong");
      }
      setFlash({ idx, correct });
      feedbackTimer.current = setTimeout(() => {
        setFlash(null);
        setPuzzle((previous) => makeAnagramPuzzle(previous.target));
        answerLocked.current = false;
      }, 350);
    },
    [phase, flash, puzzle],
  );

  const scrambledDisplay = useMemo(() => puzzle.scrambled.join(" · "), [puzzle.scrambled]);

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
              الحروف مبعثرة — رتّبها ذهنيًا واختار الكلمة الصحيحة من بين ثلاث كلمات. عندك{" "}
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

        {phase === "playing" && (
          <>
            <div className="flex flex-col items-center gap-3 rounded-3xl bg-paper-raised p-8 text-center shadow-card">
              <p className="text-xs font-semibold text-ink-soft">الحروف المبعثرة</p>
              <p className="font-display text-4xl font-extrabold tracking-widest text-teal-900">
                {scrambledDisplay}
              </p>
            </div>
            <div className="grid gap-3">
              {puzzle.options.map((opt, i) => {
                const isFlash = flash?.idx === i;
                return (
                  <button
                    key={opt + i}
                    onClick={() => pick(opt, i)}
                    className={`rounded-2xl bg-paper-raised px-5 py-4 font-display text-xl font-bold text-teal-900 shadow-card transition-transform hover:scale-[1.01] active:scale-[0.99] ${
                      isFlash
                        ? flash!.correct
                          ? "ring-4 ring-teal-500"
                          : "ring-4 ring-coral-500"
                        : ""
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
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
