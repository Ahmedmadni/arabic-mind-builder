import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { ExerciseId } from "./exercises";

type LazyGame = LazyExoticComponent<ComponentType>;

function lazyNamed<TModule, TKey extends keyof TModule>(
  loader: () => Promise<TModule>,
  exportName: TKey,
): LazyGame {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] as ComponentType };
  });
}

/**
 * Keep each game behind a dynamic import so opening one exercise doesn't
 * eagerly load the implementation of every other game in the catalog.
 */
export const GAME_COMPONENTS: Record<ExerciseId, LazyGame> = {
  "digit-span": lazyNamed(() => import("../games/digitSpan/DigitSpanGame"), "DigitSpanGame"),
  sequence: lazyNamed(() => import("../games/sequence/SequenceGame"), "SequenceGame"),
  "card-match": lazyNamed(() => import("../games/cardMatch/CardMatchGame"), "CardMatchGame"),
  stroop: lazyNamed(() => import("../games/stroop/StroopGame"), "StroopGame"),
  "mental-math": lazyNamed(() => import("../games/mentalMath/MentalMathGame"), "MentalMathGame"),
  "reaction-time": lazyNamed(() => import("../games/reactionTime/ReactionTimeGame"), "ReactionTimeGame"),
  "word-recall": lazyNamed(() => import("../games/wordRecall/WordRecallGame"), "WordRecallGame"),
  "n-back": lazyNamed(() => import("../games/nBack/NBackGame"), "NBackGame"),
  schulte: lazyNamed(() => import("../games/schulte/SchulteGame"), "SchulteGame"),
  "odd-one-out": lazyNamed(() => import("../games/oddOneOut/OddOneOutGame"), "OddOneOutGame"),
  "go-no-go": lazyNamed(() => import("../games/goNoGo/GoNoGoGame"), "GoNoGoGame"),
  "mental-rotation": lazyNamed(() => import("../games/mentalRotation/MentalRotationGame"), "MentalRotationGame"),
  anagram: lazyNamed(() => import("../games/anagram/AnagramGame"), "AnagramGame"),
  "spatial-span": lazyNamed(() => import("../games/spatialSpan/SpatialSpanGame"), "SpatialSpanGame"),
  "trail-switch": lazyNamed(() => import("../games/trailSwitch/TrailSwitchGame"), "TrailSwitchGame"),
  "pattern-recall": lazyNamed(() => import("../games/patternRecall/PatternRecallGame"), "PatternRecallGame"),
  "symbol-code": lazyNamed(() => import("../games/symbolCode/SymbolCodeGame"), "SymbolCodeGame"),
  "rule-switch": lazyNamed(() => import("../games/ruleSwitch/RuleSwitchGame"), "RuleSwitchGame"),
  "rapid-count": lazyNamed(() => import("../games/rapidCount/RapidCountGame"), "RapidCountGame"),
  "reverse-span": lazyNamed(() => import("../games/reverseSpan/ReverseSpanGame"), "ReverseSpanGame"),
  "object-tracking": lazyNamed(() => import("../games/objectTracking/ObjectTrackingGame"), "ObjectTrackingGame"),
  "planning-tower": lazyNamed(() => import("../games/planningTower/PlanningTowerGame"), "PlanningTowerGame"),
  "rule-discovery": lazyNamed(() => import("../games/ruleDiscovery/RuleDiscoveryGame"), "RuleDiscoveryGame"),
};
