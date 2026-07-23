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

const COLORS: Record<BrainState, BrainColors> = {
  idle: {
    core: "#061d4b",
    main: "#168cff",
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

/* =========================================================
   Brain Surface
========================================================= */

function brainSurface(hemisphere: Hemisphere, y: number, z: number, depth = 0) {
  const vertical = Math.max(-1, Math.min(1, y / 1.05));

  const width = Math.sqrt(Math.max(0, 1 - vertical * vertical));

  const frontBack = z * Math.PI;

  const organicWidth = 0.55 + Math.sin(frontBack * 2.4) * 0.045 + Math.sin(frontBack * 5.1) * 0.02;

  const x = hemisphere * (0.145 + width * organicWidth + depth);

  const finalY = y * 0.94;

  const finalZ = Math.sin(frontBack) * 0.62 * width;

  return new THREE.Vector3(x, finalY, finalZ);
}

/* =========================================================
   Main Brain Folds
========================================================= */

interface Fold {
  curve: THREE.CatmullRomCurve3;
  thickness: number;
  speed: number;
  phase: number;
  major: boolean;
}

function createBrainFolds(hemisphere: Hemisphere): Fold[] {
  const folds: Fold[] = [];

  const patterns = [
    [-0.78, -0.55, 1.1, 2.8],
    [-0.56, -0.7, 1.45, 3.5],
    [-0.32, -0.8, 1.65, 4.2],
    [-0.05, -0.85, 1.78, 4.8],
    [0.23, -0.75, 1.58, 4.1],
    [0.49, -0.62, 1.4, 3.4],
    [0.72, -0.48, 1.1, 2.8],
  ];

  patterns.forEach(([baseY, start, length, waves], index) => {
    const points: THREE.Vector3[] = [];

    for (let i = 0; i <= 80; i++) {
      const t = i / 80;

      const horizontal = start + t * length;

      const wave = Math.sin(t * Math.PI * waves + index * 0.7) * 0.09;

      const microWave = Math.sin(t * Math.PI * 8 + index) * 0.025;

      const y = baseY + wave + microWave;

      const depth = Math.sin(t * Math.PI * 2) * 0.08;

      points.push(brainSurface(hemisphere, y, horizontal, 0.065 + depth));
    }

    folds.push({
      curve: new THREE.CatmullRomCurve3(points, false, "centripetal", 0.45),
      thickness: 0.024,
      speed: 0.4 + index * 0.08,
      phase: index * 0.7,
      major: true,
    });
  });

  /* Secondary organized folds */

  const bands = [-0.68, -0.47, -0.25, -0.02, 0.22, 0.45, 0.66];

  bands.forEach((y, band) => {
    const count = band % 2 === 0 ? 5 : 4;

    for (let i = 0; i < count; i++) {
      const start = -0.72 + i * (1.38 / Math.max(1, count - 1));

      const length = 0.25 + seededRandom(band * 31 + i * 17) * 0.35;

      const points: THREE.Vector3[] = [];

      for (let j = 0; j <= 30; j++) {
        const t = j / 30;

        const horizontal = start + (t - 0.5) * length;

        const wave = Math.sin(t * Math.PI * 2.7 + band * 0.8 + i) * 0.04;

        points.push(brainSurface(hemisphere, y + wave, horizontal, 0.09));
      }

      folds.push({
        curve: new THREE.CatmullRomCurve3(points, false, "centripetal", 0.45),
        thickness: 0.008,
        speed: 0.35 + seededRandom(band * 13 + i),
        phase: seededRandom(band * 19 + i * 7) * Math.PI * 2,
        major: false,
      });
    }
  });

  return folds;
}

/* =========================================================
   Brain Volume
========================================================= */

function BrainVolume({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    const time = clock.getElapsedTime();

    const breathing = 1 + Math.sin(time * 1.25) * 0.014;

    groupRef.current.scale.set(breathing, breathing, breathing);
  });

  return (
    <group ref={groupRef}>
      {([-1, 1] as Hemisphere[]).map((hemisphere) => (
        <group key={hemisphere} position={[hemisphere * 0.14, 0, 0]}>
          {/* Main organic volume */}

          <mesh scale={[0.98, 1.1, 0.96]}>
            <sphereGeometry args={[1, 128, 128]} />

            <meshPhysicalMaterial
              color={colors.core}
              roughness={0.38}
              metalness={0.35}
              emissive={colors.core}
              emissiveIntensity={0.4}
            />
          </mesh>

          {/* Outer neon shell */}

          <mesh scale={[1.005, 1.125, 0.98]}>
            <sphereGeometry args={[1, 96, 96]} />

            <meshBasicMaterial color={colors.main} wireframe transparent opacity={0.055} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Deep central fissure */}

      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[0.035, 1.95, 0.8]} />

        <meshBasicMaterial color="#001329" transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

/* =========================================================
   Cortical Folds
========================================================= */

function CorticalFolds({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const folds = useMemo(() => [...createBrainFolds(-1), ...createBrainFolds(1)], []);

  return (
    <group>
      {folds.map((fold, index) => (
        <group key={index}>
          {/* Large atmospheric glow */}

          <mesh>
            <tubeGeometry args={[fold.curve, 96, fold.major ? 0.09 : 0.035, 8, false]} />

            <meshBasicMaterial
              color={fold.major ? colors.main : colors.secondary}
              transparent
              opacity={fold.major ? 0.08 : 0.045}
              toneMapped={false}
            />
          </mesh>

          {/* Main visible cortical line */}

          <mesh>
            <tubeGeometry args={[fold.curve, 96, fold.thickness, 8, false]} />

            <meshBasicMaterial
              color={fold.major ? colors.main : colors.secondary}
              transparent
              opacity={fold.major ? 0.95 : 0.68}
              toneMapped={false}
            />
          </mesh>

          {/* Bright internal highlight */}

          {fold.major && (
            <mesh>
              <tubeGeometry args={[fold.curve, 96, 0.008, 6, false]} />

              <meshBasicMaterial color={colors.pulse} transparent opacity={0.72} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/* =========================================================
   Moving Neural Energy
========================================================= */

function NeuralEnergy({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const folds = useMemo(() => [...createBrainFolds(-1), ...createBrainFolds(1)], []);

  const particles = useMemo(
    () =>
      Array.from({ length: 32 }, (_, index) => ({
        path: index % folds.length,
        speed: 0.18 + seededRandom(index * 17) * 0.65,
        offset: seededRandom(index * 31),
        size: 0.018 + seededRandom(index * 41) * 0.014,
      })),
    [folds.length],
  );

  const refs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();

    refs.current.forEach((group, index) => {
      if (!group) return;

      const particle = particles[index];

      const fold = folds[particle.path];

      if (!fold) return;

      const progress = (time * particle.speed * 0.16 + particle.offset) % 1;

      const point = fold.curve.getPointAt(progress);

      group.position.copy(point);

      const pulse = 0.8 + Math.sin(time * 7 + index) * 0.35;

      group.scale.setScalar(pulse);
    });
  });

  return (
    <group>
      {particles.map((particle, index) => (
        <group
          key={index}
          ref={(ref) => {
            refs.current[index] = ref;
          }}
        >
          {/* Energy halo */}

          <mesh>
            <sphereGeometry args={[particle.size * 3.2, 12, 12]} />

            <meshBasicMaterial color={colors.pulse} transparent opacity={0.16} toneMapped={false} />
          </mesh>

          {/* Energy core */}

          <mesh>
            <sphereGeometry args={[particle.size, 12, 12]} />

            <meshBasicMaterial color={colors.pulse} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* =========================================================
   Interactive Rotation
========================================================= */

function BrainRotation({ interactive, children }: { interactive: boolean; children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);

  const { pointer } = useThree();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    const time = clock.getElapsedTime();

    const targetY = interactive ? pointer.x * 0.42 : 0;

    const targetX = interactive ? -pointer.y * 0.25 : 0;

    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.06;

    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.06;

    groupRef.current.rotation.z = Math.sin(time * 0.3) * 0.012;
  });

  return <group ref={groupRef}>{children}</group>;
}

/* =========================================================
   Scene
========================================================= */

function BrainScene({ interactive, state }: { interactive: boolean; state: BrainState }) {
  const colors = COLORS[state];

  return (
    <>
      <ambientLight intensity={0.32} />

      <pointLight position={[-3, 2, 3]} color={colors.main} intensity={6} distance={8} />

      <pointLight position={[3, -1, 2]} color={colors.secondary} intensity={5} distance={7} />

      <pointLight position={[0, 0, -3]} color={colors.pulse} intensity={2.5} distance={6} />

      <BrainRotation interactive={interactive}>
        <BrainVolume state={state} />

        <CorticalFolds state={state} />

        <NeuralEnergy state={state} />
      </BrainRotation>

      <EffectComposer>
        <Bloom intensity={2.2} luminanceThreshold={0.08} luminanceSmoothing={0.7} mipmapBlur />

        <Noise opacity={0.014} />

        <Vignette eskil={false} offset={0.2} darkness={0.45} />
      </EffectComposer>
    </>
  );
}

/* =========================================================
   Public Component
========================================================= */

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
