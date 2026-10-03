import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { useHistory } from "../../store/useHistory";
import { getMentalMathTier, type MathTier } from "../../lib/adaptive";
import { recordCompletion } from "../../lib/recordCompletion";
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";

export type MentalMathPhase = "idle" | "playing" | "result";
export type Operator = "+" | "-" | "×";

const ROUND_SECONDS = 60;
const MAX_ANSWER_DIGITS = 4;

export interface Problem {
  a: number;
  b: number;
  operator: Operator;
  answer: number;
}

const TIER_RANGES: Record<MathTier, { add: [number, number]; mul: [number, number] }> = {
  easy: { add: [5, 30], mul: [2, 6] },
  medium: { add: [10, 89], mul: [2, 12] },
  hard: { add: [30, 199], mul: [5, 15] },
};

function randomInRange([min, max]: [number, number]): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function generateProblem(tier: MathTier): Problem {
  const { add, mul } = TIER_RANGES[tier];
  const operator: Operator = (["+", "-", "×"] as const)[Math.floor(Math.random() * 3)];

  if (operator === "+") {
    const a = randomInRange(add);
    const b = randomInRange(add);
    return { a, b, operator, answer: a + b };
  }
  if (operator === "-") {
    const a = randomInRange([add[0] * 2, add[1] * 2 + 20]);
    const b = 1 + Math.floor(Math.random() * a);
    return { a, b, operator, answer: a - b };
  }
  const a = randomInRange(mul);
  const b = randomInRange(mul);
  return { a, b, operator, answer: a * b };
}

export function useMentalMath() {
  const [phase, setPhase] = useState<MentalMathPhase>("idle");
  const [problem, setProblem] = useState<Problem>(() => generateProblem("medium"));
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBestLocal] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const finishedRef = useRef(false);
  const phaseRef = useRef<MentalMathPhase>("idle");
  const scoreRef = useRef(0);
  const inputRef = useRef("");
  const deadlineRef = useRef(0);
  const responseLockedRef = useRef(false);
  const generationRef = useRef(0);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const tierRef = useRef<MathTier>("medium");
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setBestLocal(getBest("mental-math"));
  }, [getBest]);

  useEffect(() => {
    return () => {
      if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    };
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    phaseRef.current = "result";
    responseLockedRef.current = true;
    generationRef.current += 1;
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current);
    feedbackTimeout.current = null;
    const finalScore = scoreRef.current;
    const newBest = submitScore("mental-math", finalScore, "higher");
    setIsNewBest(newBest);
    recordCompletion("mental-math", finalScore, { isNewBest: newBest });
    setPhase("result");
  }, [submitScore]);

  const { timeLeft, startTimer } = useDeadlineTimer(ROUND_SECONDS, finish);

  const start = useCallback(() => {
    if (document.hidden) return;
    generationRef.current += 1;
    finishedRef.current = false;
    phaseRef.current = "playing";
    responseLockedRef.current = false;
    scoreRef.current = 0;
    inputRef.current = "";
    deadlineRef.current = Date.now() + ROUND_SECONDS * 1000;
    if (feedbackTimeout.current !== null) clearTimeout(feedbackTimeout.current);
    feedbackTimeout.current = null;
    const recent = useHistory.getState().getRecent("mental-math");
    tierRef.current = getMentalMathTier(recent);
    setScore(0);
    setIsNewBest(false);
    setFeedback(null);
    setInput("");
    setProblem(generateProblem(tierRef.current));
    setPhase("playing");
    startTimer();
  }, [startTimer]);

  const inputDigit = useCallback((digit: number) => {
    if (phaseRef.current !== "playing" || responseLockedRef.current || document.hidden) return;
    if (!Number.isInteger(digit) || digit < 0 || digit > 9) return;
    if (Date.now() >= deadlineRef.current) {
      finish();
      return;
    }
    if (inputRef.current.length >= MAX_ANSWER_DIGITS) return;
    inputRef.current += String(digit);
    setInput(inputRef.current);
  }, [finish]);

  const backspace = useCallback(() => {
    if (phaseRef.current !== "playing" || responseLockedRef.current || document.hidden) return;
    if (Date.now() >= deadlineRef.current) {
      finish();
      return;
    }
    inputRef.current = inputRef.current.slice(0, -1);
    setInput(inputRef.current);
  }, [finish]);

  const submit = useCallback(() => {
    if (phaseRef.current !== "playing" || finishedRef.current || document.hidden) return;
    if (Date.now() >= deadlineRef.current) {
      finish();
      return;
    }
    if (responseLockedRef.current || inputRef.current === "") return;
    responseLockedRef.current = true;
    const correct = Number(inputRef.current) === problem.answer;
    if (correct) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }
    setFeedback(correct ? "correct" : "wrong");
    const generation = generationRef.current;
    feedbackTimeout.current = setTimeout(() => {
      if (finishedRef.current || generation !== generationRef.current) return;
      inputRef.current = "";
      setInput("");
      setProblem(generateProblem(tierRef.current));
      setFeedback(null);
      responseLockedRef.current = false;
      feedbackTimeout.current = null;
    }, 500);
  }, [finish, problem.answer]);

  return {
    phase,
    problem,
    input,
    score,
    timeLeft,
    feedback,
    best,
    isNewBest,
    start,
    inputDigit,
    backspace,
    submit,
  };
}
