import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { ExerciseId } from "./exercises";

type GameModule = { default: ComponentType };
type GameLoader = () => Promise<GameModule>;
type LazyGame = LazyExoticComponent<ComponentType>;

function named<TModule, TKey extends keyof TModule>(
  loader: () => Promise<TModule>,
  exportName: TKey,
): GameLoader {
  return async () => {
    const mod = await loader();
    return { default: mod[exportName] as ComponentType };
  };
}

/**
 * One dynamic importer per exercise. Vite can turn these boundaries into
 * separate chunks instead of shipping all game implementations together.
 */
export const GAME_LOADERS: Record<ExerciseId, GameLoader> = {
  "digit-span": named(() => import("../games/digitSpan/DigitSpanGame"), "DigitSpanGame"),
  sequence: named(() => import("../games/sequence/SequenceGame"), "SequenceGame"),
  "card-match": named(() => import("../games/cardMatch/CardMatchGame"), "CardMatchGame"),
  stroop: named(() => import("../games/stroop/StroopGame"), "StroopGame"),
  "mental-math": named(() => import("../games/mentalMath/MentalMathGame"), "MentalMathGame"),
  "reaction-time": named(() => import("../games/reactionTime/ReactionTimeGame"), "ReactionTimeGame"),
  "word-recall": named(() => import("../games/wordRecall/WordRecallGame"), "WordRecallGame"),
  "n-back": named(() => import("../games/nBack/NBackGame"), "NBackGame"),
  schulte: named(() => import("../games/schulte/SchulteGame"), "SchulteGame"),
  "odd-one-out": named(() => import("../games/oddOneOut/OddOneOutGame"), "OddOneOutGame"),
  "go-no-go": named(() => import("../games/goNoGo/GoNoGoGame"), "GoNoGoGame"),
  "mental-rotation": named(() => import("../games/mentalRotation/MentalRotationGame"), "MentalRotationGame"),
  anagram: named(() => import("../games/anagram/AnagramGame"), "AnagramGame"),
  "spatial-span": named(() => import("../games/spatialSpan/SpatialSpanGame"), "SpatialSpanGame"),
  "trail-switch": named(() => import("../games/trailSwitch/TrailSwitchGame"), "TrailSwitchGame"),
  "pattern-recall": named(() => import("../games/patternRecall/PatternRecallGame"), "PatternRecallGame"),
  "symbol-code": named(() => import("../games/symbolCode/SymbolCodeGame"), "SymbolCodeGame"),
  "rule-switch": named(() => import("../games/ruleSwitch/RuleSwitchGame"), "RuleSwitchGame"),
  "rapid-count": named(() => import("../games/rapidCount/RapidCountGame"), "RapidCountGame"),
  "reverse-span": named(() => import("../games/reverseSpan/ReverseSpanGame"), "ReverseSpanGame"),
  "object-tracking": named(() => import("../games/objectTracking/ObjectTrackingGame"), "ObjectTrackingGame"),
  "planning-tower": named(() => import("../games/planningTower/PlanningTowerGame"), "PlanningTowerGame"),
  "rule-discovery": named(() => import("../games/ruleDiscovery/RuleDiscoveryGame"), "RuleDiscoveryGame"),
};

export const GAME_COMPONENTS = Object.fromEntries(
  Object.entries(GAME_LOADERS).map(([id, loader]) => [id, lazy(loader)]),
) as Record<ExerciseId, LazyGame>;

/**
 * Warm only the game the user is likely to open next. The browser/module
 * runtime reuses the same dynamic-import module when React.lazy renders it.
 */
export function preloadGame(id: ExerciseId): Promise<void> {
  return GAME_LOADERS[id]().then(() => undefined);
}
