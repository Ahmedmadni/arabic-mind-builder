import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { EXERCISES, type ExerciseMeta } from "../lib/exercises";
import { EXERCISE_ICONS } from "./Icons";
import { useBestScores } from "../store/useBestScores";
import { unlockAudio, play } from "../lib/neuralAudio";

const AUTO_MS = 3600;
const VISIBLE = 2; // cards on each side
const ANGLE_STEP = 26; // degrees between slots on the arc
const RADIUS = 300; // arc radius in px

export function ExerciseArcReel() {
  const [focus, setFocus] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startFocus = useRef(0);

  const count = EXERCISES.length;

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setFocus((f) => (f + 1) % count), AUTO_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  const focusIdx = ((focus % count) + count) % count;
  const focused = EXERCISES[focusIdx];

  const items = useMemo(() => {
    const arr: { exercise: ExerciseMeta; diff: number; idx: number }[] = [];
    for (let d = -VISIBLE; d <= VISIBLE; d++) {
      const idx = ((focusIdx + d) % count + count) % count;
      arr.push({ exercise: EXERCISES[idx], diff: d, idx });
    }
    return arr;
  }, [focusIdx, count]);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    startX.current = e.clientX;
    startFocus.current = focusIdx;
    setPaused(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const dx = e.clientX - startX.current;
    const steps = Math.round(-dx / 110);
    const next = ((startFocus.current + steps) % count + count) % count;
    if (next !== focusIdx) setFocus(next);
  };
  const onPointerUp = () => {
    dragging.current = false;
    window.setTimeout(() => setPaused(false), 2600);
  };

  const step = (delta: number) => {
    setPaused(true);
    setFocus((f) => (((f + delta) % count) + count) % count);
    window.setTimeout(() => setPaused(false), 2600);
  };

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Stage — no boxy border, just ambient light */}
      <div
        className="relative mx-auto h-[520px] w-full sm:h-[560px]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Ambient glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 45% at 50% 55%, rgba(80,220,200,0.20), transparent 65%), radial-gradient(40% 30% at 50% 15%, rgba(255,190,120,0.10), transparent 70%)",
          }}
        />

        {/* Reel counter */}
        <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center">
          <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[10px] font-semibold tracking-[0.3em] text-teal-300 backdrop-blur">
            NEURAL · REEL · {String(focusIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
        </div>

        {/* Semi-circle arc guide */}
        <svg
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[calc(50%+40px)] -translate-x-1/2 -translate-y-1/2"
          width={RADIUS * 2 + 160}
          height={RADIUS + 80}
          viewBox={`${-(RADIUS + 80)} ${-(RADIUS + 40)} ${RADIUS * 2 + 160} ${RADIUS + 80}`}
        >
          <defs>
            <linearGradient id="arcG" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="rgba(80,220,200,0)" />
              <stop offset="0.5" stopColor="rgba(80,220,200,0.55)" />
              <stop offset="1" stopColor="rgba(80,220,200,0)" />
            </linearGradient>
          </defs>
          <path
            d={`M ${-RADIUS} 0 A ${RADIUS} ${RADIUS} 0 0 1 ${RADIUS} 0`}
            fill="none"
            stroke="url(#arcG)"
            strokeWidth="1.5"
            strokeDasharray="3 6"
          />
        </svg>

        {/* Cards on the arc */}
        <div className="absolute left-1/2 top-[calc(50%+40px)]">
          {items.map(({ exercise, diff, idx }) => {
            const angleDeg = diff * ANGLE_STEP;
            const rad = (angleDeg * Math.PI) / 180;
            const x = Math.sin(rad) * RADIUS;
            const y = -Math.cos(rad) * RADIUS;
            const isFocus = diff === 0;
            const scale = isFocus ? 1.08 : Math.max(0.7, 1 - Math.abs(diff) * 0.14);
            const opacity = isFocus ? 1 : Math.max(0.35, 1 - Math.abs(diff) * 0.28);

            return (
              <motion.div
                key={idx}
                initial={false}
                animate={{ x, y, scale, opacity, rotate: angleDeg * 0.35 }}
                transition={{ type: "spring", stiffness: 120, damping: 22, mass: 0.8 }}
                style={{ zIndex: 30 - Math.abs(diff), position: "absolute", left: 0, top: 0 }}
              >
                <ReelCard exercise={exercise} isFocus={isFocus} onFocusClick={() => step(diff)} />
              </motion.div>
            );
          })}
        </div>

        {/* Focused caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex flex-col items-center gap-1 px-4 text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={focused.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
              className="flex flex-col items-center gap-1"
            >
              <span className="text-[10px] font-semibold tracking-[0.3em] text-teal-300/80">
                {focused.category}
              </span>
              <h3 className="font-display text-2xl font-extrabold text-teal-50 sm:text-3xl">
                {focused.title}
              </h3>
              <p className="max-w-md text-xs leading-relaxed text-teal-100/70">
                {focused.description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => step(-1)}
          className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-teal-100 backdrop-blur transition-colors hover:bg-white/[0.08]"
          aria-label="السابق"
        >
          →
        </button>
        <Link
          to={`/play/${focused.id}`}
          onClick={() => { unlockAudio(); play("tap"); }}
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-900 to-teal-500 px-6 py-2.5 font-display text-sm font-bold text-paper shadow-[0_10px_40px_-10px_rgba(80,220,200,0.55)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          ابدأ «{focused.title}»
        </Link>
        <button
          type="button"
          onClick={() => step(1)}
          className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-teal-100 backdrop-blur transition-colors hover:bg-white/[0.08]"
          aria-label="التالي"
        >
          ←
        </button>
      </div>

      {/* Dots */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
        {EXERCISES.map((e, i) => (
          <button
            key={e.id}
            type="button"
            aria-label={e.title}
            onClick={() => { setPaused(true); setFocus(i); window.setTimeout(() => setPaused(false), 2600); }}
            className={`h-1.5 rounded-full transition-all ${
              i === focusIdx ? "w-6 bg-teal-400" : "w-1.5 bg-white/20 hover:bg-white/40"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

const CARD_W = 168;
const CARD_H = 200;

function ReelCard({
  exercise,
  isFocus,
  onFocusClick,
}: {
  exercise: ExerciseMeta;
  isFocus: boolean;
  onFocusClick: () => void;
}) {
  const Icon = EXERCISE_ICONS[exercise.icon];
  const best = useBestScores((s) => s.getBest(exercise.id));

  const cardCls = `group relative flex flex-col gap-3 overflow-hidden rounded-2xl border p-4 backdrop-blur-xl transition-colors ${
    isFocus
      ? "border-teal-400/50 bg-gradient-to-b from-white/[0.10] to-white/[0.02] shadow-[0_30px_60px_-20px_rgba(80,220,200,0.55)]"
      : "border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.01]"
  }`;

  const style = {
    width: CARD_W,
    height: CARD_H,
    marginLeft: -CARD_W / 2,
    marginTop: -CARD_H / 2,
  } as const;

  const inner = (
    <>
      <div className="relative flex items-start justify-between">
        <span className="relative flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-900/50 to-teal-500/20 text-teal-100 ring-1 ring-teal-500/30">
          <Icon className="size-5" />
        </span>
        {best !== undefined && (
          <span className="font-numeric rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            {best}
          </span>
        )}
      </div>
      <div className="relative">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-teal-300/80">
          {exercise.category}
        </p>
        <h4 className="mt-1 font-display text-[15px] font-bold leading-tight text-teal-50">
          {exercise.title}
        </h4>
      </div>
      <span className="relative mt-auto flex items-center gap-1 text-xs font-bold text-teal-300">
        ابدأ ←
      </span>
    </>
  );

  if (isFocus) {
    return (
      <Link
        to={`/play/${exercise.id}`}
        onClick={() => { unlockAudio(); play("tap"); }}
        className={cardCls}
        style={style}
      >
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onFocusClick} className={cardCls} style={style}>
      {inner}
    </button>
  );
}
