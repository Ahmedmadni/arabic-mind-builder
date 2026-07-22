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

const COLORS: Record<
  BrainState,
  {
    core: string;
    main: string;
    secondary: string;
    pulse: string;
  }
> = {
  idle: {
    core: "#062d67",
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

type Hemisphere = -1 | 1;

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;

  return x - Math.floor(x);
}

function brainPoint(hemisphere: Hemisphere, u: number, v: number, depth = 0) {
  /*
   * Parametric brain surface.
   *
   * u = vertical position
   * v = front/back position
   *
   * The two hemispheres are intentionally
   * separated by a central fissure.
   */

  const y = u * 0.92;

  const frontBack = v * Math.PI;

  const width = Math.sqrt(Math.max(0, 1 - Math.pow(u / 1.08, 2)));

  const x = hemisphere * (0.16 + width * (0.62 + Math.sin(frontBack * 2.0) * 0.035) + depth);

  const z = Math.sin(frontBack) * 0.56 * Math.sqrt(Math.max(0, 1 - Math.pow(u / 1.08, 2)));

  return new THREE.Vector3(x, y, z);
}

function createMainFolds(hemisphere: Hemisphere) {
  const folds: THREE.Vector3[][] = [];

  /*
   * Long, intentional cortical lines.
   * These create the visible structure
   * of the brain rather than random noise.
   */

  const patterns = [
    {
      y: -0.76,
      z: -0.2,
      length: 1.15,
      waves: 3,
    },
    {
      y: -0.53,
      z: 0.1,
      length: 1.42,
      waves: 4,
    },
    {
      y: -0.29,
      z: -0.12,
      length: 1.55,
      waves: 4,
    },
    {
      y: -0.03,
      z: 0.18,
      length: 1.72,
      waves: 5,
    },
    {
      y: 0.23,
      z: -0.1,
      length: 1.45,
      waves: 4,
    },
    {
      y: 0.48,
      z: 0.12,
      length: 1.28,
      waves: 4,
    },
    {
      y: 0.7,
      z: -0.08,
      length: 1.02,
      waves: 3,
    },
  ];

  patterns.forEach((pattern, patternIndex) => {
    const points: THREE.Vector3[] = [];

    for (let i = 0; i <= 48; i++) {
      const progress = i / 48;

      const x = -pattern.length / 2 + progress * pattern.length;

      const wave = Math.sin(progress * Math.PI * pattern.waves + patternIndex) * 0.08;

      const vertical = pattern.y + wave;

      const depth = pattern.z + Math.sin(progress * Math.PI * 2) * 0.08;

      points.push(brainPoint(hemisphere, vertical, x + depth, 0.035));
    }

    folds.push(points);
  });

  return folds;
}

function createSecondaryFolds(hemisphere: Hemisphere) {
  const folds: THREE.Vector3[][] = [];

  for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 4; column++) {
      const points: THREE.Vector3[] = [];

      const centerY = -0.82 + row * 0.27 + (seededRandom(row * 17 + column) - 0.5) * 0.09;

      const centerZ = -0.5 + column * 0.32;

      const length = 0.32 + seededRandom(row * 31 + column * 7) * 0.42;

      for (let i = 0; i <= 24; i++) {
        const progress = i / 24;

        const offset = (progress - 0.5) * length;

        const wave = Math.sin(progress * Math.PI * 3 + row) * 0.045;

        points.push(brainPoint(hemisphere, centerY + wave, centerZ + offset, 0.042));
      }

      folds.push(points);
    }
  }

  return folds;
}

function BrainBody({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  return (
    <group>
      {([-1, 1] as Hemisphere[]).map((hemisphere) => (
        <group key={hemisphere}>
          {/* Main brain volume */}
          <mesh position={[hemisphere * 0.14, 0, 0]} scale={[0.96, 1.08, 0.92]}>
            <sphereGeometry args={[1, 128, 128]} />

            <meshPhysicalMaterial
              color={colors.core}
              roughness={0.28}
              metalness={0.42}
              transparent
              opacity={0.9}
              emissive={colors.core}
              emissiveIntensity={0.34}
            />
          </mesh>

          {/* Outer illuminated contour */}
          <mesh position={[hemisphere * 0.14, 0, 0]} scale={[0.985, 1.105, 0.94]}>
            <sphereGeometry args={[1, 96, 96]} />

            <meshBasicMaterial color={colors.main} wireframe transparent opacity={0.055} />
          </mesh>
        </group>
      ))}

      {/* Central fissure */}
      <mesh position={[0, 0, 0.015]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.018, 1.82, 0.72]} />

        <meshBasicMaterial color="#00152d" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

function FoldLines({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const mainFolds = useMemo(() => [...createMainFolds(-1), ...createMainFolds(1)], []);

  const secondaryFolds = useMemo(() => [...createSecondaryFolds(-1), ...createSecondaryFolds(1)], []);

  return (
    <group>
      {/* Primary visible folds */}
      {mainFolds.map((points, index) => {
        const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.45);

        return (
          <group key={`main-${index}`}>
            <mesh>
              <tubeGeometry args={[curve, 64, 0.021, 6, false]} />

              <meshBasicMaterial color={colors.main} toneMapped={false} />
            </mesh>

            {/* Neon halo */}
            <mesh>
              <tubeGeometry args={[curve, 64, 0.052, 6, false]} />

              <meshBasicMaterial color={colors.main} transparent opacity={0.07} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Secondary cortical lines */}
      {secondaryFolds.map((points, index) => {
        const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.45);

        return (
          <mesh key={`secondary-${index}`}>
            <tubeGeometry args={[curve, 32, 0.008, 5, false]} />

            <meshBasicMaterial color={colors.secondary} transparent opacity={0.72} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

function NeuralEnergy({ state }: { state: BrainState }) {
  const colors = COLORS[state];

  const particles = useMemo(() => {
    return Array.from(
      {
        length: 55,
      },
      (_, index) => ({
        hemisphere: index % 2 === 0 ? -1 : 1,
        u: -0.85 + seededRandom(index * 13) * 1.7,
        v: -0.8 + seededRandom(index * 37) * 1.6,
        speed: 0.3 + seededRandom(index * 47),
        phase: seededRandom(index * 71) * Math.PI * 2,
      }),
    );
  }, []);

  const refs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();

    refs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      const particle = particles[index];

      const progress = (time * particle.speed * 0.07 + particle.phase) % 1;

      const point = brainPoint(particle.hemisphere as Hemisphere, particle.u, particle.v + progress * 0.9, 0.07);

      mesh.position.copy(point);

      const scale = 0.8 + Math.sin(time * 5 + particle.phase) * 0.35;

      mesh.scale.setScalar(scale);
    });
  });

  return (
    <group>
      {particles.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            refs.current[index] = mesh;
          }}
        >
          <sphereGeometry args={[0.018, 10, 10]} />

          <meshBasicMaterial color={colors.pulse} toneMapped={false} />
        </mesh>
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

    const targetY = interactive ? pointer.x * 0.32 : 0;

    const targetX = interactive ? -pointer.y * 0.2 : 0;

    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.06;

    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.06;

    groupRef.current.rotation.z = Math.sin(time * 0.3) * 0.015;
  });

  return <group ref={groupRef}>{children}</group>;
}

function BrainScene({ interactive, state }: { interactive: boolean; state: BrainState }) {
  const colors = COLORS[state];

  return (
    <>
      <ambientLight intensity={0.28} />

      <pointLight position={[-3, 2, 3]} color={colors.main} intensity={5} distance={7} />

      <pointLight position={[3, -1, 2]} color={colors.secondary} intensity={4} distance={6} />

      <pointLight position={[0, 0, -3]} color={colors.pulse} intensity={2} distance={5} />

      <BrainRotation interactive={interactive}>
        <BrainBody state={state} />

        <FoldLines state={state} />

        <NeuralEnergy state={state} />
      </BrainRotation>

      <EffectComposer>
        <Bloom intensity={2.2} luminanceThreshold={0.08} luminanceSmoothing={0.7} mipmapBlur />

        <Noise opacity={0.018} />

        <Vignette eskil={false} offset={0.22} darkness={0.5} />
      </EffectComposer>
    </>
  );
}

export function InteractiveBrain({
  size = 620,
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
          position: [0, 0, 3.4],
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
