import { useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { Keypad } from "../../components/Keypad";
import { ResultCard } from "../../components/ResultCard";
import { SynapsePulse } from "../../components/SynapsePulse";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useDigitSpan } from "./useDigitSpan";

const exercise = getExercise("digit-span")!;

export function DigitSpanGame() {
  const { phase, sequence, revealIndex, userInput, currentLength, score, best, isNewBest, start, resume, inputDigit } =
    useDigitSpan();

  const [pulseKey, setPulseKey] = useState(0);
  const prevScore = useRef(0);
  useEffect(() => {
    if (score > prevScore.current) {
      setPulseKey((k) => k + 1);
      play("correct");
    }
    prevScore.current = score;
  }, [score]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase !== "idle" && phase !== "result" && (
          <StatsBar level={currentLength} score={score} scoreLabel={exercise.scoreLabel} />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              هيتعرض عليك رقم رقم، احفظهم بالترتيب، وبعدين استرجعهم من الكيباد. كل ما تنجح، السلسلة
              بتزيد رقم. أول خطأ بينهي الجولة.
            </p>
            <Button onClick={() => { unlockAudio(); play("start"); start(); }}>ابدأ التمرين</Button>
          </div>
        )}

        {phase === "showing" && (
          <div className="relative mx-auto flex aspect-square w-full max-w-xs items-center justify-center rounded-3xl bg-paper-raised shadow-card">
            <span className="font-numeric text-7xl font-bold text-teal-900">
              {revealIndex >= 0 ? sequence[revealIndex] : ""}
            </span>
          </div>
        )}

        {phase === "paused" && (
          <section className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-7 text-ink-soft">توقفت الجولة أثناء إخفاء التطبيق. هنكرر نفس الأرقام من البداية بدون احتساب أي خطأ.</p>
            <Button onClick={resume}>إعادة عرض الجولة</Button>
          </section>
        )}

        {phase === "input" && (
          <div className="flex flex-col gap-8">
            <div className="relative mx-auto flex items-center gap-2.5 rounded-2xl bg-paper-raised px-5 py-4 shadow-card">
              <SynapsePulse pulseKey={pulseKey} />
              {sequence.map((_, i) => (
                <span
                  key={i}
                  className={`size-3 rounded-full transition-colors duration-200 ${
                    i < userInput.length ? "bg-teal-800" : "bg-teal-900/15"
                  }`}
                />
              ))}
            </div>
            <Keypad onDigit={inputDigit} />
          </div>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
