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
  idle: "#50dcc8",
  focus: "#6ec8ff",
  training: "#ffb56b",
  success: "#6ff0b3",
  error: "#ff5a6e",
  completed: "#ffaf78",
};

const STATE_SPEED: Record<BrainState, number> = {
  idle: 2.6,
  focus: 2.0,
  training: 1.6,
  success: 1.2,
  error: 0.8,
  completed: 1.4,
};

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
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!interactive || reducedMotion) return;
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;

    let rx = 0, ry = 0, tx = 0, ty = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      tx = px * 18;
      ty = -py * 18;
    };
    const onLeave = () => { tx = 0; ty = 0; };

    const loop = () => {
      rx += (ty - rx) * 0.08;
      ry += (tx - ry) * 0.08;
      inner.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      raf = requestAnimationFrame(loop);
    };
    loop();

    window.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive, reducedMotion]);

  const intensity = pressed ? 1.7 : 1;
  const pressDur = pressed ? pulseDuration * 0.5 : pulseDuration;

  const onPressStart = () => setPressed(true);
  const onPressEnd = () => setPressed(false);

  return (
    <div
      ref={wrapRef}
      className={`relative select-none ${className}`}
      style={{ width: size, height: size, maxWidth: "100%", aspectRatio: "1", perspective: "900px", touchAction: "manipulation" }}
      onPointerDown={onPressStart}
      onPointerUp={onPressEnd}
      onPointerCancel={onPressEnd}
      onPointerLeave={onPressEnd}
      aria-hidden="true"
    >
      {/* aura */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 rounded-full"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${accent}${pressed ? "aa" : "66"} 0%, ${accent}22 40%, transparent 70%)`,
          filter: `blur(${pressed ? 44 : 30}px)`,
          transition: "background 0.2s ease, filter 0.2s ease",
          animation: reducedMotion ? undefined : `brainAura ${pressDur * 1.6}s ease-in-out infinite`,
        }}
      />
      {/* spark rings */}
      {!reducedMotion && (
        <>
          <span
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              border: `2px solid ${accent}aa`,
              animation: `brainSpark ${pressDur * 1.4}s ease-out infinite`,
            }}
          />
          <span
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              border: `2px solid ${accent}77`,
              animation: `brainSpark ${pressDur * 1.4}s ease-out ${pressDur * 0.5}s infinite`,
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
        style={{ transformStyle: "preserve-3d", transition: reducedMotion ? undefined : "transform 0.1s linear" }}
      >
        <img
          src={brainImg}
          alt=""
          className="h-full w-full object-contain"
          style={{
            filter: `drop-shadow(0 0 ${24 * intensity}px ${accent}${pressed ? "cc" : "88"}) drop-shadow(0 12px 30px rgba(0,0,0,0.55))`,
            animation: reducedMotion ? undefined : `brainPulse ${pressDur}s ease-in-out infinite`,
            transform: pressed ? "scale(1.06)" : "scale(1)",
            transition: "transform 0.15s ease, filter 0.2s ease",
          }}
          draggable={false}
        />
      </div>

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
          0% { opacity: 0.9; transform: scale(0.85); }
          100% { opacity: 0; transform: scale(1.5); }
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
