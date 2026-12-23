/** Shared drawing pieces for the advanced-RL story movies: grouped vertical bars, line charts with a reveal, a three-scene movie wrapper. */
import type { ReactNode } from 'react';
import { Axes, COL, CX, Label, Mv, Poly, R, Seg, StepCard, bx, by, tt, useSceneTime, type Bx } from './RlfKit';
import { f } from './arlStoryData';

export * from './RlfKit';
export { f };

export const TONES = ['slate', 'blue', 'teal', 'amber', 'violet', 'green', 'rose'] as const;
export type Tone = (typeof TONES)[number];
export const timesFor = (n: number, from = 0.5, gap = 0.85) => Array.from({ length: n }, (_, i) => from + i * gap);
export const hdur = (n: number, extra = 2.6) => Math.round((0.5 + n * 0.85 + extra) * 10) / 10;
/** how many of the times have passed */
export const nPass = (t: number, times: number[]) => times.filter((x) => t >= x).length;

type K3 = 'hand' | 'pic' | 'gen';
const KEYS: readonly K3[] = ['hand', 'pic', 'gen'];
/** the usual three scenes: worked by hand, the picture, the general view. They play in order by themselves. */
export function Tri({ dur, caps, scenes }: { dur: [number, number, number]; caps: [string, string, string]; scenes: [ReactNode, ReactNode, ReactNode] }) {
  return (
    <Mv<K3> keys={KEYS} dur={{ hand: dur[0], pic: dur[1], gen: dur[2] }} cap={{ hand: caps[0], pic: caps[1], gen: caps[2] }} names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }}
      render={(k) => scenes[KEYS.indexOf(k)]} />
  );
}

/** the step card on the right; rows appear one after another */
export const Card = ({ title, rows, tone = 'blue', from = 0.5, gap = 0.85 }: { title: string; rows: ReactNode[]; tone?: Tone; from?: number; gap?: number }) => (
  <StepCard position={[CX, 0.1, 0]} tone={tone} title={title} times={timesFor(rows.length, from, gap)} rows={rows} />
);

/** grouped vertical bars: one group per label, one bar per series; negative values hang below the zero line */
export function VBars({ b, groups, cols, fmt = (v) => f(v), p = 1, title, yt, vs = 0.12, names, ls = 0.12, legendRight = false }: {
  b: Bx; groups: { label: string; vals: number[]; sub?: string }[]; cols: string[]; fmt?: (v: number) => string; p?: number; title?: string; yt?: number[]; vs?: number; names?: string[]; ls?: number; legendRight?: boolean;
}) {
  const n = groups.length, slot = b.w / n, k = cols.length, bw = (slot * 0.78) / k, base = by(b, Math.max(b.yr[0], 0));
  return (
    <Axes b={b} title={title} yt={yt ?? []} ts={0.1}>
      {groups.map((g, i) => (
        <group key={i}>
          {g.vals.map((v, j) => {
            if (Number.isNaN(v)) return null;
            const x0 = b.x0 + i * slot + slot * 0.11 + j * bw, h = (by(b, v) - base) * p, up = v >= 0;
            return (
              <group key={j}>
                <R x={x0} y={up ? base : base + h} w={bw * 0.92} h={Math.max(0.004, Math.abs(h))} color={cols[j]} opacity={0.8} z={0.05} />
                {p > 0.6 && <Label position={[x0 + bw * 0.46, up ? base + h + 0.13 : base + h - 0.13, 0.1]} size={vs} color={COL.ink}>{fmt(v)}</Label>}
              </group>
            );
          })}
          <Label position={[b.x0 + i * slot + slot / 2, b.y0 - 0.17, 0.1]} size={ls} color={COL.ink}>{g.label}</Label>
          {g.sub && <Label position={[b.x0 + i * slot + slot / 2, b.y0 - 0.4, 0.1]} size={0.09} color={COL.slate}>{g.sub}</Label>}
        </group>
      ))}
      {names && names.map((nm, j) => <Label key={nm} position={[legendRight ? b.x0 + b.w - 0.1 : b.x0 + 0.15, b.y0 + b.h - 0.17 - j * 0.19, 0.1]} size={0.11} color={cols[j]} anchorX={legendRight ? 'right' : 'left'}>{`■ ${nm}`}</Label>)}
    </Axes>
  );
}

export type Ln = { xy: [number, number][]; color: string; name: string; width?: number };
/** line chart whose lines draw themselves over the first `dur` seconds */
export function LineChart({ b, title, xl, xt, yt, lines, t0 = 0.5, dur = 4.2, legend = 'tl', h0 }: { b: Bx; title?: string; xl?: string; xt: number[]; yt: number[]; lines: Ln[]; t0?: number; dur?: number; legend?: 'tl' | 'br'; h0?: number }) {
  const t = useSceneTime(), p = tt(t, t0, t0 + dur);
  return (
    <Axes b={b} title={title} xl={xl} xt={xt} yt={yt} ts={0.1}>
      {h0 !== undefined && <Seg a={[bx(b, b.xr[0]), by(b, h0)]} b={[bx(b, b.xr[1]), by(b, h0)]} color={COL.slate} width={1.2} dashed />}
      {lines.map((l) => <Poly key={l.name} b={b} xy={l.xy.slice(0, Math.max(2, Math.floor(p * l.xy.length)))} color={l.color} width={l.width ?? 2.6} />)}
      {lines.map((l, i) => <Label key={`n${l.name}`} position={legend === 'tl' ? [b.x0 + 0.2, b.y0 + b.h - 0.17 - i * 0.2, 0.1] : [b.x0 + b.w - 0.2, b.y0 + 0.2 + (lines.length - 1 - i) * 0.2, 0.1]} size={0.11} color={l.color} anchorX={legend === 'tl' ? 'left' : 'right'}>{`— ${l.name}`}</Label>)}
    </Axes>
  );
}
export const sub = (s: string, c = COL.slate): ReactNode => <span style={{ color: c }}>{s}</span>;
