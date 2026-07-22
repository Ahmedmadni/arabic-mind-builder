import type { ReactNode } from "react";
import { IconClock, IconLayers, IconStar } from "./Icons";

interface Stat {
  icon: ReactNode;
  label: string;
  value: string | number;
  urgent?: boolean;
}

interface StatsBarProps {
  level?: string | number;
  score: string | number;
  scoreLabel?: string;
  time?: string | number;
  timeUrgent?: boolean;
}

export function StatsBar({ level, score, scoreLabel = "النقاط", time, timeUrgent }: StatsBarProps) {
  const stats: Stat[] = [];
  if (level !== undefined) {
    stats.push({ icon: <IconLayers className="size-4" />, label: "المستوى", value: level });
  }
  stats.push({ icon: <IconStar className="size-4" />, label: scoreLabel, value: score });
  if (time !== undefined) {
    stats.push({
      icon: <IconClock className="size-4" />,
      label: "الوقت",
      value: time,
      urgent: timeUrgent,
    });
  }

  return (
    <div className="grid grid-flow-col auto-cols-fr gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2 backdrop-blur-xl">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-center transition-colors ${
            stat.urgent ? "bg-coral-500/15 text-coral-500" : "text-teal-900"
          }`}
        >
          <span className="flex items-center gap-1 text-[11px] font-semibold text-ink-soft">
            {stat.icon}
            {stat.label}
          </span>
          <span className="font-numeric text-xl font-semibold">{stat.value}</span>
        </div>
      ))}
    </div>
  );
}
