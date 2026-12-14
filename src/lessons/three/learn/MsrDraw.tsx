/** Drawing helpers for the msr companion lessons: arrows, bar panels and node/edge graphs in scene units. */
import { Line } from '@react-three/drei';
import { Label } from '../parts';
import { at, Frame, type Box } from './ml1Plot';

export type MsrP3 = [number, number, number];

export function MsrArrow({ from, to, color = '#0f766e', width = 2.6, head = 0.14 }: { from: MsrP3; to: MsrP3; color?: string; width?: number; head?: number }) {
  const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
  if (len < 1e-4) return null;
  const ang = Math.atan2(dy, dx) - Math.PI / 2;
  const h = Math.min(head, len * 0.5);
  const tip: MsrP3 = [to[0] - (dx / len) * h * 0.5, to[1] - (dy / len) * h * 0.5, to[2]];
  return (
    <group>
      <Line points={[from, [to[0] - (dx / len) * h, to[1] - (dy / len) * h, to[2]]]} color={color} lineWidth={width} />
      <mesh position={tip} rotation={[0, 0, ang]}><coneGeometry args={[h * 0.45, h, 12]} /><meshStandardMaterial color={color} /></mesh>
    </group>
  );
}

/** a framed vertical bar chart in a Box; values in box y units */
export function MsrBars({ b, vals, colors, labels, tops, title, xl, width = 0.7 }: { b: Box; vals: number[]; colors: string | string[]; labels?: string[]; tops?: string[]; title?: string; xl?: string; width?: number }) {
  const n = vals.length, step = (b.xr[1] - b.xr[0]) / n;
  return (
    <Frame b={b} title={title} xl={labels ? undefined : xl}>
      {labels && xl && <Label position={[b.x0 + b.w / 2, b.y0 - 0.48, 0]} size={0.12} color="#475569">{xl}</Label>}
      {vals.map((v, i) => {
        const x = b.xr[0] + step * (i + 0.5);
        const [px, py0] = at(b, x, Math.max(b.yr[0], 0));
        const [, py1] = at(b, x, v);
        const h = Math.max(0.01, Math.abs(py1 - py0)), w = (b.w / n) * width;
        const col = Array.isArray(colors) ? colors[i % colors.length] : colors;
        return (
          <group key={`bar${i}`}>
            <mesh position={[px, (py0 + py1) / 2, 0.05]}><boxGeometry args={[w, h, 0.12]} /><meshStandardMaterial color={col} /></mesh>
            {tops?.[i] && <Label position={[px, Math.max(py0, py1) + 0.16, 0.1]} size={0.12} color="#0f172a">{tops[i]}</Label>}
            {labels?.[i] && <Label position={[px, b.y0 - 0.2, 0.1]} size={0.12} color="#334155">{labels[i]}</Label>}
          </group>
        );
      })}
    </Frame>
  );
}

/** a sphere node with a label under it */
export function MsrNode({ p, r, color, label, sub }: { p: MsrP3; r: number; color: string; label?: string; sub?: string }) {
  return (
    <group>
      <mesh position={p}><sphereGeometry args={[r, 20, 16]} /><meshStandardMaterial color={color} /></mesh>
      {label && <Label position={[p[0], p[1] - r - 0.17, p[2]]} size={0.13} color="#0f172a">{label}</Label>}
      {sub && <Label position={[p[0], p[1] - r - 0.4, p[2]]} size={0.11} color="#475569">{sub}</Label>}
    </group>
  );
}
