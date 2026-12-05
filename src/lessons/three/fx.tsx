/**
 * Shared visual effects for 3D lessons: animated direction arrows with flowing particles,
 * soft additive glow halos, arrival pulse rings and a studio light environment.
 * Effects animate on the render clock (decoration only); lesson meaning stays on scene time.
 */
import { Environment, Lightformer, QuadraticBezierLine } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, CanvasTexture, QuadraticBezierCurve3, Vector3, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { usePrefersReducedMotion } from '../../viz/primitives';

type V3 = [number, number, number];

/** Studio reflections built from light panels in-scene: no HDR download, gives glossy materials real highlights. */
export function StudioEnvironment() {
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 5, 4]} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[-6, 1, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 4, 1]} />
      <Lightformer form="rect" intensity={1.0} color="#fff7ed" position={[6, 1, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 4, 1]} />
      <Lightformer form="ring" intensity={1.5} color="#ffffff" position={[0, 2, -6]} scale={4} />
    </Environment>
  );
}

let glowTex: CanvasTexture | null = null;
/** Radial white-to-transparent texture shared by every halo. */
function useGlowTexture() {
  return useMemo(() => {
    if (glowTex) return glowTex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
    }
    glowTex = new CanvasTexture(c);
    return glowTex;
  }, []);
}

const HALO_OFF = true;
/** Soft coloured light bloom behind an object; strength 0..1. (Disabled site-wide.) */
export function Halo({ position = [0, 0, -0.3], size = 2, color, strength = 1 }: { position?: V3; size?: number; color: string; strength?: number }) {
  const tex = useGlowTexture();
  // owner review 2026-12-05: no coloured glow behind objects on the white stage; highlight with borders instead
  if (strength <= 0.01 || HALO_OFF) return null;
  return (
    <mesh position={position} renderOrder={-1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={0.75 * strength} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Ring that expands and fades once per second: marks "something just arrived here". */
export function PulseRing({ position, color, radius = 0.6, active = true }: { position: V3; color: string; radius?: number; active?: boolean }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const p = (clock.getElapsedTime() % 1.1) / 1.1;
    ref.current.scale.setScalar(1 + p * 0.9);
    (ref.current.material as MeshBasicMaterial).opacity = active ? 0.7 * (1 - p) : 0;
  });
  return (
    <mesh ref={ref} position={position}>
      <ringGeometry args={[radius, radius + 0.06, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * A directional connection: curved line + arrowhead at the end + glowing particles streaming start -> end.
 * `bend` lifts the middle of the curve; `progress` (0..1) draws the line growing in.
 */
export function FlowArrow({ start, end, bend = 0.25, color = '#94a3b8', glow = '#f59e0b', progress = 1, active = false, particles = 3, inset = 0 }: {
  start: V3; end: V3; bend?: number; color?: string; glow?: string; progress?: number; active?: boolean; particles?: number; inset?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const curve = useMemo(() => {
    const a = new Vector3(...start), b = new Vector3(...end);
    // shorten both ends so the arrow stops at the node edge, not its centre
    if (inset > 0) {
      const dir = b.clone().sub(a).normalize();
      a.add(dir.clone().multiplyScalar(inset));
      b.sub(dir.clone().multiplyScalar(inset));
    }
    const mid = a.clone().lerp(b, 0.5).add(new Vector3(0, bend, 0));
    return new QuadraticBezierCurve3(a, mid, b);
  }, [start, end, bend, inset]);
  const head = useRef<Group>(null);
  const dots = useRef<Group>(null);
  useFrame(({ clock }) => {
    const p = Math.max(0.001, progress);
    const tip = curve.getPoint(p);
    const tan = curve.getTangent(p);
    if (head.current) {
      head.current.position.copy(tip);
      head.current.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), tan);
    }
    if (dots.current) {
      const speed = active ? 0.9 : 0.35;
      dots.current.children.forEach((d, k) => {
        const u = reduced ? (k + 0.5) / particles : (clock.getElapsedTime() * speed + k / particles) % 1;
        const along = u * p;
        d.position.copy(curve.getPoint(along));
        const fade = Math.sin(Math.PI * u);
        d.scale.setScalar((active ? 1 : 0.7) * fade);
      });
    }
  });
  if (progress <= 0.01) return null;
  const s = curve.getPoint(0), m = curve.v1, e = curve.getPoint(progress);
  return (
    <group>
      <QuadraticBezierLine start={s} end={e} mid={m} color={active ? glow : color} lineWidth={active ? 3.2 : 2.2} transparent opacity={active ? 0.95 : 0.75} />
      <group ref={head}>
        <mesh position={[0, -0.14, 0]}>
          <coneGeometry args={[0.14, 0.32, 20]} />
          <meshStandardMaterial color={active ? glow : color} emissive={active ? glow : '#000000'} emissiveIntensity={active ? 0.8 : 0} />
        </mesh>
      </group>
      <group ref={dots}>
        {Array.from({ length: particles }, (_, k) => (
          <mesh key={k}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshBasicMaterial color={glow} transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
