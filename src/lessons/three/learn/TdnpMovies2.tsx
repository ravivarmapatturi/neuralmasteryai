/**
 * Deep-network training story movies, part 2: memory, number formats, fifty blocks deep, pre-norm against post-norm.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tdnpData.ts, rows: tdnpRows.ts.
 */
import * as D from './tdnpData';
import { t5g, t5h, t6g, t6h, t7g, t7h, t8g, t8h } from './tdnpRows';
import { Axes, BADF, BLUF, COL, Cap, CapL, Cell, Dot, GridS, Hbar, NEUF, OKF, ORGF, AMBF, Poly, Seg, Story, VIOF, lg, pt, q, useRow, type Bx, type SceneDef } from './TdnpKit';

const Lbl = ({ x, y, c, children, s = 0.1 }: { x: number; y: number; c: string; children: string; s?: number }) => <CapL x={x} y={y} color={c} size={s}>{children}</CapL>;

/* ================= 5. memory ================= */
const SEGC = [COL.blu, COL.org, COL.grn, COL.vio, COL.red], SEGT = [BLUF, ORGF, OKF, VIOF, BADF], SEGN = ['weights', 'grads', 'master', 'm', 'v'];
function MemPic() {
  const s = useRow(), u = 0.36;
  let x = -4.6;
  return (
    <group>
      <Lbl x={-4.7} y={1.5} c={COL.slate}>one weight, in bytes (bf16 = 2, fp32 = 4)</Lbl>
      {D.MEM.map((m, i) => {
        const w = m.b * u, x0 = x; x += w;
        return s(i + 1) ? (
          <group key={m.k}>
            <Cell x={x0 + w / 2} y={0.9} w={w - 0.03} h={0.5} fill={SEGT[i]} text={SEGN[i]} size={0.09} />
            <Cap x={x0 + w / 2} y={0.5} color={SEGC[i]} size={0.1}>{`${m.b} B`}</Cap>
            <Cap x={x0 + w / 2} y={0.22} color={COL.ink} size={0.1}>{`${q((D.NM * m.b) / 1e9, 2)} GB`}</Cap>
          </group>
        ) : null;
      })}
      {s(5) && <Seg a={[-4.6, 1.3]} b={[-4.6 + D.BPP * u, 1.3]} color={COL.ink} width={2} />}
      {s(5) && <Lbl x={-4.6} y={-0.3} c={COL.ink} s={0.12}>{`${D.BPP} B a weight, ${q((D.NM * D.BPP) / 1e9, 2)} GB in all`}</Lbl>}
      {s(6) && <Lbl x={-4.6} y={-0.7} c={COL.slate}>not in the bar: activations</Lbl>}
    </group>
  );
}
function MemGenPic() {
  const s = useRow(), k = 0.17;
  return (
    <group>
      {s(0) && <Hbar x0={-3.2} y={1.1} len={8 * k} h={0.28} color={COL.blu} text="0.80 GB" label="plain fp32 SGD, 8 B" lx={-3.3} />}
      {s(1) && <Hbar x0={-3.2} y={0.6} len={16 * k} h={0.28} color={COL.org} text="1.60 GB" label="AdamW, mixed, 16 B" lx={-3.3} />}
      {s(2) && <Lbl x={-4.7} y={0.0} c={COL.red}>{`7 billion weights: ${q((D.N7 * D.BPP) / 1e9, 0)} GB (assumed size)`}</Lbl>}
      {s(3) && <Lbl x={-4.7} y={-0.3} c={COL.red}>one 80 GB card is not enough</Lbl>}
      {s(4) && <Lbl x={-4.7} y={-0.7} c={COL.slate}>{`this lesson's net: ${D.NP * D.BPP} B`}</Lbl>}
    </group>
  );
}
export const memDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What one weight costs while training', name: '1 by hand', title: 'bytes per weight', tone: 'teal', note: 'the model size is assumed; 1 GB = 10⁹ bytes', rows: t5h, Pic: MemPic },
  { k: 'gen', cap: '2 · The general view: against SGD, and at 7 billion', name: '2 compared', title: 'what changes the total', tone: 'violet', note: 'bars are bytes a weight; the 7-billion size is assumed', rows: t5g, Pic: MemGenPic },
];

/* ================= 6. number formats ================= */
const ex = (x: number) => (x === Infinity ? 'inf' : x === 0 ? '0' : x >= 1 && x < 1e5 ? (x >= 1000 ? Math.round(x).toLocaleString('en-US') : String(+x.toFixed(4))) : D.sc4(x));
function FormatPic() {
  const s = useRow();
  const vals = [
    [D.SMALL16, D.SMALLB, Math.fround(D.SMALL)], [D.BIG16, D.BIGB, D.BIGV], [1, D.PA_B, Math.fround(1 + D.UPD)],
  ];
  const show = [[s(1), s(2), s(1)], [s(3), s(3), s(3)], [s(5), s(5), s(5)]];
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={1.25} cw={[1.0, 1.0, 1.0]} ch={0.34} rows={['1e−8', '70,000', '1 + 1e−4']} cols={['fp16', 'bf16', 'fp32']}
        cell={(i, j) => (show[i][j] ? { t: ex(vals[i][j]), fill: i === 0 && j === 0 ? BADF : i === 1 && j === 0 ? BADF : i === 2 && j === 1 ? BADF : NEUF } : null)} />
      {s(6) && <Lbl x={-4.7} y={0.1} c={COL.red}>bf16 alone, 100 updates of 1e−4</Lbl>}
      {s(6) && <Hbar x0={-3.0} y={-0.25} len={(D.LOWP - 0.9) * 20} h={0.22} color={COL.red} text={q(D.LOWP, 4)} label="bf16 only" lx={-3.1} />}
      {s(6) && <Hbar x0={-3.0} y={-0.6} len={(D.MASTER - 0.9) * 20} h={0.22} color={COL.grn} text={q(D.MASTER, 4)} label="fp32 master" lx={-3.1} />}
      {s(7) && <Lbl x={-4.7} y={-1.0} c={COL.vio}>{`master → bf16 for the forward pass: ${q(D.MASTER_B, 4)}`}</Lbl>}
    </group>
  );
}
function FormatGenPic() {
  const s = useRow();
  const cols = ['exp bits', 'mantissa', 'smallest', 'largest', 'spacing at 1'];
  const v = (i: number, j: number) => { const f = D.FMT[i]; return [String(f.e), String(f.m), D.sc(f.minN), f.k === 'fp16' ? '65,504' : D.sc(f.max), D.sc(f.sp)][j]; };
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={0.6} cw={[0.7, 0.8, 0.9, 0.9, 1.1]} ch={0.36} rows={['fp32', 'fp16', 'bf16']} cols={cols}
        cell={(i, j) => ([s(0), s(1), s(2)][i] ? { t: v(i, j), fill: (i === 1 && (j === 2 || j === 3)) ? BADF : (i === 2 && j === 4) ? AMBF : NEUF } : null)} size={0.095} />
      {s(3) && <Lbl x={-4.7} y={-0.1} c={COL.red}>red: fp16 runs out of range early</Lbl>}
      {s(3) && <Lbl x={-4.7} y={-0.4} c={COL.org}>amber: bf16 has the coarsest spacing</Lbl>}
    </group>
  );
}
export const fmtDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A tiny gradient and a tiny update', name: '1 by hand', title: 'rounding to fp16 and bf16', tone: 'amber', note: 'the values are assumed; every rounded number is computed bit by bit', rows: t6h, Pic: FormatPic },
  { k: 'gen', cap: '2 · The general view: range against detail', name: '2 the formats', title: 'three formats', tone: 'violet', note: 'exponent bits set the range, mantissa bits set the detail', rows: t6g, Pic: FormatGenPic },
];

/* ================= 7. fifty blocks deep ================= */
function ChainPic() {
  const s = useRow();
  const rows = ['1 block', '2 blocks', '4 blocks', '50 blocks'];
  const vals = [[D.CH[0].plain, D.CH[0].res], [D.CH[1].plain, D.CH[1].res], [D.CH[3].plain, D.CH[3].res], [D.CH50.plain, D.CH50.res]];
  const at = [s(3), s(4), s(5), s(6)];
  const fmt = (x: number) => (x < 0.001 ? D.sc(x) : x < 1 ? q(x, 4) : q(x, 2));
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={1.0} cw={[1.2, 1.2]} ch={0.36} rows={rows} cols={['plain, ×.375', 'residual, ×1.05']}
        cell={(i, j) => (at[i] ? { t: fmt(vals[i][j]), fill: j === 0 ? BADF : OKF } : null)} size={0.11} />
      {s(7) && <Lbl x={-4.7} y={-0.3} c={COL.grn}>residual: the 1 keeps the gradient alive</Lbl>}
    </group>
  );
}
const WCOL: Record<D.WK, string> = { sigmoid: COL.red, relu: COL.org, pre: COL.grn, post: COL.blu };
const LB: Bx = { x0: -4.7, y0: -1.6, w: 5.6, h: 3.1, xr: [1, 50], yr: [-36, 6] };
function DepthPic() {
  const s = useRow();
  const on = [s(1), s(2), s(3), s(4)];
  return (
    <group>
      {s(0) && <Axes b={LB} xt={[1, 10, 20, 30, 40, 50]} yt={[[-30, '1e−30'], [-20, '1e−20'], [-10, '1e−10'], [0, '1'], [5, '1e5']]} xl="block (1 = nearest the input)" title="gradient norm, power-of-ten scale" />}
      {D.WKEYS.map((k, i) => on[i] && <Poly key={k} b={LB} xy={D.DR[k].med.map((v, l) => [l + 1, lg(v)] as [number, number])} color={WCOL[k]} width={k === 'pre' || k === 'post' ? 3 : 2.2} />)}
      {D.WKEYS.map((k, i) => on[i] && <Lbl key={k} x={-2.2} y={-0.45 - i * 0.26} c={WCOL[k]} s={0.1}>{D.WNAME[k]}</Lbl>)}
    </group>
  );
}
export const chainDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One number a block, many blocks', name: '1 by hand', title: 'a gradient through blocks', tone: 'rose', note: 'the slopes are assumed; red multiplies the gradient down, green keeps it', rows: t7h, Pic: ChainPic },
  { k: 'gen', cap: '2 · The general view: fifty blocks, four wirings', name: '2 fifty blocks', title: 'gradient size by block', tone: 'violet', note: 'median of ten seeded nets, width 8; the vertical axis is a power of ten', rows: t7g, Pic: DepthPic },
];

/* ================= 8. pre-norm and post-norm ================= */
function BlockPic() {
  const s = useRow();
  const rows = ['x', 'f', 'x + f', 'post-norm'];
  const vals = [D.XB, D.FB, D.SB, D.POSTB];
  const on = [s(0), s(1), s(2), s(5)];
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={0.95} cw={0.75} ch={0.36} rows={rows} cols={['1', '2', '3', '4']}
        cell={(i, j) => (on[i] ? { t: q(vals[i][j]), fill: i === 3 ? BLUF : i === 2 ? OKF : i === 1 ? AMBF : NEUF } : null)} size={0.11} />
      {s(3) && <Lbl x={-4.7} y={-0.15} c={COL.grn}>pre-norm keeps the green row as the stream</Lbl>}
      {s(4) && <Lbl x={-4.7} y={-0.45} c={COL.blu}>post-norm replaces it by the blue row</Lbl>}
      {s(6) && <Lbl x={-4.7} y={-0.75} c={COL.blu}>{`the x wire is scaled by ${q(1 / D.SB_STD)} each block`}</Lbl>}
    </group>
  );
}
const SB: Bx = { x0: -4.7, y0: -1.1, w: 5.4, h: 2.4, xr: [-1.2, 1.5], yr: [0, 1] };
function StripPic() {
  const s = useRow();
  const strip = (k: 'pre' | 'post', y: number, c: string, on: boolean) => on && D.L1S(k).map((v, i) => { const p = pt(SB, Math.max(-1.15, lg(v, -1.15)), y); return <Dot key={k + i} p={[p[0], p[1]]} color={c} r={0.07} />; });
  const med = (k: 'pre' | 'post', y: number, c: string) => { const p = pt(SB, lg(D.dl(k, 0)), y); return <Seg key={k} a={[p[0], p[1] - 0.14]} b={[p[0], p[1] + 0.14]} color={c} width={3} z={0.12} />; };
  return (
    <group>
      {s(0) && <Axes b={SB} xt={[[-1, '.1'], [0, '1'], [1, '10']]} xl="block-1 gradient norm (log scale)" grid />}
      {strip('pre', 0.7, COL.grn, s(1))}
      {s(1) && med('pre', 0.7, COL.ink)}
      {strip('post', 0.3, COL.blu, s(2))}
      {s(2) && med('post', 0.3, COL.ink)}
      {s(1) && <Lbl x={-4.65} y={0.95} c={COL.grn}>pre-norm, ten nets</Lbl>}
      {s(2) && <Lbl x={-4.65} y={-0.05} c={COL.blu}>post-norm, ten nets</Lbl>}
      {s(3) && <Lbl x={-4.7} y={1.45} c={COL.ink}>black tick = median</Lbl>}
    </group>
  );
}
export const normDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One block, normalised before or after', name: '1 by hand', title: 'the sum, two ways', tone: 'amber', note: 'the branch output f is assumed; the other numbers are computed', rows: t8h, Pic: BlockPic },
  { k: 'gen', cap: '2 · The general view: ten seeded nets', name: '2 ten nets', title: 'block-1 gradient, ten nets', tone: 'violet', note: 'each dot is one net at initialisation; a wider spread is less predictable', rows: t8g, Pic: StripPic },
];
export const MemMovie = () => <Story defs={memDefs} />;
export const FormatMovie = () => <Story defs={fmtDefs} />;
export const ChainMovie = () => <Story defs={chainDefs} />;
export const NormMovie = () => <Story defs={normDefs} />;
void NEUF; void BADF; void OKF; void ORGF; void VIOF; void Cell;
