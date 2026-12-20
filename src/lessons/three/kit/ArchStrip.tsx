/**
 * Reusable architecture strip: give it a list of layers (tensors and vectors) and it lays them out left to right
 * as slabs and bars, draws an arrow labelled with the operation between each pair, sweeps a kernel/pool pyramid
 * into the active layer, and flows dots along the active arrow. Built on kit/arch.tsx.
 */
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow, blockSize, FlowDots, INK, KernelPyramid, TensorBlock, VectorBar, type TensorShape } from './arch';

export type ArchLayer =
  | { kind: 'tensor'; s: TensorShape; op?: string; color: string; win?: 'conv' | 'pool'; label?: string }
  | { kind: 'vec'; n: number; op?: string; color: string; label?: string };
export const ARCH_COLORS = { input: '#fde68a', conv: '#93c5fd', pool: '#fca5a5', dense: '#a7f3d0', out: '#c4b5fd', flat: '#e2e8f0', code: '#fdba74' };

type Opts = { k?: number; kc?: number; gap?: number; vecGap?: number };
function layout(layers: ArchLayer[], { k = 0.3, kc = 0.13, gap = 0.62, vecGap = 1.3 }: Opts) {
  let x = 0;
  const out = layers.map((st) => {
    const sx = st.kind === 'tensor' ? blockSize(st.s, k, kc)[0] : 0.14;
    const sy = st.kind === 'tensor' ? blockSize(st.s, k, kc)[1] : Math.min(2.4, 0.55 + Math.log10(Math.max(1, st.n)) * 0.45);
    const cx = x + sx / 2;
    x += sx + (st.kind === 'vec' ? vecGap : gap);
    return { cx, sx, sy };
  });
  const last = layers[layers.length - 1];
  const mid = (x - (last.kind === 'vec' ? vecGap : gap)) / 2;
  return out.map((o) => ({ ...o, cx: o.cx - mid }));
}

function Strip({ layers, note, opts, total, skips = [] }: { layers: ArchLayer[]; note?: string; opts: Opts; total: number; skips?: [number, number, string?][] }) {
  const t = useSceneTime();
  const L = layout(layers, opts), n = layers.length, per = (total - 0.6) / n;
  const shown = (i: number) => seg(t, 0.2 + i * per, 0.2 + i * per + 0.35);
  const active = Math.min(n - 1, Math.max(0, Math.floor((t - 0.2) / per)));
  const flowU = ((t - 0.2) % per) / per;
  const act = layers[active];
  return (
    <group>
      {layers.map((st, i) => {
        if (shown(i) <= 0) return null;
        const p: Vec3 = [L[i].cx, 0, 0];
        return st.kind === 'tensor'
          ? <TensorBlock key={i} shape={st.s} position={p} color={st.color} k={opts.k ?? 0.3} kc={opts.kc ?? 0.13} glow={i === active ? 1 : 0} label={st.label} dimsDy={i % 2 ? 0.26 : 0} />
          : <VectorBar key={i} n={st.n} position={p} color={st.color} height={L[i].sy} label={st.label} shown={shown(i)} />;
      })}
      {layers.slice(1).map((st, j) => {
        const i = j + 1;
        if (shown(i) <= 0) return null;
        const a: Vec3 = [L[i - 1].cx + L[i - 1].sx / 2 + 0.02, 0, 0], b: Vec3 = [L[i].cx - L[i].sx / 2 - 0.02, 0, 0];
        const top = Math.max(L[i - 1].sy, L[i].sy) / 2;
        const pool = st.kind === 'tensor' && st.win === 'pool';
        return (
          <group key={`a${i}`}>
            <Arrow from={a} to={b} color={INK} width={1.6} head={0.08} />
            {st.op && <Label position={[(a[0] + b[0]) / 2, top + (i % 2 ? 0.5 : 0.95), 0]} size={0.1} color={pool ? '#b91c1c' : '#1d4ed8'}>{st.op}</Label>}
            {i === active && <FlowDots from={a} to={b} u={flowU} n={2} />}
          </group>
        );
      })}
      {active >= 1 && act.kind === 'tensor' && act.win && layers[active - 1].kind === 'tensor' && (() => {
        const i = active, py = 0.25 * Math.sin(t * 1.3), pz = 0.25 * Math.cos(t * 1.1);
        const from: Vec3 = [L[i - 1].cx + L[i - 1].sx / 2, py, pz];
        const to: Vec3 = [L[i].cx - L[i].sx / 2, py * (L[i].sy / L[i - 1].sy), pz * (L[i].sy / L[i - 1].sy)];
        return <KernelPyramid from={from} to={to} size={act.win === 'pool' ? 0.18 : 0.26} color={act.win === 'pool' ? '#dc2626' : '#f59e0b'} />;
      })()}
      {skips.map(([a, b, lab], k) => shown(b) > 0 && (
        <Arrow key={`s${k}`} from={[L[a].cx, -L[a].sy / 2 - 0.08, 0]} to={[L[b].cx, -L[b].sy / 2 - 0.08, 0]} bend={-0.9 - 0.12 * k} color="#7c3aed" width={1.4} head={0.08} label={k === 0 ? lab : undefined} labelOffset={-0.62} />
      ))}
      {note && <Label position={[0, -2.75, 0]} size={0.12} color="#475569">{note}</Label>}
    </group>
  );
}

const describe = (st: ArchLayer) => (st.kind === 'tensor' ? `${st.s.h}×${st.s.w}×${st.s.c}` : `${st.n.toLocaleString('en-US')} number${st.n === 1 ? '' : 's'}`);

/** a full movie: caption follows the active layer ("7×7×512 after pool") */
export function ArchStripMovie({ layers, note, duration = 10, camera = [0, 2.4, 14.8] as Vec3, opts = {}, skips }: { layers: ArchLayer[]; note?: string; duration?: number; camera?: Vec3; opts?: Opts; skips?: [number, number, string?][] }) {
  const per = (duration - 0.6) / layers.length;
  return (
    <Movie3D duration={duration} camera={camera} caption={(t) => {
      const i = Math.min(layers.length - 1, Math.max(0, Math.floor((t - 0.2) / per)));
      const st = layers[i];
      return st.op ? `${describe(st)} after ${st.op}` : `${describe(st)}${st.label ? `: ${st.label}` : ''}`;
    }}>
      <Strip layers={layers} note={note} opts={opts} total={duration} skips={skips} />
    </Movie3D>
  );
}
