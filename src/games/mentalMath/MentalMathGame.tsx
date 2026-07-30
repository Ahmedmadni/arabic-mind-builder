import { useEffect, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { Keypad } from "../../components/Keypad";
import { ResultCard } from "../../components/ResultCard";
import { SynapsePulse } from "../../components/SynapsePulse";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useMentalMath } from "./useMentalMath";

const exercise = getExercise("mental-math")!;

export function MentalMathGame() {
  const {
    phase,
    problem,
    input,
    score,
    timeLeft,
    feedback,
    best,
    isNewBest,
    start,
    inputDigit,
    backspace,
    submit,
  } = useMentalMath();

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
              حل أكبر عدد من مسائل الجمع والطرح والضرب في 60 ثانية. اكتب الإجابة من الكيباد واضغط
              تأكيد.
            </p>
            <Button onClick={() => { unlockAudio(); play("start"); start(); }}>ابدأ التمرين</Button>
          </div>
        )}

        {phase === "playing" && (
          <div className="flex flex-col gap-6">
            <div
              className={`relative flex aspect-[3/2] w-full flex-col items-center justify-center gap-3 rounded-3xl bg-paper-raised shadow-card transition-colors duration-150 ${
                feedback === "wrong" ? "ring-2 ring-coral-500" : ""
              }`}
            >
              <SynapsePulse pulseKey={pulseKey} tone="amber" />
              <span className="font-numeric text-4xl font-bold text-teal-900" dir="ltr">
                {problem.a} {problem.operator} {problem.b}
              </span>
              <span className="font-numeric min-h-10 text-3xl font-semibold text-teal-700" dir="ltr">
                {input || "؟"}
              </span>
            </div>

            <Keypad
              onDigit={inputDigit}
              onBackspace={backspace}
              onSubmit={submit}
              submitDisabled={input === ""}
              disabled={!!feedback}
            />
          </div>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
