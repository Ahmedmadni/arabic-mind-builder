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
  canMove,
  diskCountForDifficulty,
  initialTower,
  isSolved,
  moveDisk,
  optimalMovesForDisks,
  topDisk,
  type PegIndex,
  type TowerState,
} from "./logic";

const exercise = getExercise("planning-tower")!;
type Phase = "idle" | "playing" | "result";

export function PlanningTowerGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [state, setState] = useState<TowerState>(() => initialTower(4));
  const [diskCount, setDiskCount] = useState(4);
  const [selectedPeg, setSelectedPeg] = useState<PegIndex | null>(null);
  const [moves, setMoves] = useState(0);
  const [invalidPeg, setInvalidPeg] = useState<PegIndex | null>(null);
  const [best, setBest] = useState<number | undefined>();
  const [isNewBest, setIsNewBest] = useState(false);
  const finishedRef = useRef(false);
  const invalidTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const clearInvalid = useCallback(() => {
    if (invalidTimer.current !== null) clearTimeout(invalidTimer.current);
    invalidTimer.current = null;
    setInvalidPeg(null);
  }, []);

  useEffect(() => {
    setBest(getBest("planning-tower"));
    return () => {
      if (invalidTimer.current !== null) clearTimeout(invalidTimer.current);
    };
  }, [getBest]);

  const start = useCallback(() => {
    clearInvalid();
    finishedRef.current = false;
    const count = diskCountForDifficulty(useDifficulty.getState().difficulty);
    setDiskCount(count);
    setState(initialTower(count));
    setSelectedPeg(null);
    setMoves(0);
    setIsNewBest(false);
    setPhase("playing");
    play("start");
  }, [clearInvalid]);

  const finish = useCallback((finalMoves: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearInvalid();
    const newBest = submitScore("planning-tower", finalMoves, "lower");
    setIsNewBest(newBest);
    recordCompletion("planning-tower", finalMoves, { isNewBest: newBest });
    setPhase("result");
    play("complete");
  }, [clearInvalid, submitScore]);

  const choosePeg = (peg: PegIndex) => {
    if (phase !== "playing" || finishedRef.current) return;
    clearInvalid();

    if (selectedPeg === null) {
      if (topDisk(state, peg) === undefined) {
        setInvalidPeg(peg);
        play("wrong");
        invalidTimer.current = setTimeout(() => setInvalidPeg(null), 420);
        return;
      }
      setSelectedPeg(peg);
      play("tap");
      return;
    }

    if (selectedPeg === peg) {
      setSelectedPeg(null);
      play("tap");
      return;
    }

    if (!canMove(state, selectedPeg, peg)) {
      setInvalidPeg(peg);
      play("wrong");
      invalidTimer.current = setTimeout(() => setInvalidPeg(null), 420);
      return;
    }

    const next = moveDisk(state, selectedPeg, peg);
    const nextMoves = moves + 1;
    setState(next);
    setMoves(nextMoves);
    setSelectedPeg(null);
    play("tap");

    if (isSolved(next, diskCount)) {
      finish(nextMoves);
    }
  };

  const optimal = optimalMovesForDisks(diskCount);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />
      <main className="page-x page-bottom-safe mx-auto flex max-w-2xl flex-col gap-5 pt-7">
        {phase === "idle" && (
          <section className="mx-auto flex w-full max-w-md flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-500">
              التخطيط وحل المشكلات
            </span>
            <h1 className="font-display text-2xl font-black text-teal-900">برج التخطيط</h1>
            <p className="text-sm leading-7 text-ink-soft">
              انقل كل الأقراص من العمود الأول إلى الثالث. تقدر تحرك قرص واحد فقط في كل مرة،
              وممنوع تحط قرص أكبر فوق قرص أصغر. حاول تخلص بأقل عدد حركات.
            </p>
            <p className="text-xs leading-6 text-ink-soft">
              مستوى الصعوبة يحدد عدد الأقراص: 3 سهل، 4 متوسط، 5 صعب.
            </p>
            <Button onClick={() => { unlockAudio(); start(); }}>ابدأ التمرين</Button>
          </section>
        )}

        {phase === "playing" && (
          <>
            <StatsBar
              level={diskCount + " أقراص"}
              score={moves}
              scoreLabel="الحركات"
            />

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-ink-soft">
              <span>
                الحد الأدنى لهذا المستوى:
                <strong className="font-numeric mr-1 text-teal-900">{optimal}</strong>
              </span>
              <button
                type="button"
                onClick={start}
                className="rounded-xl border border-white/10 px-3 py-2 font-bold text-teal-900 transition hover:bg-white/[0.06]"
              >
                إعادة البداية
              </button>
            </div>

            <div
              className="grid grid-cols-3 gap-2 rounded-3xl border border-teal-500/20 bg-gradient-to-b from-teal-950 to-teal-900 p-3 shadow-card sm:gap-4 sm:p-5"
              aria-label="لوحة برج التخطيط"
            >
              {([0, 1, 2] as PegIndex[]).map((peg) => {
                const selected = selectedPeg === peg;
                const invalid = invalidPeg === peg;
                const top = topDisk(state, peg);
                return (
                  <button
                    key={peg}
                    type="button"
                    aria-label={
                      "العمود " + (peg + 1) +
                      (top === undefined ? " فارغ" : "، القرص العلوي رقم " + top) +
                      (selected ? "، محدد" : "")
                    }
                    aria-pressed={selected}
                    onClick={() => choosePeg(peg)}
                    className={
                      "relative flex min-h-[310px] flex-col items-center justify-end overflow-hidden rounded-2xl border px-1 pb-6 pt-5 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 " +
                      (invalid
                        ? "border-coral-500 bg-coral-500/10 ring-2 ring-coral-500/40 "
                        : selected
                          ? "border-amber-400 bg-amber-400/10 ring-2 ring-amber-400/35 "
                          : "border-teal-500/20 bg-white/[0.03] hover:bg-white/[0.06] ")
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="absolute bottom-6 top-16 w-2 rounded-full bg-teal-300/35"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-5 h-2 w-[88%] rounded-full bg-teal-300/35"
                    />

                    <span className="relative z-10 flex w-full flex-col-reverse items-center gap-1">
                      {state[peg].map((disk) => {
                        const ratio = disk / diskCount;
                        const width = 34 + ratio * 58;
                        const isTop = disk === top;
                        return (
                          <span
                            key={disk}
                            aria-hidden="true"
                            className={
                              "flex h-8 items-center justify-center rounded-xl border text-xs font-black shadow-md transition-all " +
                              (selected && isTop
                                ? "border-amber-100 bg-amber-400 text-teal-950 shadow-[0_0_22px_rgba(245,182,74,.45)]"
                                : "border-teal-200/30 bg-teal-400 text-teal-950")
                            }
                            style={{ width: width + "%" }}
                          >
                            {disk}
                          </span>
                        );
                      })}
                    </span>
                  </button>
                );
              })}
            </div>

            <div role="status" aria-live="polite" className="rounded-2xl border border-teal-500/15 bg-teal-900/10 px-4 py-3 text-center text-sm font-semibold text-teal-900">
              {selectedPeg === null
                ? "اختَر عمودًا فيه قرص لبدء الحركة"
                : "اختر العمود اللي هتنقل له القرص العلوي من العمود " + (selectedPeg + 1)}
            </div>
          </>
        )}

        {phase === "result" && (
          <ResultCard
            exercise={exercise}
            score={moves}
            best={best}
            isNewBest={isNewBest}
            onRetry={start}
          />
        )}
      </main>
    </div>
  );
}
