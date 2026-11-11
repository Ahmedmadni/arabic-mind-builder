import { EXERCISES } from "../../lib/exercises";
import type { SessionRecord } from "../../store/useHistory";

interface NeuralSkillMapProps {
  history: Partial<Record<string, SessionRecord[]>>;
  bestScores: Partial<Record<string, number>>;
}

/**
 * Radial constellation of the available cognitive exercises.
 * Node brightness = strength (based on attempts + best score presence).
 */
export function NeuralSkillMap({ history, bestScores }: NeuralSkillMapProps) {
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.38;

  const points = EXERCISES.map((ex, i) => {
    const angle = (i / EXERCISES.length) * Math.PI * 2 - Math.PI / 2;
    const attempts = (history[ex.id] ?? []).length;
    const hasBest = bestScores[ex.id] !== undefined;
    const strength = Math.min(1, attempts / 8 + (hasBest ? 0.1 : 0));
    return {
      id: ex.id,
      title: ex.title,
      x: cx + Math.cos(angle) * R,
      y: cy + Math.sin(angle) * R,
      strength,
      attempts,
    };
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-md" role="img" aria-label="خريطة تطور المهارات">
      <defs>
        <radialGradient id="skill-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#6bf0d6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#6bf0d6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={cx} cy={cy} r={R + 20} fill="url(#skill-core)" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(120,220,200,0.15)" strokeDasharray="2 4" />
      <circle cx={cx} cy={cy} r={R * 0.6} fill="none" stroke="rgba(120,220,200,0.10)" strokeDasharray="2 4" />

      {/* Connections between neighbors */}
      {points.map((p, i) => {
        const n = points[(i + 1) % points.length];
        const s = (p.strength + n.strength) / 2;
        return (
          <line
            key={`ln-${i}`}
            x1={p.x} y1={p.y}
            x2={n.x} y2={n.y}
            stroke="#6bf0d6"
            strokeOpacity={0.12 + s * 0.35}
            strokeWidth={0.8 + s * 1.2}
          />
        );
      })}

      {/* Central brain core */}
      <circle cx={cx} cy={cy} r={10} fill="#6bf0d6" opacity={0.9} />
      <circle cx={cx} cy={cy} r={22} fill="none" stroke="#6bf0d6" strokeOpacity="0.3" />

      {/* Skill nodes */}
      {points.map((p) => (
        <g key={p.id}>
          <circle
            cx={p.x} cy={p.y}
            r={12 + p.strength * 6}
            fill="#6bf0d6"
            opacity={0.10 + p.strength * 0.20}
          />
          <circle
            cx={p.x} cy={p.y}
            r={4 + p.strength * 3}
            fill={p.strength > 0 ? "#6bf0d6" : "rgba(120,220,200,0.35)"}
          />
          <text
            x={p.x}
            y={p.y + 26}
            textAnchor="middle"
            fill="#c8dcd6"
            fontSize="9"
            fontFamily="IBM Plex Sans Arabic, sans-serif"
            fontWeight="600"
          >
            {p.title}
          </text>
        </g>
      ))}
    </svg>
  );
}
