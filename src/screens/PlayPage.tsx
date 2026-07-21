import { Navigate, useParams } from "@tanstack/react-router";

import { getExercise } from "../lib/exercises";
import { DigitSpanGame } from "../games/digitSpan/DigitSpanGame";
import { SequenceGame } from "../games/sequence/SequenceGame";
import { CardMatchGame } from "../games/cardMatch/CardMatchGame";
import { StroopGame } from "../games/stroop/StroopGame";
import { MentalMathGame } from "../games/mentalMath/MentalMathGame";

const GAME_COMPONENTS = {
  "digit-span": DigitSpanGame,
  sequence: SequenceGame,
  "card-match": CardMatchGame,
  stroop: StroopGame,
  "mental-math": MentalMathGame,
} as const;

export function PlayPage() {
  const { id } = useParams({ from: "/play/$id" });
  const exercise = getExercise(id);

  if (!exercise) return <Navigate to="/" replace />;

  const GameComponent = GAME_COMPONENTS[exercise.id];
  return <GameComponent />;
}
