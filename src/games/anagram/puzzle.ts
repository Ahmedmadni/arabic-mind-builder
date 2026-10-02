const WORDS = [
  "كتاب", "قلم", "شمس", "قمر", "بحر", "جبل", "نهر", "زهرة",
  "طائر", "سمكة", "مطر", "ثلج", "ريح", "نجم", "شجرة", "باب",
  "نافذة", "مدرسة", "طريق", "مدينة", "قرية", "عائلة", "صديق",
  "حلم", "أمل", "فرح", "سلام", "حب", "نور", "ظل", "صوت", "لون",
] as const;

export interface AnagramPuzzle {
  target: string;
  scrambled: string[];
  options: string[];
}

/** Clamp mocked or malformed RNGs to a valid index. No rejection loops. */
function randomIndex(length: number, random: () => number): number {
  return Math.floor(Math.min(0.999999999, Math.max(0, random())) * length);
}

function shuffle<T>(values: readonly T[], random: () => number): T[] {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function overlap(a: string, b: string): number {
  const counts = new Map<string, number>();
  for (const letter of a) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  let matches = 0;
  for (const letter of b) {
    const remaining = counts.get(letter) ?? 0;
    if (remaining > 0) { matches++; counts.set(letter, remaining - 1); }
  }
  return matches;
}

const ELIGIBLE = WORDS.filter(
  (word) => WORDS.filter((candidate) => candidate.length === word.length).length >= 3,
);

/**
 * Create three equally long choices; choose near-letter-overlap distractors so
 * the player must decode the characters rather than merely compare word length.
 * Excludes immediately preceding target and has no infinite retry loops.
 */
export function makeAnagramPuzzle(previousTarget?: string, random: () => number = Math.random): AnagramPuzzle {
  const targets = ELIGIBLE.filter((word) => word !== previousTarget);
  const target = targets[randomIndex(targets.length, random)];
  const alternatives = shuffle(
    WORDS.filter((candidate) => candidate !== target && candidate.length === target.length),
    random,
  ).sort((a, b) => overlap(target, b) - overlap(target, a));
  const options = shuffle([target, ...alternatives.slice(0, 2)], random);
  const scrambled = shuffle([...target], random);
  if (scrambled.join("") === target) {
    // Every eligible word contains at least two distinct letters.
    const rotated = [...scrambled.slice(1), scrambled[0]];
    return { target, options, scrambled: rotated };
  }
  return { target, options, scrambled };
}
