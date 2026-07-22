import { useEffect, useRef } from "react";
import { useBrainState, type BrainState } from "./BrainStateContext";

interface InteractiveBrainProps {
  size?: number;
  interactive?: boolean;
  className?: string;
  stateOverride?: BrainState;
}

interface Node {
  x: number;
  y: number;
  bx: number;
  by: number;
  r: number;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

const STATE_COLOR: Record<BrainState, { core: string; glow: string; line: string; accent: string }> = {
  idle:      { core: "#6bf0d6", glow: "rgba(80,220,200,0.35)",  line: "rgba(120,220,200,0.22)", accent: "#6bf0d6" },
  focus:     { core: "#a6f2df", glow: "rgba(140,240,220,0.45)", line: "rgba(140,240,220,0.30)", accent: "#a6f2df" },
  training:  { core: "#f5b64a", glow: "rgba(245,182,74,0.45)",  line: "rgba(245,182,74,0.28)",  accent: "#f5b64a" },
  success:   { core: "#7bffcc", glow: "rgba(120,255,200,0.65)", line: "rgba(120,255,200,0.45)", accent: "#7bffcc" },
  error:     { core: "#ff8f7a", glow: "rgba(255,143,122,0.45)", line: "rgba(255,143,122,0.28)", accent: "#ff8f7a" },
  completed: { core: "#f5b64a", glow: "rgba(245,182,74,0.55)",  line: "rgba(140,240,220,0.35)", accent: "#f5b64a" },
};

// Brain-silhouette-ish scatter (normalized 0..1). Two hemispheres.
function generateNodes(count: number): Node[] {
  const nodes: Node[] = [];
  for (let i = 0; i < count; i++) {
    // Elliptical distribution with midline gap
    const side = i % 2 === 0 ? -1 : 1;
    const t = Math.random();
    const angle = (Math.random() - 0.5) * Math.PI;
    const rx = 0.34 + Math.random() * 0.06;
    const ry = 0.30 + Math.random() * 0.08;
    const cx = 0.5 + side * (0.14 + t * 0.06);
    // Add some clustering
    const nx = cx + Math.cos(angle) * rx * (0.4 + Math.random() * 0.6) * (side === -1 ? -1 : 1) * 0.5;
    const ny = 0.5 + Math.sin(angle) * ry * (0.5 + Math.random() * 0.7);
    // Clip loosely to brain oval
    const dx = (nx - 0.5) / 0.42;
    const dy = (ny - 0.5) / 0.36;
    if (dx * dx + dy * dy > 1.05) continue;
    nodes.push({ x: nx, y: ny, bx: nx, by: ny, r: 1.2 + Math.random() * 1.6, phase: Math.random() * Math.PI * 2 });
  }
  return nodes;
}

export function InteractiveBrain({ size = 320, interactive = true, className = "", stateOverride }: InteractiveBrainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { state: ctxState } = useBrainState();
  const state = stateOverride ?? ctxState;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 640px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const setSize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(canvas);

    const nodeCount = reduced ? 40 : isMobile ? 70 : 110;
    const nodes = generateNodes(nodeCount);
    const particles: Particle[] = [];

    const mouse = { x: -1, y: -1, active: false };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width;
      mouse.y = (e.clientY - r.top) / r.height;
      mouse.active = true;
      if (!reduced && interactive && Math.random() < 0.4) {
        particles.push({
          x: mouse.x, y: mouse.y,
          vx: (Math.random() - 0.5) * 0.004,
          vy: (Math.random() - 0.5) * 0.004,
          life: 0, max: 40 + Math.random() * 30,
        });
      }
    };
    const onLeave = () => { mouse.active = false; };
    if (interactive) {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
    }

    // Precompute edges (nearest neighbors)
    const edges: [number, number, number][] = []; // i, j, base dist
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      let best: { j: number; d: number }[] = [];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.bx - b.bx, a.by - b.by);
        if (d < 0.16) best.push({ j, d });
      }
      best.sort((x, y) => x.d - y.d);
      best.slice(0, 3).forEach((e) => edges.push([i, e.j, e.d]));
    }

    let raf = 0;
    let running = true;
    let t0 = performance.now();
    let paused = false;

    // Pause when off-screen
    const io = new IntersectionObserver(([entry]) => { paused = !entry.isIntersecting; });
    io.observe(canvas);

    const onVisibility = () => { paused = document.hidden; };
    document.addEventListener("visibilitychange", onVisibility);

    function draw(now: number) {
      if (!ctx || !canvas) return;
      const dt = Math.min(now - t0, 60); t0 = now;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const s = stateRef.current;
      const col = STATE_COLOR[s];

      ctx.clearRect(0, 0, w, h);

      const time = now * 0.001;
      const pulseSpeed = s === "training" ? 2.4 : s === "success" ? 3.5 : s === "error" ? 1.4 : 1.0;
      const globalPulse = 0.5 + 0.5 * Math.sin(time * pulseSpeed);

      // Center glow (subtle)
      const cx = w * 0.5, cy = h * 0.5;
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.55);
      rg.addColorStop(0, col.glow);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.globalCompositeOperation = "lighter";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      // Node motion (drift + attracted to mouse)
      for (const n of nodes) {
        const drift = reduced ? 0 : Math.sin(time * 0.7 + n.phase) * 0.003;
        n.x = n.bx + drift;
        n.y = n.by + Math.cos(time * 0.5 + n.phase) * (reduced ? 0 : 0.0025);
        if (interactive && mouse.active && !reduced) {
          const dx = mouse.x - n.x, dy = mouse.y - n.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.03) {
            const f = (0.03 - d2) * 0.4;
            n.x += dx * f;
            n.y += dy * f;
          }
        }
      }

      // Edges
      ctx.lineWidth = 1;
      for (const [i, j, base] of edges) {
        const a = nodes[i], b = nodes[j];
        const ax = a.x * w, ay = a.y * h;
        const bx = b.x * w, by = b.y * h;
        const flick = 0.5 + 0.5 * Math.sin(time * (1.6 + base * 8) + i * 0.7);
        const alpha = 0.15 + flick * 0.35 * (s === "training" || s === "success" ? 1 : 0.6);
        ctx.strokeStyle = col.line.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }

      // Nodes
      for (const n of nodes) {
        const px = n.x * w, py = n.y * h;
        const rr = n.r + globalPulse * (s === "success" ? 1.6 : 0.8);
        ctx.beginPath();
        ctx.fillStyle = col.core;
        ctx.globalAlpha = 0.75 + globalPulse * 0.25;
        ctx.arc(px, py, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Cursor particles
      if (interactive && !reduced) {
        for (let k = particles.length - 1; k >= 0; k--) {
          const p = particles[k];
          p.life += dt * 0.06;
          p.x += p.vx;
          p.y += p.vy;
          if (p.life > p.max) { particles.splice(k, 1); continue; }
          const a = 1 - p.life / p.max;
          ctx.fillStyle = col.accent;
          ctx.globalAlpha = a * 0.7;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Success ring
      if (s === "success" || s === "completed") {
        const r = ((now % 900) / 900) * w * 0.5;
        ctx.strokeStyle = col.core;
        ctx.globalAlpha = 1 - r / (w * 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    function loop(now: number) {
      if (!running) return;
      if (!paused) draw(now);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive]);

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size, maxWidth: "100%" }}
      aria-hidden
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
