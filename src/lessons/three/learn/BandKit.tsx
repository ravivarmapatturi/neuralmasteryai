/** Shared drawing pieces for the bandits story movies: three-arm bar panel, a pull timeline, averaged regret curves, pull-share bars. */
import type { ReactNode } from 'react';
import { Axes, COL, CX, Dot, Label, Poly, R, Seg, StepCard, Mv, sp, tt, useSceneTime, type Bx } from './SeqKit';
import { bx, by } from './ProbKit';
import { ARM, ARM_COL, CK, MEANS, P, n2, type Tr } from './bandStoryData';

export * from './SeqKit';
export { bx, by, Curve } from './ProbKit';
export { Mv };

export type Frame = { Q: number[]; n?: number[]; hi?: number; bonus?: number[]; bonusColor?: string };
const PB0: Bx = { x0: -5.2, y0: -1.2, w: 5.8, h: 2.5, xr: [0, 3], yr: [0, 1] };
export const POL_COL: Record<string, string> = { greedy: '#dc2626', eps01: '#2563eb', eps001: '#0d9488', eps03: '#7c3aed', ucb: '#d97706', ts: '#16a34a' };
export const POL_NAME: Record<string, string> = { greedy: 'greedy', eps01: 'ε = 0.1', eps001: 'ε = 0.01', eps03: 'ε = 0.3', ucb: 'UCB (c = 1)', ts: 'Thompson' };

/** three bars (one per arm): the current estimate Q, an optional stacked bonus, and the hidden true mean as a dashed line */
export function ArmsPanel({ f, truth = false, title = 'estimate Q of each arm' }: { f: Frame; truth?: boolean; title?: string }) {
  const top = f.bonus ? Math.max(1.5, Math.ceil(Math.max(...f.Q.map((q, a) => q + f.bonus![a])) * 2) / 2) : 1, PB: Bx = { ...PB0, yr: [0, top] };
  return (
    <Axes b={PB} title={title} yt={top > 1 ? Array.from({ length: Math.round(top * 2) + 1 }, (_, i) => i / 2) : [0, 0.5, 1]} ts={0.12}>
      {[0, 1, 2].map((a) => {
        const c = bx(PB, a + 0.5), q = f.Q[a], base = by(PB, 0), h = by(PB, q) - base, bn = f.bonus ? by(PB, q + f.bonus[a]) - by(PB, q) : 0;
        return (
          <group key={a}>
            <R x={c - 0.42} y={base} w={0.84} h={Math.max(0.005, h)} color={ARM_COL[a]} opacity={f.hi === a ? 0.95 : 0.55} z={0.05} />
            {bn > 0 && <R x={c - 0.42} y={base + h} w={0.84} h={bn} color={f.bonusColor ?? '#a78bfa'} opacity={0.5} z={0.05} />}
            <Label position={[c, by(PB, q + (f.bonus ? f.bonus[a] : 0)) + 0.16, 0.1]} size={0.12} color={COL.ink}>{`Q = ${n2(q)}`}</Label>
            <Label position={[c, PB.y0 - 0.17, 0.1]} size={0.12} color={ARM_COL[a]}>{`${ARM[a]}${f.n ? `   n = ${f.n[a]}` : ''}`}</Label>
            {truth && <Seg a={[c - 0.55, by(PB, MEANS[a])]} b={[c + 0.55, by(PB, MEANS[a])]} color={COL.ink} width={2} dashed z={0.12} />}
            {truth && <Label position={[c + 0.62, by(PB, MEANS[a]), 0.12]} size={0.09} color={COL.ink} anchorX="left">{`true ${n2(MEANS[a])}`}</Label>}
          </group>
        );
      })}
    </Axes>
  );
}

/** a hand scene: the step card reveals rows at `times`; the panel shows the frame belonging to the latest revealed row */
export function HandFrames({ frames, times, rows, title, tone = 'blue', panel, truthFrom, extra }: {
  frames: Frame[]; times: number[]; rows: ReactNode[]; title: string; tone?: 'slate' | 'blue' | 'teal' | 'amber' | 'violet' | 'green' | 'rose'; panel?: string; truthFrom?: number; extra?: (t: number) => ReactNode;
}) {
  const t = useSceneTime();
  let i = 0; times.forEach((tm, k) => { if (t >= tm && k < frames.length) i = k; });
  return (
    <group>
      <ArmsPanel f={frames[i]} truth={truthFrom !== undefined && t >= times[truthFrom]} title={panel} />
      {extra?.(t)}
      <StepCard position={[CX, 0.1, 0]} tone={tone} title={title} times={times} rows={rows} />
    </group>
  );
}
export const timesFor = (n: number, from = 0.5, gap = 0.85) => Array.from({ length: n }, (_, i) => from + i * gap);
export const hdur = (n: number, extra = 2.6) => Math.round((0.5 + n * 0.85 + extra) * 10) / 10;

/** Q lines of the three arms over a recorded run, the pulled arm as a coloured dot under the axes */
export function RunPic({ tr, T, tone = 'blue', title, rows, note }: { tr: Tr[]; T: number; tone?: 'slate' | 'blue' | 'teal' | 'amber' | 'violet' | 'green' | 'rose'; title: string; rows: ReactNode[]; note: string }) {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -0.7, w: 6.7, h: 2.2, xr: [0, T], yr: [0, 1] }, k = Math.max(2, Math.floor(tt(t, 0.4, 5.6) * T));
  const xt = [0, 10, 20, 30, 40].filter((v) => v <= T);
  return (
    <group>
      <Axes b={b} title="estimate Q of each arm, pull by pull" xl={note} yt={[0, 0.5, 1]} xt={xt} ts={0.11}>
        {[0, 1, 2].map((a) => <Seg key={`m${a}`} a={[bx(b, 0), by(b, MEANS[a])]} b={[bx(b, T), by(b, MEANS[a])]} color={ARM_COL[a]} width={1.2} dashed />)}
        {[0, 1, 2].map((a) => <Poly key={a} b={b} xy={tr.slice(0, k).map((s) => [s.t, s.Q[a]] as [number, number])} color={ARM_COL[a]} width={2.4} />)}
        {tr.slice(0, k).map((s) => <Dot key={s.t} p={[bx(b, s.t), b.y0 - 0.75]} r={0.045} color={ARM_COL[s.a]} />)}
      </Axes>
      <Label position={[-1.8, b.y0 - 1.0, 0.1]} size={0.11} color={COL.slate}>dashed = true mean (hidden from the policy); dots = which arm was pulled</Label>
      <StepCard position={[CX, 0.1, 0]} tone={tone} title={title} from={0.6} gap={0.9} rows={rows} />
    </group>
  );
}

/** averaged cumulative regret of the chosen policies (thin = p10 and p90 of the 200 runs, bold = mean), plus pull-share bars underneath */
export function RegretChart({ keys, bold, ymax, title, rows, tone = 'blue', band = false, shares = true, runs = false, t0 = 0.5 }: {
  keys: string[]; bold?: string; ymax: number; title: string; rows: ReactNode[]; tone?: 'slate' | 'blue' | 'teal' | 'amber' | 'violet' | 'green' | 'rose'; band?: boolean; shares?: boolean; runs?: boolean; t0?: number;
}) {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -0.05, w: 5.9, h: 1.8, xr: [0, 1000], yr: [0, ymax] }, p = tt(t, t0, t0 + 4.2), m = Math.max(2, Math.floor(p * CK.length));
  const line = (c: number[]) => c.slice(0, m).map((v, j) => [CK[j], v] as [number, number]);
  const step = ymax > 200 ? 100 : ymax > 60 ? 50 : 10;
  return (
    <group>
      <Axes b={b} title="average cumulative regret over 200 seeded runs" xl="pull number t" xt={[0, 250, 500, 750, 1000]} yt={Array.from({ length: Math.floor(ymax / step) + 1 }, (_, i) => i * step)} ts={0.1}>
        {runs && bold && (P as never as Record<string, { runs: number[][] }>)[bold].runs.map((c, i) => <Poly key={i} b={b} xy={line(c)} color={POL_COL[bold]} width={0.8} />)}
        {keys.map((k) => {
          const pk = (P as never as Record<string, { mean: number[]; p10: number[]; p90: number[] }>)[k], emph = !bold || bold === k;
          return (
            <group key={k}>
              {band && emph && <Poly b={b} xy={line(pk.p10)} color={POL_COL[k]} width={0.9} />}
              {band && emph && <Poly b={b} xy={line(pk.p90)} color={POL_COL[k]} width={0.9} />}
              <Poly b={b} xy={line(pk.mean)} color={POL_COL[k]} width={emph ? 3 : 2} />
              <Label position={[b.x0 + 0.25, b.y0 + b.h - 0.17 - keys.indexOf(k) * 0.2, 0.1]} size={0.1} color={POL_COL[k]} anchorX="left">{`— ${POL_NAME[k]}`}</Label>
            </group>
          );
        })}
      </Axes>
      {shares && <Label position={[-2.0, -0.85, 0.1]} size={0.11} color={COL.slate}>share of the 1000 pulls spent on each arm (average of 200 runs)</Label>}
      {shares && keys.slice(0, 3).map((k, i) => {
        const sh = (P as never as Record<string, { share: number[] }>)[k].share, y = -1.17 - i * 0.34; let x = -3.0;
        return (
          <group key={k}>
            <Label position={[-3.1, y, 0.1]} size={0.11} color={POL_COL[k]} anchorX="right">{POL_NAME[k]}</Label>
            {sh.map((v, a) => { const w = v * 4.4, x0 = x; x += w; return (
              <group key={a}>
                <R x={x0} y={y - 0.11} w={w * Math.min(1, p * 1.2)} h={0.22} color={ARM_COL[a]} opacity={0.75} z={0.05} />
                {w > 0.4 && p > 0.9 && <Label position={[x0 + w / 2, y, 0.1]} size={0.1} color="#ffffff">{`${Math.round(v * 100)}%`}</Label>}
              </group>
            ); })}
          </group>
        );
      })}
      <StepCard position={[CX, 0.1, 0]} tone={tone} title={title} from={0.6} gap={0.9} rows={rows} />
    </group>
  );
}
export { sp };
