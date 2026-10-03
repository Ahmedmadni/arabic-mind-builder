import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { useHistory } from "../../store/useHistory";
import { getDigitSpanStartLength } from "../../lib/adaptive";
import { recordCompletion } from "../../lib/recordCompletion";

export type DigitSpanPhase = "idle" | "showing" | "input" | "paused" | "result";

const START_LENGTH = 3;
const DIGIT_ON_MS = 700;
const DIGIT_GAP_MS = 250;

function randomSequence(length: number): number[] {
  return Array.from({ length }, () => Math.floor(Math.random() * 10));
}

export function useDigitSpan() {
  const [phase, setPhase] = useState<DigitSpanPhase>("idle");
  const phaseRef = useRef<DigitSpanPhase>("idle");
  const currentSequence = useRef<number[]>([]);
  // React can batch multiple touch/keypad events before a render.
  // Keep authoritative progress in refs so no input is lost or repeated.
  const inputRef = useRef<number[]>([]);
  const completedRef = useRef(0);
  const recorded = useRef(false);
  const setStatus = (next: DigitSpanPhase) => { phaseRef.current = next; setPhase(next); };
  const [sequence, setSequence] = useState<number[]>([]);
  const [currentLength, setCurrentLength] = useState(START_LENGTH);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [bestCompleted, setBestCompleted] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const best = useBestScores((s) => s.getBest("digit-span"));

  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = useCallback(() => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    currentSequence.current = seq;
    setStatus("showing");
    setRevealIndex(-1);
    inputRef.current = [];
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
        setStatus("input");
      }, finishAt),
    );
  }, [clearTimers]);

  useEffect(() => {
    const pauseGame = () => {
      if (!["showing", "input"].includes(phaseRef.current)) return;
      clearTimers();
      setRevealIndex(-1);
      setStatus("paused");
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
  }, [clearTimers]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused" || document.hidden) return;
    playSequence(currentSequence.current);
  }, [playSequence]);

  const start = useCallback(() => {
    if (document.hidden) return;
    clearTimers();
    recorded.current = false;
    inputRef.current = [];
    completedRef.current = 0;
    const recent = useHistory.getState().getRecent("digit-span");
    const startLength = getDigitSpanStartLength(recent, START_LENGTH);
    setCurrentLength(startLength);
    setBestCompleted(0);
    setIsNewBest(false);
    const seq = randomSequence(startLength);
    currentSequence.current = seq;
    setSequence(seq);
    playSequence(seq);
  }, [playSequence]);

  const finish = useCallback(
    (finalScore: number) => {
      if (recorded.current) return;
      recorded.current = true;
      clearTimers();
      const newBest = submitScore("digit-span", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("digit-span", finalScore, { isNewBest: newBest });
      setStatus("result");
    },
    [submitScore, clearTimers],
  );

  const inputDigit = useCallback(
    (digit: number) => {
      if (phaseRef.current !== "input" || recorded.current || document.hidden) return;
      if (!Number.isInteger(digit) || digit < 0 || digit > 9) return;
      const active = currentSequence.current;
      const nextIndex = inputRef.current.length;
      if (nextIndex >= active.length) return;
      if (digit !== active[nextIndex]) {
        finish(completedRef.current);
        return;
      }

      const nextInput = [...inputRef.current, digit];
      inputRef.current = nextInput;
      setUserInput(nextInput);

      if (nextInput.length === active.length) {
        setStatus("showing");
        const completedLength = active.length;
        completedRef.current = completedLength;
        setBestCompleted(completedLength);
        const nextLength = completedLength + 1;
        setCurrentLength(nextLength);
        const nextSeq = randomSequence(nextLength);
        currentSequence.current = nextSeq;
        setSequence(nextSeq);
        inputRef.current = [];
        setUserInput([]);
        timeouts.current.push(setTimeout(() => playSequence(nextSeq), 500));
      }
    },
    [finish, playSequence],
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
    resume,
    inputDigit,
  };
}
