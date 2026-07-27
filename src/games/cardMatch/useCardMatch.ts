import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";

export type CardMatchPhase = "idle" | "playing" | "result";

const SYMBOLS = ["🧠", "⭐", "🔷", "🍀", "🎯", "🌙", "🔔", "🧩"];
const MISMATCH_DELAY_MS = 800;
const MATCH_DELAY_MS = 350;

export interface CardState {
  id: number;
  symbol: string;
  flipped: boolean;
  matched: boolean;
}

function shuffledDeck(): CardState[] {
  const pairs = [...SYMBOLS, ...SYMBOLS];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((symbol, id) => ({ id, symbol, flipped: false, matched: false }));
}

export function useCardMatch() {
  const [phase, setPhase] = useState<CardMatchPhase>("idle");
  const [cards, setCards] = useState<CardState[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const best = useBestScores((s) => s.getBest("card-match"));

  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };
  useEffect(() => clearTimers, []);

  const start = useCallback(() => {
    clearTimers();
    setCards(shuffledDeck());
    setFlippedIds([]);
    setMoves(0);
    setMatchedCount(0);
    setIsNewBest(false);
    setIsResolving(false);
    setPhase("playing");
  }, []);

  useEffect(() => {
    if (phase === "playing" && matchedCount === SYMBOLS.length && matchedCount > 0) {
      const t = setTimeout(() => {
        const newBest = submitScore("card-match", moves, "lower");
        setIsNewBest(newBest);
        recordCompletion("card-match", moves, { isNewBest: newBest });
        setPhase("result");
      }, 500);
      timeouts.current.push(t);
    }
  }, [matchedCount, phase, moves, submitScore]);

  const flipCard = useCallback(
    (id: number) => {
      if (phase !== "playing" || isResolving) return;
      const card = cards.find((c) => c.id === id);
      if (!card || card.flipped || card.matched) return;
      if (flippedIds.length === 2) return;

      const nextFlipped = [...flippedIds, id];
      setCards((prev) => prev.map((c) => (c.id === id ? { ...c, flipped: true } : c)));
      setFlippedIds(nextFlipped);

      if (nextFlipped.length === 2) {
        setIsResolving(true);
        setMoves((m) => m + 1);
        const [aId, bId] = nextFlipped;
        const a = cards.find((c) => c.id === aId)!;
        const b = bId === id ? card : cards.find((c) => c.id === bId)!;
        const isMatch = a.symbol === b.symbol;

        timeouts.current.push(
          setTimeout(
            () => {
              setCards((prev) =>
                prev.map((c) =>
                  c.id === aId || c.id === bId
                    ? { ...c, flipped: isMatch, matched: isMatch }
                    : c
                )
              );
              setFlippedIds([]);
              setIsResolving(false);
              if (isMatch) setMatchedCount((count) => count + 1);
            },
            isMatch ? MATCH_DELAY_MS : MISMATCH_DELAY_MS
          )
        );
      }
    },
    [phase, isResolving, cards, flippedIds]
  );

  return {
    phase,
    cards,
    moves,
    matchedCount,
    totalPairs: SYMBOLS.length,
    best,
    isNewBest,
    start,
    flipCard,
  };
}
