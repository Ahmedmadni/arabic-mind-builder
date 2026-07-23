import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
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
  tissue: string;
  deep: string;
  sulcus: string;
  accent: string;
  pulse: string;
  rim: string;
}

interface FoldPath {
  hemisphere: Hemisphere;
  points: THREE.Vector3[];
  width: number;
  strength: number;
  speed: number;
  phase: number;
}

// Anatomically inspired palette: warm tissue base, deep sulci shadows,
// and a very subtle state tint expressed through accent lighting only.
const BASE_TISSUE = "#c9887a";
const BASE_DEEP = "#5a2a29";
const BASE_SULCUS = "#2a0f10";
const BASE_RIM = "#f5c7b6";

const COLORS: Record<BrainState, BrainColors> = {
  idle: {
    tissue: BASE_TISSUE,
    deep: BASE_DEEP,
    sulcus: BASE_SULCUS,
    accent: "#ff9d84",
    pulse: "#ffd7c2",
    rim: BASE_RIM,
  },
  focus: {
    tissue: BASE_TISSUE,
    deep: BASE_DEEP,
    sulcus: BASE_SULCUS,
    accent: "#7fd8ff",
    pulse: "#d8f4ff",
    rim: BASE_RIM,
  },
  training: {
    tissue: BASE_TISSUE,
    deep: BASE_DEEP,
    sulcus: BASE_SULCUS,
    accent: "#ffc36b",
    pulse: "#ffe6bf",
    rim: BASE_RIM,
  },
  success: {
    tissue: BASE_TISSUE,
    deep: BASE_DEEP,
    sulcus: BASE_SULCUS,
    accent: "#7bf0c3",
    pulse: "#d6ffe9",
    rim: BASE_RIM,
  },
  error: {
    tissue: "#c07668",
    deep: "#4a1a1c",
    sulcus: "#1a0708",
    accent: "#ff5b6c",
    pulse: "#ffd0d5",
    rim: "#f3b3a3",
  },
  completed: {
    tissue: BASE_TISSUE,
    deep: BASE_DEEP,
    sulcus: BASE_SULCUS,
    accent: "#ffb27a",
    pulse: "#ffe1c9",
    rim: BASE_RIM,
  },
};

function seededRandom(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Anatomically shaped brain surface point.
 * Slightly wider at the temporal lobes, narrower at frontal/occipital poles.
 */
function brainSurfacePoint(hemisphere: Hemisphere, vertical: number, horizontal: number, depth = 0) {
  const y = vertical * 0.94;
  const normalizedY = Math.max(-1, Math.min(1, vertical / 1.08));
  const verticalWidth = Math.sqrt(Math.max(0, 1 - Math.pow(normalizedY, 2)));
  const frontBack = horizontal * Math.PI;
  // temporal bulge
  const sideWidth = 0.6 + Math.sin(frontBack * 1.1) * 0.05 + Math.cos(frontBack * 2.4) * 0.02;
  const x = hemisphere * (0.14 + verticalWidth * sideWidth + depth);
  // brain is longer front-to-back than tall
  const z = Math.sin(frontBack) * 0.72 * verticalWidth;
  return new THREE.Vector3(x, y, z);
}

function createMajorFoldPaths(hemisphere: Hemisphere): FoldPath[] {
  const paths: FoldPath[] = [];
  const patterns = [
    { vertical: -0.78, start: -0.55, length: 1.05, waves: 2.8, depth: -0.14 },
    { vertical: -0.56, start: -0.72, length: 1.42, waves: 3.6, depth: 0.06 },
    { vertical: -0.31, start: -0.78, length: 1.62, waves: 4.2, depth: -0.06 },
    { vertical: -0.04, start: -0.84, length: 1.74, waves: 4.8, depth: 0.11 },
    { vertical: 0.24, start: -0.72, length: 1.56, waves: 4.0, depth: -0.1 },
    { vertical: 0.49, start: -0.62, length: 1.34, waves: 3.4, depth: 0.08 },
    { vertical: 0.71, start: -0.48, length: 1.08, waves: 2.8, depth: -0.07 },
  ];

  patterns.forEach((pattern, patternIndex) => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 84; i++) {
      const progress = i / 84;
      const horizontal = pattern.start + progress * pattern.length;
      const wave = Math.sin(progress * Math.PI * pattern.waves + patternIndex * 0.72) * 0.11;
      const secondaryWave = Math.sin(progress * Math.PI * 7.5 + patternIndex) * 0.028;
      const vertical = pattern.vertical + wave + secondaryWave;
      const depth = pattern.depth + Math.sin(progress * Math.PI * 2) * 0.05;
      points.push(brainSurfacePoint(hemisphere, vertical, horizontal, 0.03 + depth * 0.08));
    }
    paths.push({
      hemisphere,
      points,
      width: 0.03,
      strength: 1,
      speed: 0.55 + patternIndex * 0.08,
      phase: patternIndex * 0.7,
    });
  });
  return paths;
}

function createSecondaryFoldPaths(hemisphere: Hemisphere): FoldPath[] {
  const paths: FoldPath[] = [];
  const bands = [-0.72, -0.58, -0.43, -0.28, -0.13, 0.02, 0.17, 0.32, 0.47, 0.6, 0.72];

  bands.forEach((vertical, bandIndex) => {
    const count = 7 + (bandIndex % 3);
    for (let i = 0; i < count; i++) {
      const start = -0.78 + i * (1.56 / Math.max(1, count - 1));
      const length = 0.18 + seededRandom(bandIndex * 31 + i * 17) * 0.32;
      const points: THREE.Vector3[] = [];
      for (let j = 0; j <= 36; j++) {
        const progress = j / 36;
        const horizontal = start + (progress - 0.5) * length;
        const wave = Math.sin(progress * Math.PI * 3.2 + bandIndex * 0.8 + i) * 0.05;
        const verticalOffset = vertical + wave;
        points.push(brainSurfacePoint(hemisphere, verticalOffset, horizontal, 0.045));
      }
      paths.push({
        hemisphere,
        points,
        width: 0.012 + seededRandom(bandIndex * 7 + i * 3) * 0.006,
        strength: 0.85,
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
    if (!groupRef.current) return;
    const time = clock.getElapsedTime();
    const pulse = 1 + Math.sin(time * 1.35) * 0.008;
    groupRef.current.scale.set(pulse, pulse, pulse);
  });

  return (
    <group ref={groupRef}>
      {([-1, 1] as Hemisphere[]).map((hemisphere) => (
        <group key={hemisphere}>
          {/* Main tissue hemisphere - anatomical shape */}
          <mesh position={[hemisphere * 0.13, 0, 0]} scale={[1.0, 1.08, 1.16]}>
            <sphereGeometry args={[1, 160, 160]} />
            <meshPhysicalMaterial
              color={colors.tissue}
              roughness={0.72}
              metalness={0.02}
              clearcoat={0.35}
              clearcoatRoughness={0.55}
              sheen={0.6}
              sheenColor={colors.rim}
              sheenRoughness={0.4}
              emissive={colors.deep}
              emissiveIntensity={0.08}
            />
          </mesh>
        </group>
      ))}

      {/* Longitudinal fissure (dark cleft between hemispheres) */}
      <mesh position={[0, 0, 0]} scale={[1, 1, 1]}>
        <boxGeometry args={[0.05, 1.95, 1.18]} />
        <meshBasicMaterial color={colors.sulcus} transparent opacity={0.95} />
      </mesh>

      {/* Cerebellum bump at back-bottom */}
      <mesh position={[0, -0.78, -0.42]} scale={[0.55, 0.32, 0.35]}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshPhysicalMaterial
          color={colors.tissue}
          roughness={0.85}
          metalness={0.02}
          emissive={colors.deep}
          emissiveIntensity={0.05}
        />
      </mesh>
      <mesh position={[0, -0.78, -0.42]} scale={[0.55, 0.32, 0.35]}>
        <sphereGeometry args={[1.005, 48, 48]} />
        <meshBasicMaterial color={colors.sulcus} wireframe transparent opacity={0.22} />
      </mesh>

      {/* Brain stem hint */}
      <mesh position={[0, -0.95, -0.2]} rotation={[0.3, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.11, 0.28, 24]} />
        <meshPhysicalMaterial color={colors.deep} roughness={0.8} metalness={0.02} />
      </mesh>
    </group>
  );
}

function CorticalFolds({ state }: { state: BrainState }) {
  const colors = COLORS[state];
  const majorPaths = useMemo(() => [...createMajorFoldPaths(-1), ...createMajorFoldPaths(1)], []);
  const secondaryPaths = useMemo(() => [...createSecondaryFoldPaths(-1), ...createSecondaryFoldPaths(1)], []);

  return (
    <group>
      {/* Major sulci - dark grooves carved into tissue */}
      {majorPaths.map((path, index) => {
        const curve = new THREE.CatmullRomCurve3(path.points, false, "centripetal", 0.5);
        return (
          <group key={`major-${index}`}>
            {/* soft rim shadow */}
            <mesh>
              <tubeGeometry args={[curve, 120, 0.055, 10, false]} />
              <meshBasicMaterial color={colors.deep} transparent opacity={0.35} />
            </mesh>
            {/* deep sulcus */}
            <mesh>
              <tubeGeometry args={[curve, 120, 0.028, 10, false]} />
              <meshBasicMaterial color={colors.sulcus} transparent opacity={0.95} />
            </mesh>
          </group>
        );
      })}

      {/* Secondary gyri detail */}
      {secondaryPaths.map((path, index) => {
        const curve = new THREE.CatmullRomCurve3(path.points, false, "centripetal", 0.5);
        return (
          <mesh key={`sec-${index}`}>
            <tubeGeometry args={[curve, 60, path.width, 6, false]} />
            <meshBasicMaterial color={colors.sulcus} transparent opacity={path.strength * 0.7} />
          </mesh>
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
      Array.from({ length: 14 }, (_, index) => ({
        path: index % majorPaths.length,
        speed: 0.25 + seededRandom(index * 17) * 0.6,
        offset: seededRandom(index * 31),
        size: 0.012 + seededRandom(index * 41) * 0.008,
      })),
    [majorPaths.length],
  );

  const refs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    refs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const data = pulseData[index];
      const path = majorPaths[data.path];
      if (!path) return;
      const curve = new THREE.CatmullRomCurve3(path.points, false, "centripetal", 0.5);
      const progress = (time * data.speed * 0.15 + data.offset) % 1;
      const point = curve.getPointAt(progress);
      mesh.position.copy(point);
      const pulse = 0.6 + Math.sin(time * 6 + index) * 0.4;
      mesh.scale.setScalar(pulse);
    });
  });

  return (
    <group>
      {pulseData.map((data, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            refs.current[index] = mesh;
          }}
        >
          <sphereGeometry args={[data.size, 10, 10]} />
          <meshBasicMaterial color={colors.pulse} transparent opacity={0.85} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function BrainRotation({ interactive, children }: { interactive: boolean; children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const { pointer } = useThree();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const time = clock.getElapsedTime();
    const targetY = interactive ? pointer.x * 0.42 : Math.sin(time * 0.15) * 0.12;
    const targetX = interactive ? -pointer.y * 0.22 : 0;
    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.06;
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.06;
    groupRef.current.rotation.z = Math.sin(time * 0.3) * 0.01;
  });

  return <group ref={groupRef}>{children}</group>;
}

function BrainScene({ interactive, state }: { interactive: boolean; state: BrainState }) {
  const colors = COLORS[state];

  return (
    <>
      {/* Warm ambient fill mimicking scattered tissue light */}
      <ambientLight intensity={0.35} color="#3a1a1a" />
      {/* Key light */}
      <directionalLight position={[3, 4, 5]} intensity={1.4} color="#fff2e6" />
      {/* Fill light */}
      <directionalLight position={[-4, 1, 2]} intensity={0.55} color="#ffb59a" />
      {/* Rim light - takes state accent color for subtle mood shift */}
      <pointLight position={[0, 2, -3]} color={colors.accent} intensity={2.2} distance={7} />
      <pointLight position={[-2, -1, 3]} color={colors.rim} intensity={0.9} distance={6} />

      <BrainRotation interactive={interactive}>
        <BrainVolume state={state} />
        <CorticalFolds state={state} />
        <NeuralPulses state={state} />
      </BrainRotation>

      <EffectComposer>
        <Bloom intensity={0.55} luminanceThreshold={0.7} luminanceSmoothing={0.85} mipmapBlur />
        <Vignette eskil={false} offset={0.25} darkness={0.55} />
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
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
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
