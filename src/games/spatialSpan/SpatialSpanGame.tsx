import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { StatsBar } from "../../components/StatsBar";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { recordCompletion } from "../../lib/recordCompletion";
import { useBestScores } from "../../store/useBestScores";
import { useDifficulty } from "../../store/useDifficulty";
import { appendSpatialStep, INITIAL_SPAN, MAX_SPAN, spatialDisplayMs, spatialSequence } from "./logic";

const exercise = getExercise("spatial-span")!;
type Phase = "idle" | "showing" | "input" | "transition" | "paused" | "result";
const GAP_MS = 240;
const PAD_POSITIONS = [
  [17, 16], [52, 13], [85, 24],
  [32, 39], [72, 48], [13, 69],
  [48, 79], [87, 77], [36, 61],
] as const;

export function SpatialSpanGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [completed, setCompleted] = useState(0);
  const [answerCount, setAnswerCount] = useState(0);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sequenceRef = useRef<number[]>([]);
  const inputIndexRef = useRef(0);
  const completedRef = useRef(0);
  // A pending next path must survive pagehide during the transition delay.
  const pendingSequenceRef = useRef<number[] | null>(null);
  const finishedRef = useRef(false);
  const generation = useRef(0);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const setStatus = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const clearTimers = useCallback(() => {
    generation.current++;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => {
    setBest(getBest("spatial-span"));
  }, [getBest]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const show = useCallback((nextSequence: number[]) => {
    if (document.hidden || finishedRef.current) return;
    clearTimers();
    pendingSequenceRef.current = null;
    const run = generation.current;
    const onMs = spatialDisplayMs(useDifficulty.getState().difficulty);
    inputIndexRef.current = 0;
    setAnswerCount(0);
    sequenceRef.current = nextSequence;
    setSequence(nextSequence);
    setActive(null);
    setStatus("showing");
    nextSequence.forEach((pad, index) => {
      timers.current.push(setTimeout(() => {
        if (generation.current === run) setActive(pad);
      }, 250 + index * (onMs + GAP_MS)));
      timers.current.push(setTimeout(() => {
        if (generation.current === run) setActive(null);
      }, 250 + index * (onMs + GAP_MS) + onMs));
    });
    timers.current.push(setTimeout(() => {
      if (generation.current === run) setStatus("input");
    }, 250 + nextSequence.length * (onMs + GAP_MS)));
  }, [clearTimers]);

  useEffect(() => {
    const pause = () => {
      if (!["showing", "input", "transition"].includes(phaseRef.current)) return;
      clearTimers();
      setActive(null);
      phaseRef.current = "paused";
      setPhase("paused");
    };
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", pause);
    };
  }, [clearTimers]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused" || document.hidden || finishedRef.current) return;
    show(pendingSequenceRef.current ?? sequenceRef.current);
  }, [show]);

  const start = useCallback(() => {
    if (document.hidden) return;
    clearTimers();
    finishedRef.current = false;
    pendingSequenceRef.current = null;
    completedRef.current = 0;
    setIsNewBest(false);
    setCompleted(0);
    show(spatialSequence(INITIAL_SPAN));
    play("start");
  }, [clearTimers, show]);

  const finish = useCallback((score: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const newBest = submitScore("spatial-span", score, "higher");
    setIsNewBest(newBest);
    recordCompletion("spatial-span", score, { isNewBest: newBest });
    setStatus("result");
  }, [clearTimers, submitScore]);

  const tap = (index: number) => {
    if (phaseRef.current !== "input" || finishedRef.current || document.hidden) return;
    const currentSequence = sequenceRef.current;
    const cursor = inputIndexRef.current;
    if (currentSequence[cursor] !== index) {
      play("wrong");
      finish(completedRef.current);
      return;
    }
    inputIndexRef.current = cursor + 1;
    setAnswerCount(cursor + 1);
    play("tap");
    if (cursor + 1 !== currentSequence.length) return;

    const span = currentSequence.length;
    completedRef.current = span;
    setCompleted(span);
    play("correct");
    if (span >= MAX_SPAN) {
      finish(span);
      return;
    }
    const nextSequence = appendSpatialStep(currentSequence);
    pendingSequenceRef.current = nextSequence;
    setStatus("transition");
    clearTimers();
    const run = generation.current;
    timers.current.push(setTimeout(() => {
      if (generation.current === run && phaseRef.current === "transition") show(nextSequence);
    }, 650));
  };

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-lg flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-900">ذاكرة بصرية مكانية</span>
            <h1 className="font-display text-2xl font-black text-teal-900">احفظ مسار الضوء</h1>
            <p className="text-sm leading-7 text-ink-soft">شوف المربعات التسعة. بعضها هيضيء بالتتابع. بعد ما يخلص العرض، اضغط نفس المواقع بنفس الترتيب. كل جولة صحيحة بتضيف خطوة للمسار.</p>
            <p className="text-xs text-ink-soft">يمكن تغيير سرعة العرض من إعداد الصعوبة في مكتبة التمارين.</p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {phase !== "idle" && phase !== "result" && (
          <>
            <StatsBar level={sequence.length} score={completed} scoreLabel="أطول تسلسل" />
            <div role="status" aria-live="polite" className="rounded-2xl border border-teal-500/20 bg-teal-900/10 px-4 py-3 text-center text-sm font-semibold text-teal-900">
              {phase === "showing" ? "راقب مواقع الضوء…" : phase === "input" ? `دورك: ${answerCount} من ${sequence.length}` : phase === "paused" ? "توقّف العرض أثناء إخفاء التطبيق" : "أحسنت! الجولة التالية…"}
            </div>
            {phase === "paused" ? (
              <section className="flex flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center">
                <p className="text-sm text-ink-soft">هنعيد عرض نفس التسلسل من البداية بدون احتساب خطأ.</p>
                <Button onClick={resume}>متابعة الجولة</Button>
              </section>
            ) : (
              <div className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-[2rem] border border-teal-500/25 bg-gradient-to-br from-teal-950 via-teal-900 to-teal-950 shadow-card" aria-label="لوحة مواقع الذاكرة">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30" style={{ background: "radial-gradient(circle at 40% 30%, rgba(107,240,214,.35), transparent 65%)" }} />
                {PAD_POSITIONS.map(([x, y], idx) => {
                  const lit = active === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`الموقع ${idx + 1}`}
                      disabled={phase !== "input"}
                      onClick={() => tap(idx)}
                      className={`absolute flex h-[17%] min-h-11 w-[17%] min-w-11 items-center justify-center rounded-2xl border-2 transition-[background,box-shadow,transform] duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500 ${lit ? "scale-110 border-amber-300 bg-amber-400 shadow-[0_0_32px_rgba(245,182,74,.8)]" : "border-teal-500/50 bg-teal-300/15 shadow-[inset_0_0_20px_rgba(107,240,214,.07)]"} ${phase === "input" ? "cursor-pointer hover:bg-teal-500/50 active:scale-95" : "cursor-default"}`}
                      style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
                    >
                      <span aria-hidden="true" className={`size-2 rounded-full ${lit ? "bg-teal-950" : "bg-teal-300/60"}`} />
                    </button>
                  );
                })}
                <span className="sr-only" aria-live="assertive">{active !== null ? `أضاء الموقع رقم ${active + 1}` : ""}</span>
              </div>
            )}
          </>
        )}
        {phase === "result" && (
          <ResultCard exercise={exercise} score={completed} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
