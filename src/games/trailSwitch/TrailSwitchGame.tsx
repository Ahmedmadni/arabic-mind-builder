import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { recordCompletion } from "../../lib/recordCompletion";
import { useBestScores } from "../../store/useBestScores";
import { randomTrailPositions, scoreTrail, TRAIL_SIZE, trailNodes } from "./logic";

const exercise = getExercise("trail-switch")!;
const NODES = trailNodes();
type Phase = "idle" | "playing" | "paused" | "result";

export function TrailSwitchGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const [layout, setLayout] = useState(() => randomTrailPositions());
  const [next, setNext] = useState(0);
  const nextRef = useRef(0);
  const [mistakes, setMistakes] = useState(0);
  const mistakesRef = useRef(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const startAt = useRef(0);
  const storedMs = useRef(0);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeRef = useRef(false);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const updatePhase = (newPhase: Phase) => {
    phaseRef.current = newPhase;
    setPhase(newPhase);
  };
  const stopTick = useCallback(() => {
    if (tick.current !== null) clearInterval(tick.current);
    tick.current = null;
  }, []);
  const stopFeedback = useCallback(() => {
    if (wrongTimer.current !== null) clearTimeout(wrongTimer.current);
    wrongTimer.current = null;
  }, []);
  useEffect(() => setBest(getBest("trail-switch")), [getBest]);
  useEffect(() => () => { stopTick(); stopFeedback(); }, [stopTick, stopFeedback]);

  const startClock = useCallback(() => {
    stopTick();
    startAt.current = performance.now();
    tick.current = setInterval(() => {
      if (phaseRef.current !== "playing") return;
      setElapsed(Math.round((storedMs.current + performance.now() - startAt.current) / 100) / 10);
    }, 100);
  }, [stopTick]);

  useEffect(() => {
    const pauseGame = () => {
      if (phaseRef.current !== "playing") return;
      phaseRef.current = "paused";
      storedMs.current += performance.now() - startAt.current;
      stopTick();
      stopFeedback();
      setWrong(null);
      setElapsed(Math.round(storedMs.current / 100) / 10);
      setPhase("paused");
    };
    const onVisibility = () => {
      if (document.hidden) pauseGame();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pauseGame);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pauseGame);
    };
  }, [stopTick, stopFeedback]);

  const start = useCallback(() => {
    if (document.hidden) return;
    stopTick();
    stopFeedback();
    setLayout(randomTrailPositions());
    setNext(0);
    nextRef.current = 0;
    setMistakes(0);
    mistakesRef.current = 0;
    setWrong(null);
    setElapsed(0);
    setScore(0);
    storedMs.current = 0;
    completeRef.current = false;
    setIsNewBest(false);
    updatePhase("playing");
    startClock();
    play("start");
  }, [startClock, stopTick, stopFeedback]);

  const resume = () => {
    if (phaseRef.current !== "paused" || document.hidden) return;
    updatePhase("playing");
    startClock();
  };

  const tap = (id: number) => {
    if (phaseRef.current !== "playing" || completeRef.current || document.hidden) return;
    if (id !== nextRef.current) {
      mistakesRef.current++;
      setMistakes(mistakesRef.current);
      setWrong(id);
      play("wrong");
      stopFeedback();
      wrongTimer.current = setTimeout(() => setWrong(null), 280);
      return;
    }
    stopFeedback();
    setWrong(null);
    nextRef.current++;
    setNext(nextRef.current);
    play("tap");
    if (nextRef.current !== TRAIL_SIZE) return;
    if (completeRef.current) return;
    completeRef.current = true;
    const totalMs = storedMs.current + performance.now() - startAt.current;
    const finalScore = scoreTrail(totalMs, mistakesRef.current);
    stopTick();
    setScore(finalScore);
    setElapsed(Math.round(totalMs / 100) / 10);
    const newBest = submitScore("trail-switch", finalScore, "lower");
    setIsNewBest(newBest);
    recordCompletion("trail-switch", finalScore, { isNewBest: newBest });
    play("correct");
    updatePhase("result");
  };

  const current = NODES[Math.min(next, TRAIL_SIZE - 1)];
  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-lg flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="flex flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-500">مرونة وانتباه</span>
            <h1 className="font-display text-2xl font-black text-teal-900">غيّر القاعدة بسرعة</h1>
            <p className="text-sm leading-7 text-ink-soft">اضغط بالتناوب رقم ثم حرف: ١، أ، ٢، ب، ٣، ج… لحد ما توصل لرقم ٨ ثم حرف ح. أماكن الخانات بتتغيّر كل مرة.</p>
            <p className="text-xs leading-6 text-ink-soft">النتيجة = الثواني الفعلية + ثانيتين لكل ضغطة خاطئة. لما تخفي التطبيق الساعة هتتوقف، وتقدر تستكمل.</p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}
        {(phase === "playing" || phase === "paused") && (
          <>
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-teal-500/15 bg-white/[0.04] p-3 text-center">
              <div><p className="text-xs text-ink-soft">التقدم</p><p className="font-numeric text-xl font-bold text-teal-900">{next}/{TRAIL_SIZE}</p></div>
              <div><p className="text-xs text-ink-soft">الثواني</p><p className="font-numeric text-xl font-bold text-teal-900">{elapsed.toFixed(1)}</p></div>
              <div><p className="text-xs text-ink-soft">الأخطاء</p><p className="font-numeric text-xl font-bold text-coral-500">{mistakes}</p></div>
            </div>
            {phase === "paused" ? (
              <section className="flex flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
                <p className="text-sm text-ink-soft">وقفنا الساعة لما خرجت من التطبيق. تقدمك محفوظ داخل الجولة.</p>
                <Button onClick={resume}>متابعة الجولة</Button>
              </section>
            ) : (
              <>
                <div role="status" aria-live="polite" className="flex items-center justify-center gap-4 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-teal-900">
                  <span className="text-xs font-medium text-ink-soft">اضغط الآن</span>
                  <span className="font-display text-2xl font-black">{current.kind === "number" ? "رقم" : "حرف"} {current.label}</span>
                </div>
                <div className="relative grid grid-cols-4 gap-2 rounded-3xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-teal-900 to-teal-950 p-3 shadow-card" aria-label="مسار الأرقام والحروف">
                  {layout.map((id) => {
                    const node = NODES[id];
                    const done = id < next;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-label={`${node.kind === "number" ? "رقم" : "حرف"} ${node.label}`}
                        aria-pressed={done}
                        disabled={done}
                        onClick={() => tap(id)}
                        className={`aspect-square min-h-14 rounded-2xl border text-xl font-extrabold transition-[background,transform] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:text-2xl ${done ? "border-teal-400/30 bg-teal-400/25 text-teal-200" : wrong === id ? "border-coral-400 bg-coral-500 text-paper" : node.kind === "number" ? "border-amber-400/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 active:scale-95" : "border-teal-300/40 bg-teal-300/10 text-teal-200 hover:bg-teal-300/25 active:scale-95"}`}
                      >
                        {node.label}{done && <span className="sr-only"> مكتمل</span>}
                      </button>
                    );
                  })}
                </div>
                <p className="text-center text-xs leading-6 text-ink-soft">الذهبي للأرقام، والأخضر للحروف. اتبع الترتيب لا موضع الأزرار.</p>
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
