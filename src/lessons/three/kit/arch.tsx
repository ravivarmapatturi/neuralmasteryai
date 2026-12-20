/**
 * Shared architecture kit: volumetric tensor blocks, kernel → output pyramids, real 3D arrows with heads,
 * and data dots flowing along them.
 *
 * Ideas adapted from open-source work (credited on /credits):
 *  - NN-SVG (A. LeNail, MIT): layers as boxes sized by log(width/height/depth), the kernel box on a layer with a
 *    pyramid to one point of the next layer, dimension labels on the box edges.
 *  - drei (pmndrs, MIT): Line / QuadraticBezierLine for flow paths.
 * Implementation is our own (React Three Fiber, notebook palette).
 */
import { Edges, Line, QuadraticBezierLine } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import { Label, type Vec3 } from '../parts';

export const INK = '#0f172a';

/** NN-SVG-style log scaling so a 224×224×3 input and a 7×7×512 block both fit on one stage */
export const logSize = (v: number, k = 0.42, min = 0.08) => Math.max(min, Math.log2(Math.max(1, v)) * k);

export type TensorShape = { h: number; w: number; c: number };
/** box sizes for a tensor: height and width along y/z, channels along x (depth of the slab) */
export function blockSize(s: TensorShape, k = 0.42, kc = 0.12): Vec3 {
  return [logSize(s.c, kc, 0.06), logSize(s.h, k), logSize(s.w, k)];
}

/** a tensor as a translucent slab with crisp edges and its three dimensions written on it */
export function TensorBlock({ shape, position, color, opacity = 0.85, label, k, kc, dims = true, glow = 0, dimsDy = 0 }: {
  shape: TensorShape; position: Vec3; color: string; opacity?: number; label?: string; k?: number; kc?: number; dims?: boolean; glow?: number; dimsDy?: number;
}) {
  const [sx, sy, sz] = blockSize(shape, k, kc);
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[sx, sy, sz]} />
        <meshStandardMaterial color={color} transparent opacity={opacity} emissive={color} emissiveIntensity={0.12 + glow * 0.5} />
        <Edges color={INK} threshold={15} />
      </mesh>
      {dims && <Label position={[0, -sy / 2 - 0.2 - dimsDy, sz / 2]} size={0.11} color={INK}>{`${shape.h}×${shape.w}×${shape.c}`}</Label>}
      {label && <Label position={[0, sy / 2 + 0.22, 0]} size={0.12} color={INK}>{label}</Label>}
    </group>
  );
}

/** a flat vector (flatten / dense layer) drawn as a tall thin bar of cells */
export function VectorBar({ n, position, color, height = 2.0, label, shown = 1 }: { n: number; position: Vec3; color: string; height?: number; label?: string; shown?: number }) {
  const cells = Math.min(24, n), h = height / cells;
  return (
    <group position={position}>
      {Array.from({ length: cells }, (_, i) => i / cells < shown && (
        <mesh key={i} position={[0, height / 2 - h * (i + 0.5), 0]}>
          <boxGeometry args={[0.14, h * 0.86, 0.14]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
      <Label position={[0, -height / 2 - 0.2, 0]} size={0.11} color={INK}>{n.toLocaleString('en-US')}</Label>
      {label && <Label position={[0, height / 2 + 0.22, 0]} size={0.12} color={INK}>{label}</Label>}
    </group>
  );
}

/** kernel window on the face of one block and the pyramid from it to a single output position on the next */
export function KernelPyramid({ from, to, size, color = '#f59e0b' }: { from: Vec3; to: Vec3; size: number; color?: string }) {
  const s = size / 2;
  const corners: Vec3[] = [[from[0], from[1] + s, from[2] + s], [from[0], from[1] - s, from[2] + s], [from[0], from[1] - s, from[2] - s], [from[0], from[1] + s, from[2] - s]];
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const v = [...corners, to].flat();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
    g.computeVertexNormals();
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from[0], from[1], from[2], to[0], to[1], to[2], size]);
  return (
    <group>
      <mesh geometry={geom}><meshBasicMaterial color={color} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {corners.map((c, i) => <Line key={i} points={[c, to]} color={color} lineWidth={1.4} />)}
      <Line points={[...corners, corners[0]]} color={color} lineWidth={2.4} />
    </group>
  );
}

/** a real 3D arrow: straight or curved shaft (drei line) with a cone head; optional label at the middle */
export function Arrow({ from, to, color = INK, bend = 0, label, labelOffset = 0.24, width = 2.2, head = 0.12 }: {
  from: Vec3; to: Vec3; color?: string; bend?: number; label?: string; labelOffset?: number; width?: number; head?: number;
}) {
  const mid: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + bend, (from[2] + to[2]) / 2];
  const dir = new THREE.Vector3(to[0] - (bend ? mid[0] : from[0]), to[1] - (bend ? mid[1] : from[1]), to[2] - (bend ? mid[2] : from[2])).normalize();
  const tip = new THREE.Vector3(...to);
  const base = tip.clone().addScaledVector(dir, -head * 1.6);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const end: Vec3 = [base.x, base.y, base.z];
  return (
    <group>
      {bend ? <QuadraticBezierLine start={from} end={end} mid={mid} color={color} lineWidth={width} /> : <Line points={[from, end]} color={color} lineWidth={width} />}
      <mesh position={[(base.x + tip.x) / 2, (base.y + tip.y) / 2, (base.z + tip.z) / 2]} quaternion={q}>
        <coneGeometry args={[head * 0.55, head * 1.6, 18]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {label && <Label position={[mid[0], mid[1] + labelOffset, mid[2]]} size={0.105} color={color}>{label}</Label>}
    </group>
  );
}

/** dots travelling along a straight segment; u in [0,1] is the shared phase, n dots evenly spaced */
export function FlowDots({ from, to, u, n = 3, color = '#f59e0b', r = 0.045 }: { from: Vec3; to: Vec3; u: number; n?: number; color?: string; r?: number }) {
  if (u <= 0 || u >= 1) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const f = (u * 1.0 + i / n) % 1;
        return (
          <mesh key={i} position={[from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f]}>
            <sphereGeometry args={[r, 12, 12]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}
