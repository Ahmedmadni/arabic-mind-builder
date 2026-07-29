import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { EXERCISES, type ExerciseMeta } from "../lib/exercises";
import { EXERCISE_ICONS } from "./Icons";
import { useBestScores } from "../store/useBestScores";
import { unlockAudio, play } from "../lib/neuralAudio";

const AUTO_MS = 3200;
const ANGLE_STEP = 22; // degrees between cards on the arc
const RADIUS = 520; // px translateZ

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

  const focused = EXERCISES[((focus % count) + count) % count];

  const items = useMemo(() => {
    return EXERCISES.map((exercise, i) => {
      let diff = i - focus;
      // shortest wrap-around distance
      if (diff > count / 2) diff -= count;
      if (diff < -count / 2) diff += count;
      return { exercise, diff };
    });
  }, [focus, count]);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    startX.current = e.clientX;
    startFocus.current = focus;
    setPaused(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const dx = e.clientX - startX.current;
    // RTL: drag right → previous
    const steps = Math.round(-dx / 90);
    const next = ((startFocus.current + steps) % count + count) % count;
    if (next !== focus) setFocus(next);
  };
  const onPointerUp = () => {
    dragging.current = false;
    // resume auto after a beat
    window.setTimeout(() => setPaused(false), 2400);
  };

  return (
    <div
      className="relative select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Cinematic stage */}
      <div
        className="relative mx-auto h-[440px] w-full overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent backdrop-blur-xl sm:h-[520px]"
        style={{ perspective: "1400px" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Vignette + film strip texture */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 110%, rgba(80,220,200,0.16), transparent 60%), radial-gradient(80% 60% at 50% -10%, rgba(255,190,120,0.10), transparent 60%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-black/60 to-transparent"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/60 to-transparent"
        />
        {/* Sprocket-hole film strip */}
        <FilmStripBar position="top" />
        <FilmStripBar position="bottom" />

        {/* Arc reel */}
        <div
          className="absolute left-1/2 top-[62%] h-0 w-0"
          style={{ transformStyle: "preserve-3d" }}
        >
          {items.map(({ exercise, diff }) => {
            const angle = diff * ANGLE_STEP;
            const visible = Math.abs(diff) <= 4;
            if (!visible) return null;
            const isFocus = diff === 0;
            const opacity = 1 - Math.min(1, Math.abs(diff) / 4) * 0.75;
            return (
              <ReelCard
                key={exercise.id}
                exercise={exercise}
                angle={angle}
                radius={RADIUS}
                isFocus={isFocus}
                opacity={opacity}
                onFocusClick={() => setFocus((focus + diff + count) % count)}
              />
            );
          })}
        </div>

        {/* Focused caption */}
        <div className="pointer-events-none absolute inset-x-0 top-6 flex flex-col items-center gap-1 px-4 text-center">
          <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[10px] font-semibold tracking-[0.3em] text-teal-300 backdrop-blur">
            NEURAL · REEL · {String(((focus % count) + count) % count + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <motion.h3
            key={focused.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="font-display text-2xl font-extrabold text-teal-50 sm:text-3xl"
          >
            {focused.title}
          </motion.h3>
          <motion.p
            key={focused.id + "-cat"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="text-[11px] font-semibold tracking-widest text-teal-300/80"
          >
            {focused.category}
          </motion.p>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => { setPaused(true); setFocus((focus - 1 + count) % count); window.setTimeout(() => setPaused(false), 2400); }}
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
          onClick={() => { setPaused(true); setFocus((focus + 1) % count); window.setTimeout(() => setPaused(false), 2400); }}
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
            onClick={() => { setPaused(true); setFocus(i); window.setTimeout(() => setPaused(false), 2400); }}
            className={`h-1.5 rounded-full transition-all ${
              i === ((focus % count) + count) % count
                ? "w-6 bg-teal-400"
                : "w-1.5 bg-white/20 hover:bg-white/40"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function ReelCard({
  exercise,
  angle,
  radius,
  isFocus,
  opacity,
  onFocusClick,
}: {
  exercise: ExerciseMeta;
  angle: number;
  radius: number;
  isFocus: boolean;
  opacity: number;
  onFocusClick: () => void;
}) {
  const Icon = EXERCISE_ICONS[exercise.icon];
  const best = useBestScores((s) => s.getBest(exercise.id));

  const transform = `rotateY(${angle}deg) translateZ(${radius}px) rotateY(${-angle}deg) translateY(${-Math.abs(angle) * 1.2}px)`;

  const inner = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: "radial-gradient(circle at 40% 20%, rgba(80,220,200,0.22), transparent 55%)" }}
      />
      <div className="relative flex items-start justify-between">
        <span className="relative flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-900/50 to-teal-500/20 text-teal-100 ring-1 ring-teal-500/30">
          <Icon className="size-5" />
        </span>
        {best !== undefined && (
          <span className="font-numeric rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            أفضل {best}
          </span>
        )}
      </div>
      <div className="relative">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-teal-300/80">{exercise.category}</p>
        <h4 className="mt-1 font-display text-base font-bold text-teal-50">{exercise.title}</h4>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-teal-100/70">{exercise.description}</p>
      </div>
      <span className="relative mt-auto flex items-center gap-1 text-xs font-bold text-teal-300">
        ابدأ التمرين
        <span>←</span>
      </span>
    </>
  );

  const cardCls =
    "group relative flex h-[210px] w-[170px] flex-col gap-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-4 backdrop-blur-xl transition-all duration-500";

  return (
    <div
      className="absolute left-0 top-0"
      style={{
        transform,
        transformStyle: "preserve-3d",
        transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms",
        opacity,
        marginLeft: -85,
        marginTop: -260,
        filter: isFocus ? "none" : "blur(0.4px) saturate(0.85)",
        zIndex: isFocus ? 30 : 10,
      }}
    >
      {isFocus ? (
        <Link
          to={`/play/${exercise.id}`}
          onClick={() => { unlockAudio(); play("tap"); }}
          className={`${cardCls} scale-110 border-teal-400/40 shadow-[0_30px_60px_-20px_rgba(80,220,200,0.55)]`}
        >
          {inner}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onFocusClick}
          className={`${cardCls} cursor-pointer hover:border-teal-400/30`}
        >
          {inner}
        </button>
      )}
    </div>
  );
}

function FilmStripBar({ position }: { position: "top" | "bottom" }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 ${position === "top" ? "top-0" : "bottom-0"} h-6 overflow-hidden`}
    >
      <div
        className="film-strip-anim h-full w-[200%]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(0,0,0,0.85) 0 22px, transparent 22px 30px, rgba(255,255,255,0.10) 30px 40px, transparent 40px 48px)",
        }}
      />
    </div>
  );
}
