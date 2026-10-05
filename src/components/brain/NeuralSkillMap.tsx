import { EXERCISES } from "../../lib/exercises";
import {
  EXERCISE_DOMAIN,
  EXERCISE_DOMAIN_LABELS,
  type ExerciseDomain,
} from "../../lib/exerciseLibrary";
import type { SessionRecord } from "../../store/useHistory";

interface NeuralSkillMapProps {
  history: Partial<Record<string, SessionRecord[]>>;
  bestScores: Partial<Record<string, number>>;
}

const DOMAINS: ExerciseDomain[] = [
  "memory",
  "attention",
  "speed",
  "flexibility",
  "reasoning",
];

/**
 * Scalable constellation grouped by broad training domains.
 * Individual exercises stay discoverable through SVG <title> tooltips while
 * visible text is limited to five domain labels, avoiding overlap as the
 * exercise catalog grows.
 */
export function NeuralSkillMap({ history, bestScores }: NeuralSkillMapProps) {
  const size = 360;
  const center = size / 2;
  const domainRadius = 104;
  const labelRadius = 154;

  const groups = DOMAINS.map((domain, domainIndex) => {
    const angle = (domainIndex / DOMAINS.length) * Math.PI * 2 - Math.PI / 2;
    const x = center + Math.cos(angle) * domainRadius;
    const y = center + Math.sin(angle) * domainRadius;
    const labelX = center + Math.cos(angle) * labelRadius;
    const labelY = center + Math.sin(angle) * labelRadius;
    const exercises = EXERCISES.filter((exercise) => EXERCISE_DOMAIN[exercise.id] === domain);

    const nodes = exercises.map((exercise, exerciseIndex) => {
      const attempts = (history[exercise.id] ?? []).length;
      const hasBest = bestScores[exercise.id] !== undefined;
      const strength = Math.min(1, attempts / 8 + (hasBest ? 0.1 : 0));
      const localAngle = angle +
        ((exerciseIndex - (exercises.length - 1) / 2) * Math.PI) /
          Math.max(6, exercises.length * 2.2);
      const localRadius = 26 + (exerciseIndex % 2) * 12;
      return {
        id: exercise.id,
        title: exercise.title,
        attempts,
        strength,
        x: x + Math.cos(localAngle) * localRadius,
        y: y + Math.sin(localAngle) * localRadius,
      };
    });

    const groupStrength = nodes.length
      ? nodes.reduce((sum, node) => sum + node.strength, 0) / nodes.length
      : 0;

    return {
      domain,
      label: EXERCISE_DOMAIN_LABELS[domain],
      x,
      y,
      labelX,
      labelY,
      nodes,
      strength: groupStrength,
    };
  });

  return (
    <svg
      viewBox={"0 0 " + size + " " + size}
      className="w-full max-w-md"
      role="img"
      aria-label="خريطة التقدم مقسمة إلى الذاكرة والانتباه والسرعة والمرونة والاستدلال"
    >
      <defs>
        <radialGradient id="skill-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#6bf0d6" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#6bf0d6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={center} cy={center} r={138} fill="url(#skill-core)" />
      <circle
        cx={center}
        cy={center}
        r={domainRadius}
        fill="none"
        stroke="rgba(120,220,200,0.12)"
        strokeDasharray="2 5"
      />

      {groups.map((group) => (
        <g key={group.domain}>
          <line
            x1={center}
            y1={center}
            x2={group.x}
            y2={group.y}
            stroke="#6bf0d6"
            strokeOpacity={0.12 + group.strength * 0.28}
            strokeWidth={0.9 + group.strength}
          />
          <circle
            cx={group.x}
            cy={group.y}
            r={11 + group.strength * 4}
            fill="#6bf0d6"
            opacity={0.12 + group.strength * 0.2}
          />
          <circle
            cx={group.x}
            cy={group.y}
            r={4.5 + group.strength * 2.5}
            fill="#6bf0d6"
            opacity={0.5 + group.strength * 0.45}
          />

          {group.nodes.map((node) => (
            <g key={node.id}>
              <line
                x1={group.x}
                y1={group.y}
                x2={node.x}
                y2={node.y}
                stroke="#6bf0d6"
                strokeOpacity={0.08 + node.strength * 0.25}
                strokeWidth={0.7 + node.strength * 0.8}
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={3.5 + node.strength * 3}
                fill={node.strength > 0 ? "#6bf0d6" : "rgba(120,220,200,0.32)"}
              >
                <title>{node.title} · {node.attempts} محاولة</title>
              </circle>
            </g>
          ))}

          <text
            x={group.labelX}
            y={group.labelY}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#c8dcd6"
            fontSize="10"
            fontFamily="Cairo, sans-serif"
            fontWeight="700"
          >
            {group.label}
          </text>
        </g>
      ))}

      <circle cx={center} cy={center} r={11} fill="#6bf0d6" opacity={0.9} />
      <circle cx={center} cy={center} r={25} fill="none" stroke="#6bf0d6" strokeOpacity="0.26" />
      <text
        x={center}
        y={center + 42}
        textAnchor="middle"
        fill="#c8dcd6"
        fontSize="9"
        fontFamily="Cairo, sans-serif"
        fontWeight="700"
      >
        Brainy
      </text>
    </svg>
  );
}
