import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { useBrainState, type BrainState } from "./BrainStateContext";

interface InteractiveBrainProps {
  size?: number;
  interactive?: boolean;
  className?: string;
  stateOverride?: BrainState;
}

type Hemisphere = -1 | 1;

interface BrainColors {
  core: string;
  main: string;
  secondary: string;
  pulse: string;
}

interface FoldPath {
  hemisphere: Hemisphere;
  points: THREE.Vector3[];
  width: number;
  strength: number;
  speed: number;
  phase: number;
}

const COLORS: Record<BrainState, BrainColors> = {
  idle: {
    core: "#061d4b",
    main: "#20a9ff",
    secondary: "#007bff",
    pulse: "#b8f6ff",
  },

  focus: {
    core: "#063c73",
    main: "#4fdcff",
    secondary: "#119dff",
    pulse: "#d6fcff",
  },

  training: {
    core: "#032e6b",
    main: "#00cfff",
    secondary: "#0077ff",
    pulse: "#9cf5ff",
  },

  success: {
    core: "#064d65",
    main: "#32e7d1",
    secondary: "#00bfff",
    pulse: "#e1fff9",
  },

  error: {
    core: "#5b1027",
    main: "#ff547d",
    secondary: "#ff174f",
    pulse: "#ffe5eb",
  },

  completed: {
    core: "#063d73",
    main: "#65e7ff",
    secondary: "#0d8fff",
    pulse: "#d8fbff",
  },
};

function seededRandom(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;

  return value - Math.floor(value);
}

/**
 * Creates a brain-like 3D surface.
 *
 * vertical:
 * top -> bottom
 *
 * horizontal:
 * front -> back
 */
function brainSurfacePoint(hemisphere: Hemisphere, vertical: number, horizontal: number, depth = 0) {
  const y = vertical * 0.94;

  const normalizedY = Math.max(-1, Math.min(1, vertical / 1.08));

  const verticalWidth = Math.sqrt(Math.max(0, 1 - Math.pow(normalizedY, 2)));

  const frontBack = horizontal * Math.PI;

  const sideWidth = 0.58 + Math.sin(frontBack * 2.2) * 0.045;

  const x = hemisphere * (0.16 + verticalWidth * sideWidth + depth);

  const z = Math.sin(frontBack) * 0.62 * verticalWidth;

  return new THREE.Vector3(x, y, z);
}

/**
 * Creates large recognizable brain sulci.
 */
function createMajorFoldPaths(hemisphere: Hemisphere): FoldPath[] {
  const paths: FoldPath[] = [];

  const patterns = [
    {
      vertical: -0.78,
      start: -0.55,
      length: 1.05,
      waves: 2.8,
      depth: -0.12,
    },
    {
      vertical: -0.56,
      start: -0.72,
      length: 1.42,
      waves: 3.6,
      depth: 0.08,
    },
    {
      vertical: -0.31,
      start: -0.78,
      length: 1.62,
      waves: 4.2,
      depth: -0.04,
    },
    {
      vertical: -0.04,
      start: -0.84,
      length: 1.74,
      waves: 4.8,
      depth: 0.13,
    },
    {
      vertical: 0.24,
      start: -0.72,
      length: 1.56,
      waves: 4,
      depth: -0.08,
    },
    {
      vertical: 0.49,
      start: -0.62,
      length: 1.34,
      waves: 3.4,
      depth: 0.1,
    },
    {
      vertical: 0.71,
      start: -0.48,
      length: 1.08,
      waves: 2.8,
      depth: -0.05,
    },
  ];

  patterns.forEach((pattern, patternIndex) => {
    const points: THREE.Vector3[] = [];

    for (let i = 0; i <= 72; i++) {
      const progress = i / 72;

      const horizontal = pattern.start + progress * pattern.length;

      const wave = Math.sin(progress * Math.PI * pattern.waves + patternIndex * 0.72) * 0.095;

      const secondaryWave = Math.sin(progress * Math.PI * 7.5 + patternIndex) * 0.025;

      const vertical = pattern.vertical + wave + secondaryWave;

      const depth = pattern.depth + Math.sin(progress * Math.PI * 2) * 0.07;

      points.push(brainSurfacePoint(hemisphere, vertical, horizontal, 0.065 + depth * 0.1));
    }

    paths.push({
      hemisphere,
      points,
      width: 0.026,
      strength: 1,
      speed: 0.55 + patternIndex * 0.08,
      phase: patternIndex * 0.7,
    });
  });

  return paths;
}

/**
 * Creates smaller organized cortical folds
 * around the major sulci.
 */
function createSecondaryFoldPaths(hemisphere: Hemisphere): FoldPath[] {
  const paths: FoldPath[] = [];

  const bands = [-0.68, -0.47, -0.25, -0.02, 0.22, 0.45, 0.66];

  bands.forEach((vertical, bandIndex) => {
    const count = bandIndex % 2 === 0 ? 5 : 4;

    for (let i = 0; i < count; i++) {
      const start = -0.72 + i * (1.38 / Math.max(1, count - 1));

      const length = 0.24 + seededRandom(bandIndex * 31 + i * 17) * 0.34;

      const points: THREE.Vector3[] = [];

      for (let j = 0; j <= 28; j++) {
        const progress = j / 28;

        const horizontal = start + (progress - 0.5) * length;

        const wave = Math.sin(progress * Math.PI * 2.7 + bandIndex * 0.8 + i) * 0.04;

        const verticalOffset = vertical + wave;

        points.push(brainSurfacePoint(hemisphere, verticalOffset, horizontal, 0.085));
      }

      paths.push({
        hemisphere,
        points,
        width: 0.009,
        strength: 0.58,
        speed: 0.4 + seededRandom(bandIndex * 13 + i),
        phase: seededRandom(bandIndex * 19 + i * 7) * Math.PI * 2,
      });
    }
  });

  return paths;
}

function BrainVolume({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }

    const time = clock.getElapsedTime();

    const pulse = 1 + Math.sin(time * 1.35) * 0.012;

    groupRef.current.scale.set(pulse, pulse, pulse);
  });

  return (
    <group ref={groupRef}>
      {([-1, 1] as Hemisphere[]).map((hemisphere) => (
        <group key={hemisphere}>
          {/* Main brain hemisphere */}
          <mesh position={[hemisphere * 0.145, 0, 0]} scale={[0.98, 1.09, 0.96]}>
            <sphereGeometry args={[1, 128, 128]} />

            <meshPhysicalMaterial
              color={colors.core}
              roughness={0.3}
              metalness={0.4}
              transparent
              opacity={0.94}
              emissive={colors.core}
              emissiveIntensity={0.45}
            />
          </mesh>

          {/* Subtle neural shell */}
          <mesh position={[hemisphere * 0.145, 0, 0]} scale={[0.992, 1.1, 0.972]}>
            <sphereGeometry args={[1, 96, 96]} />

            <meshBasicMaterial color={colors.main} wireframe transparent opacity={0.045} />
          </mesh>
        </group>
      ))}

      {/* Deep longitudinal fissure */}
      <mesh position={[0, 0, 0.045]}>
        <boxGeometry args={[0.035, 1.9, 0.78]} />

        <meshBasicMaterial color="#00142f" transparent opacity={0.92} />
      </mesh>
    </group>
  );
}

function CorticalLines({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const majorPaths = useMemo(() => [...createMajorFoldPaths(-1), ...createMajorFoldPaths(1)], []);

  const secondaryPaths = useMemo(() => [...createSecondaryFoldPaths(-1), ...createSecondaryFoldPaths(1)], []);

  return (
    <group>
      {/* Major anatomical-style folds */}
      {majorPaths.map((path, index) => {
        const curve = new THREE.CatmullRomCurve3(path.points, false, "centripetal", 0.45);

        return (
          <group key={`major-${index}`}>
            {/* Wide neon aura */}
            <mesh>
              <tubeGeometry args={[curve, 96, 0.085, 8, false]} />

              <meshBasicMaterial color={colors.main} transparent opacity={0.09} toneMapped={false} />
            </mesh>

            {/* Strong primary line */}
            <mesh>
              <tubeGeometry args={[curve, 96, 0.027, 8, false]} />

              <meshBasicMaterial color={colors.main} toneMapped={false} />
            </mesh>

            {/* Bright inner highlight */}
            <mesh>
              <tubeGeometry args={[curve, 96, 0.009, 6, false]} />

              <meshBasicMaterial color={colors.pulse} transparent opacity={0.7} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Secondary cortical detail */}
      {secondaryPaths.map((path, index) => {
        const curve = new THREE.CatmullRomCurve3(path.points, false, "centripetal", 0.45);

        return (
          <group key={`secondary-${index}`}>
            <mesh>
              <tubeGeometry args={[curve, 48, 0.028, 6, false]} />

              <meshBasicMaterial color={colors.secondary} transparent opacity={0.08} toneMapped={false} />
            </mesh>

            <mesh>
              <tubeGeometry args={[curve, 48, path.width, 5, false]} />

              <meshBasicMaterial color={colors.secondary} transparent opacity={path.strength} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function NeuralPulses({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const majorPaths = useMemo(() => [...createMajorFoldPaths(-1), ...createMajorFoldPaths(1)], []);

  const pulseData = useMemo(
    () =>
      Array.from(
        {
          length: 22,
        },
        (_, index) => ({
          path: index % majorPaths.length,
          speed: 0.25 + seededRandom(index * 17) * 0.7,
          offset: seededRandom(index * 31),
          size: 0.018 + seededRandom(index * 41) * 0.012,
        }),
      ),
    [majorPaths.length],
  );

  const refs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();

    refs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      const data = pulseData[index];

      const path = majorPaths[data.path];

      if (!path) {
        return;
      }

      const curve = new THREE.CatmullRomCurve3(path.points, false, "centripetal", 0.45);

      const progress = (time * data.speed * 0.18 + data.offset) % 1;

      const point = curve.getPointAt(progress);

      mesh.position.copy(point);

      const pulse = 0.75 + Math.sin(time * 7 + index) * 0.35;

      mesh.scale.setScalar(pulse);
    });
  });

  return (
    <group>
      {pulseData.map((data, index) => (
        <group key={index}>
          {/* Halo */}
          <mesh
            ref={(mesh) => {
              refs.current[index] = mesh;
            }}
          >
            <sphereGeometry args={[data.size * 2.8, 12, 12]} />

            <meshBasicMaterial color={colors.pulse} transparent opacity={0.16} toneMapped={false} />
          </mesh>

          {/* Core pulse */}
          <mesh>
            <sphereGeometry args={[data.size, 12, 12]} />

            <meshBasicMaterial color={colors.pulse} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BrainRotation({ interactive, children }: { interactive: boolean; children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);

  const { pointer } = useThree();

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }

    const time = clock.getElapsedTime();

    const targetY = interactive ? pointer.x * 0.38 : 0;

    const targetX = interactive ? -pointer.y * 0.24 : 0;

    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.065;

    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.065;

    groupRef.current.rotation.z = Math.sin(time * 0.32) * 0.012;
  });

  return <group ref={groupRef}>{children}</group>;
}

function BrainScene({ interactive, state }: { interactive: boolean; state: BrainState }) {
  const colors = COLORS[state];

  return (
    <>
      <ambientLight intensity={0.28} />

      <pointLight position={[-3, 2, 3]} color={colors.main} intensity={6} distance={8} />

      <pointLight position={[3, -1, 2]} color={colors.secondary} intensity={5} distance={7} />

      <pointLight position={[0, 0, -3]} color={colors.pulse} intensity={2.5} distance={6} />

      <BrainRotation interactive={interactive}>
        <BrainVolume state={state} />

        <CorticalLines state={state} />

        <NeuralPulses state={state} />
      </BrainRotation>

      <EffectComposer>
        <Bloom intensity={2.35} luminanceThreshold={0.06} luminanceSmoothing={0.68} mipmapBlur />

        <Noise opacity={0.016} />

        <Vignette eskil={false} offset={0.2} darkness={0.48} />
      </EffectComposer>
    </>
  );
}

export function InteractiveBrain({
  size = 680,
  interactive = true,
  className = "",
  stateOverride,
}: InteractiveBrainProps) {
  const { state: contextState } = useBrainState();

  const state = stateOverride ?? contextState;

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      setReducedMotion(media.matches);
    };

    update();

    media.addEventListener("change", update);

    return () => {
      media.removeEventListener("change", update);
    };
  }, []);

  return (
    <div
      className={`relative ${className}`}
      style={{
        width: size,
        height: size,
        maxWidth: "100%",
        aspectRatio: "1",
      }}
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 2]}
        camera={{
          position: [0, 0, 3.35],
          fov: 38,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        <BrainScene interactive={interactive && !reducedMotion} state={state} />
      </Canvas>
    </div>
  );
}
