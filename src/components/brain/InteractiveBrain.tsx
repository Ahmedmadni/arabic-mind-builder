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
    primary: string;
    secondary: string;
    pulse: string;
  }
> = {
  idle: {
    primary: "#0878ff",
    secondary: "#00cfff",
    pulse: "#9cf5ff",
  },
  focus: {
    primary: "#12a9ff",
    secondary: "#5eeaff",
    pulse: "#c7fbff",
  },
  training: {
    primary: "#006cff",
    secondary: "#00d9ff",
    pulse: "#83f2ff",
  },
  success: {
    primary: "#00bfff",
    secondary: "#63ffe0",
    pulse: "#d1fff5",
  },
  error: {
    primary: "#ff4671",
    secondary: "#ff9aaa",
    pulse: "#ffe0e5",
  },
  completed: {
    primary: "#149dff",
    secondary: "#68e9ff",
    pulse: "#c4faff",
  },
};

type Hemisphere = -1 | 1;

interface FoldDefinition {
  hemisphere: Hemisphere;
  latitude: number;
  longitude: number;
  length: number;
  amplitude: number;
  phase: number;
  thickness: number;
  type: "major" | "secondary";
}

interface PulseDefinition {
  hemisphere: Hemisphere;
  latitude: number;
  longitude: number;
  length: number;
  phase: number;
  speed: number;
}

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;

  return x - Math.floor(x);
}

function createFoldDefinitions(): FoldDefinition[] {
  const folds: FoldDefinition[] = [];

  const majorPatterns = [
    [-0.72, -0.55, 1.25, 0.095],
    [-0.52, -0.25, 1.55, 0.12],
    [-0.28, -0.48, 1.42, 0.1],
    [-0.05, -0.18, 1.65, 0.13],
    [0.18, -0.48, 1.35, 0.12],
    [0.4, -0.16, 1.42, 0.1],
    [0.62, -0.43, 1.12, 0.09],
  ] as const;

  for (const hemisphere of [-1, 1] as Hemisphere[]) {
    majorPatterns.forEach(([latitude, longitude, length, amplitude], index) => {
      folds.push({
        hemisphere,

        latitude: latitude + (seededRandom(index * 31 + hemisphere * 11) - 0.5) * 0.08,

        longitude: longitude + (seededRandom(index * 47 + hemisphere * 13) - 0.5) * 0.08,

        length: length * (0.92 + seededRandom(index * 19) * 0.18),

        amplitude: amplitude * (0.9 + seededRandom(index * 27) * 0.2),

        phase: seededRandom(index * 77 + hemisphere * 3) * Math.PI * 2,

        thickness: 0.018,

        type: "major",
      });
    });

    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / 5);
      const column = i % 5;

      folds.push({
        hemisphere,

        latitude: -0.78 + row * 0.3 + (seededRandom(i * 41 + hemisphere) - 0.5) * 0.12,

        longitude: -0.78 + column * 0.31 + (seededRandom(i * 61 + hemisphere) - 0.5) * 0.12,

        length: 0.48 + seededRandom(i * 17 + 2) * 0.52,

        amplitude: 0.035 + seededRandom(i * 23 + 4) * 0.055,

        phase: seededRandom(i * 71 + hemisphere * 8) * Math.PI * 2,

        thickness: 0.008,

        type: "secondary",
      });
    }
  }

  return folds;
}

function createPulseDefinitions(): PulseDefinition[] {
  const pulses: PulseDefinition[] = [];

  for (const hemisphere of [-1, 1] as Hemisphere[]) {
    for (let i = 0; i < 18; i++) {
      pulses.push({
        hemisphere,

        latitude: -0.7 + seededRandom(i * 13 + hemisphere) * 1.4,

        longitude: -0.72 + seededRandom(i * 29 + hemisphere) * 1.44,

        length: 0.35 + seededRandom(i * 43) * 0.8,

        phase: seededRandom(i * 53 + hemisphere) * Math.PI * 2,

        speed: 0.45 + seededRandom(i * 67) * 1.2,
      });
    }
  }

  return pulses;
}

function brainSurfacePoint(hemisphere: Hemisphere, latitude: number, longitude: number, offset = 0) {
  const vertical = Math.sin(latitude * Math.PI * 0.5);

  const radius = Math.cos(latitude * Math.PI * 0.5);

  const localX = Math.sin(longitude * Math.PI * 0.5);

  const localZ = Math.cos(longitude * Math.PI * 0.5);

  const x = hemisphere * (0.42 + localX * 0.42 + offset);

  const y = vertical * 0.58;

  const z = localZ * 0.34 * radius;

  return new THREE.Vector3(x, y, z);
}

function createFoldCurve(fold: FoldDefinition) {
  const points: THREE.Vector3[] = [];

  const segments = 42;

  for (let i = 0; i <= segments; i++) {
    const progress = i / segments;

    const along = (progress - 0.5) * fold.length;

    const wave = Math.sin(progress * Math.PI * 3.2 + fold.phase) * fold.amplitude;

    const latitude = fold.latitude + wave;

    const longitude = fold.longitude + along;

    points.push(brainSurfacePoint(fold.hemisphere, latitude, longitude, 0.012));
  }

  return new THREE.CatmullRomCurve3(points, false, "centripetal", 0.45);
}

function BrainShell({ state }: { state: BrainState }) {
  const groupRef = useRef<THREE.Group>(null);

  const colors = COLORS[state];

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }

    const time = clock.getElapsedTime();

    const breathing = 1 + Math.sin(time * 1.25) * 0.012;

    groupRef.current.scale.set(breathing, breathing, breathing);
  });

  return (
    <group ref={groupRef}>
      {([-1, 1] as Hemisphere[]).map((hemisphere) => (
        <mesh key={hemisphere} scale={[1, 1.05, 0.88]} position={[hemisphere * 0.12, 0, 0]}>
          <sphereGeometry args={[1, 96, 96]} />

          <meshPhysicalMaterial
            color={colors.primary}
            roughness={0.48}
            metalness={0.22}
            transmission={0.04}
            transparent
            opacity={0.68}
            emissive={colors.primary}
            emissiveIntensity={0.12}
          />
        </mesh>
      ))}
    </group>
  );
}

function CorticalFolds({ state }: { state: BrainState }) {
  const definitions = useMemo(() => createFoldDefinitions(), []);

  const colors = COLORS[state];

  return (
    <group>
      {definitions.map((fold, index) => {
        const curve = createFoldCurve(fold);

        const isMajor = fold.type === "major";

        return (
          <group key={`${fold.hemisphere}-${index}`}>
            <mesh>
              <tubeGeometry args={[curve, 64, isMajor ? fold.thickness : fold.thickness * 0.62, 5, false]} />

              <meshBasicMaterial
                color={isMajor ? colors.secondary : colors.primary}
                transparent
                opacity={isMajor ? 0.9 : 0.52}
              />
            </mesh>

            {isMajor && (
              <mesh>
                <tubeGeometry args={[curve, 64, fold.thickness * 2.8, 5, false]} />

                <meshBasicMaterial color={colors.secondary} transparent opacity={0.055} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

function NeuralPulses({ state }: { state: BrainState }) {
  const definitions = useMemo(() => createPulseDefinitions(), []);

  const colors = COLORS[state];

  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      const pulse = definitions[index];

      const progress = (time * pulse.speed * 0.12 + pulse.phase) % 1;

      const latitude = pulse.latitude + Math.sin(progress * Math.PI * 2) * 0.06;

      const longitude = pulse.longitude + (progress - 0.5) * pulse.length;

      const position = brainSurfacePoint(pulse.hemisphere, latitude, longitude, 0.032);

      mesh.position.copy(position);

      const scale = 1 + Math.sin(time * 5 + pulse.phase) * 0.35;

      mesh.scale.setScalar(scale);
    });
  });

  return (
    <group>
      {definitions.map((pulse, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
        >
          <sphereGeometry args={[0.026, 12, 12]} />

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

    const targetY = interactive ? pointer.x * 0.24 : 0;

    const targetX = interactive ? -pointer.y * 0.14 : 0;

    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.055;

    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.055;

    groupRef.current.rotation.z = Math.sin(time * 0.35) * 0.012;
  });

  return <group ref={groupRef}>{children}</group>;
}

function BrainScene({ interactive, state }: { interactive: boolean; state: BrainState }) {
  const colors = COLORS[state];

  return (
    <>
      <ambientLight intensity={0.42} />

      <pointLight position={[-2, 1.5, 2]} color={colors.secondary} intensity={3.4} distance={5} />

      <pointLight position={[2, -1, 1]} color={colors.primary} intensity={2.8} distance={4} />

      <BrainRotation interactive={interactive}>
        <BrainShell state={state} />

        <CorticalFolds state={state} />

        <NeuralPulses state={state} />
      </BrainRotation>

      <EffectComposer>
        <Bloom intensity={1.45} luminanceThreshold={0.15} luminanceSmoothing={0.85} mipmapBlur />

        <Noise opacity={0.025} />

        <Vignette eskil={false} offset={0.25} darkness={0.58} />
      </EffectComposer>
    </>
  );
}

export function InteractiveBrain({
  size = 520,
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
          position: [0, 0, 3.25],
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
