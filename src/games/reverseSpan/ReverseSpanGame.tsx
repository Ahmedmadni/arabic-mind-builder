import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { Keypad } from "../../components/Keypad";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { recordCompletion } from "../../lib/recordCompletion";
import { useBestScores } from "../../store/useBestScores";
import { useDifficulty } from "../../store/useDifficulty";
import {
  createDigitSequence,
  expectedReverse,
  reverseSpanDisplayMs,
  reverseSpanStartLength,
} from "./logic";

const exercise = getExercise("reverse-span")!;
const GAP_MS = 220;
const MAX_LENGTH = 12;
type Phase = "idle" | "showing" | "input" | "paused" | "result";

export function ReverseSpanGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const sequenceRef = useRef<number[]>([]);
  const expectedRef = useRef<number[]>([]);
  const inputRef = useRef<number[]>([]);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [currentLength, setCurrentLength] = useState(4);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishedRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const setStatus = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => {
    setBest(getBest("reverse-span"));
    return clearTimers;
  }, [getBest, clearTimers]);

  const playSequence = useCallback((seq: number[]) => {
    if (document.hidden || finishedRef.current) return;
    clearTimers();
    sequenceRef.current = seq;
    expectedRef.current = expectedReverse(seq);
    inputRef.current = [];
    setUserInput([]);
    setSequence(seq);
    setRevealIndex(-1);
    setStatus("showing");

    const onMs = reverseSpanDisplayMs(useDifficulty.getState().difficulty);
    seq.forEach((_, index) => {
      const onAt = index * (onMs + GAP_MS);
      const offAt = onAt + onMs;
      timers.current.push(setTimeout(() => {
        if (phaseRef.current === "showing" && !document.hidden) setRevealIndex(index);
      }, onAt));
      timers.current.push(setTimeout(() => {
        if (phaseRef.current === "showing") setRevealIndex(-1);
      }, offAt));
    });

    timers.current.push(setTimeout(() => {
      if (phaseRef.current === "showing" && !document.hidden) {
        setRevealIndex(-1);
        setStatus("input");
      }
    }, seq.length * (onMs + GAP_MS)));
  }, [clearTimers]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const finalScore = scoreRef.current;
    const newBest = submitScore("reverse-span", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("reverse-span", finalScore, { isNewBest: newBest });
    setStatus("result");
  }, [clearTimers, submitScore]);

  const start = useCallback(() => {
    if (document.hidden) return;
    clearTimers();
    finishedRef.current = false;
    inputRef.current = [];
    scoreRef.current = 0;
    setScore(0);
    setIsNewBest(false);
    const startLength = reverseSpanStartLength(useDifficulty.getState().difficulty);
    setCurrentLength(startLength);
    playSequence(createDigitSequence(startLength));
    play("start");
  }, [clearTimers, playSequence]);

  useEffect(() => {
    const pause = () => {
      if (!["showing", "input"].includes(phaseRef.current)) return;
      clearTimers();
      setRevealIndex(-1);
      inputRef.current = [];
      setUserInput([]);
      setStatus("paused");
    };
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pause);
    };
  }, [clearTimers]);

  const resume = () => {
    if (phaseRef.current !== "paused" || document.hidden || finishedRef.current) return;
    playSequence(sequenceRef.current);
  };

  const inputDigit = (digit: number) => {
    if (phaseRef.current !== "input" || document.hidden || finishedRef.current) return;
    if (!Number.isInteger(digit) || digit < 0 || digit > 9) return;
    const index = inputRef.current.length;
    if (index >= expectedRef.current.length) return;

    if (digit !== expectedRef.current[index]) {
      play("wrong");
      finish();
      return;
    }

    const next = [...inputRef.current, digit];
    inputRef.current = next;
    setUserInput(next);

    if (next.length !== expectedRef.current.length) return;

    const completed = sequenceRef.current.length;
    scoreRef.current = completed;
    setScore(completed);
    play("correct");

    if (completed >= MAX_LENGTH) {
      finish();
      return;
    }

    const nextLength = completed + 1;
    setCurrentLength(nextLength);
    const nextSequence = createDigitSequence(nextLength);
    setStatus("showing");
    clearTimers();
    timers.current.push(setTimeout(() => playSequence(nextSequence), 500));
  };

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "idle" && (
          <section className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-900">
              ذاكرة عاملة + معالجة عكسية
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">الذاكرة العكسية</h1>
            <p className="text-sm leading-7 text-ink-soft">
              احفظ الأرقام بالترتيب اللي هتظهر بيه، وبعدها اكتبها بالعكس. كل نجاح يزود رقم جديد.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {!["idle", "result"].includes(phase) && (
          <StatsBar level={currentLength} score={score} scoreLabel="أطول سلسلة عكسية" />
        )}

        {phase === "showing" && (
          <div className="mx-auto flex aspect-square w-full max-w-xs items-center justify-center rounded-3xl bg-paper-raised shadow-card">
            <span className="font-numeric text-7xl font-bold text-teal-900">
              {revealIndex >= 0 ? sequence[revealIndex] : ""}
            </span>
          </div>
        )}

        {phase === "input" && (
          <div className="flex flex-col gap-7">
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-center text-sm font-bold text-amber-500">
              اكتب الأرقام بالعكس
            </div>
            <div className="mx-auto flex items-center gap-2.5 rounded-2xl bg-paper-raised px-5 py-4 shadow-card">
              {sequence.map((_, index) => (
                <span
                  key={index}
                  className={"size-3 rounded-full transition-colors " + (
                    index < userInput.length ? "bg-teal-800" : "bg-teal-900/15"
                  )}
                />
              ))}
            </div>
            <Keypad onDigit={inputDigit} />
          </div>
        )}

        {phase === "paused" && (
          <section className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-7 text-ink-soft">
              أوقفنا الجولة أثناء إخفاء التطبيق. هنُعيد نفس السلسلة من البداية بدون احتساب خطأ.
            </p>
            <Button onClick={resume}>إعادة عرض السلسلة</Button>
          </section>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
