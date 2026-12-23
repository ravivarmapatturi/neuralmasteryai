/**
 * Neural-network story movies, part 2: backprop edge by edge, the training loop, width and depth, sums of bumps, overfitting,
 * mini-batches, the symmetric start. Numbers come from nnStoryData.ts.
 */
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Area, Axes, Card, Bound, COL, Curve, Dot, DotsI, Heat, NetDiag, Poly, Pills, Scatter, Seg, SQ, TK, bx, by, f2, f3, pcol, type Bx } from './NnKit';
import {
  BATCHES, BATCH_EPOCHS, BLOBS, BL, BP, BP_LR, KNOBS, LOSSES, LRS, NET2_INIT, OVER, OVER_FLIP, OVER_TEST, OVER_X, OVER_Y, SYM, TRAIN_EPOCHS, UNIV, U_HI, U_LO, X, Y, fwd, target,
} from './nnStoryData';

const CAM: [number, number, number] = [0, 0, 7.9];
const A = SQ(-4.8), B = SQ(-1.55);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const sv = (v: number, d = 2) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`;
const PNAME = (i: number) => `${BLOBS[BL[i]].name} (class ${Y[i]})`;

/* ================= 7. backprop, node by node ================= */
function BpScene({ q }: { q: number }) {
  const t = useSceneTime(), r = BP[q], g = r.g, L = NET2_INIT.L, f = g.f, nx = fwd(r.next, r.x);
  const ph = t < 1.1 ? 0 : t < 2.5 ? 1 : t < 3.9 ? 2 : t < 5.3 ? 3 : t < 6.7 ? 4 : 5;
  const dOut = g.dz[2][0], dH = g.dz[1], h = f.a[1];
  const gr = (v: number) => (v >= 0 ? COL.red : COL.teal);
  const edgeMode = (l: number) => (ph >= 5 ? 'new' : (l === 1 && ph >= 2) || (l === 0 && ph >= 4) ? 'grad' : 'w');
  const hi = (l: number) => (l === 1 ? ph === 2 : ph === 4);
  return (
    <group>
      <NetDiag net={NET2_INIT}
        eop={(l) => (ph >= 5 ? 1 : hi(l) ? 1 : 0.5)}
        ecol={(l, j, i) => (edgeMode(l) === 'grad' ? gr(g.gW[l][j][i]) : null)}
        ev={(l, j, i) => { const m = edgeMode(l); return m === 'w' ? { text: sv(L[l].W[j][i]) } : m === 'grad' ? { text: sv(g.gW[l][j][i], 3) } : { text: sv(r.next.L[l].W[j][i]) }; }}
        nl={(l, j) => {
          if (l === 0) return { text: sv(r.x[j]) };
          if (l === 1) return ph >= 5 ? { text: sv(nx.a[1][j]) } : ph >= 3 ? { text: sv(dH[j], 3), color: COL.red } : { text: sv(h[j]) };
          return ph >= 5 ? { text: f2(r.afterP) } : ph >= 1 ? { text: sv(dOut, 3), color: COL.red } : { text: f2(f.p) };
        }}
        fill={(l, j) => (l === 0 ? '#e2e8f0' : l === 1 ? (ph >= 3 && ph < 5 ? '#fee2e2' : pcol(((ph >= 5 ? nx.a[1][j] : h[j]) + 1) / 2)) : (ph >= 1 && ph < 5 ? '#fee2e2' : pcol(ph >= 5 ? r.afterP : f.p)))} />
      <Card at="top" tone="rose" title={['forward pass is done', 'start at the output', 'edges into the output', 'hidden error signals', 'hidden-layer edges', 'step downhill'][ph]}
        rows={[
          [`p = ${f3(f.p)}, true class ${r.y}`, `loss = ${f3(r.before)}`],
          [`δ = p − y = ${f3(f.p)} − ${r.y}`, `  = ${sv(dOut, 3)}`],
          [`dL/dv_j = δ · h_j`, `${sv(dOut, 3)}·${sv(h[0])} = ${sv(g.gW[1][0][0], 3)}`, `${sv(dOut, 3)}·${sv(h[1])} = ${sv(g.gW[1][0][1], 3)}`],
          [`δ_j = v_j · δ · (1 − h_j²)`, `δ1 = ${sv(L[1].W[0][0])}·${sv(dOut, 3)}·${f2(1 - h[0] ** 2)} = ${sv(dH[0], 3)}`, `δ2 = ${sv(L[1].W[0][1])}·${sv(dOut, 3)}·${f2(1 - h[1] ** 2)} = ${sv(dH[1], 3)}`],
          [`dL/dw_ji = δ_j · x_i`, `δ1·x1 = ${sv(g.gW[0][0][0], 3)}`, `δ2·x2 = ${sv(g.gW[0][1][1], 3)}   (all 4 on the edges)`],
          [`w ← w − ${BP_LR} · gradient`, `loss ${f3(r.before)} → ${f3(r.after)}`, `p ${f3(r.beforeP)} → ${f3(r.afterP)}`],
        ][ph]} />
      <Card at="bottom" tone="slate" title="slow-method check"
        rows={['nudge each weight by 0.00001', 'and re-run the forward pass:', `largest gap: ${r.worst.toExponential(0)}`, 'red edge: weight too big', 'teal edge: weight too small']} />
    </group>
  );
}
export function BackpropMovie() {
  const [q, setQ] = useState(0);
  return (
    <Movie3D key={q} duration={8.2} once camera={CAM} caption={() => `Backprop for one point: ${PNAME(BP[q].i)}`}
      controls={<Pills label="Point" opts={[0, 1] as number[]} value={q} set={setQ} name={(v) => PNAME(BP[v].i)} />}>
      <BpScene q={q} />
    </Movie3D>
  );
}

/* ================= 8. the training loop ================= */
const TB: Bx = { ...B, xr: [0, TRAIN_EPOCHS], yr: [0, 1] };
function TrainScene({ k }: { k: number }) {
  const t = useSceneTime(), run = LRS[k], u = ease(seg(t, 0.3, 5.4)), si = Math.min(run.snaps.length - 1, Math.floor(u * (run.snaps.length - 1) + 1e-9)), sn = run.snaps[si];
  const hist = run.hist.filter((h) => h.e <= sn.e);
  return (
    <group>
      <Axes b={A} title={`decision regions, epoch ${sn.e}`} xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={sn.heat} opacity={0.55} />
        <Scatter b={A} pts={X} />
      </Axes>
      <Axes b={TB} title="loss (red) and accuracy (green)" xl="epoch" xt={[0, 100, 200, 300, 400]} yt={[0, 0.5, 1]}>
        <Poly b={TB} xy={hist.map((h) => [h.e, Math.min(1, h.loss)] as [number, number])} color={COL.red} width={3} />
        <Poly b={TB} xy={hist.map((h) => [h.e, h.acc] as [number, number])} color={COL.grn} width={3} />
        <Dot p={[bx(TB, sn.e), by(TB, Math.min(1, sn.loss))]} r={0.08} color={COL.red} />
        <Dot p={[bx(TB, sn.e), by(TB, sn.acc)]} r={0.08} color={COL.grn} />
      </Axes>
      <Card at="top" tone="rose" title={`learning rate ${run.lr}`} rows={[`epoch ${sn.e} of ${TRAIN_EPOCHS}`, `loss ${f3(sn.loss)}`, `accuracy ${pct(sn.acc)}`]} />
      <Card at="bottom" tone="slate" title="every epoch" rows={['1. forward pass on all points', '2. loss', '3. backprop: slope of every weight', '4. w ← w − rate · slope']} />
    </group>
  );
}
export function TrainMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={6.2} once camera={CAM} caption={() => 'Each epoch: forward, loss, backprop, step'}
      controls={<Pills label="Learning rate" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(v) => `rate ${LRS[v].lr}${v === 0 ? ' (small)' : v === 2 ? ' (large)' : ''}`} />}>
      <TrainScene k={k} />
    </Movie3D>
  );
}

/* ================= 9. width and depth ================= */
function KnobScene({ k }: { k: string }) {
  const t = useSceneTime(), m = ease(seg(t, 0.4, 2.8)), kn = KNOBS.find((q) => q.key === k)!;
  const vals = kn.heat0.map((v, i) => lerp(v, kn.heat[i], m)), sz = kn.sizes, nl = sz.length;
  const lx = (l: number) => B.x0 + 0.35 + (l * (B.w - 0.7)) / (nl - 1), ly = (l: number, j: number) => B.y0 + B.h / 2 + (j - (sz[l] - 1) / 2) * Math.min(0.42, 2.4 / sz[l]);
  const edges: [number, number, number, number][] = [];
  for (let l = 0; l < nl - 1; l++) for (let a = 0; a < sz[l]; a++) for (let b = 0; b < sz[l + 1]; b++) edges.push([lx(l), ly(l, a), lx(l + 1), ly(l + 1, b)]);
  return (
    <group>
      <Axes b={A} title="decision regions" xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={vals} opacity={0.55} />
        <Scatter b={A} pts={X} />
      </Axes>
      <Axes b={B} title={`the network: ${sz.join(' - ')}`} xt={[]} yt={[]} grid={false}>
        {edges.map((e, i) => <Seg key={i} a={[e[0], e[1]]} b={[e[2], e[3]]} color="#94a3b8" width={1} z={0.03} />)}
        {sz.map((n, l) => Array.from({ length: n }, (_, j) => <Dot key={`${l}-${j}`} p={[lx(l), ly(l, j)]} r={0.1} color={l === 0 ? '#64748b' : l === nl - 1 ? COL.org : COL.vio} z={0.08} />))}
      </Axes>
      <Card at="top" tone="violet" title={kn.name} rows={[`${kn.params} numbers to learn`, `accuracy ${pct(kn.acc)}`, `loss ${f3(kn.loss)}`]} />
      <Card at="bottom" tone="slate" title="what changes" rows={['1 unit: one bend only, cannot solve it', 'more units: finer, smoother shapes', 'more layers: bends of bends']} />
    </group>
  );
}
export function KnobMovie() {
  const [k, setK] = useState('h4');
  return (
    <Movie3D key={k} duration={3.4} once camera={CAM} caption={() => 'Width and depth change the shapes the network can draw'}
      controls={<Pills label="Size" opts={KNOBS.map((q) => q.key)} value={k} set={setK} name={(v) => KNOBS.find((q) => q.key === v)!.name} />}>
      <KnobScene k={k} />
    </Movie3D>
  );
}

/* ================= 10. universal approximation: sums of bumps ================= */
const UB: Bx = { x0: -4.7, y0: -1.7, w: 5.8, h: 3.3, xr: [U_LO, U_HI], yr: [0, 1.05] };
const BCOL = ['#93c5fd', '#fdba74', '#86efac', '#c4b5fd'];
function UnivScene({ n }: { n: number }) {
  const t = useSceneTime(), u = UNIV.find((q) => q.n === n)!, gap = Math.min(0.22, 2.6 / n), shown = Math.min(n, Math.floor((t - 0.4) / gap) + 1), all = shown >= n, s = ease(seg(t, 0.4 + n * gap, 0.4 + n * gap + 1.0));
  const b0 = u.bumps[0];
  return (
    <group>
      <Axes b={UB} title="a curve built only from bumps" xl="x" yl="y" xt={[-2, -1, 0, 1, 2]} yt={[0, 0.5, 1]}>
        {u.bumps.slice(0, Math.max(0, shown)).map((q, k) => <Area key={k} b={UB} f={(x) => u.bump(q, x)} from={Math.max(U_LO, q.a)} to={Math.min(U_HI, q.b)} color={BCOL[k % 4]} opacity={0.55} n={36} z={0.04} />)}
        <Curve b={UB} f={target} color={COL.slate} width={2.2} />
        {shown >= 1 && <Curve b={UB} f={(x) => b0.h * (1 / (1 + Math.exp(-u.steep * (x - b0.a))))} from={Math.max(U_LO, b0.a - 0.35)} to={Math.min(U_HI, b0.a + 0.35)} color={COL.grn} width={1.4} z={0.08} />}
        {shown >= 1 && <Curve b={UB} f={(x) => b0.h * (1 / (1 + Math.exp(-u.steep * (x - b0.b))))} from={Math.max(U_LO, b0.b - 0.35)} to={Math.min(U_HI, b0.b + 0.35)} color={COL.red} width={1.4} z={0.08} />}
        {all && s > 0.02 && <Curve b={UB} f={u.sum} color={COL.org} width={3.4} z={0.1} />}
      </Axes>
      <Card at="top" tone="rose" title={`${n} bumps = ${u.hidden} hidden units`} rows={[`bump height = the curve's height there`, `largest gap to the curve: ${f2(u.err)}`, `(the curve spans 0.06 to 0.94)`]} />
      <Card at="bottom" tone="slate" title="one bump = two sigmoids" rows={[<span key="a" style={{ color: COL.grn }}>green: a sigmoid step up at a</span>, <span key="b" style={{ color: COL.red }}>red: a step at b, subtracted</span>, 'bump = h · (step_a − step_b)', 'more bumps, thinner, closer fit']} />
    </group>
  );
}
export function UnivMovie() {
  const [n, setN] = useState(8);
  return (
    <Movie3D key={n} duration={5.6} once camera={CAM} caption={() => 'Add up enough bumps and any curve fits'}
      controls={<Pills label="Bumps" opts={UNIV.map((q) => q.n)} value={n} set={setN} name={(v) => `${v} bumps`} />}>
      <UnivScene n={n} />
    </Movie3D>
  );
}

/* ================= 11. overfitting ================= */
const OB: Bx = { ...B, xr: [0, 3000], yr: [0, 1.2] };
function OverScene({ k }: { k: number }) {
  const t = useSceneTime(), run = OVER[k], f = ease(seg(t, 0.2, 1.4)), u = ease(seg(t, 0.8, 5.0)) * 3000, hist = run.hist.filter((h) => h.e <= u);
  const last = hist[hist.length - 1];
  return (
    <group>
      <Axes b={A} title={`${run.h} hidden units, 24 noisy points`} xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={run.heat} opacity={0.5 * f} />
        <Scatter b={A} pts={OVER_TEST.x} ys={OVER_TEST.y} r={0.022} z={0.07} />
        {OVER_FLIP.map((i) => <Dot key={i} p={[bx(A, OVER_X[i][0]), by(A, OVER_X[i][1])]} r={0.13} color={COL.ink} z={0.075} />)}
        <Scatter b={A} pts={OVER_X} ys={OVER_Y} r={0.07} z={0.09} />
      </Axes>
      <Axes b={OB} title="training (violet), unseen (red)" xl="epoch" xt={[0, 1000, 2000, 3000]} yt={[0, 0.5, 1]}>
        <Poly b={OB} xy={hist.map((h) => [h.e, Math.min(1.2, h.loss)] as [number, number])} color={COL.vio} width={3} />
        <Poly b={OB} xy={hist.map((h) => [h.e, Math.min(1.2, h.tl ?? 0)] as [number, number])} color={COL.red} width={3} />
      </Axes>
      <Card at="top" tone="violet" title="after 3000 epochs" rows={[`training accuracy ${pct(run.trainAcc)}`, `accuracy on 150 unseen points ${pct(run.testAcc)}`, `unseen loss ${f3(run.testLoss)}`]} />
      <Card at="bottom" tone="rose" title={`epoch ${last ? last.e : 0}`} rows={[`training loss ${f3(last?.loss ?? 0)}`, `unseen loss ${f3(last?.tl ?? 0)}`, 'ringed points: 4 wrong labels', 'small dots: unseen points']} />
    </group>
  );
}
export function OverMovie() {
  const [k, setK] = useState(2);
  return (
    <Movie3D key={k} duration={5.6} once camera={CAM} caption={() => 'Too many units memorise the noise'}
      controls={<Pills label="Hidden units" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(v) => `${OVER[v].h} units`} />}>
      <OverScene k={k} />
    </Movie3D>
  );
}

/* ================= 12. mini-batches ================= */
const MB: Bx = { ...B, xr: [0, BATCH_EPOCHS], yr: [0, 1] };
function BatchScene({ k }: { k: number }) {
  const t = useSceneTime(), bt = BATCHES[k], bi = Math.min(bt.perEpoch - 1, Math.floor(seg(t, 0.3, 3.0) * bt.perEpoch)), idx = bt.order.slice(bi * bt.bs, (bi + 1) * bt.bs);
  const p = ease(seg(t, 3.1, 6.2)), n = Math.max(1, Math.floor(p * bt.upd.length));
  const curve = (b: (typeof BATCHES)[number], m: number) => [[0, LOSSES[0].mean] as [number, number], ...b.upd.slice(0, m).map((v, q) => [(q + 1) / b.perEpoch, Math.min(1, v)] as [number, number])];
  return (
    <group>
      <Axes b={A} title={`batch ${bi + 1} of ${bt.perEpoch} in epoch 1`} xl="x1" yl="x2" xt={TK} yt={TK}>
        <DotsI n={idx.length} r={0.12} z={0.07} pos={(i) => [bx(A, X[idx[i]][0]), by(A, X[idx[i]][1]), COL.ink]} />
        <Scatter b={A} pts={X} r={0.05} z={0.09} />
      </Axes>
      <Axes b={MB} title="loss after every update" xl="epoch" xt={[0, 5, 10, 15, 20]} yt={[0, 0.5, 1]}>
        {BATCHES.map((b, q) => q !== k && <Poly key={q} b={MB} xy={curve(b, b.upd.length)} color="#cbd5e1" width={1.4} z={0.05} />)}
        <Poly b={MB} xy={curve(bt, n)} color={COL.red} width={2.6} />
      </Axes>
      <Card at="top" tone="rose" title={`batch size ${bt.bs}`} rows={[`${bt.perEpoch} update${bt.perEpoch > 1 ? 's' : ''} per epoch`, `${bt.upd.length} updates in ${BATCH_EPOCHS} epochs`, `loss now ${f3(bt.upd[n - 1])}`]} />
      <Card at="bottom" tone="slate" title="same weights to start" rows={[`full batch (60): loss ${f3(BATCHES[0].final.loss)}`, `batches of 12: ${f3(BATCHES[1].final.loss)}`, `batches of 4: ${f3(BATCHES[2].final.loss)}`, 'black rings = the current batch']} />
    </group>
  );
}
export function BatchMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={6.4} once camera={CAM} caption={() => 'Smaller batches: more updates per pass over the data'}
      controls={<Pills label="Batch size" opts={[0, 1, 2] as number[]} value={k} set={setK} name={(v) => (v === 0 ? 'all 60 (full batch)' : `batches of ${BATCHES[v].bs}`)} />}>
      <BatchScene k={k} />
    </Movie3D>
  );
}

/* ================= 13. the symmetric start ================= */
const SB: Bx = { ...B, xr: [0, 400], yr: [-1, 3] };
function SymScene({ k }: { k: number }) {
  const t = useSceneTime(), run = SYM[k], f = ease(seg(t, 0.2, 1.2)), u = ease(seg(t, 0.6, 4.6)), n = Math.max(1, Math.floor(u * (run.wt.length - 1)) + 1);
  const cols = [COL.vio, COL.teal];
  const tr = (j: number) => run.wt.slice(0, n).map((w, i) => [i * 8, w[j]] as [number, number]);
  return (
    <group>
      <Axes b={A} title="the two hidden lines after training" xl="x1" yl="x2" xt={TK} yt={TK}>
        <Heat b={A} vals={run.heat} opacity={0.5 * f} />
        <Scatter b={A} pts={X} />
        <Bound b={A} w={run.lines[1].w} c={run.lines[1].b} color={cols[1]} width={5} />
        <Bound b={A} w={run.lines[0].w} c={run.lines[0].b} color={cols[0]} width={2.2} />
      </Axes>
      <Axes b={SB} title="first weight of each hidden unit" xl="epoch" xt={[0, 100, 200, 300, 400]} yt={[-1, 0, 1, 2, 3]}>
        <Poly b={SB} xy={tr(1)} color={cols[1]} width={5} z={0.06} />
        <Poly b={SB} xy={tr(0)} color={cols[0]} width={2.2} z={0.08} />
      </Axes>
      <Card at="top" tone="violet" title={run.name} rows={[<span key="a" style={{ color: cols[0] }}>violet: hidden unit 1</span>, <span key="b" style={{ color: cols[1] }}>teal: hidden unit 2</span>, `accuracy after 400 epochs: ${pct(run.acc)}`, `loss ${f3(run.loss)}`]} />
      <Card at="bottom" tone="rose" title={run.key === 'same' ? 'identical forever' : 'free to differ'} rows={run.key === 'same' ? ['same weights, same input,', 'so the same output and', 'the same gradient every step:', 'two units behave as one'] : ['different weights give different', 'gradients, so the units split', 'and each learns its own cut']} />
    </group>
  );
}
export function SymMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={5.2} once camera={CAM} caption={() => 'Equal starting weights never separate'}
      controls={<Pills label="Start" opts={[0, 1] as number[]} value={k} set={setK} name={(v) => SYM[v].name} />}>
      <SymScene k={k} />
    </Movie3D>
  );
}
