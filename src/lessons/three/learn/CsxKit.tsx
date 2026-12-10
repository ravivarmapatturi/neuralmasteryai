/** Shared controls and small drawing helpers for the csx Learn companions. */
import { Line } from '@react-three/drei';
import { Label } from '../parts';

export function Pills<T>({ label, options, value, onChange, fmt }: { label: string; options: readonly T[]; value: NoInfer<T>; onChange: (v: NoInfer<T>) => void; fmt?: (v: NoInfer<T>) => string }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {options.map((o) => <button key={String(o)} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{fmt ? fmt(o) : String(o)}</button>)}
    </div>
  );
}

/** Flat coloured tile (a time slot, a cache line, a cell). */
export function Tile({ x, y, w, h, color, text, textColor = '#0f172a', size = 0.12, z = 0 }: { x: number; y: number; w: number; h: number; color: string; text?: string; textColor?: string; size?: number; z?: number }) {
  return (
    <group>
      <mesh position={[x, y, z]}>
        <boxGeometry args={[w, h, 0.08]} />
        <meshPhysicalMaterial color={color} clearcoat={0.7} roughness={0.35} />
      </mesh>
      {text && <Label position={[x, y, z + 0.06]} size={size} color={textColor}>{text}</Label>}
    </group>
  );
}

/** Thin straight rule between two points. */
export function Rule({ a, b, color = '#94a3b8', width = 2, dashed = false }: { a: [number, number]; b: [number, number]; color?: string; width?: number; dashed?: boolean }) {
  return <Line points={[[a[0], a[1], -0.02], [b[0], b[1], -0.02]]} color={color} lineWidth={width} dashed={dashed} dashSize={0.1} gapSize={0.07} />;
}
