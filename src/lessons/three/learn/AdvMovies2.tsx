/**
 * Advanced-architectures story, part 2: over-smoothing, distances as similarity, the triplet loss and ArcFace.
 * Order in each movie: the arithmetic on one example, then the picture, then the general view. Numbers: advArchStoryData.ts.
 */
import { Axes, CAM, CARD, C, CycleMovie, Dot, GraphView, HBar, Label, Poly, Seg, StepCard, bx, by, ease, fx, rows, seg, seqCol, sp, useSceneTime, type Bx } from './AdvKit';
import {
  ARC, EDGE5, GALLERY_D, H0, MINING, NAMES, NB, NEAREST, NEGS, PHOTOS, POS5, QUERIES, ROUNDS, SAME_D, DIFF_D, SPREAD_PLAIN, SPREAD_RESID, THR, TRI, TRI_ROWS, TRI_STEP, WHO_COL, spread,
} from './advArchStoryData';
import { SMOOTH, SMOOTH_K } from './GnnScenes';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));

/* ================= 5. over-smoothing ================= */
type SmK = 'hand' | 'chart' | 'karate';
function SmoothHand() {
  const t = useSceneTime(), r = Math.min(6, Math.floor(Math.max(0, t - 0.3) / 1.2)), v = ROUNDS[r];
  const a = NB[0].map((j) => H0[j]);
  return (
    <group>
      <GraphView pos={POS5} edges={EDGE5} tag={(i) => NAMES[i]} fill={(i) => seqCol(v[i] / 8, '#2563eb')} text={(i) => v[i].toFixed(1)} />
      <Label position={[-2.4, 1.75, 0.1]} size={0.16} color={C.ink}>{`after ${r} round${r === 1 ? '' : 's'} of averaging`}</Label>
      <Label position={[-2.4, -1.7, 0.1]} size={0.14} color={C.slate}>colours drift towards one shade: the nodes are becoming copies</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="averaging again and again" times={[0.4, 1.2, 2.6, 4.0, 5.4, 6.8]} rows={rows(
        <>A in round 1: ({H0[0]} + {a.join(' + ')}) / 3 = {sp(C.org, String(ROUNDS[1][0]))}</>,
        'spread = biggest − smallest value',
        ...[0, 1, 2, 3, 4].map((k) => <>round {k}: spread {sp(k === r ? C.org : C.slate, spread(ROUNDS[k]).toFixed(2))}</>))} />
    </group>
  );
}
function SmoothChart() {
  const t = useSceneTime(), b: Bx = { x0: -5.4, y0: -1.7, w: 6.6, h: 3.4, xr: [0, 12], yr: [0, 8.5] }, prog = 12 * T(t, 0.4, 4.4);
  const line = (s: number[]) => s.map((v, k) => [k, v] as [number, number]).filter((p) => p[0] <= prog);
  return (
    <group>
      <Axes b={b} title="spread between the five nodes" xl="rounds of averaging" xt={[0, 2, 4, 6, 8, 10, 12]} yt={[0, 2, 4, 6, 8]} ts={0.12}>
        <Poly b={b} xy={line(SPREAD_PLAIN)} color={C.red} width={3} />
        <Poly b={b} xy={line(SPREAD_RESID)} color={C.grn} width={3} />
      </Axes>
      {t > 4.6 && <Label position={[bx(b, 2.6), by(b, 1.7), 0.1]} size={0.14} color={C.red}>plain averaging</Label>}
      {t > 4.6 && <Label position={[bx(b, 4.6), by(b, 2.9), 0.1]} size={0.14} color={C.grn}>keep half of yourself</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="the cure: a residual" times={[0.6, 2.4, 4.6, 6.0]} rows={rows(
        <>plain: h ← mean{'  '}spread {sp(C.red, SPREAD_PLAIN[6].toFixed(2))} at 6</>, <>residual: h ← ½h + ½mean</>, <>spread {sp(C.grn, SPREAD_RESID[6].toFixed(2))} at round 6</>, 'it fades slower: shallow nets or skips')} />
    </group>
  );
}
function SmoothKarate() {
  const t = useSceneTime(), g = T(t, 0.3, 2.5);
  return (
    <group>
      <Label position={[-2.4, 2.0, 0.1]} size={0.15} color={C.ink}>how different the 34 karate-club nodes still are (1 = at the start)</Label>
      {SMOOTH.map((v, i) => <HBar key={i} x={-4.2} y={1.45 - i * 0.44} w={4.2} v={v * g} max={1} color="#7c3aed" label={`${SMOOTH_K[i]} layers`} text={v.toFixed(3)} />)}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="measured on a real graph" times={[0.6, 2.6, 4.4]} rows={rows(
        'plain propagation, no weights', <>1 layer {SMOOTH[1].toFixed(2)}, 4 layers {SMOOTH[3].toFixed(2)}</>, <>32 layers {sp(C.red, SMOOTH[6].toFixed(3))}: all alike</>)} />
    </group>
  );
}
export function AdvSmoothMovie() {
  return (
    <CycleMovie<SmK> keys={['hand', 'chart', 'karate']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'chart' ? 8.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 averaging by hand' : k === 'chart' ? '2 spread and the residual' : '3 the karate graph')}
      cap={(k) => (k === 'hand' ? '1 · Averaging again and again blurs the five nodes' : k === 'chart' ? '2 · The spread shrinks; a residual slows it' : '3 · 32 layers on 34 nodes: nearly identical')}
      render={(k) => (k === 'hand' ? <SmoothHand /> : k === 'chart' ? <SmoothChart /> : <SmoothKarate />)} />
  );
}

/* ================= 6. distances instead of classes ================= */
const MB: Bx = { x0: -5.2, y0: -1.7, w: 3.7, h: 3.4, xr: [0, 4.5], yr: [0, 4.2] };
const circ = (c: number[], r: number) => Array.from({ length: 49 }, (_, i) => [c[0] + r * Math.cos((i / 48) * 2 * Math.PI), c[1] + r * Math.sin((i / 48) * 2 * Math.PI)] as [number, number]);
const P = (p: number[]): [number, number] => [bx(MB, p[0]), by(MB, p[1])];
function Plot({ children, title = 'embedding of six photos' }: { children?: React.ReactNode; title?: string }) {
  return (
    <Axes b={MB} title={title} xt={[0, 1, 2, 3, 4]} yt={[0, 1, 2, 3, 4]} ts={0.11}>
      {PHOTOS.map((g, i) => <group key={i}><Dot p={P(g.p)} r={0.08} color={WHO_COL[g.who]} z={0.12} /></group>)}
      {children}
    </Axes>
  );
}
type MeK = 'hand' | 'map' | 'table';
function MetricHand() {
  const t = useSceneTime(), a = PHOTOS[0].p, s = PHOTOS[1].p, d = PHOTOS[3].p;
  return (
    <group>
      <Plot>
        <Label position={[bx(MB, 0.75), by(MB, 2.55), 0.1]} size={0.13} color={WHO_COL.Ana}>Ana</Label>
        <Label position={[bx(MB, 3.55), by(MB, 1.35), 0.1]} size={0.13} color={WHO_COL.Ben}>Ben</Label>
        {t > 1.4 && <Seg a={P(a)} b={P(s)} color={C.grn} width={3.5} z={0.13} />}
        {t > 4.2 && <Seg a={P(a)} b={P(d)} color={C.red} width={3.5} z={0.13} />}
      </Plot>
      <StepCard position={[CARD - 0.4, 0.5, 0]} tone="teal" title="distance = similarity" times={[0.4, 1.4, 2.6, 4.2, 5.4, 6.6]} rows={rows(
        <>Ana 1 {fx(a[0])},{fx(a[1])}  Ana 2 {fx(s[0])},{fx(s[1])}</>,
        <>dx {fx(s[0] - a[0])}, dy {fx(s[1] - a[1])}</>,
        <>√({fx((s[0] - a[0]) ** 2)} + {fx((s[1] - a[1]) ** 2)}) = {sp(C.grn, SAME_D.toFixed(2))}</>,
        <>Ana 1 to Ben 1: dx {fx(d[0] - a[0])}, dy {fx(d[1] - a[1])}</>,
        <>√({fx((d[0] - a[0]) ** 2)} + {fx((d[1] - a[1]) ** 2)}) = {sp(C.red, DIFF_D.toFixed(2))}</>,
        <>same person {SAME_D.toFixed(2)} ≪ different {DIFF_D.toFixed(2)}</>)} />
    </group>
  );
}
function MetricMap() {
  const t = useSceneTime(), qi = t < 4.4 ? 0 : 1, q = QUERIES[qi], tt = t < 4.4 ? t : t - 4.4;
  return (
    <group>
      <Plot title="a new face, and a radius of 1.0">
        {tt > 0.4 && <Dot p={P(q.p)} r={0.1} color={WHO_COL[q.who]} z={0.14} />}
        {tt > 0.4 && <Label position={[P(q.p)[0] + 0.35, P(q.p)[1] + 0.2, 0.1]} size={0.13} color={WHO_COL[q.who]}>query</Label>}
        {tt > 1.4 && <Poly b={MB} xy={circ(q.p, THR)} color={C.slate} width={2.5} />}
      </Plot>
      <StepCard position={[CARD - 0.4, 0.5, 0]} tone="teal" title={`query: ${q.note}`} times={[0.4, 1.4, 2.6]} rows={rows(
        <>nearest enrolled photo: {sp(C.org, `${GALLERY_D[qi][NEAREST[qi]].toFixed(2)}`)}</>,
        <>threshold {THR.toFixed(1)}</>,
        GALLERY_D[qi][NEAREST[qi]] <= THR ? <>{sp(C.grn, 'inside')}: it is {PHOTOS[NEAREST[qi]].who}</> : <>{sp(C.red, 'outside')}: not enrolled</>)} />
    </group>
  );
}
function MetricTable() {
  const t = useSceneTime(), g = T(t, 0.3, 2.2), x0 = -3.6, w = 2.4;
  return (
    <group>
      {QUERIES.map((q, qi) => (
        <group key={qi}>
          <Label position={[x0 + w / 2 + qi * 3.6 - 0.5, 1.95, 0.1]} size={0.14} color={WHO_COL[q.who]}>{`query: ${q.note}`}</Label>
          {PHOTOS.map((p, i) => <HBar key={i} x={x0 + qi * 3.6} y={1.4 - i * 0.44} w={w} h={0.3} v={GALLERY_D[qi][i] * g} max={4} color={i === NEAREST[qi] ? C.org : '#94a3b8'} label={`${p.who} ${i % 3 + 1}`} lc={WHO_COL[p.who]} text={GALLERY_D[qi][i].toFixed(2)} />)}
          {t > 2.6 && <Seg a={[x0 + qi * 3.6 + (THR / 4) * w, 1.7]} b={[x0 + qi * 3.6 + (THR / 4) * w, -1.2]} color={C.red} width={2.5} z={0.12} dashed />}
        </group>
      ))}
      {t > 2.6 && <Label position={[-2.0, -1.45, 0.1]} size={0.13} color={C.red}>red line = threshold 1.0</Label>}
      <StepCard position={[CARD + 0.4, 0.5, 0]} tone="teal" title="enrol, then compare" times={[0.6, 2.8, 4.2, 5.4]} rows={rows(
        'no class list: just photos', <>Ana query: nearest {sp(C.grn, GALLERY_D[0][NEAREST[0]].toFixed(2))}, under the line</>, <>stranger: nearest {sp(C.red, GALLERY_D[1][NEAREST[1]].toFixed(2))}, over it</>, 'new people need no retraining')} />
    </group>
  );
}
export function MetricMovie() {
  return (
    <CycleMovie<MeK> keys={['hand', 'map', 'table']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : k === 'map' ? 9.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 two distances by hand' : k === 'map' ? '2 a new face' : '3 the gallery')}
      cap={(k) => (k === 'hand' ? '1 · Same person: close. Different person: far' : k === 'map' ? '2 · Is the new face inside the radius of someone enrolled?' : '3 · Distances to every enrolled photo, and a threshold')}
      render={(k) => (k === 'hand' ? <MetricHand /> : k === 'map' ? <MetricMap /> : <MetricTable />)} />
  );
}

/* ================= 7. triplet loss ================= */
type TrK = 'hand' | 'step' | 'mine';
const tri = TRI;
const hardN = NEGS[2].p;
function TriHand() {
  const t = useSceneTime(), hr = TRI_ROWS[2];
  return (
    <group>
      <Plot title="anchor, positive and a hard negative">
        <Dot p={P(tri.a)} r={0.12} color={C.ink} z={0.14} />
        <Label position={[P(tri.a)[0] - 0.3, P(tri.a)[1] - 0.2, 0.1]} size={0.13} color={C.ink}>anchor</Label>
        <Dot p={P(hardN)} r={0.1} color={C.red} z={0.14} />
        <Label position={[P(hardN)[0] + 0.5, P(hardN)[1] - 0.18, 0.1]} size={0.13} color={C.red}>negative</Label>
        {t > 1.4 && <Seg a={P(tri.a)} b={P(tri.p)} color={C.grn} width={3.5} z={0.13} />}
        {t > 3.0 && <Seg a={P(tri.a)} b={P(hardN)} color={C.red} width={3.5} z={0.13} />}
      </Plot>
      <StepCard position={[CARD - 0.4, 0.5, 0]} tone="amber" title="triplet loss by hand" times={[0.4, 1.4, 3.0, 4.4, 5.8]} rows={rows(
        <>margin m = {tri.margin.toFixed(1)}</>, <>d(anchor, positive) = {sp(C.grn, hr.dap.toFixed(2))}</>, <>d(anchor, negative) = {sp(C.red, hr.dan.toFixed(2))}</>,
        <>loss = max(0, {hr.dap.toFixed(2)} − {hr.dan.toFixed(2)} + {tri.margin.toFixed(1)})</>, <>{'     '}= {sp(C.org, hr.loss.toFixed(2))}</>)} />
    </group>
  );
}
function TriStep() {
  const t = useSceneTime(), s = TRI_STEP, g = T(t, 2.0, 4.0);
  const mv = (a: number[], b: number[]) => [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g];
  return (
    <group>
      <Plot title="one gradient step">
        <Dot p={P(tri.a)} r={0.12} color={C.ink} z={0.14} />
        <Dot p={P(tri.p)} r={0.07} color="#bbf7d0" z={0.12} /><Dot p={P(hardN)} r={0.07} color="#fecaca" z={0.12} />
        <Dot p={P(mv(tri.p, s.p2))} r={0.1} color={C.grn} z={0.14} /><Dot p={P(mv(hardN, s.n2))} r={0.1} color={C.red} z={0.14} />
        {t > 2.0 && <Seg a={P(tri.p)} b={P(s.p2)} color={C.grn} width={2} z={0.11} dashed />}
        {t > 2.0 && <Seg a={P(hardN)} b={P(s.n2)} color={C.red} width={2} z={0.11} dashed />}
      </Plot>
      <StepCard position={[CARD - 0.4, 0.5, 0]} tone="amber" title="move p in, n out (step 0.3)" times={[0.4, 1.4, 2.6, 4.2, 5.4, 6.6]} rows={rows(
        <>unit towards anchor: ({s.pu.map(fx).join(', ')})</>, <>p: {fx(tri.p[0])},{fx(tri.p[1])} → {sp(C.grn, `${fx(s.p2[0])},${fx(s.p2[1])}`)}</>,
        <>unit away from anchor: ({s.nu.map(fx).join(', ')})</>, <>n: {fx(hardN[0])},{fx(hardN[1])} → {sp(C.red, `${fx(s.n2[0])},${fx(s.n2[1])}`)}</>,
        <>now d(a,p) {s.after.dap.toFixed(2)}, d(a,n) {s.after.dan.toFixed(2)}</>, <>loss {s.before.loss.toFixed(2)} → {sp(C.org, s.after.loss.toFixed(2))}</>)} />
    </group>
  );
}
function TriMine() {
  const t = useSceneTime(), g = T(t, 0.3, 2.0);
  return (
    <group>
      <Label position={[-2.6, 2.0, 0.1]} size={0.14} color={C.ink}>the same anchor and positive, three kinds of negative</Label>
      {TRI_ROWS.map((r, i) => <HBar key={i} x={-4.1} y={1.45 - i * 0.5} w={3.2} v={r.loss * g} max={1} color={['#94a3b8', C.amb, C.red][i]} label={r.name} text={`loss ${r.loss.toFixed(2)}`} />)}
      <Label position={[-2.6, -0.35, 0.1]} size={0.14} color={C.ink}>{`${MINING.n} random negatives (seeded toy sample): share with loss > 0`}</Label>
      <HBar x={-4.1} y={-0.9} w={3.2} v={MINING.early * g} max={1} color={C.blu} label="early" text={MINING.early.toFixed(2)} />
      <HBar x={-4.1} y={-1.4} w={3.2} v={MINING.late * g} max={1} color={C.vio} label="trained" text={MINING.late.toFixed(2)} />
      <StepCard position={[CARD, 0.5, 0]} tone="amber" title="why hard negatives" times={[0.6, 2.4, 4.0, 5.4]} rows={rows(
        'easy: already beyond the margin', 'hard: still inside it, big loss', <>as pairs tighten, only {sp(C.vio, `${(MINING.late * 100).toFixed(0)}%`)} of</>, 'random negatives still teach: mine the hard ones')} />
    </group>
  );
}
export function TripletMovie() {
  return (
    <CycleMovie<TrK> keys={['hand', 'step', 'mine']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : k === 'step' ? 8.0 : 7.5)}
      name={(k) => (k === 'hand' ? '1 loss by hand' : k === 'step' ? '2 one update' : '3 which negatives teach')}
      cap={(k) => (k === 'hand' ? '1 · Anchor, positive, negative, margin' : k === 'step' ? '2 · The gradient pulls p in and pushes n out' : '3 · Easy negatives give zero loss; hard ones do the teaching')}
      render={(k) => (k === 'hand' ? <TriHand /> : k === 'step' ? <TriStep /> : <TriMine />)} />
  );
}

/* ================= 8. ArcFace ================= */
type ArK = 'hand' | 'sweep';
function ArcHand() {
  const t = useSceneTime(), b: Bx = { x0: -4.9, y0: -1.7, w: 3.4, h: 3.4, xr: [-1.2, 1.2], yr: [-1.2, 1.2] }, d = ARC.deg, pl = ARC.plain, ar = ARC.arc;
  const U = (deg: number, r = 1): [number, number] => [bx(b, r * Math.cos(d(deg))), by(b, r * Math.sin(d(deg)))];
  const O: [number, number] = [bx(b, 0), by(b, 0)];
  return (
    <group>
      <Axes b={b} title="three identities and one face, on a circle" grid={false} ts={0.1}>
        <Poly b={b} xy={Array.from({ length: 73 }, (_, i) => [Math.cos((i / 72) * 2 * Math.PI), Math.sin((i / 72) * 2 * Math.PI)] as [number, number])} color="#94a3b8" width={1.5} />
        {ARC.cls.map((c, k) => <group key={k}><Seg a={O} b={U(c)} color={[C.grn, C.blu, C.vio][k]} width={2.5} z={0.1} /><Label position={[U(c, 1.12)[0], U(c, 1.12)[1], 0.1]} size={0.13} color={[C.grn, C.blu, C.vio][k]}>{`id ${k + 1} (${c}°)`}</Label></group>)}
        {t > 0.4 && <Seg a={O} b={U(ARC.xDeg)} color={C.org} width={4} z={0.12} />}
        {t > 0.4 && <Label position={[U(ARC.xDeg, 1.12)[0], U(ARC.xDeg, 1.12)[1], 0.1]} size={0.13} color={C.org}>face (50°)</Label>}
        {t > 6.2 && <Seg a={O} b={U(ARC.cls[0] + 0.5 * 57.2958)} color={C.red} width={3} z={0.11} dashed />}
      </Axes>
      <StepCard position={[CARD - 0.3, 0.5, 0]} tone="rose" title="angle margin by hand (s = 8)" times={[0.4, 1.6, 2.6, 3.8, 5.0, 6.2, 7.4]} rows={rows(
        <>angles to ids: {ARC.theta.map((x) => `${x}°`).join(', ')}</>,
        <>cos: {ARC.cos.map(fx).join(', ')}</>,
        <>logits 8·cos: {pl.z.map(fx).join(', ')}</>,
        <>softmax p(id 1) = {pl.p[0].toFixed(2)}, loss {sp(C.grn, pl.loss.toFixed(2))}</>,
        <>margin: id 1 uses θ + 0.5 rad ({'≈'}28.6°)</>,
        <>logit 8·cos(58.6°) = {sp(C.red, fx(ar.z[0]))}</>,
        <>p(id 1) = {ar.p[0].toFixed(2)}, loss {sp(C.red, ar.loss.toFixed(2))}</>)} />
    </group>
  );
}
function ArcSweep() {
  const t = useSceneTime(), g = T(t, 0.3, 2.2);
  return (
    <group>
      <Label position={[-2.6, 2.0, 0.1]} size={0.14} color={C.ink}>loss on the same face as the margin m (radians) grows</Label>
      {ARC.sweep.map((r, i) => <HBar key={i} x={-4.1} y={1.4 - i * 0.55} w={3.4} v={r.loss * g} max={2.5} color={C.vio} label={`m = ${r.m}`} text={`${r.loss.toFixed(2)}  (p ${r.p[0].toFixed(2)})`} />)}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="why the margin helps" times={[0.6, 2.4, 4.0, 5.4]} rows={rows(
        'm = 0: this face is already right', 'm > 0: right is not enough:', 'the angle to its own id must beat', 'the others by a gap: tight clusters')} />
    </group>
  );
}
export function ArcMovie() {
  return (
    <CycleMovie<ArK> keys={['hand', 'sweep']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.2 : 7.0)}
      name={(k) => (k === 'hand' ? '1 one face by hand' : '2 growing the margin')}
      cap={(k) => (k === 'hand' ? '1 · Add a margin to the true angle, loss jumps' : '2 · Bigger margin, bigger loss until the angle shrinks')}
      render={(k) => (k === 'hand' ? <ArcHand /> : <ArcSweep />)} />
  );
}
