import { useEffect, useRef, useState } from "react";
import brainAsset from "@/assets/brain-muscle.png.asset.json";
import { useBrainState, type BrainState } from "./BrainStateContext";

interface InteractiveBrainProps {
  size?: number;
  interactive?: boolean;
  className?: string;
  stateOverride?: BrainState;
}

const STATE_GLOW: Record<BrainState, string> = {
  idle: "rgba(255, 130, 150, 0.55)",
  focus: "rgba(120, 210, 255, 0.65)",
  training: "rgba(255, 190, 110, 0.65)",
  success: "rgba(120, 240, 190, 0.7)",
  error: "rgba(255, 90, 110, 0.75)",
  completed: "rgba(255, 170, 120, 0.65)",
};

export function InteractiveBrain({
  size = 680,
  interactive = true,
  className = "",
  stateOverride,
}: InteractiveBrainProps) {
  const { state: contextState } = useBrainState();
  const state = stateOverride ?? contextState;
  const glow = STATE_GLOW[state];

  const wrapRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Mouse-driven tilt + parallax
  useEffect(() => {
    if (!interactive || reducedMotion) return;
    const wrap = wrapRef.current;
    const tilt = tiltRef.current;
    if (!wrap || !tilt) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = Math.max(-0.5, Math.min(0.5, nx));
      targetY = Math.max(-0.5, Math.min(0.5, ny));
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      const rotY = currentX * 22;
      const rotX = -currentY * 16;
      const tx = currentX * 14;
      const ty = currentY * 10;
      tilt.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(${tx}px, ${ty}px, 0)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, [interactive, reducedMotion]);

  const pulseDuration = state === "error" ? "0.9s" : state === "success" ? "1.4s" : "2.2s";

  return (
    <div
      ref={wrapRef}
      className={`relative select-none ${className}`}
      style={{
        width: size,
        height: size,
        maxWidth: "100%",
        aspectRatio: "1",
        perspective: "1000px",
      }}
      aria-hidden="true"
    >
      <style>{`
        @keyframes brainPulse {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 22px ${glow}) drop-shadow(0 0 60px ${glow}); }
          50% { transform: scale(1.035); filter: drop-shadow(0 0 40px ${glow}) drop-shadow(0 0 110px ${glow}); }
        }
        @keyframes brainAura {
          0%, 100% { opacity: 0.55; transform: scale(1); }
          50% { opacity: 0.9; transform: scale(1.08); }
        }
        @keyframes brainSpark {
          0% { transform: translate(-50%, -50%) scale(0.4); opacity: 0; }
          40% { opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
        }
      `}</style>

      {/* soft radial aura */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 52%, ${glow} 0%, transparent 62%)`,
          animation: reducedMotion ? undefined : `brainAura ${pulseDuration} ease-in-out infinite`,
          filter: "blur(30px)",
        }}
      />

      {/* mouse-reactive tilt wrapper */}
      <div
        ref={tiltRef}
        className="absolute inset-0 flex items-center justify-center"
        style={{ transformStyle: "preserve-3d", transition: "transform 0.05s linear" }}
      >
        {/* pulsing brain image */}
        <img
          src={brainAsset.url}
          alt=""
          draggable={false}
          className="relative w-[92%] h-[92%] object-contain"
          style={{
            animation: reducedMotion ? undefined : `brainPulse ${pulseDuration} ease-in-out infinite`,
            transformOrigin: "center",
          }}
        />

        {/* rhythmic spark rings */}
        {!reducedMotion && (
          <>
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: "58%",
                height: "58%",
                border: `2px solid ${glow}`,
                animation: `brainSpark ${pulseDuration} ease-out infinite`,
              }}
            />
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: "58%",
                height: "58%",
                border: `1px solid ${glow}`,
                animation: `brainSpark ${pulseDuration} ease-out infinite`,
                animationDelay: "0.6s",
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
