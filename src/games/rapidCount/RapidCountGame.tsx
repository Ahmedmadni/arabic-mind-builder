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
import { countChoices, createDotCells, createRapidCount, rapidCountConfig } from "./logic";

const exercise = getExercise("rapid-count")!;
const TOTAL_ROUNDS = 10;
const FEEDBACK_MS = 420;
type Phase = "idle" | "showing" | "answer" | "feedback" | "paused" | "result";

export function RapidCountGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [round, setRound] = useState(0);
  const roundRef = useRef(0);
  const [target, setTarget] = useState(0);
  const targetRef = useRef(0);
  const [cells, setCells] = useState<number[]>([]);
  const cellsRef = useRef<number[]>([]);
  const [choices, setChoices] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);
  const answeredRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const setStatus = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => {
    setBest(getBest("rapid-count"));
    return clearTimer;
  }, [getBest, clearTimer]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimer();
    const finalScore = scoreRef.current;
    const newBest = submitScore("rapid-count", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("rapid-count", finalScore, { isNewBest: newBest });
    setStatus("result");
  }, [clearTimer, submitScore]);

  const showCurrent = useCallback(() => {
    if (document.hidden || finishedRef.current) return;
    clearTimer();
    answeredRef.current = false;
    setFeedback(null);
    setTarget(targetRef.current);
    setCells(cellsRef.current);
    setChoices(countChoices(targetRef.current));
    setStatus("showing");
    const { displayMs } = rapidCountConfig(useDifficulty.getState().difficulty);
    timerRef.current = setTimeout(() => {
      if (phaseRef.current === "showing" && !document.hidden && !finishedRef.current) {
        setStatus("answer");
      }
    }, displayMs);
  }, [clearTimer]);

  const createRound = useCallback((nextRound: number) => {
    const difficulty = useDifficulty.getState().difficulty;
    const nextTarget = createRapidCount(difficulty);
    const nextCells = createDotCells(nextTarget);
    targetRef.current = nextTarget;
    cellsRef.current = nextCells;
    roundRef.current = nextRound;
    setRound(nextRound);
    showCurrent();
  }, [showCurrent]);

  const start = useCallback(() => {
    if (document.hidden) return;
    clearTimer();
    finishedRef.current = false;
    answeredRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setIsNewBest(false);
    createRound(0);
    play("start");
  }, [clearTimer, createRound]);

  useEffect(() => {
    const pause = () => {
      if (!["showing", "answer", "feedback"].includes(phaseRef.current)) return;
      clearTimer();
      // A submitted answer has already changed the score. Preserve that
      // commitment across backgrounding instead of making it answerable again.
      setFeedback(null);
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
  }, [clearTimer]);

  const answer = (value: number) => {
    if (phaseRef.current !== "answer" || document.hidden || finishedRef.current || answeredRef.current) return;
    answeredRef.current = true;
    const correct = value === targetRef.current;
    if (correct) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }
    setFeedback(correct ? "correct" : "wrong");
    setStatus("feedback");
    play(correct ? "correct" : "wrong");

    clearTimer();
    const nextRound = roundRef.current + 1;
    // The tenth answer completes the session now, not after a cosmetic delay.
    // Persist it before navigation or a mobile lifecycle event can interrupt.
    if (nextRound >= TOTAL_ROUNDS) {
      finish();
      return;
    }
    timerRef.current = setTimeout(() => {
      if (finishedRef.current || phaseRef.current !== "feedback") return;
      createRound(nextRound);
    }, FEEDBACK_MS);
  };

  const resume = () => {
    if (phaseRef.current !== "paused" || document.hidden || finishedRef.current) return;
    if (answeredRef.current) createRound(roundRef.current + 1);
    else showCurrent();
  };

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-500">
              إدراك عددي سريع
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">العد السريع</h1>
            <p className="text-sm leading-7 text-ink-soft">
              هتشوف مجموعة نقاط لوقت قصير جدًا. بعد اختفائها اختار عدد النقاط الصحيح. عندك {TOTAL_ROUNDS} جولات.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {!["idle", "result"].includes(phase) && (
          <>
            <StatsBar level={round + 1} score={score} scoreLabel="إجابات صحيحة" />
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center text-sm font-semibold text-ink-soft">
              {phase === "showing"
                ? "شوف العدد بسرعة…"
                : phase === "answer"
                  ? "كام نقطة ظهرت؟"
                  : phase === "paused"
                    ? "الجولة متوقفة"
                    : feedback === "correct"
                      ? "إجابة صحيحة"
                      : "الإجابة الصحيحة كانت " + target}
            </div>

            {phase === "paused" ? (
              <section className="flex flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
                <p className="text-sm leading-7 text-ink-soft">
                  {answeredRef.current
                    ? "تم احتساب إجابتك. هنُكمل من الجولة التالية."
                    : "أوقفنا الجولة أثناء إخفاء التطبيق. هنُعيد عرض نفس النقاط من البداية بدون احتساب إجابة."}
                </p>
                <Button onClick={resume}>{answeredRef.current ? "متابعة التمرين" : "إعادة عرض الجولة"}</Button>
              </section>
            ) : (
              <>
                <div
                  className="grid grid-cols-6 gap-3 rounded-3xl bg-paper-raised p-5 shadow-card"
                  aria-label={phase === "showing" ? "مجموعة نقاط للعد" : "تم إخفاء النقاط"}
                >
                  {Array.from({ length: 30 }, (_, index) => {
                    const visible = phase === "showing" && cells.includes(index);
                    return (
                      <div key={index} className="flex aspect-square items-center justify-center">
                        <span
                          aria-hidden="true"
                          className={"rounded-full transition-opacity duration-100 " + (
                            visible
                              ? "size-4 bg-teal-500 opacity-100 shadow-[0_0_16px_rgba(51,239,255,.55)]"
                              : "size-4 opacity-0"
                          )}
                        />
                      </div>
                    );
                  })}
                </div>

                {(phase === "answer" || phase === "feedback") && (
                  <div className="grid grid-cols-4 gap-3">
                    {choices.map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        disabled={phase !== "answer"}
                        onClick={() => answer(choice)}
                        className="font-numeric rounded-2xl border border-teal-500/25 bg-teal-900/10 px-3 py-4 text-xl font-black text-teal-900 transition hover:bg-teal-500/20 active:scale-95 disabled:opacity-60"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
