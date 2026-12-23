/** Small drawing helpers for the advanced-architectures story movies (graphs, point maps, bar rows). */
import { Dot, Label, Seg, C } from './AttnKit';

export { CycleMovie, StepCard, Hid, Label, Dot, Seg, R, C, Axes, Poly, Grid, VecRow, BarTable, CAM, ease, seg, sp, rows, divCol, seqCol, f2, bx, by, useSceneTime, DataCard, type Bx } from './AttnKit';
export const CARD = 4.9;
export const fx = (v: number) => (v < 0 ? '-' : '') + Math.abs(v).toFixed(2);
export const vtx = (v: number[]) => `(${v.map(fx).join(', ')})`;
export const mixc = (a: string, b: string, t: number) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, '0')).join('')}`;
};

/** a small graph: nodes are filled circles with a text inside and a letter above */
export function GraphView({ pos, edges, fill, text, tag, ring, edgeCol, r = 0.3, tagCol }: {
  pos: [number, number][]; edges: [number, number][]; fill: (i: number) => string; text: (i: number) => string; tag?: (i: number) => string; ring?: (i: number) => string | undefined;
  edgeCol?: (a: number, b: number) => string | undefined; r?: number; tagCol?: (i: number) => string;
}) {
  return (
    <group>
      {edges.map(([a, b]) => <Seg key={`${a}-${b}`} a={pos[a]} b={pos[b]} color={edgeCol?.(a, b) ?? '#cbd5e1'} width={edgeCol?.(a, b) ? 4 : 2} z={0.04} />)}
      {pos.map((p, i) => (
        <group key={i}>
          {ring?.(i) && <Dot p={p} r={r + 0.07} color={ring(i)!} z={0.08} />}
          <Dot p={p} r={r} color={fill(i)} z={0.1} />
          <Label position={[p[0], p[1], 0.16]} size={0.17} color="#0f172a">{text(i)}</Label>
          {tag && <Label position={[p[0], p[1] + r + 0.2, 0.16]} size={0.15} color={tagCol?.(i) ?? C.slate}>{tag(i)}</Label>}
        </group>
      ))}
    </group>
  );
}

/** a labelled horizontal bar: label on the left, length proportional to value / max, value text at the end */
export function HBar({ x, y, w, h = 0.26, v, max, color, label, text, lc = '#334155' }: { x: number; y: number; w: number; h?: number; v: number; max: number; color: string; label?: string; text?: string; lc?: string }) {
  const len = Math.max(0, Math.min(1, v / max)) * w;
  return (
    <group>
      {label && <Label position={[x - 0.1, y + h / 2, 0.1]} size={0.14} color={lc} anchorX="right">{label}</Label>}
      <mesh position={[x + w / 2, y + h / 2, 0.02]}><planeGeometry args={[w, h]} /><meshBasicMaterial color="#f1f5f9" toneMapped={false} /></mesh>
      {len > 0.005 && <mesh position={[x + len / 2, y + h / 2, 0.03]}><planeGeometry args={[len, h]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>}
      {text !== undefined && <Label position={[x + Math.max(len, 0) + 0.08, y + h / 2, 0.1]} size={0.13} color="#0f172a" anchorX="left">{text}</Label>}
    </group>
  );
}
