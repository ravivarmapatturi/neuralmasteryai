/**
 * A real CNN architecture in 3D (VGG-16 shapes): each tensor is a slab sized by its height, width and channels
 * (log scale), arrows carry the operation between them, a kernel pyramid shows a window producing one output
 * value, and data dots flow forward. Built on the shared kit (kit/arch.tsx).
 */
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow, blockSize, FlowDots, INK, KernelPyramid, TensorBlock, VectorBar, type TensorShape } from '../kit/arch';

type Stage = { kind: 'tensor'; s: TensorShape; op?: string; color: string } | { kind: 'vec'; n: number; op: string; color: string; label: string };
const CONV = '#93c5fd', POOL = '#fca5a5', IN = '#fde68a', FC = '#a7f3d0', OUT = '#c4b5fd';
/** VGG-16 shapes; each conv stage stands for its block of 2-3 identical 3×3 convolutions */
export const VGG: Stage[] = [
  { kind: 'tensor', s: { h: 224, w: 224, c: 3 }, color: IN },
  { kind: 'tensor', s: { h: 224, w: 224, c: 64 }, op: 'conv 3×3 ×64', color: CONV },
  { kind: 'tensor', s: { h: 112, w: 112, c: 64 }, op: 'max pool 2×2', color: POOL },
  { kind: 'tensor', s: { h: 112, w: 112, c: 128 }, op: 'conv ×128', color: CONV },
  { kind: 'tensor', s: { h: 56, w: 56, c: 128 }, op: 'pool', color: POOL },
  { kind: 'tensor', s: { h: 56, w: 56, c: 256 }, op: 'conv ×256', color: CONV },
  { kind: 'tensor', s: { h: 28, w: 28, c: 256 }, op: 'pool', color: POOL },
  { kind: 'tensor', s: { h: 28, w: 28, c: 512 }, op: 'conv ×512', color: CONV },
  { kind: 'tensor', s: { h: 14, w: 14, c: 512 }, op: 'pool', color: POOL },
  { kind: 'tensor', s: { h: 14, w: 14, c: 512 }, op: 'conv ×512', color: CONV },
  { kind: 'tensor', s: { h: 7, w: 7, c: 512 }, op: 'pool', color: POOL },
  { kind: 'vec', n: 7 * 7 * 512, op: 'flatten', color: '#e2e8f0', label: 'flatten' },
  { kind: 'vec', n: 4096, op: 'dense + ReLU', color: FC, label: 'dense' },
  { kind: 'vec', n: 1000, op: 'dense + softmax', color: OUT, label: 'classes' },
];
const K = 0.3, KC = 0.13, GAP = 0.62;

function layout() {
  let x = 0;
  const out = VGG.map((st) => {
    const sx = st.kind === 'tensor' ? blockSize(st.s, K, KC)[0] : 0.14;
    const cx = x + sx / 2;
    x += sx + (st.kind === 'vec' ? GAP * 2.1 : GAP);
    return { cx, sx, sy: st.kind === 'tensor' ? blockSize(st.s, K, KC)[1] : st.kind === 'vec' ? (st.n > 5000 ? 2.4 : st.n > 2000 ? 1.8 : 1.2) : 1 };
  });
  const mid = (x - GAP * 2.1) / 2;
  return out.map((o) => ({ ...o, cx: o.cx - mid }));
}
const L = layout();

function VggScene() {
  const t = useSceneTime();
  const n = VGG.length;
  const per = 9.0 / n; // seconds per stage
  const shown = (i: number) => seg(t, 0.2 + i * per, 0.2 + i * per + 0.35);
  const active = Math.min(n - 1, Math.max(0, Math.floor((t - 0.2) / per)));
  const flowU = ((t - 0.2) % per) / per;
  return (
    <group>
      {VGG.map((st, i) => {
        const p: Vec3 = [L[i].cx, 0, 0];
        const on = shown(i) > 0;
        if (!on) return null;
        return st.kind === 'tensor'
          ? <TensorBlock key={i} shape={st.s} position={p} color={st.color} k={K} kc={KC} glow={i === active ? 1 : 0} label={i === 0 ? 'input image' : undefined} dimsDy={i % 2 ? 0.26 : 0} />
          : <VectorBar key={i} n={st.n} position={p} color={st.color} height={L[i].sy} shown={shown(i)} />;
      })}
      {VGG.slice(1).map((st, j) => {
        const i = j + 1;
        if (shown(i) <= 0) return null;
        const a: Vec3 = [L[i - 1].cx + L[i - 1].sx / 2 + 0.02, 0, 0], b: Vec3 = [L[i].cx - L[i].sx / 2 - 0.02, 0, 0];
        const top = Math.max(L[i - 1].sy, L[i].sy) / 2;
        return (
          <group key={`a${i}`}>
            <Arrow from={a} to={b} color={INK} width={1.6} head={0.08} />
            <Label position={[(a[0] + b[0]) / 2, top + (i % 2 ? 0.55 : 0.85), 0]} size={0.1} color={st.kind === 'tensor' && st.color === POOL ? '#b91c1c' : '#1d4ed8'}>{st.op ?? ''}</Label>
            {i === active && <FlowDots from={a} to={b} u={flowU} n={2} />}
          </group>
        );
      })}
      {active >= 1 && active <= 10 && (() => {
        // kernel window on the previous block's right face → one point on the active block's left face
        const i = active, pyramidY = 0.25 * Math.sin(t * 1.3), pyramidZ = 0.25 * Math.cos(t * 1.1);
        const from: Vec3 = [L[i - 1].cx + L[i - 1].sx / 2, pyramidY, pyramidZ];
        const to: Vec3 = [L[i].cx - L[i].sx / 2, pyramidY * (L[i].sy / L[i - 1].sy), pyramidZ * (L[i].sy / L[i - 1].sy)];
        const isPool = (VGG[i] as { color: string }).color === POOL;
        return <KernelPyramid from={from} to={to} size={isPool ? 0.18 : 0.26} color={isPool ? '#dc2626' : '#f59e0b'} />;
      })()}
      <Label position={[0, -2.75, 0]} size={0.12} color="#475569">VGG-16 shapes: each blue block stands for 2-3 identical 3×3 convolutions; sizes drawn on a log scale</Label>
    </group>
  );
}
export function VggMovie() {
  return (
    <Movie3D duration={10.2} camera={[0, 2.4, 14.8]} caption={(t) => {
      const i = Math.min(VGG.length - 1, Math.max(0, Math.floor((t - 0.2) / (9.0 / VGG.length))));
      const st = VGG[i];
      return st.kind === 'tensor' ? `${st.s.h}×${st.s.w}×${st.s.c}${st.op ? ` after ${st.op}` : ': the input image'}` : `${st.n.toLocaleString('en-US')} numbers after ${st.op}`;
    }}>
      <VggScene />
    </Movie3D>
  );
}
