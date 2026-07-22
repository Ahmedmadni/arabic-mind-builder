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
  hemisphere: -1 | 1;
}

interface Edge {
  i: number;
  j: number;
  d: number;
  phase: number;
  pulseOffset: number;
}

interface NeuralPulse {
  edge: number;
  progress: number;
  speed: number;
  phase: number;
}

interface CursorParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

const STATE_COLOR: Record<
  BrainState,
  {
    core: string;
    glow: string;
    line: string;
    accent: string;
  }
> = {
  idle: {
    core: "#6bf0d6",
    glow: "rgba(80,220,200,0.28)",
    line: "rgba(120,220,200,0.20)",
    accent: "#6bf0d6",
  },
  focus: {
    core: "#a6f2df",
    glow: "rgba(140,240,220,0.38)",
    line: "rgba(140,240,220,0.28)",
    accent: "#a6f2df",
  },
  training: {
    core: "#f5b64a",
    glow: "rgba(245,182,74,0.40)",
    line: "rgba(245,182,74,0.26)",
    accent: "#f5b64a",
  },
  success: {
    core: "#7bffcc",
    glow: "rgba(120,255,200,0.58)",
    line: "rgba(120,255,200,0.42)",
    accent: "#7bffcc",
  },
  error: {
    core: "#ff8f7a",
    glow: "rgba(255,143,122,0.38)",
    line: "rgba(255,143,122,0.25)",
    accent: "#ff8f7a",
  },
  completed: {
    core: "#f5b64a",
    glow: "rgba(245,182,74,0.48)",
    line: "rgba(140,240,220,0.30)",
    accent: "#f5b64a",
  },
};

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/**
 * Organic human-brain silhouette.
 *
 * Coordinates are normalized from 0..1.
 * The shape is deliberately asymmetric and irregular so it reads
 * as a biological brain rather than a perfect ellipse.
 */
function isInsideBrain(x: number, y: number) {
  const left = x < 0.5;
  const cx = left ? 0.355 : 0.645;

  const dx = (x - cx) / 0.255;
  const dy = (y - 0.5) / 0.355;

  const ellipse = dx * dx + dy * dy;

  if (ellipse > 1) return false;

  // Central longitudinal fissure
  if (Math.abs(x - 0.5) < 0.018) return false;

  // More organic front/back contour
  if (y < 0.24 && Math.abs(x - 0.5) > 0.29) return false;
  if (y > 0.79 && Math.abs(x - 0.5) > 0.27) return false;

  // Slight irregularities along the outer cortex
  const organic = Math.sin(y * 38 + x * 12) * 0.009 + Math.sin(y * 73 - x * 21) * 0.006;

  return ellipse < 0.98 + organic;
}

function generateNodes(count: number): Node[] {
  const nodes: Node[] = [];

  let attempts = 0;
  const maxAttempts = count * 40;

  while (nodes.length < count && attempts < maxAttempts) {
    attempts++;

    const x = randomBetween(0.16, 0.84);
    const y = randomBetween(0.15, 0.85);

    if (!isInsideBrain(x, y)) continue;

    const hemisphere: -1 | 1 = x < 0.5 ? -1 : 1;

    // Avoid overly dense clusters
    const tooClose = nodes.some((node) => {
      const dx = node.bx - x;
      const dy = node.by - y;
      return dx * dx + dy * dy < 0.0011;
    });

    if (tooClose) continue;

    nodes.push({
      x,
      y,
      bx: x,
      by: y,
      r: randomBetween(0.75, 1.9),
      phase: Math.random() * Math.PI * 2,
      hemisphere,
    });
  }

  return nodes;
}

function generateEdges(nodes: Node[]): Edge[] {
  const edges: Edge[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const current = nodes[i];

    const nearest: { index: number; distance: number }[] = [];

    for (let j = i + 1; j < nodes.length; j++) {
      const target = nodes[j];

      const dx = current.bx - target.bx;
      const dy = current.by - target.by;
      const distance = Math.sqrt(dx * dx + dy * dy);

      const sameHemisphere = current.hemisphere === target.hemisphere;

      const maxDistance = sameHemisphere ? 0.135 : 0.075;

      if (distance < maxDistance) {
        nearest.push({
          index: j,
          distance,
        });
      }
    }

    nearest.sort((a, b) => a.distance - b.distance);

    nearest.slice(0, 3).forEach(({ index, distance }) => {
      edges.push({
        i,
        j: index,
        d: distance,
        phase: Math.random() * Math.PI * 2,
        pulseOffset: Math.random(),
      });
    });
  }

  return edges;
}

function drawBrainOutline(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, alpha: number) {
  ctx.save();

  ctx.beginPath();

  // Left hemisphere
  ctx.moveTo(w * 0.5, h * 0.19);

  ctx.bezierCurveTo(w * 0.42, h * 0.14, w * 0.29, h * 0.15, w * 0.22, h * 0.24);

  ctx.bezierCurveTo(w * 0.14, h * 0.34, w * 0.14, h * 0.5, w * 0.18, h * 0.64);

  ctx.bezierCurveTo(w * 0.21, h * 0.76, w * 0.32, h * 0.84, w * 0.44, h * 0.81);

  ctx.bezierCurveTo(w * 0.48, h * 0.8, w * 0.5, h * 0.76, w * 0.5, h * 0.7);

  // Right hemisphere
  ctx.moveTo(w * 0.5, h * 0.19);

  ctx.bezierCurveTo(w * 0.58, h * 0.14, w * 0.71, h * 0.15, w * 0.78, h * 0.24);

  ctx.bezierCurveTo(w * 0.86, h * 0.34, w * 0.86, h * 0.5, w * 0.82, h * 0.64);

  ctx.bezierCurveTo(w * 0.79, h * 0.76, w * 0.68, h * 0.84, w * 0.56, h * 0.81);

  ctx.bezierCurveTo(w * 0.52, h * 0.8, w * 0.5, h * 0.76, w * 0.5, h * 0.7);

  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(0.8, w * 0.004);
  ctx.stroke();

  ctx.restore();
}

function drawCorticalFolds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  alpha: number,
  time: number,
) {
  ctx.save();

  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(0.45, w * 0.002);

  const folds = [
    // Left upper cortex
    [0.23, 0.3, 0.3, 0.25, 0.39, 0.28],
    [0.2, 0.37, 0.29, 0.32, 0.4, 0.36],
    [0.19, 0.45, 0.28, 0.4, 0.4, 0.44],
    [0.19, 0.54, 0.29, 0.49, 0.4, 0.53],
    [0.21, 0.63, 0.3, 0.58, 0.4, 0.62],
    [0.27, 0.71, 0.34, 0.67, 0.42, 0.7],

    // Right upper cortex
    [0.77, 0.3, 0.7, 0.25, 0.61, 0.28],
    [0.8, 0.37, 0.71, 0.32, 0.6, 0.36],
    [0.81, 0.45, 0.72, 0.4, 0.6, 0.44],
    [0.81, 0.54, 0.71, 0.49, 0.6, 0.53],
    [0.79, 0.63, 0.7, 0.58, 0.6, 0.62],
    [0.73, 0.71, 0.66, 0.67, 0.58, 0.7],
  ];

  folds.forEach((fold, index) => {
    const [x1, y1, cx, cy, x2, y2] = fold;

    const offset = Math.sin(time * 0.35 + index) * 0.0015;

    ctx.beginPath();
    ctx.moveTo((x1 + offset) * w, y1 * h);
    ctx.quadraticCurveTo(cx * w, cy * h, (x2 - offset) * w, y2 * h);
    ctx.stroke();
  });

  // Secondary shorter sulci
  const secondaryFolds = [
    [0.25, 0.33, 0.31, 0.3, 0.35, 0.34],
    [0.24, 0.42, 0.3, 0.38, 0.36, 0.43],
    [0.25, 0.52, 0.32, 0.47, 0.37, 0.52],
    [0.29, 0.61, 0.34, 0.57, 0.38, 0.61],

    [0.75, 0.33, 0.69, 0.3, 0.65, 0.34],
    [0.76, 0.42, 0.7, 0.38, 0.64, 0.43],
    [0.75, 0.52, 0.68, 0.47, 0.63, 0.52],
    [0.71, 0.61, 0.66, 0.57, 0.62, 0.61],
  ];

  ctx.globalAlpha = alpha * 0.65;

  secondaryFolds.forEach((fold, index) => {
    const [x1, y1, cx, cy, x2, y2] = fold;

    const offset = Math.sin(time * 0.25 + index * 1.4) * 0.001;

    ctx.beginPath();
    ctx.moveTo((x1 + offset) * w, y1 * h);
    ctx.quadraticCurveTo(cx * w, cy * h, (x2 - offset) * w, y2 * h);
    ctx.stroke();
  });

  // Central fissure
  ctx.globalAlpha = alpha * 1.15;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.2);
  ctx.bezierCurveTo(w * 0.495, h * 0.34, w * 0.505, h * 0.46, w * 0.5, h * 0.6);
  ctx.stroke();

  ctx.restore();
}

export function InteractiveBrain({
  size = 320,
  interactive = true,
  className = "",
  stateOverride,
}: InteractiveBrainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { state: ctxState } = useBrainState();

  const state = stateOverride ?? ctxState;

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d", {
      alpha: true,
      desynchronized: true,
    });

    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isMobile = window.matchMedia("(max-width: 640px)").matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const setSize = () => {
      const rect = canvas.getBoundingClientRect();

      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setSize();

    const resizeObserver = new ResizeObserver(setSize);
    resizeObserver.observe(canvas);

    const nodeCount = reduced ? 42 : isMobile ? 72 : 118;

    const nodes = generateNodes(nodeCount);
    const edges = generateEdges(nodes);

    const neuralPulses: NeuralPulse[] = [];

    const pulseCount = reduced ? 0 : isMobile ? 8 : 14;

    for (let i = 0; i < pulseCount; i++) {
      neuralPulses.push({
        edge: Math.floor(Math.random() * Math.max(edges.length, 1)),
        progress: Math.random(),
        speed: randomBetween(0.08, 0.2),
        phase: Math.random() * Math.PI * 2,
      });
    }

    const cursorParticles: CursorParticle[] = [];

    const mouse = {
      x: -1,
      y: -1,
      targetX: -1,
      targetY: -1,
      active: false,
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();

      mouse.targetX = (event.clientX - rect.left) / rect.width;
      mouse.targetY = (event.clientY - rect.top) / rect.height;
      mouse.active = true;

      if (interactive && !reduced && Math.random() < (isMobile ? 0.04 : 0.16)) {
        cursorParticles.push({
          x: mouse.targetX,
          y: mouse.targetY,
          vx: randomBetween(-0.0018, 0.0018),
          vy: randomBetween(-0.0018, 0.0018),
          life: 0,
          maxLife: randomBetween(35, 70),
          size: randomBetween(0.7, 1.8),
        });
      }
    };

    const onPointerLeave = () => {
      mouse.active = false;
    };

    if (interactive) {
      canvas.addEventListener("pointermove", onPointerMove, {
        passive: true,
      });

      canvas.addEventListener("pointerleave", onPointerLeave);
    }

    let animationFrame = 0;
    let running = true;
    let paused = false;
    let lastTime = performance.now();

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        paused = !entry.isIntersecting;
      },
      {
        threshold: 0.01,
      },
    );

    intersectionObserver.observe(canvas);

    const onVisibilityChange = () => {
      paused = document.hidden;
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    const draw = (now: number) => {
      if (!canvas || !ctx) return;

      const delta = Math.min(now - lastTime, 50);

      lastTime = now;

      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      const currentState = stateRef.current;
      const colors = STATE_COLOR[currentState];

      const time = now * 0.001;

      const activityMultiplier =
        currentState === "training"
          ? 1.55
          : currentState === "success"
            ? 2.15
            : currentState === "error"
              ? 0.65
              : currentState === "focus"
                ? 1.25
                : currentState === "completed"
                  ? 1.35
                  : 0.85;

      const pulseSpeed =
        currentState === "training"
          ? 2.4
          : currentState === "success"
            ? 3.4
            : currentState === "error"
              ? 1.25
              : currentState === "focus"
                ? 1.5
                : 0.9;

      const globalPulse = 0.5 + 0.5 * Math.sin(time * pulseSpeed);

      const centerX = width * 0.5;
      const centerY = height * 0.5;

      ctx.clearRect(0, 0, width, height);

      /*
       * Ambient neural atmosphere
       */
      const atmosphere = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * 0.56);

      atmosphere.addColorStop(0, colors.glow);
      atmosphere.addColorStop(0.48, colors.glow.replace(/[\d.]+\)$/, "0.08)"));
      atmosphere.addColorStop(1, "rgba(0,0,0,0)");

      ctx.save();

      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = atmosphere;
      ctx.fillRect(0, 0, width, height);

      ctx.restore();

      /*
       * Smooth mouse interpolation
       */
      if (interactive && mouse.active && !reduced) {
        mouse.x += (mouse.targetX - mouse.x) * 0.12;
        mouse.y += (mouse.targetY - mouse.y) * 0.12;
      } else if (!mouse.active) {
        mouse.x += (-1 - mouse.x) * 0.06;
        mouse.y += (-1 - mouse.y) * 0.06;
      }

      /*
       * Brain breathing.
       * Only very subtle movement so the brain feels alive,
       * without looking like a bouncing UI element.
       */
      const breathing = reduced ? 1 : 1 + Math.sin(time * 0.85) * 0.006 * (currentState === "success" ? 1.5 : 1);

      const brainOffsetX = centerX * (1 - breathing);
      const brainOffsetY = centerY * (1 - breathing);

      ctx.save();

      ctx.translate(centerX, centerY);
      ctx.scale(breathing, breathing);
      ctx.translate(-centerX, -centerY);

      /*
       * Outer brain aura
       */
      ctx.save();

      ctx.globalCompositeOperation = "lighter";

      const outerGlow = ctx.createRadialGradient(centerX, centerY, width * 0.12, centerX, centerY, width * 0.4);

      outerGlow.addColorStop(0, colors.glow.replace(/[\d.]+\)$/, "0.22)"));

      outerGlow.addColorStop(0.65, colors.glow.replace(/[\d.]+\)$/, "0.08)"));

      outerGlow.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = outerGlow;

      ctx.beginPath();

      ctx.ellipse(centerX, centerY, width * 0.34, height * 0.36, 0, 0, Math.PI * 2);

      ctx.fill();

      ctx.restore();

      /*
       * Cortical folds
       */
      drawCorticalFolds(ctx, width, height, colors.core, currentState === "error" ? 0.18 : 0.24, time);

      /*
       * Outer silhouette
       */
      drawBrainOutline(ctx, width, height, colors.core, currentState === "success" ? 0.6 : 0.34);

      /*
       * Mouse neural field
       */
      if (interactive && mouse.active && !reduced && mouse.x >= 0 && mouse.y >= 0) {
        const mx = mouse.x * width;
        const my = mouse.y * height;

        const fieldRadius = width * 0.18;

        const field = ctx.createRadialGradient(mx, my, 0, mx, my, fieldRadius);

        field.addColorStop(0, colors.glow.replace(/[\d.]+\)$/, "0.38)"));

        field.addColorStop(0.42, colors.glow.replace(/[\d.]+\)$/, "0.12)"));

        field.addColorStop(1, "rgba(0,0,0,0)");

        ctx.save();

        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = field;

        ctx.beginPath();
        ctx.arc(mx, my, fieldRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      /*
       * Update neural nodes
       */
      for (const node of nodes) {
        const driftAmount = reduced ? 0 : 0.0025;

        node.x = node.bx + Math.sin(time * 0.55 + node.phase) * driftAmount;

        node.y = node.by + Math.cos(time * 0.42 + node.phase) * driftAmount * 0.75;

        if (interactive && mouse.active && !reduced && mouse.x >= 0 && mouse.y >= 0) {
          const dx = mouse.x - node.x;
          const dy = mouse.y - node.y;

          const distance = Math.sqrt(dx * dx + dy * dy);

          const influenceRadius = 0.17;

          if (distance < influenceRadius) {
            const influence = 1 - distance / influenceRadius;

            node.x += dx * influence * 0.018;
            node.y += dy * influence * 0.018;
          }
        }
      }

      /*
       * Neural connections
       */
      ctx.save();

      ctx.lineWidth = Math.max(0.45, width * 0.0017);

      for (let index = 0; index < edges.length; index++) {
        const edge = edges[index];

        const a = nodes[edge.i];
        const b = nodes[edge.j];

        const ax = a.x * width;
        const ay = a.y * height;

        const bx = b.x * width;
        const by = b.y * height;

        const wave = 0.5 + 0.5 * Math.sin(time * (0.7 + edge.d * 8) * activityMultiplier + edge.phase);

        let alpha = 0.075 + wave * 0.18 * activityMultiplier;

        /*
         * Mouse makes nearby neural pathways brighter.
         */
        if (interactive && mouse.active && !reduced && mouse.x >= 0 && mouse.y >= 0) {
          const mx = mouse.x * width;
          const my = mouse.y * height;

          const midX = (ax + bx) * 0.5;
          const midY = (ay + by) * 0.5;

          const distance = Math.hypot(mx - midX, my - midY);

          const influence = Math.max(0, 1 - distance / (width * 0.2));

          alpha += influence * 0.35;
        }

        ctx.globalAlpha = Math.min(alpha, 0.72);
        ctx.strokeStyle = colors.line;

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }

      ctx.restore();

      /*
       * Traveling neural energy pulses
       */
      if (!reduced && edges.length > 0) {
        ctx.save();

        ctx.globalCompositeOperation = "lighter";

        for (const pulse of neuralPulses) {
          const edge = edges[pulse.edge % edges.length];

          pulse.progress += (delta / 1000) * pulse.speed * activityMultiplier;

          if (pulse.progress > 1) {
            pulse.progress = 0;
            pulse.edge = Math.floor(Math.random() * edges.length);
          }

          const a = nodes[edge.i];
          const b = nodes[edge.j];

          const x = (a.x + (b.x - a.x) * pulse.progress) * width;

          const y = (a.y + (b.y - a.y) * pulse.progress) * height;

          const pulseSize = 1.3 + Math.sin(time * 3 + pulse.phase) * 0.45;

          const pulseGlow = ctx.createRadialGradient(x, y, 0, x, y, width * 0.028);

          pulseGlow.addColorStop(0, colors.core);

          pulseGlow.addColorStop(0.25, colors.glow.replace(/[\d.]+\)$/, "0.9)"));

          pulseGlow.addColorStop(1, "rgba(0,0,0,0)");

          ctx.fillStyle = pulseGlow;

          ctx.beginPath();

          ctx.arc(x, y, width * 0.028, 0, Math.PI * 2);

          ctx.fill();

          ctx.fillStyle = colors.core;

          ctx.globalAlpha = 0.95;

          ctx.beginPath();

          ctx.arc(x, y, pulseSize, 0, Math.PI * 2);

          ctx.fill();
        }

        ctx.restore();
      }

      /*
       * Neural nodes
       */
      ctx.save();

      ctx.globalCompositeOperation = "lighter";

      for (const node of nodes) {
        const x = node.x * width;
        const y = node.y * height;

        let influence = 0;

        if (interactive && mouse.active && !reduced && mouse.x >= 0 && mouse.y >= 0) {
          const distance = Math.hypot(mouse.x - node.x, mouse.y - node.y);

          influence = Math.max(0, 1 - distance / 0.15);
        }

        const localPulse = 0.5 + 0.5 * Math.sin(time * (1.0 + influence * 2.0) * activityMultiplier + node.phase);

        const radius = node.r + localPulse * (0.45 + influence * 1.8);

        const glowRadius = width * (0.014 + influence * 0.022);

        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);

        glow.addColorStop(0, colors.core);

        glow.addColorStop(0.24, colors.glow.replace(/[\d.]+\)$/, "0.82)"));

        glow.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = glow;

        ctx.globalAlpha = 0.28 + localPulse * 0.22 + influence * 0.42;

        ctx.beginPath();

        ctx.arc(x, y, glowRadius, 0, Math.PI * 2);

        ctx.fill();

        ctx.fillStyle = colors.core;

        ctx.globalAlpha = 0.55 + localPulse * 0.35 + influence * 0.2;

        ctx.beginPath();

        ctx.arc(x, y, radius, 0, Math.PI * 2);

        ctx.fill();
      }

      ctx.restore();

      /*
       * Cursor particles
       */
      if (interactive && !reduced) {
        for (let i = cursorParticles.length - 1; i >= 0; i--) {
          const particle = cursorParticles[i];

          particle.life += delta * 0.06;

          particle.x += particle.vx;

          particle.y += particle.vy;

          if (particle.life > particle.maxLife) {
            cursorParticles.splice(i, 1);

            continue;
          }

          const alpha = 1 - particle.life / particle.maxLife;

          ctx.save();

          ctx.globalCompositeOperation = "lighter";

          ctx.globalAlpha = alpha * 0.65;

          ctx.fillStyle = colors.accent;

          ctx.beginPath();

          ctx.arc(particle.x * width, particle.y * height, particle.size, 0, Math.PI * 2);

          ctx.fill();

          ctx.restore();
        }
      }

      /*
       * Success / completed energy wave
       */
      if (currentState === "success" || currentState === "completed") {
        const cycle = (now % 1500) / 1500;

        const radius = cycle * width * 0.42;

        ctx.save();

        ctx.globalCompositeOperation = "lighter";

        ctx.globalAlpha = (1 - cycle) * (currentState === "success" ? 0.42 : 0.2);

        ctx.strokeStyle = colors.core;

        ctx.lineWidth = Math.max(1, width * 0.004);

        ctx.beginPath();

        ctx.ellipse(centerX, centerY, radius, radius * 0.76, 0, 0, Math.PI * 2);

        ctx.stroke();

        ctx.restore();
      }

      ctx.restore();

      // Prevent unused calculation warning while keeping
      // the breathing transform concept explicit.
      void brainOffsetX;
      void brainOffsetY;
    };

    const loop = (now: number) => {
      if (!running) return;

      if (!paused) {
        draw(now);
      }

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);

    return () => {
      running = false;

      cancelAnimationFrame(animationFrame);

      resizeObserver.disconnect();

      intersectionObserver.disconnect();

      document.removeEventListener("visibilitychange", onVisibilityChange);

      canvas.removeEventListener("pointermove", onPointerMove);

      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [interactive]);

  return (
    <div
      className={`relative ${className}`}
      style={{
        width: size,
        height: size,
        maxWidth: "100%",
      }}
      aria-hidden
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
