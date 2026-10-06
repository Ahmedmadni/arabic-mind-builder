import { useEffect, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { SynapsePulse } from "../../components/SynapsePulse";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useStroop } from "./useStroop";
import { STROOP_COLORS } from "./colors";

const exercise = getExercise("stroop")!;

export function StroopGame() {
  const { phase, wordId, inkId, score, timeLeft, feedback, best, isNewBest, start, answer } =
    useStroop();

  const [pulseKey, setPulseKey] = useState(0);
  useEffect(() => {
    if (feedback === "correct") {
      setPulseKey((k) => k + 1);
      play("correct");
    } else if (feedback === "wrong") {
      play("wrong");
    }
  }, [feedback]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "playing" && (
          <StatsBar score={score} scoreLabel={exercise.scoreLabel} time={timeLeft} timeUrgent={timeLeft <= 10} />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              هيتعرض عليك اسم لون مكتوب بلون حبر مختلف. اختار <span className="font-bold text-teal-800">لون الحبر</span>{" "}
              مش الكلمة نفسها. عندك 30 ثانية، والإجابة الصح +1 والغلط -1.
            </p>
            <Button onClick={() => { unlockAudio(); play("start"); start(); }}>ابدأ التمرين</Button>
          </div>
        )}

        {phase === "playing" && (
          <div className="flex flex-col gap-8">
            <div
              className={`relative flex aspect-[4/3] w-full items-center justify-center rounded-3xl bg-paper-raised shadow-card transition-colors duration-150 ${
                feedback === "wrong" ? "ring-2 ring-coral-500" : ""
              }`}
            >
              <SynapsePulse pulseKey={pulseKey} tone="amber" />
              <span
                className="font-display text-5xl font-extrabold"
                style={{ color: STROOP_COLORS[inkId].value }}
              >
                {STROOP_COLORS[wordId].name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {STROOP_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  aria-label={color.name}
                  onClick={() => answer(color.id)}
                  className="relative flex min-h-16 items-center justify-center rounded-2xl shadow-card transition-transform duration-150 ease-out active:scale-95"
                  style={{ backgroundColor: color.value }}
                >
                  <span className="rounded-full bg-black/55 px-3 py-1 text-sm font-extrabold text-white shadow-sm">
                    {color.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
