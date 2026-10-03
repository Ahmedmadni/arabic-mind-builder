import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";

export type CardMatchPhase = "idle" | "playing" | "paused" | "result";

const SYMBOLS = ["🧠", "⭐", "🔷", "🍀", "🎯", "🌙", "🔔", "🧩"];
const MISMATCH_DELAY_MS = 800;
const MATCH_DELAY_MS = 350;
const COMPLETION_DELAY_MS = 500;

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
  const [moves, setMoves] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  // Synchronous refs make two clicks in the same React event batch atomic:
  // state alone may still contain the old deck/selected card list.
  const phaseRef = useRef<CardMatchPhase>("idle");
  const cardsRef = useRef<CardState[]>([]);
  const selectedRef = useRef<number[]>([]);
  const resolvingRef = useRef(false);
  const movesRef = useRef(0);
  const matchedRef = useRef(0);
  const completedRef = useRef(false);
  const recordedRef = useRef(false);
  const generationRef = useRef(0);
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  const submitScore = useBestScores((s) => s.submitScore);
  const best = useBestScores((s) => s.getBest("card-match"));

  const clearTimers = useCallback(() => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const updatePhase = (next: CardMatchPhase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const finish = useCallback(() => {
    if (
      recordedRef.current || !completedRef.current ||
      matchedRef.current !== SYMBOLS.length ||
      phaseRef.current !== "playing" || document.hidden
    ) return;
    recordedRef.current = true;
    const finalMoves = movesRef.current;
    const newBest = submitScore("card-match", finalMoves, "lower");
    setIsNewBest(newBest);
    recordCompletion("card-match", finalMoves, { isNewBest: newBest });
    updatePhase("result");
  }, [submitScore]);

  const pause = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    generationRef.current += 1;
    clearTimers();
    // Do not reveal unmatched cards to users while the WebView is hidden.
    // A move already committed still counts toward the score.
    const concealed = cardsRef.current.map((card) =>
      card.matched ? card : { ...card, flipped: false },
    );
    cardsRef.current = concealed;
    setCards(concealed);
    selectedRef.current = [];
    resolvingRef.current = false;
    setIsResolving(false);
    phaseRef.current = "paused";
    setPhase("paused");
  }, [clearTimers]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", pause);
    };
  }, [pause]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused" || document.hidden) return;
    updatePhase("playing");
    // If the last pair was solved just before pagehide, a cancelled result
    // animation must not permanently strand a completed game.
    if (completedRef.current) finish();
  }, [finish]);

  const start = useCallback(() => {
    if (document.hidden) return;
    generationRef.current += 1;
    clearTimers();
    const deck = shuffledDeck();
    cardsRef.current = deck;
    selectedRef.current = [];
    resolvingRef.current = false;
    movesRef.current = 0;
    matchedRef.current = 0;
    completedRef.current = false;
    recordedRef.current = false;
    setCards(deck);
    setMoves(0);
    setMatchedCount(0);
    setIsNewBest(false);
    setIsResolving(false);
    updatePhase("playing");
  }, [clearTimers]);

  const flipCard = useCallback((id: number) => {
    if (
      phaseRef.current !== "playing" ||
      resolvingRef.current ||
      completedRef.current ||
      document.hidden
    ) return;
    const card = cardsRef.current.find((candidate) => candidate.id === id);
    if (!card || card.flipped || card.matched || selectedRef.current.length >= 2) return;

    const nextCards = cardsRef.current.map((candidate) =>
      candidate.id === id ? { ...candidate, flipped: true } : candidate
    );
    cardsRef.current = nextCards;
    setCards(nextCards);
    selectedRef.current = [...selectedRef.current, id];
    if (selectedRef.current.length !== 2) return;

    resolvingRef.current = true;
    setIsResolving(true);
    movesRef.current += 1;
    setMoves(movesRef.current);

    const [firstId, secondId] = selectedRef.current;
    const first = nextCards.find((candidate) => candidate.id === firstId)!;
    const second = nextCards.find((candidate) => candidate.id === secondId)!;
    const match = first.symbol === second.symbol;
    const generation = generationRef.current;

    const timer = setTimeout(() => {
      if (generation !== generationRef.current || phaseRef.current !== "playing") return;
      const updated = cardsRef.current.map((candidate) =>
        candidate.id === firstId || candidate.id === secondId
          ? { ...candidate, flipped: match, matched: match }
          : candidate
      );
      cardsRef.current = updated;
      setCards(updated);
      selectedRef.current = [];
      resolvingRef.current = false;
      setIsResolving(false);
      if (!match) return;

      matchedRef.current += 1;
      setMatchedCount(matchedRef.current);
      if (matchedRef.current !== SYMBOLS.length) return;

      // Schedule once from the final resolved pair, not an effect that can
      // run repeatedly during StrictMode re-renders.
      completedRef.current = true;
      timeouts.current.push(setTimeout(() => {
        if (generation !== generationRef.current || phaseRef.current !== "playing") return;
        if (document.hidden) {
          pause();
          return;
        }
        finish();
      }, COMPLETION_DELAY_MS));
    }, match ? MATCH_DELAY_MS : MISMATCH_DELAY_MS);
    timeouts.current.push(timer);
  }, [finish, pause]);

  return {
    phase,
    cards,
    moves,
    matchedCount,
    totalPairs: SYMBOLS.length,
    isResolving,
    best,
    isNewBest,
    start,
    resume,
    flipCard,
  };
}
