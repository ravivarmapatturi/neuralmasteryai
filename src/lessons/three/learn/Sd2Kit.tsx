/** Small 3D building blocks shared by the sd2 companion scenes. */
import { Line, RoundedBox } from '@react-three/drei';
import { Label, type Vec3 } from '../parts';

/** A vertical bar standing on y = base, with a value label on top and a name below. */
export function Sd2Bar({ x, base = -1.6, h, w = 0.7, color, top, bottom, sub }: { x: number; base?: number; h: number; w?: number; color: string; top?: string; bottom?: string; sub?: string }) {
  const hh = Math.max(0.03, h);
  return (
    <group position={[x, base, 0]}>
      <mesh position={[0, hh / 2, 0]}><boxGeometry args={[w, hh, 0.3]} /><meshStandardMaterial color={color} /></mesh>
      {top && <Label position={[0, hh + 0.22, 0]} size={0.14} color="#0f172a">{top}</Label>}
      {bottom && <Label position={[0, -0.25, 0]} size={0.13} color="#334155">{bottom}</Label>}
      {sub && <Label position={[0, -0.52, 0]} size={0.11} color="#475569">{sub}</Label>}
    </group>
  );
}

/** A small rounded tile (an event, a row, a request) with optional text. */
export function Sd2Tile({ p, w = 0.5, h = 0.4, color, text, size = 0.12, textColor = '#0f172a', opacity = 1 }: { p: Vec3; w?: number; h?: number; color: string; text?: string; size?: number; textColor?: string; opacity?: number }) {
  return (
    <group position={p}>
      <RoundedBox args={[w, h, 0.12]} radius={0.05} smoothness={3}><meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} /></RoundedBox>
      {text && opacity > 0.3 && <Label position={[0, 0, 0.1]} size={size} color={textColor}>{text}</Label>}
    </group>
  );
}

export function Sd2Dot({ p, r = 0.1, color }: { p: Vec3; r?: number; color: string }) {
  return <mesh position={p}><sphereGeometry args={[r, 16, 16]} /><meshStandardMaterial color={color} /></mesh>;
}

export function Sd2Wire({ a, b, color = '#94a3b8', width = 2, dashed = false }: { a: Vec3; b: Vec3; color?: string; width?: number; dashed?: boolean }) {
  return <Line points={[a, b]} color={color} lineWidth={width} dashed={dashed} dashSize={0.12} gapSize={0.08} />;
}

/** Pill toggle row rendered under the movie. */
export function Sd2Pills<T extends string | number>({ label, options, value, onChange, names }: { label: string; options: T[]; value: T; onChange: (v: NoInfer<T>) => void; names?: (v: NoInfer<T>) => string }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {options.map((o) => <button key={String(o)} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>{names ? names(o) : String(o)}</button>)}
    </div>
  );
}
