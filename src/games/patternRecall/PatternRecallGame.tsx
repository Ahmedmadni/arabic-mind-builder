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
import {
  createPattern,
  matchesPattern,
  patternCountForLevel,
  patternDisplayMs,
  PATTERN_MAX_COUNT,
} from "./logic";

const exercise = getExercise("pattern-recall")!;
type Phase = "idle" | "showing" | "input" | "feedback" | "paused" | "result";

export function PatternRecallGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [target, setTarget] = useState<number[]>([]);
  const targetRef = useRef<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);
  const bestCompletedRef = useRef(0);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const setStatus = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => {
    setBest(getBest("pattern-recall"));
    return clearTimer;
  }, [getBest, clearTimer]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimer();
    const score = bestCompletedRef.current;
    const newBest = submitScore("pattern-recall", score, "higher");
    setIsNewBest(newBest);
    recordCompletion("pattern-recall", score, { isNewBest: newBest });
    setStatus("result");
  }, [clearTimer, submitScore]);

  const showLevel = useCallback((nextLevel: number) => {
    if (document.hidden || finishedRef.current) return;
    clearTimer();
    const count = patternCountForLevel(nextLevel);
    const nextTarget = createPattern(count);
    targetRef.current = nextTarget;
    setTarget(nextTarget);
    setSelected([]);
    setFeedback(null);
    setLevel(nextLevel);
    setStatus("showing");
    timerRef.current = setTimeout(() => {
      if (phaseRef.current === "showing" && !document.hidden) setStatus("input");
    }, patternDisplayMs(useDifficulty.getState().difficulty));
  }, [clearTimer]);

  const start = useCallback(() => {
    if (document.hidden) return;
    clearTimer();
    finishedRef.current = false;
    bestCompletedRef.current = 0;
    setLives(3);
    setIsNewBest(false);
    showLevel(1);
    play("start");
  }, [clearTimer, showLevel]);

  useEffect(() => {
    const pause = () => {
      if (!["showing", "input", "feedback"].includes(phaseRef.current)) return;
      clearTimer();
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

  const resume = () => {
    if (phaseRef.current !== "paused" || document.hidden) return;
    showLevel(level);
  };

  const tapCell = (index: number) => {
    if (phaseRef.current !== "input" || document.hidden || finishedRef.current) return;
    setSelected((current) => {
      if (current.includes(index)) return current.filter((x) => x !== index);
      if (current.length >= targetRef.current.length) return current;
      return [...current, index];
    });
  };

  const check = () => {
    if (
      phaseRef.current !== "input" ||
      selected.length !== targetRef.current.length ||
      finishedRef.current
    ) return;

    const correct = matchesPattern(targetRef.current, selected);
    setFeedback(correct ? "correct" : "wrong");
    setStatus("feedback");
    play(correct ? "correct" : "wrong");

    if (correct) {
      bestCompletedRef.current = Math.max(bestCompletedRef.current, targetRef.current.length);
      if (targetRef.current.length >= PATTERN_MAX_COUNT) {
        timerRef.current = setTimeout(finish, 650);
      } else {
        timerRef.current = setTimeout(() => showLevel(level + 1), 650);
      }
      return;
    }

    const remaining = lives - 1;
    setLives(remaining);
    if (remaining <= 0) timerRef.current = setTimeout(finish, 650);
    else timerRef.current = setTimeout(() => showLevel(level), 650);
  };

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-900">
              ذاكرة بصرية فورية
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">احفظ النمط</h1>
            <p className="text-sm leading-7 text-ink-soft">
              هتظهر مجموعة مربعات مضيئة للحظات. بعد اختفائها اختار نفس المواقع. كل نجاح يزيد صعوبة النمط.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {!["idle", "result"].includes(phase) && (
          <>
            <StatsBar level={level} score={bestCompletedRef.current} scoreLabel="أكبر نمط" />
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
              <span className="font-semibold text-ink-soft">
                {phase === "showing" ? "احفظ المواقع…" : phase === "input" ? "اختر " + target.length + " مواقع" : phase === "paused" ? "الجولة متوقفة" : feedback === "correct" ? "صحيح!" : "جرّب مرة أخرى"}
              </span>
              <span className="font-numeric font-bold text-coral-500">محاولات {lives}</span>
            </div>

            {phase === "paused" ? (
              <section className="flex flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
                <p className="text-sm text-ink-soft">سنُعيد عرض نفس المستوى من البداية حتى لا تُحتسب فترة إخفاء التطبيق.</p>
                <Button onClick={resume}>متابعة</Button>
              </section>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-3 rounded-3xl bg-paper-raised p-4 shadow-card">
                  {Array.from({ length: 16 }, (_, index) => {
                    const lit = phase === "showing" && target.includes(index);
                    const chosen = phase !== "showing" && selected.includes(index);
                    return (
                      <button
                        key={index}
                        type="button"
                        aria-label={"الخانة " + (index + 1)}
                        disabled={phase !== "input"}
                        onClick={() => tapCell(index)}
                        className={"aspect-square rounded-2xl border transition-all duration-150 " + (
                          lit
                            ? "scale-95 border-amber-300 bg-amber-400 shadow-[0_0_28px_rgba(149,116,255,.55)]"
                            : chosen
                              ? "border-teal-400 bg-teal-500/35 ring-2 ring-teal-400/35"
                              : "border-white/10 bg-white/[0.04]"
                        ) + (phase === "input" ? " active:scale-95" : "")}
                      />
                    );
                  })}
                </div>
                {phase === "input" && (
                  <Button disabled={selected.length !== target.length} onClick={check}>
                    تأكيد النمط
                  </Button>
                )}
              </>
            )}
          </>
        )}

        {phase === "result" && (
          <ResultCard
            exercise={exercise}
            score={bestCompletedRef.current}
            best={best}
            isNewBest={isNewBest}
            onRetry={start}
          />
        )}
      </main>
    </div>
  );
}
