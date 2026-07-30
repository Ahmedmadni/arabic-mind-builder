import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";

const exercise = getExercise("reaction-time")!;
const TOTAL_ROUNDS = 5;
const EARLY_PENALTY = 500;

type Phase = "idle" | "waiting" | "go" | "tooSoon" | "result";

export function ReactionTimeGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [lastTime, setLastTime] = useState<number | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const startAt = useRef<number>(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("reaction-time")), [getBest]);
  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  useEffect(() => {
    if (phase === "go") play("start");
    else if (phase === "tooSoon") play("wrong");
  }, [phase]);

  const scheduleGo = useCallback(() => {
    setPhase("waiting");
    const delay = 900 + Math.random() * 2200;
    timeout.current = setTimeout(() => {
      startAt.current = performance.now();
      setPhase("go");
    }, delay);
  }, []);

  const start = useCallback(() => {
    setTimes([]);
    setLastTime(null);
    setRound(0);
    setIsNewBest(false);
    scheduleGo();
  }, [scheduleGo]);

  const finish = useCallback(
    (finalTimes: number[]) => {
      const avg = Math.round(finalTimes.reduce((a, b) => a + b, 0) / finalTimes.length);
      const newBest = submitScore("reaction-time", avg, "lower");
      setIsNewBest(newBest);
      recordCompletion("reaction-time", avg, { isNewBest: newBest });
      setLastTime(avg);
      setPhase("result");
    },
    [submitScore],
  );

  const handleClick = useCallback(() => {
    if (phase === "waiting") {
      if (timeout.current) clearTimeout(timeout.current);
      setPhase("tooSoon");
      return;
    }
    if (phase === "go") {
      const elapsed = Math.round(performance.now() - startAt.current);
      play("correct");
      const next = [...times, elapsed];
      setTimes(next);
      setLastTime(elapsed);
      if (round + 1 >= TOTAL_ROUNDS) {
        finish(next);
      } else {
        setRound(round + 1);
        scheduleGo();
      }
    }
    if (phase === "tooSoon") {
      const penalized = [...times, EARLY_PENALTY + 300];
      setTimes(penalized);
      if (round + 1 >= TOTAL_ROUNDS) {
        finish(penalized);
      } else {
        setRound(round + 1);
        scheduleGo();
      }
    }
  }, [phase, times, round, scheduleGo, finish]);

  const bg =
    phase === "go"
      ? "bg-teal-500"
      : phase === "waiting"
        ? "bg-coral-500"
        : phase === "tooSoon"
          ? "bg-amber-500"
          : "bg-teal-900";

  const label =
    phase === "idle"
      ? "ابدأ"
      : phase === "waiting"
        ? "استنى..."
        : phase === "go"
          ? "اضغط الآن!"
          : phase === "tooSoon"
            ? "بدري! اضغط للمتابعة"
            : "";

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              5 جولات — اضغط على الدائرة بأسرع ما تقدر لحظة ما لونها يتحوّل للأخضر. لو ضغطت قبل ما
              يتحوّل، هتاخد جزاء.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </div>
        )}

        {(phase === "waiting" || phase === "go" || phase === "tooSoon") && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm font-semibold text-ink-soft">
              الجولة {round + 1} من {TOTAL_ROUNDS}
            </p>
            <button
              onClick={handleClick}
              className={`flex aspect-square w-full max-w-xs items-center justify-center rounded-full text-2xl font-bold text-paper shadow-card-hover transition-colors ${bg}`}
            >
              {label}
            </button>
            {lastTime !== null && phase !== "tooSoon" && (
              <p className="font-numeric text-sm text-ink-soft" dir="ltr">
                آخر زمن: {lastTime} ms
              </p>
            )}
          </div>
        )}

        {phase === "result" && lastTime !== null && (
          <ResultCard
            exercise={exercise}
            score={lastTime}
            best={best}
            isNewBest={isNewBest}
            onRetry={start}
          />
        )}
      </main>
    </div>
  );
}
