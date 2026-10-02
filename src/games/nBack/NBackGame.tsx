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

const exercise = getExercise("n-back")!;

const LETTERS = ["ا", "ب", "ت", "ج", "ح", "د", "ر", "س", "ط", "ف", "ك", "م"];
const TOTAL_TRIALS = 20;
const STEP_MS = 2200;

type Phase = "idle" | "playing" | "result";

function pickLetter(prev: string | null, matchNext: boolean): string {
  if (prev && matchNext) return prev;
  let l = LETTERS[Math.floor(Math.random() * LETTERS.length)];
  if (prev && l === prev) l = LETTERS[(LETTERS.indexOf(l) + 1) % LETTERS.length];
  return l;
}

export function NBackGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [current, setCurrent] = useState<string>("");
  const [trial, setTrial] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"hit" | "miss" | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);

  const prevRef = useRef<string | null>(null);
  const isMatchRef = useRef<boolean>(false);
  const respondedRef = useRef<boolean>(false);
  const scoreRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("n-back")), [getBest]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (feedback === "hit") {
      setPulseKey((k) => k + 1);
      play("correct");
    } else if (feedback === "miss") {
      play("wrong");
    }
  }, [feedback]);

  const finish = useCallback(
    (finalScore: number) => {
      const clamped = Math.max(0, finalScore);
      const newBest = submitScore("n-back", clamped, "higher");
      setIsNewBest(newBest);
      recordCompletion("n-back", clamped, { isNewBest: newBest });
      setScore(clamped);
      setPhase("result");
    },
    [submitScore],
  );

  const nextTrial = useCallback(
    (index: number) => {
      if (prevRef.current && isMatchRef.current && !respondedRef.current) {
        scoreRef.current = Math.max(0, scoreRef.current - 1);
        setScore(scoreRef.current);
      }
      if (index >= TOTAL_TRIALS) {
        finish(scoreRef.current);
        return;
      }
      const shouldMatch = index > 0 && Math.random() < 0.35;
      const letter = pickLetter(prevRef.current, shouldMatch);
      isMatchRef.current = shouldMatch;
      respondedRef.current = false;
      setCurrent(letter);
      setTrial(index + 1);
      setFeedback(null);
      timer.current = setTimeout(() => {
        prevRef.current = letter;
        nextTrial(index + 1);
      }, STEP_MS);
    },
    [finish],
  );

  const start = useCallback(() => {
    prevRef.current = null;
    isMatchRef.current = false;
    respondedRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setIsNewBest(false);
    setPhase("playing");
    if (timer.current) clearTimeout(timer.current);
    nextTrial(0);
  }, [nextTrial]);

  const press = useCallback(() => {
    if (phase !== "playing" || respondedRef.current) return;
    respondedRef.current = true;
    if (isMatchRef.current) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setFeedback("hit");
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 1);
      setScore(scoreRef.current);
      setFeedback("miss");
    }
  }, [phase]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "playing" && (
          <StatsBar level={`${trial}/${TOTAL_TRIALS}`} score={score} scoreLabel="نقاط" />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              هيظهر لك حرف كل حوالي ثانيتين. اضغط «مطابق» فقط لو الحرف الحالي هو نفس الحرف اللي قبله
              مباشرة. مجموع 20 محاولة.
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
          <div className="flex flex-col gap-6">
            <div
              className={`relative flex aspect-square w-full items-center justify-center rounded-3xl bg-paper-raised shadow-card transition-colors ${
                feedback === "hit"
                  ? "ring-4 ring-teal-500"
                  : feedback === "miss"
                    ? "ring-4 ring-coral-500"
                    : ""
              }`}
            >
              <SynapsePulse pulseKey={pulseKey} tone="teal" />
              <span className="font-display text-8xl font-black text-teal-900">{current}</span>
            </div>
            <Button variant="secondary" onClick={press}>
              مطابق للسابق
            </Button>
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
