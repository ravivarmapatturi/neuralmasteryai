/**
 * Generative models, part A: what generating means, autoregressive, the VAE encoder and reparameterisation, the ELBO.
 * Every movie starts with the arithmetic on ONE example; every number comes from gmStoryData.ts.
 */
import { Arrow, Axes, B2, Bar, CELLCOL, COL, Dot, GRPCOL, Label, Mv, Pts, R, Scatter, Seg, Slab, T, bx, by, card, phiN, seq, sp, useSceneTime, type Bx } from './GenKit';
import { Curve, Poly } from './ProbKit';
import { AR, CELL_NAME, COUNTS, CUM, DATA, N, NEW_PTS, PCELL, SAMPLE1, S_STAR, KL_CASES, VAE, elboAt, n2, n3, sg2, sg3 } from './gmStoryData';

const cellOfName = (c: number) => CELL_NAME[c];

/* ================= 1. what generating means ================= */
type IK = 'hand' | 'plot' | 'views';
function IntroHand() {
  const t = useSceneTime(), bxr = -1.2, by0 = -1.5, H = 2.7;
  const seg = (c: number) => ({ lo: (CUM[c - 1] ?? 0), hi: CUM[c] });
  const showU = t >= 5.4, showNew = t >= 6.6;
  return (
    <group>
      <Scatter title="12 training points">
        {[0, 1, 2, 3].map((c) => {
          const a = c < 2 ? 0 : 1, b = c % 2; // a: x1 side, b: x2 side
          return t >= 1.2 ? <R key={c} x={bx(B2, a === 0 ? -3 : 0)} y={by(B2, b === 0 ? -3 : 0)} w={B2.w / 2} h={B2.h / 2} color={CELLCOL[c]} opacity={0.1} z={0.02} /> : null;
        })}
        {t >= 1.2 && [0, 1, 2, 3].map((c) => <Label key={c} position={[bx(B2, c < 2 ? -1.55 : 1.55), by(B2, c % 2 === 0 ? -2.6 : 2.45), 0.1]} size={0.12} color={CELLCOL[c]}>{`${cellOfName(c)}: ${COUNTS[c]}`}</Label>)}
        <Pts pts={DATA} color={(i) => GRPCOL[DATA[i].g]} />
        {showNew && <Pts pts={[SAMPLE1]} color="#0f172a" r={0.12} hollow />}
      </Scatter>
      <Label position={[-0.6, 1.45, 0.1]} size={0.12} color="#334155">cell probabilities, stacked</Label>
      {t >= 2.6 && [0, 1, 2, 3].map((c) => {
        const s = seg(c), on = T(t, 2.6 + c * 0.35, 3.0 + c * 0.35);
        return (
          <group key={c}>
            <R x={bxr - 0.1} y={by0 + s.lo * H * on} w={0.5} h={(s.hi - s.lo) * H * on} color={CELLCOL[c]} opacity={0.75} z={0.05} />
            {on > 0.9 && <Label position={[bxr + 0.5, by0 + ((s.lo + s.hi) / 2) * H, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`${cellOfName(c)}  ${n3(PCELL[c])}`}</Label>}
          </group>
        );
      })}
      {showU && <>
        <Seg a={[bxr - 0.3, by0 + SAMPLE1.u * H]} b={[bxr + 0.5, by0 + SAMPLE1.u * H]} color="#0f172a" width={2.6} z={0.12} />
        <Label position={[bxr - 0.35, by0 + SAMPLE1.u * H, 0.1]} size={0.12} color="#0f172a" anchorX="right">{`u = ${n2(SAMPLE1.u)}`}</Label>
      </>}
      {card('learn p(x) by counting', [
        `count points per cell: ${COUNTS.join(', ')} (of ${N})`, `p(cell) = count ÷ ${N}`, <>{`p(${cellOfName(0)}) = ${COUNTS[0]} ÷ ${N} = `}{sp(COL.red, n3(PCELL[0]))}</>,
        `stack them: ${CUM.map((c) => n2(c)).join(', ')}`, `draw u = ${n2(SAMPLE1.u)} (uniform 0 to 1)`, <>{`u lands in cell `}{sp(COL.red, cellOfName(SAMPLE1.cell))}</>, `new point near (${sg2(SAMPLE1.x)}, ${sg2(SAMPLE1.y)})`,
      ], [1.0, 1.6, 2.2, 3.4, 5.2, 5.8, 6.8], 'amber', 0.1)}
    </group>
  );
}
function IntroPlot() {
  const t = useSceneTime(), k = Math.floor(T(t, 0.6, 7.0) * NEW_PTS.length);
  const newC = [0, 1, 2, 3].map((c) => NEW_PTS.filter((p) => p.c === c).length);
  return (
    <group>
      <Scatter title="training (filled) and new samples (rings)">
        <Pts pts={DATA} color={(i) => GRPCOL[DATA[i].g]} />
        <Pts pts={NEW_PTS} color={(i) => CELLCOL[NEW_PTS[i].c]} r={0.1} upto={k} hollow />
      </Scatter>
      <Label position={[-1.8, 1.0, 0.1]} size={0.12} color="#475569" anchorX="left">more draws, the same shape</Label>
      <Label position={[-1.8, 0.75, 0.1]} size={0.12} color="#475569" anchorX="left">as the data: this is the goal.</Label>
      {card('12 new draws vs the data', [`cell   data   new`, ...[0, 1, 2, 3].map((c) => `${cellOfName(c)}      ${String(COUNTS[c]).padStart(2)}     ${String(newC[c]).padStart(2)}`), `sampling noise: new counts differ`], seq(3.0, 0.8, 6), 'teal', 0.1)}
    </group>
  );
}
function IntroViews() {
  const t = useSceneTime();
  const rows = [
    { n: 'autoregressive', c: '#2563eb', d: 'p(x) = product of conditionals, one piece at a time' },
    { n: 'VAE', c: '#16a34a', d: 'code z, then a decoder; trained with a bound' },
    { n: 'GAN', c: '#dc2626', d: 'a generator trained to fool a critic; no p(x)' },
    { n: 'normalizing flow', c: '#d97706', d: 'one invertible map from noise; exact p(x)' },
    { n: 'diffusion', c: '#7c3aed', d: 'learn to undo noise, step by step' },
  ];
  return (
    <group>
      <Label position={[-2.0, 1.38, 0.1]} size={0.13} color="#334155">five ways to describe p(x), overview</Label>
      {rows.map((r, i) => (T(t, 0.4 + i * 0.9, 1.0 + i * 0.9) > 0 ? (
        <group key={r.n}>
          <Slab x={-4.9} y={0.95 - i * 0.62 - 0.22} w={1.5} h={0.44} color={r.c} label={r.n} size={0.12} />
          <Label position={[-3.25, 0.95 - i * 0.62, 0.1]} size={0.115} color={COL.ink} anchorX="left" maxWidth={4.6}>{r.d}</Label>
        </group>
      ) : null))}
      {card('same job, five recipes', ['learn the data distribution', 'then draw new points from it', 'this lesson: each on our 12 points', 'lesson order: left to right'], seq(2.5, 0.7, 4), 'violet', 0.2)}
    </group>
  );
}
export function IntroMovie() {
  return <Mv<IK> keys={['hand', 'plot', 'views']} dur={{ hand: 9, plot: 9, views: 8 }}
    cap={{ hand: '1 · Count the points in four cells, then draw a number between 0 and 1 to pick a cell: a first generator', plot: '2 · Twelve new draws land where the data lives: that is what a good generator does', views: '3 · Five ways to represent the distribution, the rest of the lesson in one picture (overview)' }}
    names={{ hand: '1 count and draw', plot: '2 new points', views: '3 five recipes' }} render={(k) => (k === 'hand' ? <IntroHand /> : k === 'plot' ? <IntroPlot /> : <IntroViews />)} />;
}

/* ================= 2. autoregressive ================= */
type AK = 'hand' | 'check' | 'cost';
const TREE = { root: [-4.4, 0] as [number, number], n1: [[-2.5, 0.95], [-2.5, -0.95]] as [number, number][], leaf: [[-0.5, 1.4], [-0.5, 0.5], [-0.5, -0.5], [-0.5, -1.4]] as [number, number][] };
function ArHand() {
  const t = useSceneTime();
  const a = AR.a, b = AR.b, leafIdx = a * 2 + b;
  return (
    <group>
      <Label position={[-4.4, 0.4, 0.1]} size={0.12} color={COL.ink}>x1?</Label>
      <Dot p={TREE.root} r={0.1} color="#0f172a" />
      {[0, 1].map((i) => {
        const on = t >= 0.8 + i * 0.4;
        return on ? (
          <group key={i}>
            <Seg a={TREE.root} b={TREE.n1[i]} color={a === i && t >= 5.0 ? COL.red : '#94a3b8'} width={a === i && t >= 5.0 ? 3 : 1.6} />
            <Dot p={TREE.n1[i]} r={0.09} color={CELLCOL[i * 2]} />
            <Label position={[-3.55, TREE.n1[i][1] * 0.45 + (i === 0 ? 0.14 : -0.14), 0.1]} size={0.12} color={COL.ink}>{`${i === 0 ? 'L' : 'R'}  ${n2(AR.p1[i])}`}</Label>
          </group>
        ) : null;
      })}
      {[0, 1, 2, 3].map((c) => {
        const a2 = c >> 1, b2 = c & 1, on = t >= 2.0 + c * 0.35, chosen = t >= 6.0 && leafIdx === c;
        return on ? (
          <group key={c}>
            <Seg a={TREE.n1[a2]} b={TREE.leaf[c]} color={chosen ? COL.red : '#94a3b8'} width={chosen ? 3 : 1.4} />
            <Dot p={TREE.leaf[c]} r={0.09} color={CELLCOL[c]} />
            <Label position={[-1.55, (TREE.n1[a2][1] + TREE.leaf[c][1]) / 2 + (b2 === 0 ? 0.14 : -0.14), 0.1]} size={0.11} color="#475569">{n2(AR.cond[a2][b2])}</Label>
            {t >= 3.6 && <Label position={[-0.3, TREE.leaf[c][1], 0.1]} size={0.12} color={COL.ink} anchorX="left">{`${cellOfName(c)}  ${n3(AR.joint[c])}`}</Label>}
          </group>
        ) : null;
      })}
      <Label position={[-3.0, -1.9, 0.1]} size={0.11} color="#64748b">branch labels: p(x1), then p(x2 given x1)</Label>
      {card('chain rule on two coordinates', [
        `p(x1=L) = ${AR.n1[0]} ÷ ${N} = ${n3(AR.p1[0])}`, `p(x2=L | x1=L) = ${COUNTS[0]} ÷ ${AR.n1[0]} = ${n3(AR.cond[0][0])}`, <>{`p(L,L) = ${n3(AR.p1[0])} × ${n3(AR.cond[0][0])} = `}{sp(COL.red, n3(AR.joint[0]))}</>,
        `sample: u1 = ${n2(AR.u1)} vs ${n2(AR.p1[0])} → x1 = ${a === 0 ? 'L' : 'R'}`, `then u2 = ${n2(AR.u2)} vs ${n3(AR.cond[a][0])} → x2 = ${b === 0 ? 'L' : 'R'}`, <>{`new point in cell `}{sp(COL.red, cellOfName(leafIdx))}</>,
      ], [1.0, 2.2, 3.8, 5.0, 5.8, 6.6], 'blue', 0.1)}
    </group>
  );
}
function ArCheck() {
  const t = useSceneTime(), sc = 3.2;
  return (
    <group>
      <Label position={[-2.8, 1.38, 0.1]} size={0.13} color="#334155">chain-rule product vs plain count ÷ 12</Label>
      {[0, 1, 2, 3].map((c) => {
        const y = 0.95 - c * 0.62, g = T(t, 0.5 + c * 0.9, 1.3 + c * 0.9);
        return (
          <group key={c}>
            <Label position={[-4.9, y, 0.1]} size={0.12} color={CELLCOL[c]} anchorX="left">{cellOfName(c)}</Label>
            <Bar x={-4.2} y={y + 0.12} w={AR.joint[c] * sc * g} h={0.2} color={CELLCOL[c]} label={g > 0.9 ? n3(AR.joint[c]) : undefined} />
            <Bar x={-4.2} y={y - 0.12} w={PCELL[c] * sc * g} h={0.2} color="#94a3b8" label={g > 0.9 ? n3(PCELL[c]) : undefined} />
          </group>
        );
      })}
      <Label position={[-1.2, -1.75, 0.1]} size={0.11} color="#64748b">coloured: product of conditionals; grey: direct count</Label>
      {card('every leaf, and the total', [...[0, 1, 2, 3].map((c) => `${cellOfName(c)}: ${n3(AR.p1[c >> 1])} × ${n3(AR.cond[c >> 1][c & 1])} = ${n3(AR.joint[c])}`), <>{'sum = '}{sp(COL.grn, n3(AR.jointCheck))}</>], seq(1.2, 0.9, 5), 'green', 0.1)}
    </group>
  );
}
function ArCost() {
  const t = useSceneTime(), L = (v: number) => Math.log10(v), b: Bx = { x0: -4.8, y0: -1.3, w: 3.2, h: 2.5, xr: [0, 3.2], yr: [0, 3.2] };
  const bars = [{ n: 'toy point', v: 2, c: COL.blu }, { n: '28×28 image', v: 784, c: COL.red }];
  return (
    <group>
      <Axes b={b} title="forward passes to draw one sample" yt={[[0, '1'], [1, '10'], [2, '100'], [3, '1000']]} grid>
        {bars.map((x, i) => {
          const g = T(t, 0.6 + i * 1.2, 1.6 + i * 1.2), h = (by(b, Math.max(0.1, L(x.v))) - by(b, 0)) * g;
          return <group key={x.n}><R x={bx(b, 0.45 + i * 1.35)} y={b.y0} w={0.7} h={h} color={x.c} opacity={0.9} z={0.05} />{g > 0.9 && <Label position={[bx(b, 0.8 + i * 1.35), b.y0 + h + 0.13, 0.1]} size={0.12} color={COL.ink}>{String(x.v)}</Label>}<Label position={[bx(b, 0.8 + i * 1.35), b.y0 - 0.17, 0.1]} size={0.11} color={x.c}>{x.n}</Label></group>;
        })}
      </Axes>
      {card('exact likelihood, in bits', [
        `log2 p(x) = log2 p(x1) + log2 p(x2|x1)`, `average over the 12 points:`, <>{'= '}{sp(COL.grn, `${n2(AR.bits)} bits per point`)}</>, `a model that ignores structure: ${AR.uniformBits} bits (4 equal cells)`, `one pass per coordinate: 2 here, 784 for 28×28`,
      ], [3.6, 4.4, 5.0, 5.8, 6.8], 'teal', 0.1)}
    </group>
  );
}
export function AutoregMovie() {
  return <Mv<AK> keys={['hand', 'check', 'cost']} dur={{ hand: 9, check: 8, cost: 8 }}
    cap={{ hand: '1 · Pick x1 first, then pick x2 given x1: two small draws instead of one big one', check: '2 · Multiplying the two pieces gives back exactly the plain counts, and they add to 1', cost: '3 · The price: one pass per coordinate. The reward: an exact likelihood' }}
    names={{ hand: '1 sample in order', check: '2 the product is p(x)', cost: '3 cost and likelihood' }} render={(k) => (k === 'hand' ? <ArHand /> : k === 'check' ? <ArCheck /> : <ArCost />)} />;
}

/* ================= 3. VAE: encoder and reparameterisation ================= */
type VK = 'hand' | 'bell' | 'space';
const V = VAE;
function VaeHand() {
  const t = useSceneTime(), yy = 0.55;
  return (
    <group>
      <Label position={[-3.2, 1.38, 0.1]} size={0.12} color="#64748b">encoder weights, decoder weights: set by hand (not trained)</Label>
      <Slab x={-4.9} y={yy - 0.3} w={0.85} h={0.6} color="#ea580c" label="x" sub={`(${sg2(V.pt.x)}, ${sg2(V.pt.y)})`} />
      {t >= 0.8 && <><Arrow a={[-4.0, yy]} b={[-3.6, yy]} /><Slab x={-3.55} y={yy - 0.3} w={0.9} h={0.6} color="#2563eb" label="encoder" /></>}
      {t >= 1.8 && <>
        <Arrow a={[-2.65, yy + 0.1]} b={[-2.45, yy + 0.45]} /><Arrow a={[-2.65, yy - 0.1]} b={[-2.45, yy - 0.45]} />
        <Slab x={-2.4} y={yy + 0.25} w={1.05} h={0.4} color="#16a34a" label={`mean ${sg2(V.mu)}`} size={0.11} />
        <Slab x={-2.4} y={yy - 0.65} w={1.05} h={0.4} color="#d97706" label={`σ ${n2(V.sigma)}`} size={0.11} />
      </>}
      {t >= 4.0 && <>
        <Slab x={-1.1} y={yy - 1.05} w={0.7} h={0.4} color="#64748b" label={`ε ${sg2(V.eps)}`} size={0.11} op={0.18} />
        <Arrow a={[-1.3, yy + 0.45]} b={[-0.9, yy + 0.1]} /><Arrow a={[-1.3, yy - 0.45]} b={[-0.9, yy - 0.1]} /><Arrow a={[-0.8, yy - 0.78]} b={[-0.65, yy - 0.28]} />
        <Slab x={-0.85} y={yy - 0.25} w={0.75} h={0.5} color="#7c3aed" label={`z ${sg2(V.z)}`} size={0.12} />
      </>}
      {t >= 6.2 && <><Arrow a={[-0.1, yy]} b={[0.25, yy]} /><Slab x={0.3} y={yy - 0.3} w={1.0} h={0.6} color="#dc2626" label="decoder" sub={`x̂ = (${sg2(V.xhat.x)}, ${sg2(V.xhat.y)})`} /></>}
      {card('encode, then draw z', [
        `mean = 0.5·${sg2(V.pt.x)} + 0.5·${sg2(V.pt.y)} = ${sg2(V.mu)}`, `log σ² = ${V.logvar}  →  σ = e^(${V.logvar / 2}) = ${n3(V.sigma)}`, `draw ε ~ N(0,1): ε = ${sg2(V.eps)}`,
        <>{`z = ${sg2(V.mu)} + ${n3(V.sigma)} × ${sg2(V.eps)} = `}{sp(COL.red, sg3(V.z))}</>, `decoder (set by hand): x̂ = (z, z)`,
      ], [1.0, 2.2, 4.0, 5.0, 6.4], 'violet', -0.85)}
    </group>
  );
}
function VaeBell() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.2, w: 5.7, h: 2.4, xr: [-3, 3], yr: [0, 1] };
  const peak = 1 / (V.sigma * Math.sqrt(2 * Math.PI));
  const f = (x: number) => (phiN((x - V.mu) / V.sigma) / V.sigma) / (peak * 1.15);
  const eps = [V.eps, ...V.prior.slice(0, 5)];
  const k = Math.floor(T(t, 1.0, 6.0) * eps.length);
  return (
    <group>
      <Axes b={b} title="the encoder's answer is a bell, not a point" xt={[-2, -1, 0, 1, 2]} yt={[]} grid>
        <Curve b={b} f={f} color={COL.grn} width={3} />
        <Seg a={[bx(b, V.mu), b.y0]} b={[bx(b, V.mu), by(b, 1)]} color={COL.grn} width={1.4} dashed />
        <Label position={[bx(b, V.mu), by(b, 0.9), 0.1]} size={0.12} color={COL.grn}>{`mean ${sg2(V.mu)}`}</Label>
        {eps.slice(0, k).map((e, i) => <Dot key={i} p={[bx(b, V.mu + V.sigma * e), by(b, 0.04 + i * 0.01)]} r={0.08} color={i === 0 ? COL.red : COL.vio} />)}
      </Axes>
      {card('same x, different ε', [`z = ${sg2(V.mu)} + ${n3(V.sigma)} × ε`, ...eps.slice(0, 5).map((e) => `ε = ${sg2(e).padStart(5)}  →  z = ${sg2(V.mu + V.sigma * e)}`), `why not draw z directly? ε is the`, `random part: z = mean + σε stays smooth`], seq(1.2, 0.9, 8), 'teal', 0.1)}
    </group>
  );
}
function VaeSpace() {
  const t = useSceneTime(), b: Bx = { x0: -1.4, y0: -0.5, w: 2.3, h: 1.3, xr: [-3, 3], yr: [0, 0.5] };
  const k = Math.floor(T(t, 2.4, 6.4) * 8);
  const prior = V.prior.slice(0, 8);
  return (
    <group>
      <Scatter title="decode z ~ N(0,1): points on x̂ = (z, z)">
        <Seg a={[bx(B2, -3), by(B2, -3)]} b={[bx(B2, 3), by(B2, 3)]} color="#cbd5e1" width={1.4} dashed />
        <Pts pts={DATA} color={(i) => GRPCOL[DATA[i].g]} r={0.06} />
        <Pts pts={prior.map((z) => ({ x: z, y: z }))} color="#7c3aed" r={0.1} upto={k} hollow />
      </Scatter>
      <Axes b={b} title="latent axis z" xt={[-2, 0, 2]} yt={[]} grid>
        <Curve b={b} f={phiN} color="#7c3aed" width={2.4} />
        {V.mus.map((m, i) => <Dot key={i} p={[bx(b, m), by(b, 0.03)]} r={0.065} color={GRPCOL[DATA[i].g]} />)}
      </Axes>
      {card('what the space looks like', [`dots: the 12 encoded means`, `curve: the prior N(0,1)`, `new data: draw z, decode it`, `our toy decoder only lands`, `on the line x̂ = (z, z)`], seq(1.0, 1.0, 5), 'amber', 0.1)}
    </group>
  );
}
export function VaeMovie() {
  return <Mv<VK> keys={['hand', 'bell', 'space']} dur={{ hand: 9, bell: 9, space: 9 }}
    cap={{ hand: '1 · One point, encoded to a mean and a spread, then z = mean + σ·ε with a random ε', bell: '2 · The encoder gives a bell: each ε is one point inside it, and the sum stays differentiable', space: '3 · All twelve points in the latent axis, and new points made by decoding draws from the prior' }}
    names={{ hand: '1 encode and draw', bell: '2 the bell', space: '3 latent space' }} render={(k) => (k === 'hand' ? <VaeHand /> : k === 'bell' ? <VaeBell /> : <VaeSpace />)} />;
}

/* ================= 4. ELBO ================= */
type EK = 'hand' | 'kl' | 'trade';
function ElboHand() {
  const t = useSceneTime(), sc = 2.0 / Math.max(V.loss, 1e-6);
  return (
    <group>
      <Scatter title="reconstruction error">
        <Pts pts={[V.pt]} color={COL.org} r={0.12} />
        {t >= 1.6 && <><Pts pts={[V.xhat]} color={COL.vio} r={0.12} hollow /><Seg a={[bx(B2, V.pt.x), by(B2, V.pt.y)]} b={[bx(B2, V.xhat.x), by(B2, V.xhat.y)]} color={COL.red} width={2.2} dashed /></>}
      </Scatter>
      <Label position={[-1.8, 1.0, 0.1]} size={0.12} color="#334155" anchorX="left">one example, two costs added</Label>
      {t >= 2.4 && <Bar x={-1.8} y={0.55} w={V.recon * sc * T(t, 2.4, 3.2)} h={0.34} color={COL.org} label={t > 3.2 ? `recon ${n3(V.recon)}` : undefined} />}
      {t >= 5.6 && <Bar x={-1.8} y={0.05} w={V.kl * sc * T(t, 5.6, 6.4)} h={0.34} color={COL.grn} label={t > 6.4 ? `KL ${n3(V.kl)}` : undefined} />}
      {t >= 7.8 && <Bar x={-1.8} y={-0.6} w={V.loss * sc * T(t, 7.8, 8.4)} h={0.34} color="#0f172a" label={t > 8.4 ? `loss ${n3(V.loss)}` : undefined} />}
      {card('loss = reconstruction + KL', [
        `recon = (x1 − x̂1)² + (x2 − x̂2)²`, `= (${sg2(V.pt.x)} − ${sg2(V.z)})² + (${sg2(V.pt.y)} − ${sg2(V.z)})² = ${n3(V.recon)}`,
        `KL = ½(σ² + mean² − 1 − ln σ²)`, `σ² = ${n3(V.sigma2)}, mean² = ${n3(V.mu * V.mu)}, ln σ² = ${V.logvar}`, `KL = ½(${n3(V.sigma2)} + ${n3(V.mu * V.mu)} − 1 + 1.2) = ${n3(V.kl)}`, <>{`loss = ${n3(V.recon)} + ${n3(V.kl)} = `}{sp(COL.red, n3(V.loss))}</>,
      ], [1.2, 2.4, 4.4, 5.0, 5.8, 7.8], 'rose', 0.1)}
    </group>
  );
}
function ElboKl() {
  const t = useSceneTime(), sc = 1.1;
  return (
    <group>
      <Label position={[-2.6, 1.38, 0.1]} size={0.13} color="#334155">KL = ½(σ² + mean² − 1 − ln σ²): how far from N(0,1)</Label>
      {KL_CASES.map((c, i) => {
        const y = 0.8 - i * 0.75, g = T(t, 0.6 + i * 1.3, 1.4 + i * 1.3);
        return (
          <group key={c.n}>
            <Label position={[-4.9, y + 0.12, 0.1]} size={0.12} color={COL.ink} anchorX="left">{c.n}</Label>
            <Label position={[-4.9, y - 0.12, 0.1]} size={0.1} color="#64748b" anchorX="left">{`½(${n2(c.s * c.s)} + ${n2(c.mu * c.mu)} − 1 − ln ${n2(c.s * c.s)})`}</Label>
            <Bar x={-2.6} y={y} w={c.kl * sc * g} h={0.34} color={i === 0 ? COL.grn : COL.red} label={g > 0.9 ? n3(c.kl) : undefined} />
          </group>
        );
      })}
      {card('what the KL term asks', [`mean 0, σ 1 is the prior itself: KL = 0`, `far-off mean: KL grows with mean²`, `tiny σ: ln σ² is very negative → big KL`, `KL pulls every bell toward N(0,1)`], seq(1.4, 1.3, 4), 'green', 0.1)}
    </group>
  );
}
function ElboTrade() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 5.7, h: 2.5, xr: [0.1, 1.2], yr: [0, 6] };
  const to = 0.1 + 1.1 * T(t, 0.5, 5.0), at = elboAt(S_STAR);
  return (
    <group>
      <Axes b={b} title="loss for the same x and mean, as the spread σ changes" xl="σ" xt={[0.2, 0.4, 0.6, 0.8, 1.0, 1.2]} yt={[0, 2, 4, 6]} grid>
        <Curve b={b} f={(s) => elboAt(s).rec} to={to} color={COL.org} width={2.6} />
        <Curve b={b} f={(s) => elboAt(s).kl} to={to} color={COL.grn} width={2.6} />
        <Curve b={b} f={(s) => elboAt(s).tot} to={to} color="#0f172a" width={3.2} />
        {t >= 5.4 && <><Seg a={[bx(b, S_STAR), b.y0]} b={[bx(b, S_STAR), by(b, at.tot)]} color={COL.red} width={1.6} dashed /><Dot p={[bx(b, S_STAR), by(b, at.tot)]} r={0.09} color={COL.red} /></>}
        <Label position={[bx(b, 1.18), by(b, 5.5), 0.1]} size={0.11} color={COL.org} anchorX="right">recon (grows with σ)</Label>
        <Label position={[bx(b, 1.18), by(b, 5.0), 0.1]} size={0.11} color={COL.grn} anchorX="right">KL (shrinks with σ)</Label>
        <Label position={[bx(b, 1.18), by(b, 4.5), 0.1]} size={0.11} color="#0f172a" anchorX="right">total</Label>
      </Axes>
      {card('the trade, solved', [
        `recon = ${n2((V.pt.x - V.mu) ** 2 + (V.pt.y - V.mu) ** 2)} + 2σ²   (averaged over ε)`, `KL = ½(σ² + ${n2(V.mu * V.mu)} − 1 − ln σ²)`, `total = ${n2((V.pt.x - V.mu) ** 2 + (V.pt.y - V.mu) ** 2 + 0.5 * (V.mu * V.mu - 1))} + 2.5σ² − ln σ`, `slope 5σ − 1/σ = 0  →  σ = 1/√5`,
        <>{`best σ = `}{sp(COL.red, n3(S_STAR))}{`, total ${n3(at.tot)}`}</>,
      ], [1.0, 1.8, 2.6, 5.4, 6.2], 'violet', 0.1)}
    </group>
  );
}
export function ElboMovie() {
  return <Mv<EK> keys={['hand', 'kl', 'trade']} dur={{ hand: 10, kl: 8, trade: 9 }}
    cap={{ hand: '1 · The training loss on one example: reconstruction error plus KL, both computed from the numbers of the last step', kl: '2 · KL measures distance from the standard bell; four cases', trade: '3 · Reconstruction wants a small σ, KL wants σ near 1: the loss has a best σ in between' }}
    names={{ hand: '1 two costs', kl: '2 the KL term', trade: '3 the trade-off' }} render={(k) => (k === 'hand' ? <ElboHand /> : k === 'kl' ? <ElboKl /> : <ElboTrade />)} />;
}
void Poly;
