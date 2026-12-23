/**
 * Advanced-architectures story, part 1: message passing, the GCN layer, attention over neighbours and a real GCN on the
 * karate club. Order in each movie: the arithmetic on one node, then the picture, then the general view.
 * Numbers: advArchStoryData.ts (the karate run comes from GnnScenes.tsx).
 */
import { CAM, CARD, C, CycleMovie, GraphView, Grid, HBar, Label, BarTable, Dot, Seg, StepCard, VecRow, ease, fx, mixc, rows, seg, seqCol, sp, useSceneTime, vtx } from './AdvKit';
import {
  AHAT, AX, AXW, C_I, DEG1, EDGE5, GAT, GC_TERMS, H0, HAND1, HGCN, HOPS, NAMES, NB, NCOL, POS5, REACH, REACH_TERMS, ROUNDS, SAGE, W5, X5, Z5, GAT_A,
} from './advArchStoryData';
import { EDGES as KEDGES, GCN, LABELS, N as KN, POS as KPOS } from './GnnScenes';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const nm = (ids: number[]) => ids.map((i) => NAMES[i]).join(' ');

/* ================= 1. message passing ================= */
type MsgK = 'hand' | 'round' | 'hops';
function MsgHand() {
  const t = useSceneTime(), h = HAND1(C_I), done = t > 5.6;
  return (
    <group>
      <GraphView pos={POS5} edges={EDGE5} tag={(i) => NAMES[i]}
        fill={(i) => (i === C_I ? (done ? '#fed7aa' : '#bbf7d0') : h.nb.includes(i) && t > 1.2 ? '#bfdbfe' : '#f1f5f9')}
        text={(i) => String(i === C_I && done ? h.out : H0[i])}
        edgeCol={(a, b) => (t > 1.2 && (a === C_I || b === C_I) ? '#2563eb' : undefined)} />
      <Label position={[-2.4, -1.7, 0.1]} size={0.15} color={C.slate}>{t < 1.2 ? 'every node holds one number' : done ? 'C now holds the average of its neighbourhood' : 'C collects from its neighbours A, B and D'}</Label>
      <StepCard position={[CARD, 0.4, 0]} tone="teal" title="update node C by hand" times={[0.4, 1.6, 3.0, 4.2, 5.6]} rows={rows(
        <>C holds {sp(NCOL[2], String(H0[C_I]))}</>,
        <>neighbours: {h.nb.map((j) => `${NAMES[j]} ${H0[j]}`).join(', ')}</>,
        <>add own: {H0[C_I]} + {h.vals.join(' + ')} = {h.tot}</>,
        <>count: {h.nb.length} neighbours + itself = {h.n}</>,
        <>new C = {h.tot} / {h.n} = {sp(C.org, String(h.out))}</>)} />
    </group>
  );
}
function MsgRound() {
  const t = useSceneTime(), s = t < 2.5 ? 0 : t < 5.5 ? 1 : 2, v = ROUNDS[s];
  return (
    <group>
      <GraphView pos={POS5} edges={EDGE5} tag={(i) => NAMES[i]} fill={(i) => seqCol(v[i] / 8, '#2563eb')} text={(i) => String(v[i])} />
      <Label position={[-2.4, 1.75, 0.1]} size={0.17} color={C.ink}>{`after ${s} round${s === 1 ? '' : 's'} of message passing`}</Label>
      <Label position={[-2.4, -1.7, 0.1]} size={0.14} color={C.slate}>darker blue = bigger number; every node updates at the same time</Label>
      <StepCard position={[CARD, 0.4, 0]} tone="teal" title="all five nodes, same rule" times={[0.4, 0.4, 2.6, 5.6]} rows={rows(
        <>{'          '}A  B  C  D  E</>, <>round 0: {H0.join('  ')}</>, <>round 1: {ROUNDS[1].map((x) => x.toFixed(1)).join(' ')}</>, <>round 2: {ROUNDS[2].map((x) => x.toFixed(1)).join(' ')}</>)} />
    </group>
  );
}
function MsgHops() {
  const t = useSceneTime(), k = Math.min(3, Math.floor(Math.max(0, t - 0.2) / 2)), d = HOPS(0);
  const seen = (kk: number) => NAMES.map((_, i) => i).filter((i) => d[i] <= kk);
  return (
    <group>
      <GraphView pos={POS5} edges={EDGE5} tag={(i) => NAMES[i]} fill={(i) => (d[i] <= k ? '#bbf7d0' : '#f1f5f9')} ring={(i) => (i === 0 ? C.org : undefined)} text={(i) => String(d[i] <= k ? d[i] : '')} />
      <Label position={[-2.4, 1.75, 0.1]} size={0.17} color={C.ink}>{`information that can have reached node A after ${k} round${k === 1 ? '' : 's'}`}</Label>
      <Label position={[-2.4, -1.7, 0.1]} size={0.14} color={C.slate}>number in a node = its distance (hops) from A</Label>
      <StepCard position={[CARD, 0.4, 0]} tone="teal" title="k rounds = k hops" times={[0.4, 2.2, 4.2, 6.2]} rows={rows(
        ...[0, 1, 2, 3].map((kk) => <>{kk} rounds: A knows {sp(C.grn, nm(seen(kk)))}</>))} />
    </group>
  );
}
export function MsgMovie() {
  return (
    <CycleMovie<MsgK> keys={['hand', 'round', 'hops']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : k === 'round' ? 8.5 : 8.5)}
      name={(k) => (k === 'hand' ? '1 one node by hand' : k === 'round' ? '2 every node' : '3 how far it sees')}
      cap={(k) => (k === 'hand' ? '1 · Node C averages itself and its neighbours' : k === 'round' ? '2 · The same rule, all nodes, two rounds' : '3 · After k rounds a node knows its k-hop neighbourhood')}
      render={(k) => (k === 'hand' ? <MsgHand /> : k === 'round' ? <MsgRound /> : <MsgHops />)} />
  );
}

/* ================= 2. the GCN layer ================= */
type GcK = 'hand' | 'matrix';
function GcnHand() {
  const t = useSceneTime(), idx = [0, 1, 2, 3], y0 = 1.5, sx = -3.4, cw = 0.6;
  return (
    <group>
      <Label position={[-2.4, 2.1, 0.1]} size={0.15} color={C.ink}>{'node C: add up its neighbours\' feature rows, each scaled'}</Label>
      {idx.map((j, n) => (t > 0.8 + n * 1.1 ? (
        <VecRow key={j} x={sx} y={y0 - n * 0.48} v={GC_TERMS[j]!} cw={cw} ch={0.36} m={1} label={`${AHAT[C_I][j].toFixed(2)} × ${NAMES[j]}`} lc={NCOL[j]} />
      ) : null))}
      {t > 5.0 && <Seg a={[sx - 0.4, y0 - 4 * 0.48 + 0.34]} b={[sx + 2 * cw + 0.1, y0 - 4 * 0.48 + 0.34]} color="#94a3b8" width={2} />}
      {t > 5.0 && <VecRow x={sx} y={y0 - 4 * 0.48 + 0.0} v={AX[C_I]} cw={cw} ch={0.36} m={1} label="Â X (row C)" lc={C.org} />}
      {t > 6.2 && <VecRow x={sx} y={y0 - 5 * 0.48 - 0.1} v={AXW[C_I]} cw={cw} ch={0.36} m={1} label="× W" lc={C.vio} />}
      {t > 7.4 && <VecRow x={sx} y={y0 - 6 * 0.48 - 0.2} v={HGCN[C_I]} cw={cw} ch={0.36} m={1} label="ReLU" lc={C.grn} />}
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="GCN layer for node C" times={[0.4, 1.0, 5.0, 6.2, 6.8, 7.4]} rows={rows(
        <>degree + 1: {NAMES.map((n, i) => `${n}${DEG1[i]}`).join(' ')}</>,
        <>Â_CA = 1/√({DEG1[C_I]}·{DEG1[0]}) = {sp(C.org, AHAT[C_I][0].toFixed(2))}</>,
        <>Â X = {sp(C.org, vtx(AX[C_I]))}</>,
        <>x₁: {AX[C_I][0]}×{W5[0][0]} + {AX[C_I][1]}×{W5[1][0]} = {fx(AXW[C_I][0])}</>,
        <>x₂: {AX[C_I][0]}×{W5[0][1]} + {AX[C_I][1]}×{W5[1][1]} = {fx(AXW[C_I][1])}</>,
        <>ReLU → {sp(C.grn, vtx(HGCN[C_I]))}</>)} />
    </group>
  );
}
function GcnMatrix() {
  const t = useSceneTime(), cw = 0.5, ch = 0.34, y = 1.3, show = (a: number) => (i: number) => t > a + i * 0.2;
  const px = [-5.4, -2.35, -0.95, 0.5];
  return (
    <group>
      <Grid x={px[0]} y={y} m={AHAT} cw={cw} ch={ch} rows={NAMES} rowCols={NCOL} cols={NAMES} colCols={NCOL} show={show(0.3)} hiRow={t > 4 ? C_I : undefined} title="Â (self-loops, degree-normalised)" color={(v) => seqCol(v / 0.4, '#16a34a')} size={0.11} />
      <Grid x={px[1]} y={y} m={X5} cw={cw} ch={ch} show={show(2.0)} hiRow={t > 4 ? C_I : undefined} title="X" size={0.11} />
      <Grid x={px[2]} y={y} m={AX} cw={cw} ch={ch} show={show(3.2)} hiRow={t > 4 ? C_I : undefined} title="Â X" size={0.11} />
      <Grid x={px[3]} y={y} m={HGCN} cw={cw} ch={ch} show={show(4.6)} hiRow={t > 4 ? C_I : undefined} title="ReLU(Â X W)" color={(v) => seqCol(v / 1.5, '#7c3aed')} size={0.11} />
      <StepCard position={[CARD + 0.3, 0.2, 0]} tone="amber" title="all five nodes at once" times={[0.6, 2.2, 3.6, 5.2, 6.4]} rows={rows(
        'row C of Â = weights used by hand', 'X = one feature row per node', 'Â X = every node averaged at once', 'then × W and ReLU', <>H = ReLU(Â X W){'  '}one matrix product</>)} />
    </group>
  );
}
export function GcnLayerMovie() {
  return (
    <CycleMovie<GcK> keys={['hand', 'matrix']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 node C by hand' : '2 whole graph, one product')}
      cap={(k) => (k === 'hand' ? '1 · Weighted sum of neighbour rows, then W, then ReLU' : '2 · The same layer as matrices: H = ReLU(Â X W)')}
      render={(k) => (k === 'hand' ? <GcnHand /> : <GcnMatrix />)} />
  );
}

/* ================= 3. learned weights over neighbours ================= */
type GatK = 'hand' | 'compare' | 'sage';
function GatHand() {
  const t = useSceneTime(), n = Math.max(0, Math.min(4, Math.floor((t - 0.4) / 1.4) + 1)), m = GAT.mem, who = m.map((u) => NAMES[u]);
  const AU = 0, DU = 3;
  return (
    <group>
      <BarTable x={-4.3} y={1.4} rows={who} rowCols={m.map((u) => NCOL[u])} n={n} cw={1.3} ch={0.5} stages={[
        { head: 'z = 0.5·h', vals: m.map((u) => Z5[u]), max: 4, color: C.slate },
        { head: 'score e', vals: GAT.e, max: 1, color: C.blu },
        { head: 'exp(e)', vals: GAT.ex, max: 3, color: C.org },
        { head: 'weight α', vals: GAT.w, max: 0.5, color: C.grn }]} />
      <Label position={[-2.0, -1.0, 0.1]} size={0.14} color={C.slate}>node C scores each of A, B, C (itself) and D</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="attention over neighbours" times={[0.6, 2.0, 3.4, 5.0, 6.4, 7.4]} rows={rows(
        <>z_C = {Z5[C_I]}   a = ({GAT_A[0]}, {GAT_A[1]})</>,
        <>e_CA = {GAT_A[0]}·{Z5[C_I]} {GAT_A[1]}·{Z5[AU]} = {GAT.raw[AU]}</>,
        <>e_CD = {GAT_A[0]}·{Z5[C_I]} {GAT_A[1]}·{Z5[DU]} = {GAT.raw[DU]} → leaky {sp(C.blu, String(GAT.e[DU]))}</>,
        <>exp: {GAT.ex.join(' + ')} = {GAT.tot}</>,
        <>α_A = {GAT.ex[AU]}/{GAT.tot} = {sp(C.grn, String(GAT.w[AU]))}</>,
        <>out = Σ α·z = {sp(C.org, String(GAT.out))}</>)} />
    </group>
  );
}
function GatCompare() {
  const t = useSceneTime(), m = GAT.mem, y0 = 1.4;
  const grow = T(t, 0.3, 2.5);
  return (
    <group>
      {m.map((u, k) => (
        <group key={u}>
          <Label position={[-4.6, y0 - k * 0.95 - 0.28, 0.1]} size={0.17} color={NCOL[u]}>{NAMES[u]}</Label>
          <HBar x={-4.0} y={y0 - k * 0.95} w={3.4} v={GAT.meanW[k] * grow} max={0.5} color="#94a3b8" text={GAT.meanW[k].toFixed(2)} label="mean" />
          <HBar x={-4.0} y={y0 - k * 0.95 - 0.28} w={3.4} v={GAT.gcnW[k] * grow} max={0.5} color={C.grn} text={GAT.gcnW[k].toFixed(2)} label="GCN" />
          <HBar x={-4.0} y={y0 - k * 0.95 - 0.56} w={3.4} v={GAT.w[k] * grow} max={0.5} color={C.org} text={GAT.w[k].toFixed(2)} label="attention" />
        </group>
      ))}
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="who gets how much say" times={[0.6, 2.0, 3.6, 5.2]} rows={rows(
        'mean: the same for everyone', 'GCN: fixed by node degrees', 'attention: learned from the features', <>so C can favour {sp(C.org, 'A')} over {sp(C.org, 'D')}</>)} />
    </group>
  );
}
function GatSage() {
  const t = useSceneTime(), x0 = -3.6, w = 3.6, nb = NB[C_I], d0 = SAGE.draws[0];
  return (
    <group>
      <Label position={[-1.8, 1.95, 0.1]} size={0.14} color={C.ink}>{'C has 3 neighbours; each draw samples 2 of them and averages'}</Label>
      {SAGE.draws.map((d, k) => (t > 0.8 + k * 1.0 ? (
        <HBar key={k} x={x0} y={1.35 - k * 0.5} w={w} v={d.mean} max={8} color={C.vio} label={`draw ${k + 1}: ${nm(d.pick)}`} text={d.mean.toFixed(2)} />
      ) : null))}
      {t > 5.8 && <Seg a={[x0 + (SAGE.full / 8) * w, 1.75]} b={[x0 + (SAGE.full / 8) * w, -1.2]} color={C.red} width={2.5} z={0.12} dashed />}
      {t > 5.8 && <Label position={[x0 + (SAGE.full / 8) * w, -1.45, 0.1]} size={0.14} color={C.red}>{`full mean ${SAGE.full.toFixed(2)}`}</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="sample, then average" times={[0.6, 1.2, 2.4, 3.6, 5.8]} rows={rows(
        <>neighbours: {nb.map((j) => `${NAMES[j]} ${H0[j]}`).join(', ')}</>,
        <>draw 1 picks {nm(d0.pick)}</>,
        <>mean = ({d0.pick.map((j) => H0[j]).join(' + ')}) / 2 = {sp(C.vio, String(d0.mean))}</>,
        <>all three: {sp(C.red, String(SAGE.full))}</>,
        <>5 draws average {SAGE.avg.toFixed(2)}: noisy, right on average</>)} />
    </group>
  );
}
export function GatMovie() {
  return (
    <CycleMovie<GatK> keys={['hand', 'compare', 'sage']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'compare' ? 8.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 attention by hand' : k === 'compare' ? '2 mean vs GCN vs attention' : '3 sampling neighbours')}
      cap={(k) => (k === 'hand' ? '1 · Node C scores its neighbours and softmaxes' : k === 'compare' ? '2 · Three ways to weight the same neighbours' : '3 · Sampling keeps the cost fixed on huge graphs')}
      render={(k) => (k === 'hand' ? <GatHand /> : k === 'compare' ? <GatCompare /> : <GatSage />)} />
  );
}

/* ================= 4. labels flowing through two layers, then the karate club ================= */
type KarK = 'hand' | 'graph' | 'none';
function KarHand() {
  const t = useSceneTime(), tA = REACH_TERMS(C_I, 0).filter((x) => x.prod > 0), tE = REACH_TERMS(C_I, 4).filter((x) => x.prod > 0), rc = REACH[C_I];
  const ok = t > 4.4;
  return (
    <group>
      <GraphView pos={POS5} edges={EDGE5} tag={(i) => NAMES[i]} text={() => ''}
        fill={(i) => (ok ? mixc('#3b82f6', '#ef4444', REACH[i].e / (REACH[i].a + REACH[i].e || 1)) : i === 0 ? '#3b82f6' : i === 4 ? '#ef4444' : '#f1f5f9')}
        ring={(i) => (i === 0 ? '#1d4ed8' : i === 4 ? '#b91c1c' : undefined)} />
      {ok && POS5.map((p, i) => <Label key={i} position={[p[0], p[1] - 0.55, 0.12]} size={0.12} color={C.slate}>{`${REACH[i].a.toFixed(2)} | ${REACH[i].e.toFixed(2)}`}</Label>)}
      <Label position={[-2.4, 1.85, 0.1]} size={0.15} color={C.ink}>only A (class blue) and E (class red) are labelled</Label>
      <Label position={[-2.4, -2.1, 0.1]} size={0.13} color={C.slate}>{ok ? 'under each node: share of A\'s label | share of E\'s label' : 'two layers of Â carry a label two hops'}</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="how much of A's label reaches C" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.6, 6.8]} rows={rows(
        'Â² = Â·Â: two layers', <>A: {tA[0].left}×{tA[0].right} = {tA[0].prod}</>, <>B: {tA[1].left}×{tA[1].right} = {tA[1].prod}</>, <>C: {tA[2].left}×{tA[2].right} = {tA[2].prod}</>,
        <>sum = {sp(C.blu, rc.a.toFixed(3))} from A</>, <>E only via D: {tE[0].left}×{tE[0].right} = {sp(C.red, rc.e.toFixed(3))}</>, <>C leans to A's side</>)} />
    </group>
  );
}
const KP = (i: number): [number, number] => [KPOS[i][0] - 0.5, KPOS[i][1] * 0.88 - 0.1];
function KarGraph({ edges }: { edges: boolean }) {
  const t = useSceneTime(), run = edges ? GCN.graph : GCN.none;
  const k = Math.min(run.snaps.length - 1, Math.floor(seg(t, 0.5, 5.8) * run.snaps.length)), p = run.snaps[k], last = k === run.snaps.length - 1;
  return (
    <group>
      {edges && KEDGES.map(([a, b]) => <Seg key={`${a}-${b}`} a={KP(a)} b={KP(b)} color="#cbd5e1" width={1.2} z={0.04} />)}
      {Array.from({ length: KN }, (_, i) => (
        <group key={i}>
          {last && (p[i] > 0.5 ? 1 : 0) !== LABELS[i] && <Dot p={KP(i)} r={0.2} color="#f59e0b" z={0.08} />}
          <Dot p={KP(i)} r={i === 0 || i === 33 ? 0.17 : 0.11} color={mixc('#2563eb', '#dc2626', p[i])} z={0.1} />
        </group>
      ))}
      <StepCard position={[CARD, 0.5, 0]} tone={edges ? 'teal' : 'slate'} title={edges ? 'real GCN, edges kept' : 'same GCN, edges removed'} times={[0.4, 0.8, 5.9, 6.6]} rows={rows(
        <>training step {k === 0 ? 1 : k * 10} of 200</>, '2 of 34 members labelled', <>other 32 correct: {sp(edges ? C.grn : C.red, `${(run.acc * 100).toFixed(0)}%`)}</>, edges ? 'orange ring = wrong side' : 'Â = I: no message passing, so chance')} />
    </group>
  );
}
export function KarateMovie() {
  return (
    <CycleMovie<KarK> keys={['hand', 'graph', 'none']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : 8.0)}
      name={(k) => (k === 'hand' ? '1 labels flowing, by hand' : k === 'graph' ? '2 karate club, with edges' : '3 edges removed')}
      cap={(k) => (k === 'hand' ? '1 · Two layers carry a label two hops' : k === 'graph' ? '2 · Real 2-layer GCN on 34 members, 2 labels' : '3 · Same model without the graph')}
      render={(k) => (k === 'hand' ? <KarHand /> : <KarGraph edges={k === 'graph'} />)} />
  );
}
