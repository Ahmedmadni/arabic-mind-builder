import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { useHistory } from "../../store/useHistory";
import { getDigitSpanStartLength } from "../../lib/adaptive";
import { recordCompletion } from "../../lib/recordCompletion";

export type DigitSpanPhase = "idle" | "showing" | "input" | "result";

const START_LENGTH = 3;
const DIGIT_ON_MS = 700;
const DIGIT_GAP_MS = 250;

function randomSequence(length: number): number[] {
  return Array.from({ length }, () => Math.floor(Math.random() * 10));
}

export function useDigitSpan() {
  const [phase, setPhase] = useState<DigitSpanPhase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [currentLength, setCurrentLength] = useState(START_LENGTH);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [bestCompleted, setBestCompleted] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const best = useBestScores((s) => s.getBest("digit-span"));

  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };
  useEffect(() => clearTimers, []);

  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    setPhase("showing");
    setRevealIndex(-1);
    setUserInput([]);

    seq.forEach((_, i) => {
      const onAt = i * (DIGIT_ON_MS + DIGIT_GAP_MS);
      const offAt = onAt + DIGIT_ON_MS;
      timeouts.current.push(setTimeout(() => setRevealIndex(i), onAt));
      timeouts.current.push(setTimeout(() => setRevealIndex(-1), offAt));
    });

    const finishAt = seq.length * (DIGIT_ON_MS + DIGIT_GAP_MS);
    timeouts.current.push(
      setTimeout(() => {
        setPhase("input");
      }, finishAt),
    );
  }, []);

  const start = useCallback(() => {
    const recent = useHistory.getState().getRecent("digit-span");
    const startLength = getDigitSpanStartLength(recent, START_LENGTH);
    setCurrentLength(startLength);
    setBestCompleted(0);
    setIsNewBest(false);
    const seq = randomSequence(startLength);
    setSequence(seq);
    playSequence(seq);
  }, [playSequence]);

  const finish = useCallback(
    (finalScore: number) => {
      clearTimers();
      const newBest = submitScore("digit-span", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("digit-span", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const inputDigit = useCallback(
    (digit: number) => {
      if (phase !== "input") return;
      const nextIndex = userInput.length;
      const expected = sequence[nextIndex];

      if (digit !== expected) {
        finish(bestCompleted);
        return;
      }

      const nextInput = [...userInput, digit];
      setUserInput(nextInput);

      if (nextInput.length === sequence.length) {
        setPhase("showing");
        const completedLength = sequence.length;
        setBestCompleted(completedLength);
        const nextLength = currentLength + 1;
        setCurrentLength(nextLength);
        const nextSeq = randomSequence(nextLength);
        setSequence(nextSeq);
        setUserInput([]);
        timeouts.current.push(setTimeout(() => playSequence(nextSeq), 500));
      }
    },
    [phase, userInput, sequence, bestCompleted, currentLength, finish, playSequence],
  );

  return {
    phase,
    sequence,
    revealIndex,
    userInput,
    currentLength,
    score: bestCompleted,
    best,
    isNewBest,
    start,
    inputDigit,
  };
}
