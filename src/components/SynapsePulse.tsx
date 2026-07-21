interface SynapsePulseProps {
  pulseKey: number;
  tone?: "amber" | "teal";
}

const toneClasses = {
  amber: "border-amber-500",
  teal: "border-teal-700",
};

export function SynapsePulse({ pulseKey, tone = "amber" }: SynapsePulseProps) {
  if (pulseKey === 0) return null;
  return (
    <span
      key={pulseKey}
      aria-hidden
      className={`pointer-events-none absolute inset-0 m-auto size-full rounded-[inherit] border-2 motion-safe:animate-pulse-ring ${toneClasses[tone]}`}
    />
  );
}
