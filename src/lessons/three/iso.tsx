/**
 * Isometric "diorama" kit for 3D lessons: recognisable objects (box with a top-face glyph, database stack,
 * monitor, document, person) in muted fills with darker outlines, a name + sub-label under each object,
 * dashed floor paths, travelling chips and crisp HTML data cards. Use with ISO_CAMERA.
 */
import { Edges, Html, Line, RoundedBox } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import { Vector3, type Camera, type Object3D } from 'three';
import { Label, type Vec3 } from './parts';

/** camera position for the isometric view (looking at the origin) */
export const ISO_CAMERA: [number, number, number] = [7.2, 6.4, 9.2];

/** fill + outline pairs: muted fills, strong edges */
export const ISO = {
  sand: { fill: '#ead9b5', edge: '#8a6a32' },
  violet: { fill: '#cdbdf8', edge: '#5b3fc4' },
  blue: { fill: '#a9cdf7', edge: '#1d5fb8' },
  teal: { fill: '#a7e3d6', edge: '#0f766e' },
  rose: { fill: '#f6c2cf', edge: '#b4234d' },
  amber: { fill: '#f9d79a', edge: '#b4690e' },
  slate: { fill: '#d5dbe4', edge: '#475569' },
  green: { fill: '#bfe8c4', edge: '#15803d' },
} as const;
export type IsoTone = keyof typeof ISO;

type Glyph = 'doc' | 'arrows' | 'gear' | 'search' | 'chat' | 'spark' | 'lock' | 'none';

/** a simple line icon drawn flat on the top face (y = h/2 + ε) */
function TopGlyph({ glyph, w, d, h, color }: { glyph: Glyph; w: number; d: number; h: number; color: string }) {
  const y = h / 2 + 0.012;
  const s = Math.min(w, d) * 0.32;
  const L = (pts: [number, number][], width = 2.2) => <Line points={pts.map(([x, z]) => [x, y, z] as Vec3)} color={color} lineWidth={width} />;
  if (glyph === 'doc') return <group>{[-0.5, -0.15, 0.2, 0.55].map((k) => <group key={k}>{L([[-s * 0.9, k * s], [s * (k > 0.4 ? 0.3 : 0.9), k * s]])}</group>)}</group>;
  if (glyph === 'arrows') return <group>{L([[-s, -s * 0.35], [s, -s * 0.35]])}{L([[s * 0.6, -s * 0.65], [s, -s * 0.35], [s * 0.6, -s * 0.05]])}{L([[s, s * 0.35], [-s, s * 0.35]])}{L([[-s * 0.6, s * 0.05], [-s, s * 0.35], [-s * 0.6, s * 0.65]])}</group>;
  if (glyph === 'search') return <group>{L(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [-s * 0.2 + Math.cos(a) * s * 0.5, -s * 0.2 + Math.sin(a) * s * 0.5] as [number, number]; }))}{L([[s * 0.15, s * 0.15], [s * 0.75, s * 0.75]], 3)}</group>;
  if (glyph === 'chat') return <group>{L([[-s, -s * 0.6], [s, -s * 0.6], [s, s * 0.35], [-s * 0.2, s * 0.35], [-s * 0.6, s * 0.8], [-s * 0.6, s * 0.35], [-s, s * 0.35], [-s, -s * 0.6]])}</group>;
  if (glyph === 'gear') return <group>{L(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; const r = s * (i % 4 < 2 ? 0.8 : 0.6); return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; }))}</group>;
  if (glyph === 'spark') return <group>{L([[0, -s], [0, s]])}{L([[-s, 0], [s, 0]])}{L([[-s * 0.6, -s * 0.6], [s * 0.6, s * 0.6]], 1.6)}{L([[-s * 0.6, s * 0.6], [s * 0.6, -s * 0.6]], 1.6)}</group>;
  if (glyph === 'lock') return <group>{L([[-s * 0.6, 0], [s * 0.6, 0], [s * 0.6, s * 0.8], [-s * 0.6, s * 0.8], [-s * 0.6, 0]])}{L(Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (i / 12) * Math.PI; return [Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.5] as [number, number]; }))}</group>;
  return null;
}

/** name (bold, dark) + optional sub-label (small, grey), placed under an object */
export function IsoLabel({ position, name, sub, color = '#0f172a' }: { position: Vec3; name: string; sub?: string; color?: string }) {
  return (
    <group position={position}>
      <Label position={[0, 0, 0]} size={0.15} color={color}>{name}</Label>
      {sub && <Label position={[0, -0.26, 0]} size={0.105} color="#64748b">{sub}</Label>}
    </group>
  );
}

export function IsoBox({ position, tone = 'slate', size = [1.1, 0.7, 1.1], glyph = 'none', name, sub, glow = 0, scale = 1, labelAt }: {
  position: Vec3; tone?: IsoTone; size?: [number, number, number]; glyph?: Glyph; name?: string; sub?: string; glow?: number; scale?: number; labelAt?: Vec3;
}) {
  const { fill, edge } = ISO[tone];
  const [w, h, d] = size;
  return (
    <group position={position} scale={scale}>
      <RoundedBox args={[w, h, d]} radius={0.05} smoothness={3}>
        <meshStandardMaterial color={fill} emissive={edge} emissiveIntensity={0.08 + glow * 0.35} roughness={0.75} />
        <Edges threshold={20} color={edge} />
      </RoundedBox>
      <TopGlyph glyph={glyph} w={w} d={d} h={h} color={edge} />
      {name && <IsoLabel position={labelAt ?? [0, -h / 2 - 0.05, d / 2 + 0.55]} name={name} sub={sub} />}
    </group>
  );
}

/** database / vector index: a stack of discs */
export function IsoDb({ position, tone = 'blue', name, sub, glow = 0, discs = 3, labelAt }: { position: Vec3; tone?: IsoTone; name?: string; sub?: string; glow?: number; discs?: number; labelAt?: Vec3 }) {
  const { fill, edge } = ISO[tone];
  return (
    <group position={position}>
      {Array.from({ length: discs }, (_, i) => (
        <mesh key={i} position={[0, i * 0.3, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.24, 40]} />
          <meshStandardMaterial color={fill} emissive={edge} emissiveIntensity={0.08 + glow * 0.35} roughness={0.7} />
          <Edges threshold={30} color={edge} />
        </mesh>
      ))}
      {name && <IsoLabel position={labelAt ?? [0, -0.15, 0.95]} name={name} sub={sub} />}
    </group>
  );
}

/** a sheet of paper standing slightly tilted, with text lines */
export function IsoDoc({ position, name, sub, lines = 5 }: { position: Vec3; name?: string; sub?: string; lines?: number }) {
  return (
    <group position={position}>
      <group rotation={[-0.25, 0, 0]}>
        <mesh><boxGeometry args={[0.9, 1.2, 0.04]} /><meshStandardMaterial color="#ffffff" /><Edges color="#94a3b8" /></mesh>
        {Array.from({ length: lines }, (_, i) => <Line key={i} points={[[-0.32, 0.38 - i * 0.17, 0.03], [i === lines - 1 ? 0.05 : 0.32, 0.38 - i * 0.17, 0.03]]} color="#94a3b8" lineWidth={2} />)}
      </group>
      {name && <IsoLabel position={[0, -0.85, 0.2]} name={name} sub={sub} />}
    </group>
  );
}

/** a small person figure */
export function IsoPerson({ position, name, tone = 'amber' }: { position: Vec3; name?: string; tone?: IsoTone }) {
  const { fill, edge } = ISO[tone];
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]}><capsuleGeometry args={[0.18, 0.35, 6, 16]} /><meshStandardMaterial color={fill} /><Edges threshold={40} color={edge} /></mesh>
      <mesh position={[0, 0.78, 0]}><sphereGeometry args={[0.16, 20, 20]} /><meshStandardMaterial color="#f2c9a0" /></mesh>
      {name && <IsoLabel position={[0, -0.25, 0.3]} name={name} />}
    </group>
  );
}

/** dashed path along the floor (y = 0) through the given x/z points */
export function FloorPath({ pts, color = '#94a3b8', progress = 1 }: { pts: [number, number][]; color?: string; progress?: number }) {
  if (pts.length < 2) return null;
  const all = pts.map(([x, z]) => [x, 0.01, z] as Vec3);
  const n = Math.max(2, Math.round(1 + (all.length - 1) * Math.min(1, Math.max(0, progress))));
  return <Line points={all.slice(0, n)} color={color} lineWidth={1.6} dashed dashSize={0.12} gapSize={0.08} />;
}

/** a floor tile under the whole scene so objects read as standing on something */
export function IsoFloor({ w = 12, d = 8 }: { w?: number; d?: number }) {
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial color="#f1f5f9" /></mesh>;
}

/** a small rounded chip that travels along a path (e.g. a query or a vector) */
export function IsoChip({ position, text, color = '#6d28d9' }: { position: Vec3; text: string; color?: string }) {
  return (
    <Html position={position} center zIndexRange={[40, 20]} style={{ pointerEvents: 'none' }}>
      <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 999, background: color, color: '#fff', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(15,23,42,.25)' }}>{text}</span>
    </Html>
  );
}

const CARD_V = new Vector3();

/** crisp HTML data card: a header chip and monospace rows (scores, results, payloads) */
export function DataCard({ position, title, rows, tone = 'teal' }: { position: Vec3; title: string; rows: ReactNode[]; tone?: IsoTone }) {
  const { edge } = ISO[tone];
  const { size } = useThree();
  const cardEl = useRef<HTMLDivElement>(null);
  /* A card is fixed-size HTML: on a smaller canvas it shrinks a little (never below 0.8, text stays readable) and its
     anchor is clamped so the whole card stays inside the canvas instead of hanging off the edge. */
  const k = Math.min(1, Math.max(0.8, size.width / 1500));
  const anchor = (obj: Object3D, camera: Camera, sz: { width: number; height: number }): [number, number] => {
    const v = CARD_V.setFromMatrixPosition(obj.matrixWorld).project(camera);
    const x = (v.x * sz.width) / 2 + sz.width / 2;
    const y = (-v.y * sz.height) / 2 + sz.height / 2;
    const hw = cardEl.current ? (cardEl.current.offsetWidth * k) / 2 + 8 : 0;
    const hh = cardEl.current ? (cardEl.current.offsetHeight * k) / 2 + 8 : 0;
    return [Math.min(Math.max(x, hw), Math.max(hw, sz.width - hw)), Math.min(Math.max(y, hh), Math.max(hh, sz.height - hh))];
  };
  return (
    <Html position={position} center zIndexRange={[40, 20]} style={{ pointerEvents: 'none' }} calculatePosition={anchor}>
      <div ref={cardEl} style={{ transform: `scale(${k})`, background: '#fff', border: `1.5px solid ${edge}55`, borderRadius: 10, boxShadow: '0 6px 18px rgba(15,23,42,.14)', minWidth: 190, overflow: 'hidden', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
        <div style={{ background: `${edge}1f`, color: edge, fontSize: 11, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '4px 10px', fontFamily: 'var(--font-sans, system-ui)' }}>{title}</div>
        <div style={{ padding: '6px 10px', fontSize: 12.5, lineHeight: 1.55, color: '#0f172a', whiteSpace: 'nowrap' }}>{rows.map((r, i) => <div key={i}>{r}</div>)}</div>
      </div>
    </Html>
  );
}
