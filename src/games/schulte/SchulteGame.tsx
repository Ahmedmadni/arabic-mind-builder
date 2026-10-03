import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";

const exercise = getExercise("schulte")!;
const SIZE = 5;
const TOTAL = SIZE * SIZE;

type Phase = "idle" | "playing" | "paused" | "result";

function shuffled(): number[] {
  const arr = Array.from({ length: TOTAL }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function SchulteGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [numbers, setNumbers] = useState<number[]>(() => shuffled());
  const [next, setNext] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const phaseRef = useRef<Phase>("idle");
  const nextRef = useRef(1);
  const finishedRef = useRef(false);
  const startAt = useRef<number>(0);
  const accumulatedMs = useRef(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("schulte")), [getBest]);
  useEffect(
    () => () => {
      if (tick.current) clearInterval(tick.current);
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
    },
    [],
  );

  const startClock = useCallback(() => {
    if (tick.current) clearInterval(tick.current);
    startAt.current = performance.now();
    tick.current = setInterval(() => {
      const totalMs = accumulatedMs.current + performance.now() - startAt.current;
      setElapsed(Math.floor(totalMs / 1000));
    }, 250);
  }, []);

  useEffect(() => {
    const pauseGame = () => {
      if (phaseRef.current !== "playing") return;
      phaseRef.current = "paused";
      accumulatedMs.current += performance.now() - startAt.current;
      if (tick.current !== null) clearInterval(tick.current);
      tick.current = null;
      setElapsed(Math.round(accumulatedMs.current / 100) / 10);
      setPhase("paused");
    };
    const onVisibilityChange = () => {
      if (document.hidden) pauseGame();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pauseGame);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", pauseGame);
    };
  }, []);

  const start = useCallback(() => {
    if (document.hidden) return;
    phaseRef.current = "playing";
    nextRef.current = 1;
    finishedRef.current = false;
    setNumbers(shuffled());
    setNext(1);
    setWrong(null);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    setIsNewBest(false);
    setElapsed(0);
    accumulatedMs.current = 0;
    setPhase("playing");
    startClock();
  }, [startClock]);

  const resume = useCallback(() => {
    if (document.hidden || phaseRef.current !== "paused") return;
    phaseRef.current = "playing";
    setPhase("playing");
    startClock();
  }, [startClock]);

  const handleTap = useCallback(
    (n: number) => {
      if (phaseRef.current !== "playing" || finishedRef.current || document.hidden) return;
      if (n !== nextRef.current) {
        setWrong(n);
        play("wrong");
        if (wrongTimer.current) clearTimeout(wrongTimer.current);
        wrongTimer.current = setTimeout(() => setWrong(null), 250);
        return;
      }
      nextRef.current += 1;
      play("tap");
      if (n === TOTAL) {
        // Switch synchronously before React commits so a double tap cannot
        // record the final result twice.
        finishedRef.current = true;
        phaseRef.current = "result";
        const totalMs = accumulatedMs.current + performance.now() - startAt.current;
        const totalSeconds = Math.round(totalMs / 100) / 10;
        if (tick.current !== null) clearInterval(tick.current);
        tick.current = null;
        const newBest = submitScore("schulte", totalSeconds, "lower");
        setIsNewBest(newBest);
        recordCompletion("schulte", totalSeconds, { isNewBest: newBest });
        setElapsed(totalSeconds);
        setPhase("result");
        return;
      }
      setNext(nextRef.current);
    },
    [submitScore],
  );

  const grid = useMemo(() => numbers, [numbers]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              اضغط الأرقام من 1 لـ {TOTAL} بالترتيب. حاول تثبّت عينك في وسط الجدول واستخدم رؤيتك
              المحيطية للبحث عن الرقم التالي.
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
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between rounded-2xl bg-teal-950/[0.04] px-4 py-3">
              <span className="text-sm font-semibold text-ink-soft">
                التالي: <span className="font-numeric text-teal-900">{next}</span>
              </span>
              <span className="font-numeric text-sm font-semibold text-teal-900" dir="ltr">
                {elapsed}s
              </span>
            </div>
            <div
              className="grid gap-1.5 rounded-3xl bg-paper-raised p-3 shadow-card"
              style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
            >
              {grid.map((n) => (
                <button
                  key={n}
                  onClick={() => handleTap(n)}
                  className={`aspect-square rounded-xl font-numeric text-xl font-bold transition-colors ${
                    wrong === n
                      ? "bg-coral-500 text-paper"
                      : n < next
                        ? "bg-teal-100 text-teal-500"
                        : "bg-paper text-teal-900 hover:bg-teal-50"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === "paused" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              أوقفنا الساعة أثناء اختفاء التطبيق حتى لا تُحسب عليك فترة التوقف.
            </p>
            <Button onClick={resume}>متابعة التمرين</Button>
          </div>
        )}

        {phase === "result" && (
          <ResultCard
            exercise={exercise}
            score={elapsed}
            best={best}
            isNewBest={isNewBest}
            onRetry={start}
          />
        )}
      </main>
    </div>
  );
}
