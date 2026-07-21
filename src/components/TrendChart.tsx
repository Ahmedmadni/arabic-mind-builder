import type { SessionRecord } from "../store/useHistory";
import type { ScoreDirection } from "../lib/exercises";

interface TrendChartProps {
  data: SessionRecord[];
  direction: ScoreDirection;
}

const WIDTH = 280;
const HEIGHT = 84;
const PAD_X = 6;
const PAD_Y = 10;

export function TrendChart({ data, direction }: TrendChartProps) {
  const scores = data.map((d) => d.score);
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  const range = max - min || 1;

  const points = data.map((d, i) => {
    const x = data.length === 1 ? WIDTH / 2 : PAD_X + (i / (data.length - 1)) * (WIDTH - PAD_X * 2);
    const y = HEIGHT - PAD_Y - ((d.score - min) / range) * (HEIGHT - PAD_Y * 2);
    return { x, y, score: d.score };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaPath = `${linePath} L${points[points.length - 1].x},${HEIGHT} L${points[0].x},${HEIGHT} Z`;

  const first = scores[0];
  const last = scores[scores.length - 1];
  const improved = direction === "higher" ? last > first : last < first;
  const unchanged = last === first;

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full"
        role="img"
        aria-label={`رسم بياني يوضح تطور النتائج عبر ${data.length} محاولة، من ${first} إلى ${last}`}
      >
        <path d={areaPath} fill="var(--color-teal-500)" opacity={0.12} />
        <path d={linePath} fill="none" stroke="var(--color-teal-800)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => {
          const isLast = i === points.length - 1;
          return (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={isLast ? 4 : 2.5}
              fill={isLast ? "var(--color-amber-500)" : "var(--color-teal-800)"}
            >
              <title>{p.score}</title>
            </circle>
          );
        })}
      </svg>
      <div className="mt-1.5 flex items-center justify-between text-xs text-ink-soft">
        <span>
          أول محاولة: <span className="font-numeric font-semibold text-teal-800">{first}</span>
        </span>
        <span
          className={`font-semibold ${
            unchanged ? "text-ink-soft" : improved ? "text-teal-700" : "text-coral-600"
          }`}
        >
          {unchanged ? "بدون تغيير" : improved ? "▲ في تحسّن" : "▼ محتاج تدريب أكتر"}
        </span>
        <span>
          آخر محاولة: <span className="font-numeric font-semibold text-teal-800">{last}</span>
        </span>
      </div>
    </div>
  );
}
