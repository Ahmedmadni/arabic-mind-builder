import { Navigate, useParams } from "@tanstack/react-router";

import { getExercise } from "../lib/exercises";
import { DigitSpanGame } from "../games/digitSpan/DigitSpanGame";
import { SequenceGame } from "../games/sequence/SequenceGame";
import { CardMatchGame } from "../games/cardMatch/CardMatchGame";
import { StroopGame } from "../games/stroop/StroopGame";
import { MentalMathGame } from "../games/mentalMath/MentalMathGame";
import { ReactionTimeGame } from "../games/reactionTime/ReactionTimeGame";
import { WordRecallGame } from "../games/wordRecall/WordRecallGame";
import { NBackGame } from "../games/nBack/NBackGame";
import { SchulteGame } from "../games/schulte/SchulteGame";
import { OddOneOutGame } from "../games/oddOneOut/OddOneOutGame";
import { GoNoGoGame } from "../games/goNoGo/GoNoGoGame";
import { MentalRotationGame } from "../games/mentalRotation/MentalRotationGame";
import { AnagramGame } from "../games/anagram/AnagramGame";
import { SpatialSpanGame } from "../games/spatialSpan/SpatialSpanGame";
import { TrailSwitchGame } from "../games/trailSwitch/TrailSwitchGame";
import { PatternRecallGame } from "../games/patternRecall/PatternRecallGame";
import { SymbolCodeGame } from "../games/symbolCode/SymbolCodeGame";
import { RuleSwitchGame } from "../games/ruleSwitch/RuleSwitchGame";
import { RapidCountGame } from "../games/rapidCount/RapidCountGame";
import { ReverseSpanGame } from "../games/reverseSpan/ReverseSpanGame";
import { ObjectTrackingGame } from "../games/objectTracking/ObjectTrackingGame";
import { PlanningTowerGame } from "../games/planningTower/PlanningTowerGame";
import { RuleDiscoveryGame } from "../games/ruleDiscovery/RuleDiscoveryGame";

const GAME_COMPONENTS = {
  "digit-span": DigitSpanGame,
  sequence: SequenceGame,
  "card-match": CardMatchGame,
  stroop: StroopGame,
  "mental-math": MentalMathGame,
  "reaction-time": ReactionTimeGame,
  "word-recall": WordRecallGame,
  "n-back": NBackGame,
  schulte: SchulteGame,
  "odd-one-out": OddOneOutGame,
  "go-no-go": GoNoGoGame,
  "mental-rotation": MentalRotationGame,
  anagram: AnagramGame,
  "spatial-span": SpatialSpanGame,
  "trail-switch": TrailSwitchGame,
  "pattern-recall": PatternRecallGame,
  "symbol-code": SymbolCodeGame,
  "rule-switch": RuleSwitchGame,
  "rapid-count": RapidCountGame,
  "reverse-span": ReverseSpanGame,
  "object-tracking": ObjectTrackingGame,
  "planning-tower": PlanningTowerGame,
  "rule-discovery": RuleDiscoveryGame,
} as const;

export function PlayPage() {
  const { id } = useParams({ from: "/play/$id" });
  const exercise = getExercise(id);

  if (!exercise) return <Navigate to="/" replace />;

  const GameComponent = GAME_COMPONENTS[exercise.id];
  return <div className="brainy-game-viewport"><GameComponent /></div>;
}
