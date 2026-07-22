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
  distance: number;
  phase: number;
}

interface NeuralPulse {
  edge: number;
  progress: number;
  speed: number;
  phase: number;
}

interface Fold {
  points: Array<{ x: number; y: number }>;
  width: number;
  phase: number;
  depth: number;
  hemisphere: -1 | 1;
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
    core: "#4fd8ff",
    glow: "rgba(40,170,255,0.30)",
    line: "rgba(50,190,255,0.24)",
    accent: "#66e8ff",
  },
  focus: {
    core: "#76ecff",
    glow: "rgba(60,210,255,0.40)",
    line: "rgba(90,220,255,0.30)",
    accent: "#9af4ff",
  },
  training: {
    core: "#35d9ff",
    glow: "rgba(20,150,255,0.42)",
    line: "rgba(50,190,255,0.32)",
    accent: "#6cecff",
  },
  success: {
    core: "#8bffe1",
    glow: "rgba(80,255,210,0.58)",
    line: "rgba(100,255,220,0.42)",
    accent: "#b0ffe9",
  },
  error: {
    core: "#ff8f9c",
    glow: "rgba(255,90,120,0.35)",
    line: "rgba(255,100,130,0.25)",
    accent: "#ffb0bb",
  },
  completed: {
    core: "#65e8ff",
    glow: "rgba(50,190,255,0.46)",
    line: "rgba(80,210,255,0.34)",
    accent: "#a1f4ff",
  },
};

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function isInsideBrain(x: number, y: number) {
  const hemisphere = x < 0.5 ? -1 : 1;

  const cx = hemisphere === -1 ? 0.355 : 0.645;

  const dx = (x - cx) / 0.255;
  const dy = (y - 0.5) / 0.355;

  let shape = dx * dx + dy * dy;

  const topBulge = Math.sin((x + y) * 38) * 0.015 + Math.sin((x * 3 - y) * 72) * 0.008;

  const bottomVariation = Math.sin(x * 55 + y * 20) * 0.008;

  shape -= topBulge;
  shape += bottomVariation;

  if (shape > 1) return false;

  // Longitudinal fissure
  if (Math.abs(x - 0.5) < 0.015) return false;

  // More anatomical narrowing at top and bottom
  if (y < 0.2 && Math.abs(x - 0.5) > 0.27) {
    return false;
  }

  if (y > 0.82 && Math.abs(x - 0.5) > 0.25) {
    return false;
  }

  return true;
}

function generateNodes(count: number): Node[] {
  const nodes: Node[] = [];

  let attempts = 0;

  while (nodes.length < count && attempts < count * 50) {
    attempts++;

    const x = randomBetween(0.16, 0.84);
    const y = randomBetween(0.15, 0.85);

    if (!isInsideBrain(x, y)) continue;

    const hemisphere: -1 | 1 = x < 0.5 ? -1 : 1;

    const minDistance = hemisphere === -1 ? 0.00075 : 0.00075;

    const tooClose = nodes.some((node) => {
      const dx = node.bx - x;
      const dy = node.by - y;

      return dx * dx + dy * dy < minDistance;
    });

    if (tooClose) continue;

    nodes.push({
      x,
      y,
      bx: x,
      by: y,
      r: randomBetween(0.65, 1.7),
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

    const candidates: {
      index: number;
      distance: number;
    }[] = [];

    for (let j = i + 1; j < nodes.length; j++) {
      const target = nodes[j];

      const dx = current.bx - target.bx;

      const dy = current.by - target.by;

      const distance = Math.sqrt(dx * dx + dy * dy);

      const sameHemisphere = current.hemisphere === target.hemisphere;

      const maxDistance = sameHemisphere ? 0.115 : 0.065;

      if (distance < maxDistance) {
        candidates.push({
          index: j,
          distance,
        });
      }
    }

    candidates.sort((a, b) => a.distance - b.distance);

    candidates.slice(0, 3).forEach(({ index, distance }) => {
      edges.push({
        i,
        j: index,
        distance,
        phase: Math.random() * Math.PI * 2,
      });
    });
  }

  return edges;
}

/**
 * Creates many organic cortical folds.
 *
 * Instead of using a few static curves, this creates
 * several layers of irregular paths:
 *
 * - primary gyri
 * - secondary sulci
 * - fine cortical details
 */
function generateCorticalFolds(density: "primary" | "secondary" | "fine"): Fold[] {
  const folds: Fold[] = [];

  const count = density === "primary" ? 30 : density === "secondary" ? 58 : 105;

  const length = density === "primary" ? 0.18 : density === "secondary" ? 0.105 : 0.055;

  const width = density === "primary" ? 0.0032 : density === "secondary" ? 0.0018 : 0.0009;

  for (let i = 0; i < count; i++) {
    const hemisphere: -1 | 1 = Math.random() > 0.5 ? -1 : 1;

    const centerX = hemisphere === -1 ? randomBetween(0.205, 0.455) : randomBetween(0.545, 0.795);

    const centerY = randomBetween(0.235, 0.765);

    const points: Array<{
      x: number;
      y: number;
    }> = [];

    const angle = randomBetween(-Math.PI, Math.PI);

    const segments = density === "primary" ? 10 : density === "secondary" ? 7 : 5;

    const curvature = randomBetween(-0.55, 0.55);

    for (let p = 0; p <= segments; p++) {
      const progress = p / segments;

      const distance = (progress - 0.5) * length;

      const wave = Math.sin(progress * Math.PI * randomBetween(1.3, 2.8) + i) * curvature * 0.018;

      const x = centerX + Math.cos(angle) * distance + Math.cos(angle + Math.PI / 2) * wave;

      const y = centerY + Math.sin(angle) * distance + Math.sin(angle + Math.PI / 2) * wave;

      if (isInsideBrain(x, y)) {
        points.push({
          x,
          y,
        });
      }
    }

    if (points.length >= 3) {
      folds.push({
        points,
        width,
        phase: Math.random() * Math.PI * 2,
        depth: Math.random(),
        hemisphere,
      });
    }
  }

  return folds;
}

function drawOrganicFold(
  ctx: CanvasRenderingContext2D,
  fold: Fold,
  width: number,
  height: number,
  color: string,
  time: number,
  alphaMultiplier: number,
) {
  const points = fold.points;

  if (points.length < 2) return;

  ctx.beginPath();

  const first = points[0];

  ctx.moveTo(first.x * width, first.y * height);

  for (let i = 1; i < points.length; i++) {
    const previous = points[i - 1];

    const current = points[i];

    const midX = (previous.x + current.x) / 2;

    const midY = (previous.y + current.y) / 2;

    const movement = Math.sin(time * 0.32 + fold.phase + i) * 0.0015;

    ctx.quadraticCurveTo(previous.x * width, previous.y * height, (midX + movement) * width, midY * height);
  }

  const last = points[points.length - 1];

  ctx.lineTo(last.x * width, last.y * height);

  const depthAlpha = 0.2 + fold.depth * 0.45;

  ctx.strokeStyle = color;

  ctx.globalAlpha = depthAlpha * alphaMultiplier;

  ctx.stroke();
}

function drawBrainOutline(ctx: CanvasRenderingContext2D, width: number, height: number, color: string, alpha: number) {
  ctx.save();

  ctx.beginPath();

  // Left hemisphere
  ctx.moveTo(width * 0.5, height * 0.18);

  ctx.bezierCurveTo(width * 0.42, height * 0.13, width * 0.3, height * 0.15, width * 0.22, height * 0.24);

  ctx.bezierCurveTo(width * 0.14, height * 0.34, width * 0.14, height * 0.5, width * 0.18, height * 0.65);

  ctx.bezierCurveTo(width * 0.21, height * 0.77, width * 0.32, height * 0.85, width * 0.44, height * 0.81);

  ctx.bezierCurveTo(width * 0.48, height * 0.8, width * 0.5, height * 0.75, width * 0.5, height * 0.69);

  // Right hemisphere
  ctx.moveTo(width * 0.5, height * 0.18);

  ctx.bezierCurveTo(width * 0.58, height * 0.13, width * 0.7, height * 0.15, width * 0.78, height * 0.24);

  ctx.bezierCurveTo(width * 0.86, height * 0.34, width * 0.86, height * 0.5, width * 0.82, height * 0.65);

  ctx.bezierCurveTo(width * 0.79, height * 0.77, width * 0.68, height * 0.85, width * 0.56, height * 0.81);

  ctx.bezierCurveTo(width * 0.52, height * 0.8, width * 0.5, height * 0.75, width * 0.5, height * 0.69);

  ctx.strokeStyle = color;

  ctx.globalAlpha = alpha;

  ctx.lineWidth = Math.max(0.8, width * 0.003);

  ctx.stroke();

  ctx.restore();
}

function drawCentralFissure(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  alpha: number,
  time: number,
) {
  ctx.save();

  ctx.strokeStyle = color;

  ctx.globalAlpha = alpha;

  ctx.lineWidth = Math.max(0.7, width * 0.002);

  ctx.beginPath();

  ctx.moveTo(width * 0.5, height * 0.18);

  for (let i = 0; i <= 18; i++) {
    const progress = i / 18;

    const y = 0.18 + progress * 0.58;

    const x = 0.5 + Math.sin(progress * Math.PI * 5 + time * 0.25) * 0.004;

    if (i === 0) {
      ctx.moveTo(x * width, y * height);
    } else {
      ctx.lineTo(x * width, y * height);
    }
  }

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

  const { state: contextState } = useBrainState();

  const state = stateOverride ?? contextState;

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

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const mobile = window.matchMedia("(max-width: 640px)").matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();

      const width = Math.max(1, rect.width);

      const height = Math.max(1, rect.height);

      canvas.width = Math.floor(width * dpr);

      canvas.height = Math.floor(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);

    resizeObserver.observe(canvas);

    const nodeCount = reducedMotion ? 48 : mobile ? 85 : 150;

    const nodes = generateNodes(nodeCount);

    const edges = generateEdges(nodes);

    const primaryFolds = generateCorticalFolds("primary");

    const secondaryFolds = generateCorticalFolds("secondary");

    const fineFolds = generateCorticalFolds("fine");

    const pulses: NeuralPulse[] = [];

    const pulseCount = reducedMotion ? 0 : mobile ? 10 : 18;

    for (let i = 0; i < pulseCount; i++) {
      pulses.push({
        edge: Math.floor(Math.random() * Math.max(edges.length, 1)),
        progress: Math.random(),
        speed: randomBetween(0.07, 0.18),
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

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();

      mouse.targetX = (event.clientX - rect.left) / rect.width;

      mouse.targetY = (event.clientY - rect.top) / rect.height;

      mouse.active = true;

      if (interactive && !reducedMotion && Math.random() < 0.13) {
        cursorParticles.push({
          x: mouse.targetX,
          y: mouse.targetY,
          vx: randomBetween(-0.0015, 0.0015),
          vy: randomBetween(-0.0015, 0.0015),
          life: 0,
          maxLife: randomBetween(35, 70),
          size: randomBetween(0.6, 1.7),
        });
      }
    };

    const handlePointerLeave = () => {
      mouse.active = false;
    };

    if (interactive) {
      canvas.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });

      canvas.addEventListener("pointerleave", handlePointerLeave);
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

    const handleVisibility = () => {
      paused = document.hidden;
    };

    document.addEventListener("visibilitychange", handleVisibility);

    const draw = (now: number) => {
      const delta = Math.min(now - lastTime, 50);

      lastTime = now;

      const width = canvas.width / dpr;

      const height = canvas.height / dpr;

      const currentState = stateRef.current;

      const colors = STATE_COLOR[currentState];

      const time = now * 0.001;

      const activity =
        currentState === "success"
          ? 2.1
          : currentState === "training"
            ? 1.55
            : currentState === "focus"
              ? 1.25
              : currentState === "error"
                ? 0.65
                : 0.9;

      const pulseSpeed = currentState === "success" ? 3.2 : currentState === "training" ? 2.2 : 1;

      const breathing = reducedMotion ? 1 : 1 + Math.sin(time * 0.8) * 0.005;

      const centerX = width * 0.5;

      const centerY = height * 0.5;

      ctx.clearRect(0, 0, width, height);

      if (interactive && mouse.active && !reducedMotion) {
        mouse.x += (mouse.targetX - mouse.x) * 0.12;

        mouse.y += (mouse.targetY - mouse.y) * 0.12;
      }

      /*
       * Ambient glow
       */
      const ambient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * 0.55);

      ambient.addColorStop(0, colors.glow);

      ambient.addColorStop(0.5, colors.glow.replace(/[\d.]+\)$/, "0.07)"));

      ambient.addColorStop(1, "rgba(0,0,0,0)");

      ctx.save();

      ctx.globalCompositeOperation = "lighter";

      ctx.fillStyle = ambient;

      ctx.fillRect(0, 0, width, height);

      ctx.restore();

      /*
       * Breathing transform
       */
      ctx.save();

      ctx.translate(centerX, centerY);

      ctx.scale(breathing, breathing);

      ctx.translate(-centerX, -centerY);

      /*
       * Deep cortical shadow
       */
      ctx.save();

      const shadow = ctx.createRadialGradient(centerX, centerY, width * 0.08, centerX, centerY, width * 0.4);

      shadow.addColorStop(0, "rgba(0,20,60,0.42)");

      shadow.addColorStop(0.65, "rgba(0,20,60,0.15)");

      shadow.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = shadow;

      ctx.beginPath();

      ctx.ellipse(centerX, centerY, width * 0.34, height * 0.37, 0, 0, Math.PI * 2);

      ctx.fill();

      ctx.restore();

      /*
       * Outer cortical folds
       */
      ctx.save();

      ctx.lineCap = "round";

      ctx.lineJoin = "round";

      ctx.lineWidth = Math.max(1.1, width * 0.003);

      primaryFolds.forEach((fold) => {
        drawOrganicFold(ctx, fold, width, height, colors.core, time, 0.62);
      });

      ctx.restore();

      /*
       * Secondary folds
       */
      ctx.save();

      ctx.lineWidth = Math.max(0.65, width * 0.0018);

      secondaryFolds.forEach((fold) => {
        drawOrganicFold(ctx, fold, width, height, colors.core, time, 0.48);
      });

      ctx.restore();

      /*
       * Fine cortical detail
       */
      ctx.save();

      ctx.lineWidth = Math.max(0.35, width * 0.0009);

      fineFolds.forEach((fold) => {
        drawOrganicFold(ctx, fold, width, height, colors.core, time, 0.3);
      });

      ctx.restore();

      /*
       * Brain outline
       */
      drawBrainOutline(ctx, width, height, colors.core, 0.42);

      /*
       * Central fissure
       */
      drawCentralFissure(ctx, width, height, colors.core, 0.55, time);

      /*
       * Mouse energy field
       */
      if (interactive && mouse.active && !reducedMotion && mouse.x >= 0 && mouse.y >= 0) {
        const mx = mouse.x * width;

        const my = mouse.y * height;

        const radius = width * 0.2;

        const field = ctx.createRadialGradient(mx, my, 0, mx, my, radius);

        field.addColorStop(0, colors.glow.replace(/[\d.]+\)$/, "0.40)"));

        field.addColorStop(0.4, colors.glow.replace(/[\d.]+\)$/, "0.12)"));

        field.addColorStop(1, "rgba(0,0,0,0)");

        ctx.save();

        ctx.globalCompositeOperation = "lighter";

        ctx.fillStyle = field;

        ctx.beginPath();

        ctx.arc(mx, my, radius, 0, Math.PI * 2);

        ctx.fill();

        ctx.restore();
      }

      /*
       * Animate nodes
       */
      nodes.forEach((node) => {
        const drift = reducedMotion ? 0 : 0.0018;

        node.x = node.bx + Math.sin(time * 0.45 + node.phase) * drift;

        node.y = node.by + Math.cos(time * 0.35 + node.phase) * drift;

        if (interactive && mouse.active && !reducedMotion && mouse.x >= 0 && mouse.y >= 0) {
          const dx = mouse.x - node.x;

          const dy = mouse.y - node.y;

          const distance = Math.sqrt(dx * dx + dy * dy);

          const influence = clamp(1 - distance / 0.16, 0, 1);

          node.x += dx * influence * 0.012;

          node.y += dy * influence * 0.012;
        }
      });

      /*
       * Neural network connections
       */
      ctx.save();

      ctx.lineWidth = Math.max(0.4, width * 0.0015);

      edges.forEach((edge) => {
        const a = nodes[edge.i];

        const b = nodes[edge.j];

        const ax = a.x * width;

        const ay = a.y * height;

        const bx = b.x * width;

        const by = b.y * height;

        const wave = 0.5 + 0.5 * Math.sin(time * activity * 0.9 + edge.phase);

        let alpha = 0.06 + wave * 0.14;

        if (interactive && mouse.active && !reducedMotion) {
          const mx = mouse.x * width;

          const my = mouse.y * height;

          const midX = (ax + bx) / 2;

          const midY = (ay + by) / 2;

          const distance = Math.hypot(mx - midX, my - midY);

          alpha += Math.max(0, 1 - distance / (width * 0.2)) * 0.3;
        }

        ctx.globalAlpha = Math.min(alpha, 0.7);

        ctx.strokeStyle = colors.line;

        ctx.beginPath();

        ctx.moveTo(ax, ay);

        ctx.lineTo(bx, by);

        ctx.stroke();
      });

      ctx.restore();

      /*
       * Traveling neural pulses
       */
      if (!reducedMotion && edges.length > 0) {
        ctx.save();

        ctx.globalCompositeOperation = "lighter";

        pulses.forEach((pulse) => {
          const edge = edges[pulse.edge % edges.length];

          pulse.progress += (delta / 1000) * pulse.speed * activity;

          if (pulse.progress > 1) {
            pulse.progress = 0;

            pulse.edge = Math.floor(Math.random() * edges.length);
          }

          const a = nodes[edge.i];

          const b = nodes[edge.j];

          const x = (a.x + (b.x - a.x) * pulse.progress) * width;

          const y = (a.y + (b.y - a.y) * pulse.progress) * height;

          const radius = width * 0.026;

          const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);

          glow.addColorStop(0, colors.core);

          glow.addColorStop(0.3, colors.glow.replace(/[\d.]+\)$/, "0.90)"));

          glow.addColorStop(1, "rgba(0,0,0,0)");

          ctx.fillStyle = glow;

          ctx.globalAlpha = 0.8;

          ctx.beginPath();

          ctx.arc(x, y, radius, 0, Math.PI * 2);

          ctx.fill();

          ctx.fillStyle = colors.core;

          ctx.globalAlpha = 0.95;

          ctx.beginPath();

          ctx.arc(x, y, Math.max(1.2, width * 0.004), 0, Math.PI * 2);

          ctx.fill();
        });

        ctx.restore();
      }

      /*
       * Neural nodes
       */
      ctx.save();

      ctx.globalCompositeOperation = "lighter";

      nodes.forEach((node) => {
        const x = node.x * width;

        const y = node.y * height;

        let influence = 0;

        if (interactive && mouse.active && !reducedMotion) {
          const distance = Math.hypot(mouse.x - node.x, mouse.y - node.y);

          influence = clamp(1 - distance / 0.14, 0, 1);
        }

        const pulse = 0.5 + 0.5 * Math.sin(time * activity * 1.2 + node.phase);

        const radius = node.r + pulse * 0.45 + influence * 1.5;

        const glowRadius = width * (0.012 + influence * 0.025);

        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);

        glow.addColorStop(0, colors.core);

        glow.addColorStop(0.28, colors.glow.replace(/[\d.]+\)$/, "0.80)"));

        glow.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = glow;

        ctx.globalAlpha = 0.3 + pulse * 0.18 + influence * 0.4;

        ctx.beginPath();

        ctx.arc(x, y, glowRadius, 0, Math.PI * 2);

        ctx.fill();

        ctx.fillStyle = colors.core;

        ctx.globalAlpha = 0.55 + pulse * 0.35 + influence * 0.2;

        ctx.beginPath();

        ctx.arc(x, y, radius, 0, Math.PI * 2);

        ctx.fill();
      });

      ctx.restore();

      /*
       * Cursor particles
       */
      if (interactive && !reducedMotion) {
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
       * Success / completed wave
       */
      if (currentState === "success" || currentState === "completed") {
        const cycle = (now % 1600) / 1600;

        const radius = cycle * width * 0.42;

        ctx.save();

        ctx.globalCompositeOperation = "lighter";

        ctx.globalAlpha = (1 - cycle) * (currentState === "success" ? 0.42 : 0.18);

        ctx.strokeStyle = colors.core;

        ctx.lineWidth = Math.max(1, width * 0.003);

        ctx.beginPath();

        ctx.ellipse(centerX, centerY, radius, radius * 0.76, 0, 0, Math.PI * 2);

        ctx.stroke();

        ctx.restore();
      }

      ctx.restore();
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

      document.removeEventListener("visibilitychange", handleVisibility);

      canvas.removeEventListener("pointermove", handlePointerMove);

      canvas.removeEventListener("pointerleave", handlePointerLeave);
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
