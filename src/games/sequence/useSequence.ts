import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { useHistory } from "../../store/useHistory";
import { getSequenceStartRounds } from "../../lib/adaptive";
import { recordCompletion } from "../../lib/recordCompletion";

export type SequencePhase = "idle" | "showing" | "input" | "paused" | "result";

export const PAD_COLORS = 4;
const STEP_ON_MS = 500;
const STEP_GAP_MS = 250;
const NEXT_ROUND_DELAY_MS = 700;

function randomStep(): number {
  return Math.floor(Math.random() * PAD_COLORS);
}

export function useSequence() {
  const [phase, setPhase] = useState<SequencePhase>("idle");
  const phaseRef = useRef<SequencePhase>("idle");
  const currentSequence = useRef<number[]>([]);
  const recorded = useRef(false);
  const setStatus = (next: SequencePhase) => { phaseRef.current = next; setPhase(next); };
  const [sequence, setSequence] = useState<number[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [wrongPad, setWrongPad] = useState<number | null>(null);
  const [bestCompleted, setBestCompleted] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const best = useBestScores((s) => s.getBest("sequence"));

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
    setActiveIndex(-1);
    setUserInput([]);

    seq.forEach((padIndex, i) => {
      const onAt = i * (STEP_ON_MS + STEP_GAP_MS);
      const offAt = onAt + STEP_ON_MS;
      timeouts.current.push(setTimeout(() => setActiveIndex(padIndex), onAt));
      timeouts.current.push(setTimeout(() => setActiveIndex(-1), offAt));
    });

    const finishAt = seq.length * (STEP_ON_MS + STEP_GAP_MS);
    timeouts.current.push(setTimeout(() => setStatus("input"), finishAt));
  }, [clearTimers]);

  useEffect(() => {
    const pauseOnHide = () => {
      if (!document.hidden || !["showing", "input"].includes(phaseRef.current)) return;
      clearTimers();
      setActiveIndex(-1);
      setStatus("paused");
    };
    document.addEventListener("visibilitychange", pauseOnHide);
    return () => document.removeEventListener("visibilitychange", pauseOnHide);
  }, [clearTimers]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused" || document.hidden) return;
    playSequence(currentSequence.current);
  }, [playSequence]);

  const start = useCallback(() => {
    clearTimers();
    recorded.current = false;
    setWrongPad(null);
    setBestCompleted(0);
    setIsNewBest(false);
    const recent = useHistory.getState().getRecent("sequence");
    const startRounds = getSequenceStartRounds(recent);
    const seq = Array.from({ length: startRounds }, () => randomStep());
    currentSequence.current = seq;
    setSequence(seq);
    playSequence(seq);
  }, [playSequence]);

  const finish = useCallback(
    (finalScore: number) => {
      if (recorded.current) return;
      recorded.current = true;
      clearTimers();
      const newBest = submitScore("sequence", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("sequence", finalScore, { isNewBest: newBest });
      setStatus("result");
    },
    [submitScore, clearTimers],
  );

  const pressPad = useCallback(
    (padIndex: number) => {
      if (phaseRef.current !== "input" || recorded.current) return;
      const nextIndex = userInput.length;
      const expected = sequence[nextIndex];

      if (padIndex !== expected) {
        setWrongPad(padIndex);
        finish(bestCompleted);
        timeouts.current.push(setTimeout(() => setWrongPad(null), 400));
        return;
      }

      const nextInput = [...userInput, padIndex];
      setUserInput(nextInput);

      if (nextInput.length === sequence.length) {
        setStatus("showing");
        const completedLength = sequence.length;
        setBestCompleted(completedLength);
        const nextSeq = [...sequence, randomStep()];
        currentSequence.current = nextSeq;
        setSequence(nextSeq);
        setUserInput([]);
        timeouts.current.push(setTimeout(() => playSequence(nextSeq), NEXT_ROUND_DELAY_MS));
      }
    },
    [phase, userInput, sequence, bestCompleted, finish, playSequence],
  );

  return {
    phase,
    activeIndex,
    wrongPad,
    round: sequence.length,
    score: bestCompleted,
    best,
    isNewBest,
    start,
    resume,
    pressPad,
  };
}
