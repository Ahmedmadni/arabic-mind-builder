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
  TRACKING_ROUNDS, TRACKING_TARGETS, createTrackingRound, trackingConfig,
  type TrackingRound,
} from "./logic";

const exercise = getExercise("object-tracking")!;
type Phase = "idle" | "preview" | "moving" | "select" | "feedback" | "paused" | "result";

export function ObjectTrackingGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [roundIndex, setRoundIndex] = useState(0);
  const roundIndexRef = useRef(0);
  const roundRef = useRef<TrackingRound | null>(null);
  const [positions, setPositions] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const selectedRef = useRef<number[]>([]);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [earned, setEarned] = useState(0);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const finishedRef = useRef(false);
  const committedRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const setStatus = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  }, []);

  useEffect(() => {
    setBest(getBest("object-tracking"));
    return clearTimer;
  }, [clearTimer, getBest]);

  const finish = useCallback(() => {
    if (finishedRef.current || document.hidden) return;
    finishedRef.current = true;
    clearTimer();
    const finalScore = scoreRef.current;
    const newBest = submitScore("object-tracking", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("object-tracking", finalScore, { isNewBest: newBest });
    setStatus("result");
  }, [clearTimer, submitScore]);

  const startMotion = useCallback((index: number, board: TrackingRound) => {
    if (phaseRef.current !== "moving" || document.hidden || finishedRef.current) return;
    const config = trackingConfig(useDifficulty.getState().difficulty);
    if (index >= board.frames.length) {
      timeoutRef.current = setTimeout(() => {
        if (phaseRef.current === "moving" && !document.hidden && !finishedRef.current)
          setStatus("select");
      }, Math.round(config.stepMs * 0.7));
      return;
    }
    timeoutRef.current = setTimeout(() => {
      if (phaseRef.current !== "moving" || document.hidden || finishedRef.current) return;
      setPositions([...board.frames[index]]);
      startMotion(index + 1, board);
    }, config.stepMs);
  }, []);

  const replay = useCallback(() => {
    if (document.hidden || finishedRef.current || !roundRef.current) return;
    clearTimer();
    committedRef.current = false;
    selectedRef.current = [];
    setSelected([]);
    setEarned(0);
    setPositions([...roundRef.current.initialPositions]);
    setStatus("preview");
    timeoutRef.current = setTimeout(() => {
      if (phaseRef.current !== "preview" || document.hidden || finishedRef.current) return;
      setStatus("moving");
      startMotion(0, roundRef.current!);
    }, trackingConfig(useDifficulty.getState().difficulty).previewMs);
  }, [clearTimer, startMotion]);

  const startRound = useCallback((index: number) => {
    if (document.hidden || finishedRef.current) return;
    roundRef.current = createTrackingRound(useDifficulty.getState().difficulty);
    roundIndexRef.current = index;
    setRoundIndex(index);
    replay();
  }, [replay]);

  const start = useCallback(() => {
    if (document.hidden) return;
    clearTimer();
    finishedRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setIsNewBest(false);
    play("start");
    startRound(0);
  }, [clearTimer, startRound]);

  useEffect(() => {
    const pause = () => {
      if (!["preview", "moving", "select", "feedback"].includes(phaseRef.current)) return;
      clearTimer();
      setStatus("paused");
    };
    const visibility = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
    };
  }, [clearTimer]);

  const resume = () => {
    if (phaseRef.current !== "paused" || document.hidden || finishedRef.current) return;
    if (committedRef.current) {
      if (roundIndexRef.current + 1 === TRACKING_ROUNDS) finish();
      else startRound(roundIndexRef.current + 1);
    } else replay();
  };

  const toggle = (id: number) => {
    if (phaseRef.current !== "select" || document.hidden || finishedRef.current || committedRef.current) return;
    const existing = selectedRef.current;
    const next = existing.includes(id)
      ? existing.filter((current) => current !== id)
      : existing.length < TRACKING_TARGETS ? [...existing, id] : existing;
    selectedRef.current = next;
    setSelected(next);
    play("tap");
  };

  const submit = () => {
    if (phaseRef.current !== "select" || document.hidden || finishedRef.current ||
        committedRef.current || selectedRef.current.length !== TRACKING_TARGETS || !roundRef.current) return;
    committedRef.current = true;
    const points = selectedRef.current.filter((id) => roundRef.current!.targetIds.includes(id)).length;
    scoreRef.current += points;
    setScore(scoreRef.current);
    setEarned(points);
    setStatus("feedback");
    play(points === TRACKING_TARGETS ? "correct" : "wrong");
    clearTimer();
    timeoutRef.current = setTimeout(() => {
      if (phaseRef.current !== "feedback" || document.hidden || finishedRef.current) return;
      if (roundIndexRef.current + 1 === TRACKING_ROUNDS) finish();
      else startRound(roundIndexRef.current + 1);
    }, 1150);
  };

  const config = trackingConfig(useDifficulty.getState().difficulty);
  const ballTransitionMs = Math.round(config.stepMs * 0.7);
  const board = roundRef.current;
  const showBoard = ["preview", "moving", "select", "feedback"].includes(phase);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-lg flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-900">
              تتبّع الانتباه البصري
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">تتبّع الكرات</h1>
            <p className="text-sm leading-7 text-ink-soft">
              هتظهر كرتين مضيئتين وسط 6 كرات. ركّز عليهم وهم بيتحركوا، وبعد توقف الحركة اختَر مكان الكرتين الأصليتين.
              كل كرة صحيحة بنقطة، وخمس جولات لكل محاولة.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {!["idle", "result"].includes(phase) && (
          <>
            <StatsBar level={(roundIndex + 1) + " / " + TRACKING_ROUNDS} score={score} scoreLabel="نقاط التتبع" />
            <div role="status" aria-live="polite" className="rounded-2xl border border-teal-500/20 bg-teal-900/10 px-4 py-3 text-center text-sm font-semibold text-teal-900">
              {phase === "preview" ? "احفظ الكرتين المضيئتين"
                : phase === "moving" ? "تابع الكرتين بعينيك…"
                : phase === "select" ? "اختَر الكرتين اللي كانتا مضيئتين"
                : phase === "feedback" ? "أصبت " + earned + " من " + TRACKING_TARGETS
                : "تم إيقاف الجولة أثناء إخفاء التطبيق"}
            </div>

            {phase === "paused" ? (
              <section className="flex flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
                <p className="text-sm leading-7 text-ink-soft">
                  توقّفت الحركة أثناء إخفاء التطبيق. هنُعيد التتبّع من بدايته بدون خصم نقاط أو تكرار تسجيلها.
                </p>
                <Button onClick={resume}>متابعة التمرين</Button>
              </section>
            ) : showBoard && board && (
              <>
                <div
                  className="relative mx-auto aspect-square w-full max-w-[440px] overflow-hidden rounded-[2rem] border border-teal-500/20 bg-gradient-to-br from-teal-950 via-teal-900 to-teal-950 shadow-card"
                  aria-label="لوحة تتبع الكرات المكونة من تسع مواقع"
                >
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40"
                    style={{ background: "radial-gradient(circle at 50% 45%, rgba(107,240,214,.16), transparent 68%)" }} />
                  {positions.map((position, id) => {
                    const target = board.targetIds.includes(id);
                    const highlight = phase === "preview" && target;
                    const picked = selected.includes(id);
                    const reveal = phase === "feedback" && target;
                    const x = (position % 3 + 0.5) * 100 / 3;
                    const y = (Math.floor(position / 3) + 0.5) * 100 / 3;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-label={"الموقع " + (position + 1) + (highlight ? "، هدف للتتبع" : "") + (picked ? "، محدد" : "") + (reveal ? "، كان هدفًا" : "")}
                        aria-pressed={phase === "select" ? picked : undefined}
                        disabled={phase !== "select"}
                        onClick={() => toggle(id)}
                        className={"absolute flex h-[17%] min-h-11 w-[17%] min-w-11 items-center justify-center rounded-full border-2 shadow-lg transition-[left,top,background-color,border-color,box-shadow] ease-in-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 " +
                          (highlight || reveal
                            ? "border-amber-200 bg-amber-400 shadow-[0_0_38px_rgba(245,182,74,.85)] "
                            : picked ? "border-teal-200 bg-teal-400 shadow-[0_0_30px_rgba(80,220,200,.6)] "
                            : "border-teal-500/50 bg-teal-300/60 shadow-[0_0_15px_rgba(80,220,200,.3)] ")}
                        style={{ left: x + "%", top: y + "%", transform: "translate(-50%, -50%)",
                          transitionDuration: (phase === "moving" ? ballTransitionMs : 120) + "ms" }}
                      >
                        <span aria-hidden="true" className="size-[28%] rounded-full bg-white/25" />
                      </button>
                    );
                  })}
                </div>
                {phase === "select" && (
                  <>
                    <p className="text-center text-xs text-ink-soft">اختير {selected.length} من {TRACKING_TARGETS}</p>
                    <Button disabled={selected.length !== TRACKING_TARGETS} onClick={submit}>
                      تأكيد الاختيار
                    </Button>
                  </>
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
