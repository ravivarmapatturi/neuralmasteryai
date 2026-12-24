/**
 * Deep-network training story movies, part 1: clipping, AdamW, decay, zero_grad.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tdnpData.ts, rows: tdnpRows.ts.
 */
import * as D from './tdnpData';
import { t1g, t1h, t2g, t2h, t3g, t3h, t4g, t4h } from './tdnpRows';
import { Axes, BADF, BLUF, COL, Cap, CapL, Dot, GridS, NEUF, OKF, ORGF, AMBF, Poly, Seg, Story, VIOF, pt, q, useRow, type Bx, type SceneDef } from './TdnpKit';

const Lbl = ({ x, y, c, children, s = 0.1 }: { x: number; y: number; c: string; children: string; s?: number }) => <CapL x={x} y={y} color={c} size={s}>{children}</CapL>;

/* ================= 1. clipping ================= */
const CB: Bx = { x0: -4.7, y0: -1.7, w: 3.4, h: 3.4, xr: [-1, 2.4], yr: [-2, 1.4] };
const circle = Array.from({ length: 65 }, (_, i) => [Math.cos((i / 64) * 2 * Math.PI), Math.sin((i / 64) * 2 * Math.PI)] as [number, number]);
function ClipPic() {
  const s = useRow(), o = pt(CB, 0, 0), g = pt(CB, D.G0[0], D.G0[1]), c = pt(CB, D.GC0[0], D.GC0[1]);
  return (
    <group>
      <Axes b={CB} xt={[0, 1, 2]} yt={[-2, -1, 0, 1]} xl="weight 1" yl="weight 2" />
      {s(1) && <Seg a={[o[0], o[1]]} b={[g[0], g[1]]} color={COL.red} width={3} z={0.1} />}
      {s(1) && <Dot p={[g[0], g[1]]} color={COL.red} />}
      {s(1) && <Lbl x={g[0] + 0.1} y={g[1] + 0.15} c={COL.red}>{`g = ${D.G0[0]}, ${D.G0[1]}`}</Lbl>}
      {s(4) && <Poly b={CB} xy={circle} color={COL.slate} width={1.5} />}
      {s(4) && <Lbl x={-1.1} y={1.2} c={COL.slate}>circle: norm 1.0</Lbl>}
      {s(3) && <Lbl x={-1.1} y={0.85} c={COL.red}>{`|g| = ${q(D.GN0)}`}</Lbl>}
      {s(5) && <Seg a={[o[0], o[1]]} b={[c[0], c[1]]} color={COL.grn} width={3} z={0.12} />}
      {s(5) && <Dot p={[c[0], c[1]]} color={COL.grn} z={0.13} />}
      {s(5) && <Lbl x={-1.1} y={0.5} c={COL.grn}>{`g' = ${q(D.GC0[0])}, ${q(D.GC0[1])}`}</Lbl>}
      {s(6) && <Lbl x={-1.1} y={0.15} c={COL.ink}>same direction, shorter</Lbl>}
    </group>
  );
}
const GB: Bx = { x0: -4.7, y0: -1.5, w: 6, h: 3.0, xr: [0, 240], yr: [0, 2.2] };
function ClipGenPic() {
  const s = useRow(), gn = D.R.base.gnorm;
  return (
    <group>
      {s(0) && <Axes b={GB} xt={[0, 60, 120, 180, 240]} yt={[0, 1, 2]} xl="training step" yl="gradient norm" />}
      {s(1) && <Poly b={GB} xy={gn.map((v, i) => [i, v])} color={COL.blu} width={1.6} />}
      {s(2) && <Seg a={pt(GB, 0, 1)} b={pt(GB, 240, 1)} color={COL.red} dashed width={2} z={0.1} />}
      {s(2) && <Lbl x={-4.6} y={pt(GB, 0, 1)[1] + 0.13} c={COL.red}>clip at 1.0</Lbl>}
      {s(4) && <Dot p={[pt(GB, D.SPS, D.SP.gnorm[D.SPI])[0], pt(GB, D.SPS, D.SP.gnorm[D.SPI])[1]]} color={COL.red} r={0.09} />}
      {s(4) && <Lbl x={pt(GB, D.SPS, 2)[0] + 0.15} y={pt(GB, D.SPS, 2)[1] - 0.02} c={COL.red}>corrupted batch</Lbl>}
    </group>
  );
}
export const clipDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One gradient, one clip', name: '1 by hand', title: 'clipping the global norm', tone: 'rose', note: 'the weights and target are assumed; red is the raw gradient, green the clipped one', rows: t1h, Pic: ClipPic },
  { k: 'gen', cap: '2 · The general view: a clip that fires only on spikes', name: '2 over a run', title: 'norm against the clip line', tone: 'violet', note: 'blue: clean batches of the seed-1 run; the red dot is a corrupted-batch run', rows: t1g, Pic: ClipGenPic },
];

/* ================= 2. AdamW ================= */
function AdamPic() {
  const s = useRow(), A = D.AC[0];
  const rows = ["g'", 'm', 'v', 'm̂', '√v̂', 'ratio', 'decay', 'new w'];
  const vals: [string, string][] = [
    [q(D.GC0[0]), q(D.GC0[1])], [q(D.M1[0], 4), q(D.M1[1], 4)], [q(D.V1[0], 6), q(D.V1[1], 6)], [q(A.mh[0]), q(A.mh[1])],
    [q(Math.sqrt(A.vh[0])), q(Math.sqrt(A.vh[1]))], [q(A.upd[0]), q(A.upd[1])], [q(D.W0[0] * D.WD2), q(D.W0[1] * D.WD2)], [q(A.w[0], 4), q(A.w[1], 4)],
  ];
  const at = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={0.9} cw={1.0} ch={0.3} rows={rows} cols={['weight 1', 'weight 2']} cell={(i, j) => (s(at[i]) ? { t: vals[i][j], fill: i === 5 ? ORGF : i === 7 ? OKF : NEUF } : null)} />
      {s(8) && <Lbl x={-4.7} y={-1.3} c={COL.ink}>{`without the clip the ratio is the same: ${q(D.AN[0].upd[0])}, ${q(D.AN[0].upd[1])}`}</Lbl>}
    </group>
  );
}
function AdamGenPic() {
  const s = useRow();
  const rows = ['step 1', 'step 2', 'step 3', 'step 4', 'step 5'];
  const v = (i: number, j: number) => {
    const c = D.AC[i], n = D.AN[i];
    return [q(c.gn, 2), q(c.w[0]), q(c.w[1]), q(n.w[0]), q(n.w[1])][j];
  };
  return (
    <group>
      <GridS x={-4.7} top={1.5} lw={0.75} cw={[0.62, 0.78, 0.78, 0.78, 0.78]} ch={0.3} rows={rows} cols={['|g|', 'w1 clip', 'w2 clip', 'w1 free', 'w2 free']}
        cell={(i, j) => (s(1) ? { t: v(i, j), fill: j === 0 ? BADF : j < 3 ? BLUF : NEUF } : null)} />
      {s(3) && <Lbl x={-4.7} y={-0.2} c={COL.ink}>{`largest gap between the two runs: ${q(Math.max(...D.AC[4].w.map((x, i) => Math.abs(x - D.AN[4].w[i]))))}`}</Lbl>}
      {s(4) && <Lbl x={-4.7} y={-0.5} c={COL.org}>Adam divides by the size of recent gradients</Lbl>}
      {s(5) && <Lbl x={-4.7} y={-0.8} c={COL.vio}>one spike stays inside m and v afterwards</Lbl>}
    </group>
  );
}
export const adamDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · AdamW, step 1 by hand', name: '1 by hand', title: 'one AdamW step, clipped', tone: 'amber', note: 'every constant is assumed; the orange cell is what step 1 depends on', rows: t2h, Pic: AdamPic },
  { k: 'gen', cap: '2 · The general view: clip against no clip', name: '2 five steps', title: 'five steps, two runs', tone: 'violet', note: 'blue cells use the clip, grey cells do not; both start from the same weights', rows: t2g, Pic: AdamGenPic },
];

/* ================= 3. decay ================= */
function DecayPic() {
  const s = useRow(), a = D.DEC[0], b = D.DEC[1];
  const c = (i: number, j: number) => {
    if (i === 0 && j === 0) return s(2) ? { t: q(a.l2[1]), fill: BADF } : null;
    if (i === 0 && j === 1) return s(3) ? { t: q(a.dc[1]), fill: OKF } : null;
    if (i === 1 && j === 0) return s(4) ? { t: q(b.l2[1]), fill: BADF } : null;
    return s(5) ? { t: q(b.dc[1], 5), fill: OKF } : null;
  };
  return (
    <group>
      <Cap x={-3.5} y={1.65} color={COL.slate} size={0.1}>w = 2 before the step</Cap>
      <GridS x={-4.7} top={1.15} lw={1.1} cw={1.4} ch={0.4} rows={['decay .1', 'decay .001']} cols={['folded in', 'decoupled']} cell={c} size={0.11} />
      {s(6) && <Lbl x={-4.7} y={-0.2} c={COL.red}>folded in: both rows moved by the same .01</Lbl>}
      {s(6) && <Lbl x={-4.7} y={-0.5} c={COL.grn}>decoupled: .002 against .00002</Lbl>}
    </group>
  );
}
const DB: Bx = { x0: -4.7, y0: -1.5, w: 5.6, h: 3.0, xr: [0, 100], yr: [0.8, 2.1] };
function DecayGenPic() {
  const s = useRow(), a = D.DEC[0], b = D.DEC[1];
  const xy = (p: number[]) => p.map((v, i) => [i, v] as [number, number]);
  return (
    <group>
      {s(0) && <Axes b={DB} xt={[0, 25, 50, 75, 100]} yt={[1, 1.5, 2]} xl="step" yl="weight" />}
      {s(1) && <Poly b={DB} xy={xy(a.l2)} color={COL.red} width={3} />}
      {s(1) && <Poly b={DB} xy={xy(b.l2)} color={COL.org} width={1.6} z={0.09} />}
      {s(2) && <Poly b={DB} xy={xy(a.dc)} color={COL.grn} width={2.4} />}
      {s(2) && <Poly b={DB} xy={xy(b.dc)} color={COL.blu} width={2.4} />}
      {s(1) && <Lbl x={-4.55} y={-1.12} c={COL.red}>folded in, decay .1 and .001: one line</Lbl>}
      {s(2) && <Lbl x={-4.55} y={-1.32} c={COL.grn}>decoupled .1</Lbl>}
      {s(2) && <Lbl x={-3.0} y={-1.32} c={COL.blu}>decoupled .001</Lbl>}
    </group>
  );
}
export const decayDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Weight decay folded in, or decoupled', name: '1 by hand', title: 'one weight, one step', tone: 'rose', note: 'one weight with no data gradient (assumed); red cells fold decay into the gradient', rows: t3h, Pic: DecayPic },
  { k: 'gen', cap: '2 · The general view: 100 steps', name: '2 100 steps', title: 'what the decay setting does', tone: 'violet', note: 'two decay settings; the folded-in runs lie on top of each other', rows: t3g, Pic: DecayGenPic },
];

/* ================= 4. zero_grad ================= */
function ZeroPic() {
  const s = useRow(), R = D.ZR, A = D.ZA;
  const cols = ['x', 'y', 'own g', 'buffer', 'w, zeroed', 'w, forgot'];
  const val = (i: number, j: number) => [D.ZB[i][0].toFixed(1), D.ZB[i][1].toFixed(1), q(R[i].g, 2), q(A[i].used, 2), q(R[i].w, 2), q(A[i].w, 2)][j];
  const on = (i: number) => [s(1), s(3), s(5)][i];
  return (
    <group>
      <GridS x={-4.7} top={1.4} lw={0.85} cw={[0.5, 0.5, 0.75, 0.8, 0.85, 0.85]} ch={0.34} rows={['batch 1', 'batch 2', 'batch 3']} cols={cols}
        cell={(i, j) => (on(i) ? { t: val(i, j), fill: j === 3 || j === 5 ? BADF : j === 4 ? OKF : NEUF } : null)} />
      {s(6) && <Lbl x={-4.7} y={-0.1} c={COL.slate}>target w = 3</Lbl>}
    </group>
  );
}
const ZB_: Bx = { x0: -4.7, y0: -1.5, w: 5.6, h: 3.0, xr: [1, 8], yr: [0, 6.5] };
function ZeroGenPic() {
  const s = useRow();
  return (
    <group>
      {s(0) && <Axes b={ZB_} xt={[1, 2, 3, 4, 5, 6, 7, 8]} yt={[0, 3, 6]} xl="step" yl="weight" />}
      {s(0) && <Seg a={pt(ZB_, 1, 3)} b={pt(ZB_, 8, 3)} color={COL.slate} dashed width={1.5} z={0.1} />}
      {s(1) && <Poly b={ZB_} xy={D.ZR.map((r, i) => [i + 1, r.w])} color={COL.grn} width={3} />}
      {s(2) && <Poly b={ZB_} xy={D.ZA.map((r, i) => [i + 1, r.w])} color={COL.red} width={3} />}
      {s(1) && <Lbl x={-3.3} y={1.0} c={COL.grn}>zeroed each step</Lbl>}
      {s(2) && <Lbl x={-3.3} y={0.75} c={COL.red}>forgotten</Lbl>}
      {s(0) && <Lbl x={-1.2} y={pt(ZB_, 1, 3)[1] + 0.1} c={COL.slate}>3</Lbl>}
    </group>
  );
}
export const zeroDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three batches, with and without zero_grad', name: '1 by hand', title: 'a gradient that is never cleared', tone: 'amber', note: 'one weight, three batches (assumed); red cells are the leftover sum', rows: t4h, Pic: ZeroPic },
  { k: 'gen', cap: '2 · The general view: eight steps', name: '2 eight steps', title: 'the weight over eight steps', tone: 'violet', note: 'green climbs to the target; red overshoots it and swings', rows: t4g, Pic: ZeroGenPic },
];
export const ClipMovie = () => <Story defs={clipDefs} />;
export const AdamMovie = () => <Story defs={adamDefs} />;
export const DecayMovie = () => <Story defs={decayDefs} />;
export const ZeroMovie = () => <Story defs={zeroDefs} />;
void AMBF; void VIOF; void Cap;
