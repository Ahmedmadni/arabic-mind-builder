import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { useHistory } from "../../store/useHistory";
import { getSequenceStartRounds } from "../../lib/adaptive";
import { recordCompletion } from "../../lib/recordCompletion";

export type SequencePhase = "idle" | "showing" | "input" | "result";

export const PAD_COLORS = 4;
const STEP_ON_MS = 500;
const STEP_GAP_MS = 250;
const NEXT_ROUND_DELAY_MS = 700;

function randomStep(): number {
  return Math.floor(Math.random() * PAD_COLORS);
}

export function useSequence() {
  const [phase, setPhase] = useState<SequencePhase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [wrongPad, setWrongPad] = useState<number | null>(null);
  const [bestCompleted, setBestCompleted] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const best = useBestScores((s) => s.getBest("sequence"));

  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };
  useEffect(() => clearTimers, []);

  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    setPhase("showing");
    setActiveIndex(-1);
    setUserInput([]);

    seq.forEach((padIndex, i) => {
      const onAt = i * (STEP_ON_MS + STEP_GAP_MS);
      const offAt = onAt + STEP_ON_MS;
      timeouts.current.push(setTimeout(() => setActiveIndex(padIndex), onAt));
      timeouts.current.push(setTimeout(() => setActiveIndex(-1), offAt));
    });

    const finishAt = seq.length * (STEP_ON_MS + STEP_GAP_MS);
    timeouts.current.push(setTimeout(() => setPhase("input"), finishAt));
  }, []);

  const start = useCallback(() => {
    setWrongPad(null);
    setBestCompleted(0);
    setIsNewBest(false);
    const recent = useHistory.getState().getRecent("sequence");
    const startRounds = getSequenceStartRounds(recent);
    const seq = Array.from({ length: startRounds }, () => randomStep());
    setSequence(seq);
    playSequence(seq);
  }, [playSequence]);

  const finish = useCallback(
    (finalScore: number) => {
      clearTimers();
      const newBest = submitScore("sequence", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("sequence", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const pressPad = useCallback(
    (padIndex: number) => {
      if (phase !== "input") return;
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
        setPhase("showing");
        const completedLength = sequence.length;
        setBestCompleted(completedLength);
        const nextSeq = [...sequence, randomStep()];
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
    pressPad,
  };
}
