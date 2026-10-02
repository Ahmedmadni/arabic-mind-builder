import { useCallback, useEffect, useRef, useState } from "react";
import { useBestScores } from "../../store/useBestScores";
import { useHistory } from "../../store/useHistory";
import { getMentalMathTier, type MathTier } from "../../lib/adaptive";
import { recordCompletion } from "../../lib/recordCompletion";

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
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [best, setBestLocal] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const finishedRef = useRef(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  const tierRef = useRef<MathTier>("medium");
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setBestLocal(getBest("mental-math"));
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
      if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
      const newBest = submitScore("mental-math", finalScore, "higher");
      setIsNewBest(newBest);
      recordCompletion("mental-math", finalScore, { isNewBest: newBest });
      setPhase("result");
    },
    [submitScore],
  );

  const start = useCallback(() => {
    finishedRef.current = false;
    if (interval.current) clearInterval(interval.current);
    if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    const recent = useHistory.getState().getRecent("mental-math");
    tierRef.current = getMentalMathTier(recent);
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setIsNewBest(false);
    setFeedback(null);
    setInput("");
    setProblem(generateProblem(tierRef.current));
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

  const inputDigit = useCallback(
    (digit: number) => {
      if (phase !== "playing" || feedback) return;
      setInput((prev) => (prev.length >= MAX_ANSWER_DIGITS ? prev : prev + String(digit)));
    },
    [phase, feedback],
  );

  const backspace = useCallback(() => {
    if (phase !== "playing" || feedback) return;
    setInput((prev) => prev.slice(0, -1));
  }, [phase, feedback]);

  const submit = useCallback(() => {
    if (phase !== "playing" || feedback || input === "") return;
    const correct = Number(input) === problem.answer;
    setFeedback(correct ? "correct" : "wrong");
    if (correct) setScore((s) => s + 1);

    feedbackTimeout.current = setTimeout(() => {
      setFeedback(null);
      setInput("");
      setProblem(generateProblem(tierRef.current));
    }, 500);
  }, [phase, feedback, input, problem]);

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
