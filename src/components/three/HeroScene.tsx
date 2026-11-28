import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Sparkles, Stars } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

/**
 * 3D hero background: a glowing "energy core" wrapped in a grid-network sphere,
 * orbiting transmission rings and drifting particles. Themed around power
 * systems + AI (nodes = buses / neurons, arcs = lines / synapses).
 */

const AMBER = '#f59e0b';
const BLUE = '#3b82f6';
const CYAN = '#22d3ee';

function fibonacciSphere(count: number, radius: number) {
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    pts.push(new THREE.Vector3(Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius));
  }
  return pts;
}

function NetworkSphere({ radius = 2.2, count = 140 }: { radius?: number; count?: number }) {
  const group = useRef<THREE.Group>(null);

  const { nodePositions, linePositions } = useMemo(() => {
    const pts = fibonacciSphere(count, radius);
    const nodes = new Float32Array(pts.length * 3);
    pts.forEach((p, i) => p.toArray(nodes, i * 3));

    const segs: number[] = [];
    const maxDist = radius * 0.42;
    for (let i = 0; i < pts.length; i++) {
      let links = 0;
      for (let j = i + 1; j < pts.length && links < 3; j++) {
        if (pts[i].distanceTo(pts[j]) < maxDist) {
          segs.push(...pts[i].toArray(), ...pts[j].toArray());
          links++;
        }
      }
    }
    return { nodePositions: nodes, linePositions: new Float32Array(segs) };
  }, [count, radius]);

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.08;
    group.current.rotation.x += delta * 0.02;
  });

  return (
    <group ref={group}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={BLUE} transparent opacity={0.28} />
      </lineSegments>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nodePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color={AMBER} size={0.06} sizeAttenuation transparent opacity={0.95} />
      </points>
    </group>
  );
}

function EnergyCore() {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    mesh.current.rotation.y = t * 0.25;
    const s = 1 + Math.sin(t * 1.6) * 0.03;
    mesh.current.scale.setScalar(s);
  });
  return (
    <Float speed={1.4} rotationIntensity={0.4} floatIntensity={0.6}>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[1.05, 8]} />
        <MeshDistortMaterial
          color={AMBER}
          emissive="#b45309"
          emissiveIntensity={0.9}
          roughness={0.15}
          metalness={0.6}
          distort={0.35}
          speed={1.8}
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.25} />
      </mesh>
    </Float>
  );
}

function OrbitRing({ radius, tilt, speed, color }: { radius: number; tilt: [number, number, number]; speed: number; color: string }) {
  const ring = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speed;
    if (ring.current) ring.current.rotation.z = t * 0.3;
    if (pulse.current) pulse.current.position.set(Math.cos(t) * radius, Math.sin(t) * radius, 0);
  });
  return (
    <group rotation={tilt}>
      <group ref={ring}>
        <mesh>
          <torusGeometry args={[radius, 0.012, 16, 160]} />
          <meshBasicMaterial color={color} transparent opacity={0.55} />
        </mesh>
      </group>
      <mesh ref={pulse}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

/** Gentle camera parallax that follows the pointer. */
function CameraRig() {
  const { camera, pointer } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    target.set(pointer.x * 0.9, pointer.y * 0.6, camera.position.z);
    camera.position.lerp(target, 0.04);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function HeroScene({ offsetX = 0 }: { offsetX?: number }) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 0, 7], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.35} />
      <pointLight position={[4, 3, 5]} intensity={40} color={AMBER} />
      <pointLight position={[-5, -2, -3]} intensity={30} color={BLUE} />

      <group position={[offsetX, 0, 0]}>
        <EnergyCore />
        <NetworkSphere />
        <OrbitRing radius={2.75} tilt={[Math.PI / 2.4, 0.2, 0]} speed={0.6} color={AMBER} />
        <OrbitRing radius={3.1} tilt={[Math.PI / 1.8, -0.5, 0.3]} speed={0.45} color={CYAN} />
        <OrbitRing radius={3.45} tilt={[Math.PI / 3, 0.8, -0.2]} speed={0.35} color={BLUE} />
      </group>

      <Sparkles count={120} scale={[14, 8, 6]} size={2.2} speed={0.35} color={AMBER} opacity={0.6} />
      <Stars radius={60} depth={40} count={1800} factor={3} saturation={0} fade speed={0.6} />
      <CameraRig />
    </Canvas>
  );
}
