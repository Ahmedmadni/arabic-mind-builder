import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";
import { makeStroopRound } from "./round";
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";

export type StroopPhase = "idle" | "playing" | "result";

const ROUND_SECONDS = 30;

export function useStroop() {
  const [phase, setPhase] = useState<StroopPhase>("idle");
  const [wordId, setWordId] = useState(0);
  const [inkId, setInkId] = useState(1);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const deadlineAtRef = useRef(0);
  const lockedRef = useRef(false);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBestLocal] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const finishedRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setBestLocal(getBest("stroop"));
  }, [getBest]);

  useEffect(() => {
    return () => {
      if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    };
  }, []);

  const finish = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      lockedRef.current = true;
      if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current);
      feedbackTimeout.current = null;
      const newBest = submitScore("stroop", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("stroop", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const { timeLeft, startTimer } = useDeadlineTimer(ROUND_SECONDS, () => finish(scoreRef.current));

  const start = useCallback(() => {
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current);
    feedbackTimeout.current = null;
    finishedRef.current = false;
    lockedRef.current = false;
    scoreRef.current = 0;
    deadlineAtRef.current = Date.now() + ROUND_SECONDS * 1000;
    setScore(0);
    setIsNewBest(false);
    setFeedback(null);
    const round = makeStroopRound();
    setWordId(round.wordId);
    setInkId(round.inkId);
    setPhase("playing");
    startTimer();
  }, [startTimer]);

  const answer = useCallback(
    (chosenInkId: number) => {
      if (phase !== "playing" || finishedRef.current || document.hidden) return;
      // Deadline expiry takes precedence even while a feedback lock is pending:
      // browser timer throttling must not extend the 30-second session.
      if (timeLeft === 0 || Date.now() >= deadlineAtRef.current) {
        finish(scoreRef.current);
        return;
      }
      if (lockedRef.current) return;
      lockedRef.current = true;
      const correct = chosenInkId === inkId;
      scoreRef.current += correct ? 1 : -1;
      setScore(scoreRef.current);
      setFeedback(correct ? "correct" : "wrong");
      if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current);
      feedbackTimeout.current = setTimeout(() => {
        if (finishedRef.current) return;
        lockedRef.current = false;
        setFeedback(null);
      }, 250);

      const round = makeStroopRound(inkId);
      setWordId(round.wordId);
      setInkId(round.inkId);
    },
    [phase, inkId, timeLeft, finish],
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
