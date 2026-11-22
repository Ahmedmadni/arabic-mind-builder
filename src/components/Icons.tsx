import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function IconDigits(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <rect x="3" y="9" width="4.5" height="7" rx="1.2" />
      <rect x="9.75" y="6" width="4.5" height="10" rx="1.2" />
      <rect x="16.5" y="3.5" width="4.5" height="12.5" rx="1.2" />
      <path d="M3 19.5h18" />
    </svg>
  );
}

export function IconSequence(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M8.5 7.5 15.5 16.5M15.5 7.5 8.5 16.5" strokeDasharray="2 2.5" />
    </svg>
  );
}

export function IconCards(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <rect x="3" y="4" width="7.5" height="9.5" rx="1.3" />
      <rect x="13.5" y="4" width="7.5" height="9.5" rx="1.3" />
      <path d="M6.75 8.25v1M17.25 8.25v1" />
      <path d="M5 17.5c1.4 1.4 3.2 2 5 2s3.6-.6 5-2c1.4 1.4 3.2 2 5 2" strokeDasharray="0.1 3" />
    </svg>
  );
}

export function IconStroop(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M4 19 10 5l6 14" />
      <path d="M6 14h8" />
      <circle cx="18.5" cy="8" r="2.7" strokeDasharray="0.1 3.4" />
    </svg>
  );
}

export function IconMath(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M5 6h6M5 6l4 4M9 6l-4 4" />
      <path d="M14 8h6" />
      <path d="M14 16h6" />
      <path d="M5 16h6" strokeDasharray="0.1 3" />
    </svg>
  );
}

export function IconReaction(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
    </svg>
  );
}

export function IconWords(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M4 6h16M4 12h10M4 18h16" />
      <path d="M17 12h3" strokeDasharray="0.1 2.5" />
    </svg>
  );
}

export function IconNBack(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M5 18V6l7 12V6" />
      <circle cx="18" cy="7" r="2" />
    </svg>
  );
}

export function IconSchulte(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9 4v16M15 4v16M4 9h16M4 15h16" />
    </svg>
  );
}

export function IconOdd(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="17" cy="7" r="2.5" />
      <circle cx="7" cy="17" r="2.5" />
      <rect x="14.5" y="14.5" width="5" height="5" rx="0.8" />
    </svg>
  );
}

export function IconGoNoGo(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="8" cy="12" r="4" />
      <circle cx="16" cy="12" r="4" />
      <path d="M20 4 4 20" strokeDasharray="0.1 2.5" />
    </svg>
  );
}

export function IconRotation(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M4 12a8 8 0 0 1 14-5.3" />
      <path d="M18 3v4h-4" />
      <rect x="8" y="12" width="8" height="8" rx="1.5" transform="rotate(15 12 16)" />
    </svg>
  );
}

export function IconAnagram(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M5 8h3l2 8h1M9 12h3" />
      <path d="M14 16l3-8 3 8M15 13h4" />
    </svg>
  );
}

export function IconSpatial(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <rect x="3" y="3" width="5" height="5" rx="1.4" />
      <rect x="15.5" y="4" width="5" height="5" rx="1.4" />
      <rect x="8.5" y="15" width="5" height="5" rx="1.4" />
      <path d="M8 5.5h7M18 9v3l-6 3" strokeDasharray="2 2" />
    </svg>
  );
}

export function IconTrail(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="5" cy="5" r="3" />
      <circle cx="19" cy="7" r="3" />
      <circle cx="11" cy="19" r="3" />
      <path d="M8 5.5 16 6.5 12 16" strokeDasharray="2 2" />
    </svg>
  );
}

export function IconPattern(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1.3" />
      <rect x="14" y="3" width="7" height="7" rx="1.3" />
      <rect x="3" y="14" width="7" height="7" rx="1.3" />
      <rect x="14" y="14" width="7" height="7" rx="1.3" />
      <path d="M6.5 6.5h0M17.5 17.5h0" strokeWidth="3.2" />
    </svg>
  );
}

export function IconSymbol(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="m7 4 2.5 4L7 12 4.5 8 7 4Z" />
      <circle cx="17" cy="8" r="3" />
      <path d="M5 18h4M15 16h4M15 20h4" />
    </svg>
  );
}

export function IconRules(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M5 6h10M12 3l3 3-3 3" />
      <path d="M19 18H9M12 15l-3 3 3 3" />
      <circle cx="6" cy="18" r="2" />
      <rect x="16" y="4" width="4" height="4" rx="1" />
    </svg>
  );
}

export function IconCount(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="6" cy="7" r="1.4" />
      <circle cx="12" cy="5" r="1.4" />
      <circle cx="18" cy="8" r="1.4" />
      <circle cx="8" cy="14" r="1.4" />
      <circle cx="15" cy="16" r="1.4" />
      <path d="M4 20h16" />
    </svg>
  );
}

export function IconReverse(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M5 7h12M8 4 5 7l3 3" />
      <path d="M19 17H7M16 14l3 3-3 3" />
      <path d="M10 11h4" strokeDasharray="0.1 2.4" />
    </svg>
  );
}

export function IconTracking(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="5" cy="7" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="8" cy="18" r="2" />
      <circle cx="19" cy="17" r="2" />
      <path d="M7.4 7.5C12 8 12 14 9 16.5M16 7.3c-3 3-5 6-3 10" strokeDasharray="2 2" />
    </svg>
  );
}

export function IconTower(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M4 20h16M7 20V6M12 20V4M17 20V8" />
      <path d="M5.5 15h3M10 11h4M14.5 16h5" />
      <path d="M9 7h6" strokeDasharray="2 2" />
    </svg>
  );
}

export function IconLogic(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="7" r="2" />
      <circle cx="19" cy="12" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="m7 11 3.2-2.7M13.8 8.3 17 11M17 13l-3.2 3.2M10.2 16.2 7 13" />
    </svg>
  );
}

export const EXERCISE_ICONS = {
  digits: IconDigits,
  sequence: IconSequence,
  cards: IconCards,
  stroop: IconStroop,
  math: IconMath,
  reaction: IconReaction,
  words: IconWords,
  nback: IconNBack,
  schulte: IconSchulte,
  odd: IconOdd,
  gonogo: IconGoNoGo,
  rotation: IconRotation,
  anagram: IconAnagram,
  spatial: IconSpatial,
  trail: IconTrail,
  pattern: IconPattern,
  symbol: IconSymbol,
  rules: IconRules,
  count: IconCount,
  reverse: IconReverse,
  tracking: IconTracking,
  tower: IconTower,
  logic: IconLogic,
};


export function IconArrowBack(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconStar(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.8L12 3.5z" />
    </svg>
  );
}

export function IconLayers(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M12 3.5 3 8l9 4.5 9-4.5-9-4.5z" />
      <path d="M3 12l9 4.5 9-4.5" strokeDasharray="0.1 3.2" />
      <path d="M3 16l9 4.5 9-4.5" strokeDasharray="0.1 3.2" />
    </svg>
  );
}

export function IconChartLine(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M4 19.5h16" />
      <path d="M4.5 15.5 9 10l4 3 6.5-7.5" strokeLinejoin="round" />
      <circle cx="20.5" cy="5.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconFlame(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M12 3.5c1 2 .5 3.4-.5 4.6-1.3-1-1.8-2-1.8-3.3-2 1.6-3.7 4.4-3.7 7.2a6 6 0 0 0 12 0c0-2.6-1.3-4.7-2.7-6.3.3 1.6-.4 2.7-1.5 3.5-.4-2-1-4-1.8-5.7z" />
    </svg>
  );
}

export function IconBell(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M6 17v-5a6 6 0 0 1 12 0v5l1.5 2.5h-15L6 17z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function IconBrain(props: IconProps) {
  return (
    <svg {...base} stroke="currentColor" {...props}>
      <path d="M9 4.5a3 3 0 0 0-3 3v.3A2.8 2.8 0 0 0 4.5 10a2.8 2.8 0 0 0 .8 4.9A3 3 0 0 0 8 19a2.6 2.6 0 0 0 1-.2V4.7A2.9 2.9 0 0 0 9 4.5z" />
      <path d="M15 4.5a3 3 0 0 1 3 3v.3a2.8 2.8 0 0 1 1.5 2.2 2.8 2.8 0 0 1-.8 4.9A3 3 0 0 1 16 19a2.6 2.6 0 0 1-1-.2V4.7a2.9 2.9 0 0 1 0-.2z" />
    </svg>
  );
}
