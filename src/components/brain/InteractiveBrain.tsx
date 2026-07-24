import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, OrbitControls } from "@react-three/drei";
import { createNoise3D } from "simplex-noise";
import * as THREE from "three";
import { useBrainState, type BrainState } from "./BrainStateContext";

interface InteractiveBrainProps {
  size?: number;
  interactive?: boolean;
  className?: string;
  stateOverride?: BrainState;
}

const STATE_ACCENT: Record<BrainState, string> = {
  idle: "#ff6d8a",
  focus: "#6ec8ff",
  training: "#ffb56b",
  success: "#6ff0b3",
  error: "#ff5a6e",
  completed: "#ffaf78",
};

const STATE_SPEED: Record<BrainState, number> = {
  idle: 1,
  focus: 1.3,
  training: 1.5,
  success: 1.8,
  error: 2.4,
  completed: 1.6,
};

/**
 * Procedural brain hemisphere: a displaced icosphere producing gyri/sulci-like
 * folds via layered 3D simplex noise. Two of these are mirrored to form the
 * cerebrum, plus a smaller sphere for the cerebellum.
 */
function useBrainGeometry(seed: number, side: 1 | -1) {
  return useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 48);
    const noise = createNoise3D(() => seed);
    const noise2 = createNoise3D(() => seed + 999);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const depths: number[] = [];

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = v.clone().normalize();

      // Elongated brain shape (front-back longer, slightly flattened bottom)
      const shape = new THREE.Vector3(n.x * 0.95, n.y * 0.85 + 0.02, n.z * 1.15);

      // Deep central longitudinal fissure between hemispheres
      const midDist = Math.abs(shape.x + side * 0.02);
      const fissure = Math.max(0, 0.14 - midDist) * 6.5;

      // Multi-octave noise for gyri/sulci
      const f = 3.2;
      let g =
        noise(n.x * f, n.y * f, n.z * f) * 0.55 +
        noise2(n.x * f * 2.1, n.y * f * 2.1, n.z * f * 2.1) * 0.28 +
        noise(n.x * f * 4.3, n.y * f * 4.3, n.z * f * 4.3) * 0.14;

      // Sharpen ridges (ridge noise) to look like folds
      g = 1 - Math.abs(g);
      g = Math.pow(g, 2.2);

      const displacement = g * 0.09 - fissure * 0.05 - 0.02;
      const r = 1 + displacement;

      pos.setXYZ(i, shape.x * r, shape.y * r, shape.z * r);
      depths.push(1 - g); // valley depth for shading
    }

    geo.computeVertexNormals();
    geo.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
    return geo;
  }, [seed, side]);
}

function BrainMaterial({ accent }: { accent: string }) {
  const matRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const accentColor = useMemo(() => new THREE.Color(accent), [accent]);

  // Inject depth-based darkening for the sulci
  useEffect(() => {
    const m = matRef.current;
    if (!m) return;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\nattribute float aDepth;\nvarying float vDepth;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\nvDepth = aDepth;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nvarying float vDepth;\nuniform vec3 uAccent;`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>\nfloat d = smoothstep(0.15, 0.85, vDepth);\ndiffuseColor.rgb = mix(diffuseColor.rgb * 0.42, diffuseColor.rgb, d);\ndiffuseColor.rgb += uAccent * (1.0 - d) * 0.08;`
        );
      shader.uniforms.uAccent = { value: accentColor };
      (m as any).userData.shader = shader;
    };
    m.needsUpdate = true;
  }, [accentColor]);

  useFrame(() => {
    const shader = (matRef.current as any)?.userData?.shader;
    if (shader) shader.uniforms.uAccent.value.lerp(accentColor, 0.08);
  });

  return (
    <meshPhysicalMaterial
      ref={matRef}
      color="#e8a9a3"
      roughness={0.55}
      clearcoat={0.65}
      clearcoatRoughness={0.35}
      sheen={0.6}
      sheenColor={new THREE.Color("#ff9a9a")}
      sheenRoughness={0.5}
      transmission={0.08}
      thickness={0.4}
      attenuationColor={new THREE.Color("#c56a75")}
      attenuationDistance={0.8}
      ior={1.42}
    />
  );
}

function Hemisphere({ side, accent }: { side: 1 | -1; accent: string }) {
  const geometry = useBrainGeometry(side === 1 ? 17 : 42, side);
  return (
    <mesh geometry={geometry} position={[side * 0.05, 0, 0]} castShadow receiveShadow>
      <BrainMaterial accent={accent} />
    </mesh>
  );
}

function Cerebellum({ accent }: { accent: string }) {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.42, 32);
    const noise = createNoise3D(() => 7);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const depths: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = v.clone().normalize();
      // Fine horizontal folia
      const folia = Math.sin(n.y * 40) * 0.5 + 0.5;
      const nz = noise(n.x * 4, n.y * 4, n.z * 4);
      const g2 = folia * 0.6 + Math.abs(nz) * 0.4;
      const d = 1 + g2 * 0.05 - 0.02;
      pos.setXYZ(i, v.x * d, v.y * d, v.z * d);
      depths.push(1 - g2);
    }
    g.computeVertexNormals();
    g.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
    return g;
  }, []);

  return (
    <mesh geometry={geo} position={[0, -0.75, -0.05]} scale={[1.15, 0.75, 0.9]}>
      <BrainMaterial accent={accent} />
    </mesh>
  );
}

function BrainStem({ accent }: { accent: string }) {
  return (
    <mesh position={[0, -1.05, -0.05]} rotation={[0.2, 0, 0]}>
      <capsuleGeometry args={[0.14, 0.35, 12, 24]} />
      <meshPhysicalMaterial
        color="#d19a95"
        roughness={0.6}
        clearcoat={0.4}
        sheen={0.3}
        sheenColor={new THREE.Color(accent)}
      />
    </mesh>
  );
}

function PulsingRig({
  interactive,
  accent,
  speed,
}: {
  interactive: boolean;
  accent: string;
  speed: number;
}) {
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const { pointer } = useThree();
  const targetRot = useRef(new THREE.Vector2());

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const pulse = 1 + Math.sin(t * speed * 1.8) * 0.025;
    g.scale.setScalar(pulse);

    if (interactive) {
      targetRot.current.x = -pointer.y * 0.35;
      targetRot.current.y = pointer.x * 0.6;
    }
    g.rotation.x += (targetRot.current.x - g.rotation.x) * Math.min(1, dt * 4);
    g.rotation.y += (targetRot.current.y + t * 0.05 - g.rotation.y) * Math.min(1, dt * 4);

    if (glow.current) {
      glow.current.intensity = 2.4 + Math.sin(t * speed * 2.2) * 1.4;
    }
  });

  return (
    <group ref={group}>
      <pointLight ref={glow} position={[0, 0, 0]} color={accent} intensity={2.4} distance={4} />
      <Hemisphere side={1} accent={accent} />
      <Hemisphere side={-1} accent={accent} />
      <Cerebellum accent={accent} />
      <BrainStem accent={accent} />
    </group>
  );
}

function Scene({ interactive, state }: { interactive: boolean; state: BrainState }) {
  const accent = STATE_ACCENT[state];
  const speed = STATE_SPEED[state];

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} color="#fff2ec" castShadow />
      <directionalLight position={[-4, -1, -2]} intensity={0.6} color={accent} />
      <spotLight position={[0, 5, 3]} angle={0.6} penumbra={0.8} intensity={1.2} color="#ffd9d3" />

      <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.4}>
        <PulsingRig interactive={interactive} accent={accent} speed={speed} />
      </Float>

      <Environment preset="studio" background={false} environmentIntensity={0.6} />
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
  const accent = STATE_ACCENT[state];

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
      className={`relative select-none ${className}`}
      style={{ width: size, height: size, maxWidth: "100%", aspectRatio: "1" }}
      aria-hidden="true"
    >
      {/* soft radial aura behind the canvas */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(circle at 50% 52%, ${accent}55 0%, transparent 62%)`,
          filter: "blur(30px)",
        }}
      />
      <Canvas
        camera={{ position: [0, 0.15, 3.2], fov: 35 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        frameloop={reducedMotion ? "demand" : "always"}
      >
        <Suspense fallback={null}>
          <Scene interactive={interactive} state={state} />
          {interactive && (
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              enableRotate={false}
              autoRotate={false}
            />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
