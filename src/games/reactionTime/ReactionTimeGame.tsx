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
const BREAK_MS = 400;
const EARLY_CONFIRM_MS = 250;

type Phase = "idle" | "waiting" | "go" | "tooSoon" | "between" | "paused" | "result";

export function ReactionTimeGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const updatePhase = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const [round, setRound] = useState(0);
  const roundRef = useRef(0);
  const [times, setTimes] = useState<number[]>([]);
  const timesRef = useRef<number[]>([]);
  const [lastTime, setLastTime] = useState<number | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const startAt = useRef<number>(0);
  const tooSoonAt = useRef<number>(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);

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

  useEffect(() => {
    const pauseRound = () => {
      if (!["waiting", "go", "between", "tooSoon"].includes(phaseRef.current)) return;
      if (timeout.current !== null) clearTimeout(timeout.current);
      timeout.current = null;
      updatePhase("paused");
    };
    const onVisibility = () => { if (document.hidden) pauseRound(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pauseRound);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pauseRound);
    };
  }, []);

  const clearRoundTimeout = useCallback(() => {
    if (timeout.current !== null) clearTimeout(timeout.current);
    timeout.current = null;
  }, []);

  const scheduleGo = useCallback(() => {
    clearRoundTimeout();
    if (document.hidden || finishedRef.current) {
      updatePhase("paused");
      return;
    }
    updatePhase("waiting");
    const delay = 900 + Math.random() * 2200;
    timeout.current = setTimeout(() => {
      timeout.current = null;
      if (phaseRef.current !== "waiting" || finishedRef.current) return;
      if (document.hidden) {
        updatePhase("paused");
        return;
      }
      startAt.current = performance.now();
      updatePhase("go");
    }, delay);
  }, [clearRoundTimeout]);

  const start = useCallback(() => {
    clearRoundTimeout();
    finishedRef.current = false;
    roundRef.current = 0;
    timesRef.current = [];
    setTimes([]);
    setLastTime(null);
    setRound(0);
    setIsNewBest(false);
    scheduleGo();
  }, [clearRoundTimeout, scheduleGo]);

  const finish = useCallback((finalTimes: number[]) => {
    if (finishedRef.current || finalTimes.length !== TOTAL_ROUNDS) return;
    finishedRef.current = true;
    clearRoundTimeout();
    const avg = Math.round(finalTimes.reduce((a, b) => a + b, 0) / finalTimes.length);
    const newBest = submitScore("reaction-time", avg, "lower");
    setIsNewBest(newBest);
    recordCompletion("reaction-time", avg, { isNewBest: newBest });
    setLastTime(avg);
    updatePhase("result");
  }, [clearRoundTimeout, submitScore]);

  const saveTrial = useCallback((value: number) => {
    const next = [...timesRef.current, value];
    timesRef.current = next;
    setTimes(next);
    setLastTime(value);
    const nextRound = roundRef.current + 1;
    if (nextRound >= TOTAL_ROUNDS) {
      finish(next);
      return;
    }
    roundRef.current = nextRound;
    setRound(nextRound);
    // A dedicated non-interactive transition prevents the same physical
    // double tap from counting as two rounds.
    updatePhase("between");
    clearRoundTimeout();
    timeout.current = setTimeout(() => {
      timeout.current = null;
      if (phaseRef.current === "between") scheduleGo();
    }, BREAK_MS);
  }, [clearRoundTimeout, finish, scheduleGo]);

  const handleClick = useCallback(() => {
    if (document.hidden || finishedRef.current) return;
    const active = phaseRef.current;
    if (active === "waiting") {
      clearRoundTimeout();
      tooSoonAt.current = performance.now();
      updatePhase("tooSoon");
      return;
    }
    if (active === "go") {
      const elapsed = Math.max(0, Math.round(performance.now() - startAt.current));
      play("correct");
      saveTrial(elapsed);
      return;
    }
    if (active === "tooSoon") {
      // Don't interpret a double-click as an immediate confirmation.
      if (performance.now() - tooSoonAt.current < EARLY_CONFIRM_MS) return;
      saveTrial(EARLY_PENALTY + 300);
      return;
    }
    if (active === "paused") scheduleGo();
  }, [clearRoundTimeout, saveTrial, scheduleGo]);

  const bg =
    phase === "go"
      ? "bg-teal-500"
      : phase === "waiting"
        ? "bg-coral-500"
        : phase === "tooSoon"
          ? "bg-amber-500"
          : phase === "between"
            ? "bg-teal-800"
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
            : phase === "between"
              ? "استعد للجولة التالية..."
              : phase === "paused"
                ? "تابع الجولة"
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
            <Button
              onClick={() => {
                unlockAudio();
                start();
              }}
            >
              ابدأ التمرين
            </Button>
          </div>
        )}

        {(phase === "waiting" || phase === "go" || phase === "tooSoon" || phase === "between" || phase === "paused") && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm font-semibold text-ink-soft">
              الجولة {round + 1} من {TOTAL_ROUNDS}
            </p>
            <button
              onClick={handleClick}
              type="button"
              disabled={phase === "between"}
              className={`flex aspect-square w-full max-w-xs items-center justify-center rounded-full text-2xl font-bold text-paper shadow-card-hover transition-colors ${bg}`}
            >
              {label}
            </button>
            {phase === "paused" && (
              <p className="text-center text-sm text-ink-soft">
                أوقفنا الجولة لأن التطبيق اختفى، حتى تفضل نتيجة زمن الاستجابة عادلة.
              </p>
            )}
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
