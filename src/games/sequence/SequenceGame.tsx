import { useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { SynapsePulse } from "../../components/SynapsePulse";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useSequence } from "./useSequence";

const exercise = getExercise("sequence")!;

const PADS = [
  { id: 0, symbol: "●", base: "bg-teal-900", lit: "bg-teal-700" },
  { id: 1, symbol: "▲", base: "bg-teal-500", lit: "bg-teal-500/70" },
  { id: 2, symbol: "■", base: "bg-amber-500", lit: "bg-amber-600" },
  { id: 3, symbol: "◆", base: "bg-coral-500", lit: "bg-coral-600" },
];

export function SequenceGame() {
  const { phase, activeIndex, wrongPad, round, score, best, isNewBest, start, resume, pressPad } = useSequence();

  const [pulseKey, setPulseKey] = useState(0);
  const prevScore = useRef(0);
  useEffect(() => {
    if (score > prevScore.current) {
      setPulseKey((k) => k + 1);
      play("correct");
    }
    prevScore.current = score;
  }, [score]);

  useEffect(() => {
    if (wrongPad !== null) play("wrong");
  }, [wrongPad]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase !== "idle" && phase !== "result" && (
          <StatsBar level={round} score={score} scoreLabel={exercise.scoreLabel} />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              راقب تسلسل الألوان والرموز وكرّره بنفس الترتيب بالضغط على المربعات. كل جولة بيتضاف عنصر جديد
              للتسلسل. الرموز بتساعدك تميّز المربعات حتى لو بعض الألوان متشابهة بالنسبالك.
            </p>
            <Button onClick={() => { unlockAudio(); play("start"); start(); }}>ابدأ التمرين</Button>
          </div>
        )}

        {phase === "paused" && (
          <section className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-7 text-ink-soft">توقف العرض أثناء إخفاء التطبيق. هنكرر نفس تسلسل الألوان بدون احتساب خطأ.</p>
            <Button onClick={resume}>إعادة عرض الجولة</Button>
          </section>
        )}

        {(phase === "showing" || phase === "input") && (
          <div className="relative mx-auto grid w-full max-w-xs grid-cols-2 gap-3">
            <SynapsePulse pulseKey={pulseKey} />
            {PADS.map((pad) => {
              const isActive = activeIndex === pad.id;
              const isWrong = wrongPad === pad.id;
              return (
                <button
                  key={pad.id}
                  type="button"
                  aria-label={`لون ${pad.id + 1}`}
                  disabled={phase !== "input"}
                  onClick={() => pressPad(pad.id)}
                  className={`relative aspect-square rounded-3xl shadow-card transition-all duration-150 ease-out disabled:cursor-default ${
                    isWrong ? "bg-coral-600" : isActive ? pad.lit : pad.base
                  } ${isActive ? "scale-95 brightness-125" : "scale-100"} ${
                    phase === "input" ? "hover:brightness-110 active:scale-95" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center text-4xl font-black text-teal-950/70"
                  >
                    {pad.symbol}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={score} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
