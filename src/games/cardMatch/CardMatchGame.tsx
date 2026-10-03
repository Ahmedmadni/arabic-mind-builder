import { useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { StatsBar } from "../../components/StatsBar";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { SynapsePulse } from "../../components/SynapsePulse";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useCardMatch } from "./useCardMatch";

const exercise = getExercise("card-match")!;

export function CardMatchGame() {
  const { phase, cards, moves, matchedCount, totalPairs, isResolving, best, isNewBest, start, resume, flipCard } =
    useCardMatch();

  const [pulseKey, setPulseKey] = useState(0);
  const prevMatched = useRef(0);
  useEffect(() => {
    if (matchedCount > prevMatched.current) {
      setPulseKey((k) => k + 1);
      play("correct");
    }
    prevMatched.current = matchedCount;
  }, [matchedCount]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {(phase === "playing" || phase === "paused") && (
          <StatsBar level={`${matchedCount}/${totalPairs}`} score={moves} scoreLabel={exercise.scoreLabel} />
        )}

        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              اقلب بطاقتين في كل مرة، ولاقي الرمزين المتطابقين. حاول توصل لكل الأزواج الثمانية بأقل
              عدد ممكن من الحركات.
            </p>
            <Button onClick={() => { unlockAudio(); play("start"); start(); }}>ابدأ التمرين</Button>
          </div>
        )}

        {phase === "paused" && (
          <section className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <h2 className="font-display text-lg font-bold text-teal-900">الجولة متوقفة مؤقتًا</h2>
            <p className="text-sm leading-7 text-ink-soft">
              أخفينا البطاقات غير المكتملة عند مغادرة التطبيق. الأزواج التي اكتشفتها محفوظة،
              والحركات التي نفذتها محتسبة. تقدر تكمل بدون إعادة اللعبة.
            </p>
            <Button onClick={resume}>متابعة البطاقات</Button>
          </section>
        )}

        {phase === "playing" && (
          <div className="relative mx-auto grid w-full max-w-sm grid-cols-4 gap-2 sm:gap-2.5">
            <SynapsePulse pulseKey={pulseKey} tone="teal" />
            {cards.map((card) => {
              const isRevealed = card.flipped || card.matched;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => flipCard(card.id)}
                  aria-label={isRevealed ? card.symbol : "بطاقة مقلوبة"}
                  disabled={isRevealed || isResolving}
                  className="aspect-square [perspective:600px]"
                >
                  <span
                    className={`relative flex size-full items-center justify-center rounded-xl text-xl shadow-card transition-all duration-300 [transform-style:preserve-3d] sm:text-2xl ${
                      isRevealed ? "[transform:rotateY(180deg)]" : ""
                    } ${card.matched ? "opacity-50" : ""}`}
                  >
                    <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-teal-900 [backface-visibility:hidden]">
                      <span className="size-2.5 rounded-full bg-paper/25" />
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-paper-raised [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      {card.symbol}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {phase === "result" && (
          <ResultCard exercise={exercise} score={moves} best={best} isNewBest={isNewBest} onRetry={start} />
        )}
      </main>
    </div>
  );
}
