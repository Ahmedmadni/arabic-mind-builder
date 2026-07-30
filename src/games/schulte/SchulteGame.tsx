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

type Phase = "idle" | "playing" | "result";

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

  const startAt = useRef<number>(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("schulte")), [getBest]);
  useEffect(
    () => () => {
      if (tick.current) clearInterval(tick.current);
    },
    [],
  );

  const start = useCallback(() => {
    setNumbers(shuffled());
    setNext(1);
    setWrong(null);
    setIsNewBest(false);
    setElapsed(0);
    startAt.current = performance.now();
    setPhase("playing");
    if (tick.current) clearInterval(tick.current);
    tick.current = setInterval(() => {
      setElapsed(Math.floor((performance.now() - startAt.current) / 1000));
    }, 250);
  }, []);

  const handleTap = useCallback(
    (n: number) => {
      if (phase !== "playing") return;
      if (n !== next) {
        setWrong(n);
        play("wrong");
        setTimeout(() => setWrong(null), 250);
        return;
      }
      play("tap");
      if (n === TOTAL) {
        const totalSeconds = Math.round((performance.now() - startAt.current) / 100) / 10;
        if (tick.current) clearInterval(tick.current);
        const newBest = submitScore("schulte", totalSeconds, "lower");
        setIsNewBest(newBest);
        recordCompletion("schulte", totalSeconds, { isNewBest: newBest });
        setElapsed(totalSeconds);
        setPhase("result");
        return;
      }
      setNext(n + 1);
    },
    [phase, next, submitScore],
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
            <Button onClick={() => { unlockAudio(); play("start"); start(); }}>ابدأ التمرين</Button>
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
