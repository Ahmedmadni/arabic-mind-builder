import { useEffect, useRef, useState } from "react";
import { useBrainState, type BrainState } from "./BrainStateContext";
import brainImg from "../../assets/brain-muscle-teal.png";

interface InteractiveBrainProps {
  size?: number;
  interactive?: boolean;
  className?: string;
  stateOverride?: BrainState;
}

const STATE_ACCENT: Record<BrainState, string> = {
  idle: "#33efff",
  focus: "#0875e7",
  training: "#9574ff",
  success: "#39f6b5",
  error: "#ff6f56",
  completed: "#b8a6ff",
};

const STATE_SPEED: Record<BrainState, number> = {
  idle: 2.6,
  focus: 2.0,
  training: 1.6,
  success: 1.2,
  error: 0.8,
  completed: 1.4,
};

// Brain regions used to label the current pulse focus during drag.
const REGIONS: { id: string; label: string; xRange: [number, number]; yRange: [number, number] }[] = [
  { id: "prefrontal", label: "الفصّ الجبهي", xRange: [0.3, 0.7], yRange: [0, 0.35] },
  { id: "left-temporal", label: "الصدغي الأيسر", xRange: [0, 0.35], yRange: [0.3, 0.75] },
  { id: "right-temporal", label: "الصدغي الأيمن", xRange: [0.65, 1], yRange: [0.3, 0.75] },
  { id: "parietal", label: "الفصّ الجداري", xRange: [0.3, 0.7], yRange: [0.3, 0.65] },
  { id: "occipital", label: "المؤخّري", xRange: [0.3, 0.7], yRange: [0.65, 1] },
];

function regionFor(x: number, y: number): string {
  for (const r of REGIONS) {
    if (x >= r.xRange[0] && x <= r.xRange[1] && y >= r.yRange[0] && y <= r.yRange[1]) return r.label;
  }
  return "المسار العصبي";
}

export function InteractiveBrain({
  size = 340,
  interactive = true,
  className = "",
  stateOverride,
}: InteractiveBrainProps) {
  const { state: contextState } = useBrainState();
  const state = stateOverride ?? contextState;
  const accent = STATE_ACCENT[state];
  const pulseDuration = STATE_SPEED[state];

  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [finePointer, setFinePointer] = useState(false);
  const [pressed, setPressed] = useState(false);
  // Pulse center as normalized 0..1 within the brain box. Defaults to center.
  const [pulse, setPulse] = useState({ x: 0.5, y: 0.5 });
  // Motion direction (normalized velocity) for the traveling glow.
  const [dir, setDir] = useState({ x: 0, y: 0 });
  const [region, setRegion] = useState<string | null>(null);
  const lastPointRef = useRef<{ x: number; y: number; t: number } | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Do not animate when hidden/offscreen. Reduced-motion users always see a
  // static visual; the image remains present for layout stability.
  useEffect(() => {
    const target = wrapRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setOnScreen(Boolean(entry?.isIntersecting));
    }, { threshold: 0.01 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(pointer: fine)");
    const onChange = () => setFinePointer(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const motionEnabled = !reducedMotion && onScreen && pageVisible;
  const tiltEnabled = interactive && finePointer && motionEnabled;

  // Pointer-driven 3D tilt: no permanent requestAnimationFrame loop or global
  // pointer listener. Resting/idle desktop and touchscreen devices do zero work.
  useEffect(() => {
    if (!tiltEnabled) {
      if (innerRef.current) innerRef.current.style.transform = "";
      return;
    }
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;

    let rx = 0, ry = 0, tx = 0, ty = 0, frame = 0;
    const animate = () => {
      rx += (ty - rx) * 0.16;
      ry += (tx - ry) * 0.16;
      inner.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      frame = Math.abs(rx - ty) > 0.05 || Math.abs(ry - tx) > 0.05
        ? requestAnimationFrame(animate)
        : 0;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const move = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 18;
      ty = -((e.clientY - rect.top) / rect.height - 0.5) * 18;
      schedule();
    };
    const leave = () => { tx = 0; ty = 0; schedule(); };
    wrap.addEventListener("pointermove", move);
    wrap.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      wrap.removeEventListener("pointermove", move);
      wrap.removeEventListener("pointerleave", leave);
    };
  }, [tiltEnabled]);

  // Ease pulse back to center when released.
  useEffect(() => {
    if (pressed) return;
    const id = setTimeout(() => {
      setPulse({ x: 0.5, y: 0.5 });
      setDir({ x: 0, y: 0 });
      setRegion(null);
    }, 800);
    return () => clearTimeout(id);
  }, [pressed]);

  const intensity = pressed ? 1.7 : 1;
  const pressDur = pressed ? pulseDuration * 0.5 : pulseDuration;

  const updateFromEvent = (clientX: number, clientY: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setPulse({ x, y });
    setRegion(regionFor(x, y));

    const now = performance.now();
    const last = lastPointRef.current;
    if (last) {
      const dt = Math.max(16, now - last.t);
      const dx = (x - last.x) / (dt / 1000);
      const dy = (y - last.y) / (dt / 1000);
      // Smooth direction with previous
      setDir((prev) => ({ x: prev.x * 0.5 + dx * 0.5, y: prev.y * 0.5 + dy * 0.5 }));
    }
    lastPointRef.current = { x, y, t: now };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    setPressed(true);
    lastPointRef.current = null;
    updateFromEvent(e.clientX, e.clientY);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !pressed) return;
    updateFromEvent(e.clientX, e.clientY);
  };
  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    setPressed(false);
    lastPointRef.current = null;
    try { (e.currentTarget as HTMLDivElement).releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }
  };

  const cx = pulse.x * 100;
  const cy = pulse.y * 100;
  // Direction offset for a small traveling comet-like glow (in px).
  const dirMag = Math.hypot(dir.x, dir.y);
  const dnx = dirMag > 0 ? dir.x / dirMag : 0;
  const dny = dirMag > 0 ? dir.y / dirMag : 0;
  const cometStrength = Math.min(1, dirMag * 0.6);
  const cometOffsetX = dnx * 40 * cometStrength;
  const cometOffsetY = dny * 40 * cometStrength;

  return (
    <div
      ref={wrapRef}
      className={`relative select-none ${className}`}
      style={{ width: size, height: "auto", maxWidth: "100%", aspectRatio: "1", perspective: "900px", touchAction: interactive ? "pan-y" : "auto" }}
      onPointerDown={interactive ? onPointerDown : undefined}
      onPointerMove={interactive ? onPointerMove : undefined}
      onPointerUp={interactive ? onPointerEnd : undefined}
      onPointerCancel={interactive ? onPointerEnd : undefined}
      onPointerLeave={interactive ? onPointerEnd : undefined}
      aria-hidden="true"
    >
      {/* aura — center follows pulse position */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 rounded-full"
        style={{
          background: `radial-gradient(circle at ${cx}% ${cy}%, ${accent}${pressed ? "cc" : "66"} 0%, ${accent}22 40%, transparent 70%)`,
          filter: `blur(${pressed ? 46 : 30}px)`,
          transition: "background 0.15s ease-out, filter 0.2s ease",
          animation: motionEnabled ? `brainAura ${pressDur * 1.6}s ease-in-out infinite` : undefined,
        }}
      />

      {/* traveling comet glow along drag direction */}
      {pressed && motionEnabled && (
        <div
          className="pointer-events-none absolute rounded-full"
          style={{
            left: `calc(${cx}% + ${cometOffsetX}px)`,
            top: `calc(${cy}% + ${cometOffsetY}px)`,
            width: 24,
            height: 24,
            transform: "translate(-50%, -50%)",
            background: `radial-gradient(circle, ${accent}ff 0%, ${accent}55 40%, transparent 70%)`,
            filter: "blur(8px)",
            transition: "left 0.08s linear, top 0.08s linear",
          }}
        />
      )}

      {/* spark rings emanating from the pulse point */}
      {motionEnabled && (
        <>
          <span
            className="pointer-events-none absolute"
            style={{
              left: `${cx}%`,
              top: `${cy}%`,
              width: size * 0.7,
              height: size * 0.7,
              transform: "translate(-50%, -50%)",
              borderRadius: "9999px",
              border: `2px solid ${accent}aa`,
              animation: `brainSpark ${pressDur * 1.4}s ease-out infinite`,
              transition: "left 0.15s ease, top 0.15s ease",
            }}
          />
          <span
            className="pointer-events-none absolute"
            style={{
              left: `${cx}%`,
              top: `${cy}%`,
              width: size * 0.7,
              height: size * 0.7,
              transform: "translate(-50%, -50%)",
              borderRadius: "9999px",
              border: `2px solid ${accent}77`,
              animation: `brainSpark ${pressDur * 1.4}s ease-out ${pressDur * 0.5}s infinite`,
              transition: "left 0.15s ease, top 0.15s ease",
            }}
          />
          <span
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              boxShadow: `0 0 0 0 ${accent}88`,
              animation: `brainHeartbeat ${pressDur}s ease-in-out infinite`,
            }}
          />
        </>
      )}

      <div
        ref={innerRef}
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d", transition: motionEnabled ? "transform 0.1s linear" : undefined }}
      >
        <img
          src={brainImg}
          alt=""
          className="h-full w-full object-contain"
          style={{
            filter: `drop-shadow(0 0 ${24 * intensity}px ${accent}${pressed ? "cc" : "88"}) drop-shadow(0 12px 30px rgba(0,0,0,0.55))`,
            animation: motionEnabled ? `brainPulse ${pressDur}s ease-in-out infinite` : undefined,
            transform: pressed ? "scale(1.06)" : "scale(1)",
            transition: "transform 0.15s ease, filter 0.2s ease",
          }}
          draggable={false}
        />
      </div>

      {/* Region label chip while dragging */}
      {pressed && region && (
        <div
          className="pointer-events-none absolute left-1/2 -bottom-1 -translate-x-1/2 rounded-full border border-white/10 bg-black/60 px-3 py-1 text-[11px] font-semibold text-paper backdrop-blur"
          style={{ boxShadow: `0 0 20px ${accent}55` }}
        >
          {region}
        </div>
      )}

      <style>{`
        @keyframes brainPulse {
          0%, 100% { transform: scale(1); filter: brightness(1); }
          20% { transform: scale(1.09); filter: brightness(1.18); }
          40% { transform: scale(0.98); filter: brightness(0.95); }
          60% { transform: scale(1.05); filter: brightness(1.1); }
        }
        @keyframes brainAura {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        @keyframes brainSpark {
          0% { opacity: 0.9; transform: translate(-50%, -50%) scale(0.35); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(1.6); }
        }
        @keyframes brainHeartbeat {
          0%, 100% { box-shadow: 0 0 0 0 ${accent}00; }
          25% { box-shadow: 0 0 40px 8px ${accent}55; }
          50% { box-shadow: 0 0 0 0 ${accent}00; }
        }
      `}</style>
    </div>
  );
}

