import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";
import { STROOP_COLORS } from "./colors";

export type StroopPhase = "idle" | "playing" | "result";

const ROUND_SECONDS = 30;

function nextRound(prevInkId?: number) {
  const wordId = Math.floor(Math.random() * STROOP_COLORS.length);
  let inkId = Math.floor(Math.random() * STROOP_COLORS.length);
  while (inkId === wordId || inkId === prevInkId) {
    inkId = Math.floor(Math.random() * STROOP_COLORS.length);
  }
  return { wordId, inkId };
}

export function useStroop() {
  const [phase, setPhase] = useState<StroopPhase>("idle");
  const [wordId, setWordId] = useState(0);
  const [inkId, setInkId] = useState(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBestLocal] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const finishedRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setBestLocal(getBest("stroop"));
  }, [getBest]);

  useEffect(() => {
    return () => {
      if (interval.current) clearInterval(interval.current);
      if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    };
  }, []);

  const finish = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (interval.current) clearInterval(interval.current);
      const newBest = submitScore("stroop", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("stroop", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const start = useCallback(() => {
    finishedRef.current = false;
    if (interval.current) clearInterval(interval.current);
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setIsNewBest(false);
    setFeedback(null);
    const round = nextRound();
    setWordId(round.wordId);
    setInkId(round.inkId);
    setPhase("playing");

    interval.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (interval.current) clearInterval(interval.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    if (phase === "playing" && timeLeft === 0) {
      finish(score);
    }
  }, [timeLeft, phase, finish, score]);

  const answer = useCallback(
    (chosenInkId: number) => {
      if (phase !== "playing" || timeLeft === 0 || feedback) return;
      const correct = chosenInkId === inkId;
      setScore((s) => s + (correct ? 1 : -1));
      setFeedback(correct ? "correct" : "wrong");
      if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
      feedbackTimeout.current = setTimeout(() => setFeedback(null), 250);

      const round = nextRound(inkId);
      setWordId(round.wordId);
      setInkId(round.inkId);
    },
    [phase, inkId, timeLeft, feedback],
  );

  return {
    phase,
    wordId,
    inkId,
    score,
    timeLeft,
    feedback,
    best,
    isNewBest,
    start,
    answer,
  };
}
