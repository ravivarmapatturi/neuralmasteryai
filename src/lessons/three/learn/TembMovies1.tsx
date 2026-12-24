/**
 * Training embedding models, part 1: pooling, normalisation and cosine, InfoNCE on one query, temperature.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tembStoryData.ts.
 */
import { Curve } from './ProbKit';
import { Axes, Cap, COL, Col, Dot, Label, Chart, Node, R, Story, Tbl, useRow, type Bx, type SceneDef } from './TembKit';
import {
  I_COS, I_E, I_LOSS, I_NAME, I_P, I_PUSH, I_TAU, I_Z, N_A, N_B, N_Q, N_QN, N_ROWS, N_SCALE, P_CLS, P_CMP, P_LAST, P_MEAN, P_MEAN_WRONG, P_PAD, P_SUMS, P_TOK, P_VEC, TAUS, UNIFORM_LOSS,
  f2, f3, f4, nt, vec,
} from './tembStoryData';

const sg = (x: number) => (x >= 0 ? `+${f3(x)}` : `−${f3(-x)}`);

/* ================= 1. pooling ================= */
const rowsPool = [
  '"[CLS] reset my password [EOS]": 5 positions, 3 numbers each (made up)',
  `mean pooling: add the five vectors, divide by ${P_VEC.length}`,
  `sums (${P_SUMS.map((x) => nt(x, 1)).join(', ')}) ÷ ${P_VEC.length} = ${vec(P_MEAN)}`,
  `[CLS] pooling: take position 1 = ${vec(P_CLS)}`,
  `last-token pooling: take position 5 = ${vec(P_LAST)}`,
  `with ${P_PAD} padding slots the mean still divides by ${P_VEC.length}, not ${P_VEC.length + P_PAD}`,
  `dividing by ${P_VEC.length + P_PAD} would shrink it to ${vec(P_MEAN_WRONG)}`,
  `cos with "reset": ${P_CMP.map((c) => `${c.name} ${f3(c.cos)}`).join(', ')}`,
];
function PoolPic() {
  const { on } = useRow();
  const fill = (i: number) => (on(1) && i < 5 ? '#dbeafe' : '#f1f5f9');
  return (
    <group>
      <Tbl x={-4.1} top={1.55} cw={0.6} ch={0.27} size={0.1} head={['x', 'y', 'z']} side={P_TOK} rows={P_VEC.map((v) => v.map((x) => nt(x, 1)))} fill={(i) => (on(3) && i === 0 ? '#bbf7d0' : on(4) && i === 4 ? '#fde68a' : fill(i))} />
      {on(2) && <Tbl x={-4.1} top={-0.05} cw={0.6} ch={0.27} size={0.1} side={['mean']} rows={[P_MEAN.map((x) => nt(x, 2))]} fill={() => '#bfdbfe'} />}
      {on(3) && <Tbl x={-4.1} top={-0.35} cw={0.6} ch={0.27} size={0.1} side={['CLS']} rows={[P_CLS.map((x) => nt(x, 1))]} fill={() => '#bbf7d0'} />}
      {on(4) && <Tbl x={-4.1} top={-0.65} cw={0.6} ch={0.27} size={0.1} side={['last']} rows={[P_LAST.map((x) => nt(x, 1))]} fill={() => '#fde68a'} />}
      {on(7) && P_CMP.map((c, i) => <group key={c.name}><R x={-2.0} y={0.55 - i * 0.55} w={Math.max(0.02, c.cos * 1.2)} h={0.22} color={[COL.blu, COL.grn, COL.amb][i]} opacity={0.85} z={0.06} /><Label position={[-2.0, 0.86 - i * 0.55, 0.1]} size={0.095} color={COL.ink} anchorX="left">{`${c.name} ${f2(c.cos, 2)}`}</Label></group>)}
      {on(7) && <Cap x={-1.4} y={1.4} size={0.1} color={COL.slate}>cosine with "reset"</Cap>}
      {on(5) && <Cap x={-3.0} y={-1.15} size={0.1} color={COL.org}>{`padding is masked: divide by ${P_VEC.length}, not ${P_VEC.length + P_PAD}`}</Cap>}
    </group>
  );
}
const rowsPoolGen = [
  'mean: every real position counts equally, padding is masked out',
  'CLS: one position, trained to summarise the text',
  'last token: under causal attention it alone has read all the text',
  'same weights, different pooling = a different vector space',
  'so use the pooling the model was trained with, on both sides',
  'always d numbers, whether the text has 10 tokens or 500',
];
function PoolGenPic() {
  const { on } = useRow();
  const strips = [{ n: 'mean', hit: [1, 1, 1, 1, 1], c: COL.blu }, { n: 'CLS', hit: [1, 0, 0, 0, 0], c: COL.grn }, { n: 'last token', hit: [0, 0, 0, 0, 1], c: COL.amb }];
  return (
    <group>
      {strips.map((s, i) => (
        <group key={s.n}>
          <Label position={[-4.7, 1.3 - i * 0.75, 0.1]} size={0.11} color={s.c} anchorX="left">{s.n}</Label>
          {on(i) && P_TOK.map((t, j) => <Node key={t} x={-3.2 + j * 0.85} y={1.3 - i * 0.75} w={0.78} h={0.34} label={t === '[CLS]' || t === '[EOS]' ? t : t.slice(0, 5)} color={s.hit[j] ? s.c : '#cbd5e1'} fill={s.hit[j] ? '#ffffff' : '#f8fafc'} size={0.09} lcolor={s.hit[j] ? s.c : '#94a3b8'} />)}
        </group>
      ))}
      {on(2) && <Cap x={-2.4} y={-0.7} size={0.1} color={COL.slate}>coloured boxes feed the one vector the search uses</Cap>}
      {on(5) && <Cap x={-2.4} y={-1.1} size={0.11} color={COL.org}>a 10-token and a 500-token text both give d numbers</Cap>}
    </group>
  );
}
export const poolDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One sentence, pooled three ways', name: '1 one sentence', title: 'mean, [CLS], last token', tone: 'amber', rows: rowsPool, Pic: PoolPic },
  { k: 'gen', cap: '2 · The general view: which positions feed the vector', name: '2 which positions', title: 'pooling and padding', tone: 'violet', rows: rowsPoolGen, Pic: PoolGenPic },
];

/* ================= 2. normalisation and cosine ================= */
const [RA, RB] = N_ROWS;
const rowsNorm = [
  `query q = ${vec(N_Q)}; |q| = √(${N_Q.map((x) => nt(x * x, 4)).join(' + ')}) = ${f4(N_QN)}`,
  `A = ${vec(N_A, 1)} short, B = ${vec(N_B, 1)} long (made up)`,
  `q · A = ${N_Q.map((x, i) => nt(x * N_A[i], 3)).join(' + ')} = ${f3(RA.dot)}; |A| = ${f4(RA.norm)}`,
  `q · B = ${N_Q.map((x, i) => nt(x * N_B[i], 3)).join(' + ')} = ${f3(RB.dot)}; |B| = ${f4(RB.norm)}`,
  `raw dot: B ${f3(RB.dot)} beats A ${f3(RA.dot)}`,
  `cosine = dot ÷ (|q| |A|): A ${f3(RA.cos)}; B ${f3(RB.cos)}`,
  'by cosine A is the closer direction; B only scored high by being long',
  `unit-length vectors: plain dot gives ${f3(RA.unitDot)} and ${f3(RB.unitDot)}`,
];
function NormPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-4.1} y={1.55} size={0.1} color={COL.slate}>raw dot product</Cap>
      <Cap x={-1.5} y={1.55} size={0.1} color={COL.slate}>cosine</Cap>
      {on(2) && <Col x={-4.7} y0={-1.2} w={0.5} h={RA.dot * 1.3} color={COL.blu} text={f2(RA.dot, 2)} name="A" size={0.1} />}
      {on(3) && <Col x={-3.9} y0={-1.2} w={0.5} h={RB.dot * 1.3} color={COL.org} text={f2(RB.dot, 2)} name="B" size={0.1} />}
      {on(5) && <Col x={-2.2} y0={-1.2} w={0.5} h={RA.cos * 2.2} color={COL.blu} text={f2(RA.cos, 3)} name="A" size={0.1} />}
      {on(5) && <Col x={-1.4} y0={-1.2} w={0.5} h={RB.cos * 2.2} color={COL.org} text={f2(RB.cos, 3)} name="B" size={0.1} />}
      {on(4) && <Cap x={-4.3} y={-1.75} size={0.1} color={COL.org}>dot: B first</Cap>}
      {on(6) && <Cap x={-1.8} y={-1.75} size={0.1} color={COL.blu}>cosine: A first</Cap>}
    </group>
  );
}
const rowsNormGen = [
  `scale doc A by ${N_SCALE.map((s) => s.k).join(', ')}: dot ${N_SCALE.map((s) => f3(s.dot)).join(', ')}`,
  `the cosine stays ${N_SCALE.map((s) => f3(s.cos)).join(', ')}`,
  'an unnormalised dot rewards long vectors (and often long texts)',
  'unit vectors sit on a sphere; cosine is the angle, −1 to 1',
  'unit vectors: |a − b|² = 2 − 2 cos, so nearest = highest cosine',
  'so one normalised index serves dot, cosine and distance search alike',
];
function NormGenPic() {
  const { on } = useRow();
  return (
    <group>
      {N_SCALE.map((s, i) => (
        <group key={s.k}>
          {on(0) && <Col x={-4.9 + i * 0.75} y0={-1.2} w={0.5} h={s.dot * 0.85} color={COL.blu} text={f2(s.dot, 2)} name={`×${s.k}`} size={0.1} />}
          {on(1) && <Col x={-2.5 + i * 0.75} y0={-1.2} w={0.5} h={s.cos * 2} color={COL.grn} text={f2(s.cos, 3)} name={`×${s.k}`} size={0.1} />}
        </group>
      ))}
      <Cap x={-4.1} y={1.4} size={0.1} color={COL.blu}>dot grows with length</Cap>
      <Cap x={-1.7} y={1.4} size={0.1} color={COL.grn}>cosine does not</Cap>
    </group>
  );
}
export const normDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One query, a short and a long document', name: '1 two documents', title: 'dot against cosine', tone: 'amber', rows: rowsNorm, Pic: NormPic },
  { k: 'gen', cap: '2 · The general view: length drops out', name: '2 scaling', title: 'why we normalise', tone: 'violet', rows: rowsNormGen, Pic: NormGenPic },
];

/* ================= 3. InfoNCE on one query ================= */
const I_SUM = I_E.reduce((a, b) => a + b, 0);
const rowsInfo = [
  `cosines (made up): ${I_COS.map((c) => nt(c)).join(', ')}`,
  `divide by τ = ${I_TAU}: logits ${I_Z.map((z) => nt(z, 1)).join(', ')}`,
  `exp, shifted so the largest is 1: ${I_E.map((e) => nt(e, 4)).join(', ')}`,
  `sum = ${f4(I_SUM)}`,
  `p(positive) = 1 ÷ ${f4(I_SUM)} = ${f4(I_P[0])}`,
  `loss = −ln ${f4(I_P[0])} = ${f4(I_LOSS)}`,
  `push (p; −1 for the positive): ${I_PUSH.map((p) => sg(p)).join(', ')}`,
  'the hard negative takes nearly all the push; easy ones add little',
];
function InfoPic() {
  const { on } = useRow();
  const cols = [COL.grn, COL.red, COL.slate, COL.slate];
  return (
    <group>
      <Tbl x={-4.3} top={1.4} cw={[0.62, 0.62, 0.7, 0.7, 0.66]} ch={0.3} size={0.1} head={['cos', '÷ τ', 'exp', 'p', 'push']} side={I_NAME}
        rows={I_COS.map((c, i) => [nt(c, 2), nt(I_Z[i], 1), nt(I_E[i], 4), nt(I_P[i], 4), sg(I_PUSH[i])])}
        show={(_, j) => on([0, 1, 2, 4, 6][j])} fill={(i) => (i === 0 ? '#dcfce7' : i === 1 ? '#fee2e2' : '#f8fafc')} color={(i) => cols[i]} />
      {on(5) && <Cap x={-2.6} y={-0.2} size={0.13} color={COL.org}>{`loss = −ln p(positive) = ${f3(I_LOSS)}`}</Cap>}
      {on(3) && I_P.map((p, i) => <R key={i} x={-4.7 + i * 0.35} y={-1.7} w={0.26} h={Math.max(p * 0.9, 0.01)} color={cols[i]} opacity={0.85} z={0.06} />)}
      {on(3) && <Cap x={-3.7} y={-1.85} size={0.085} color={COL.slate}>p of each candidate</Cap>}
    </group>
  );
}
const LB: Bx = { x0: -4.7, y0: -1.2, w: 3.3, h: 2.5, xr: [0.01, 1], yr: [0, 4.6] };
const rowsInfoGen = [
  'loss = −ln p(positive), a softmax over positive and negatives',
  `if all ${I_COS.length} candidates tie, p = 1/${I_COS.length} and the loss is ln ${I_COS.length} = ${f4(UNIFORM_LOSS)}`,
  `this example, p = ${f3(I_P[0])}: loss ${f3(I_LOSS)}`,
  'p = 1 would give 0; it never gets there, it always wants more gap',
  'batch loss = mean over queries; symmetric also scores documents',
  'τ divides every logit alike: it changes sharpness, not order',
];
function InfoGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={LB} title="loss = −ln p(positive)" xl="p(positive)" xt={[0, 0.25, 0.5, 0.802, 1]} yt={[0, 1, 2, 3, 4]} ts={0.085}>
        <Curve b={LB} f={(p) => -Math.log(Math.max(p, 0.01))} color={COL.blu} />
        {on(1) && <Dot p={[LB.x0 + ((1 / I_COS.length - 0.01) / 0.99) * LB.w, LB.y0 + (UNIFORM_LOSS / 4.6) * LB.h]} color={COL.slate} r={0.07} />}
        {on(2) && <Dot p={[LB.x0 + ((I_P[0] - 0.01) / 0.99) * LB.w, LB.y0 + (I_LOSS / 4.6) * LB.h]} color={COL.org} r={0.08} />}
      </Axes>
      {on(1) && <Cap x={-3.7} y={-2.2} size={0.095} color={COL.slate}>grey dot: all tied, ln 4</Cap>}
    </group>
  );
}
export const infoDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · InfoNCE on one query and four candidates', name: '1 one query', title: 'cosines to loss', tone: 'amber', rows: rowsInfo, Pic: InfoPic },
  { k: 'gen', cap: '2 · The general view: the loss against p', name: '2 the curve', title: 'what the loss rewards', tone: 'violet', rows: rowsInfoGen, Pic: InfoGenPic },
];

/* ================= 4. temperature ================= */
const T1 = TAUS[0], T3 = TAUS[2], T5 = TAUS[4], T6 = TAUS[5];
const rowsTau = [
  `same cosines ${I_COS.map((c) => nt(c)).join(', ')}; only τ changes`,
  `τ = 1: logits = cosines, p(positive) = ${f3(T1.p[0])}, loss ${f3(T1.loss)}`,
  `τ = 0.2: logits ${T3.z.map((z) => nt(z, 2)).join(', ')}; p = ${f3(T3.p[0])}, loss ${f3(T3.loss)}`,
  `τ = 0.05: logits ${T5.z.map((z) => nt(z, 1)).join(', ')}; p = ${f3(T5.p[0])}, loss ${f3(T5.loss)}`,
  `τ = 0.02: p = ${f3(T6.p[0])}, loss ${f3(T6.loss)}`,
  `hard negative's share of the push: τ = 1 ${f3(T1.hardShare)}, τ = 0.2 ${f3(T3.hardShare)}`,
  `τ = 0.05 ${f4(T5.hardShare)}, τ = 0.02 ${f4(T6.hardShare)}`,
  'big τ: every negative counts; small τ: only the hardest does',
];
function TauPic() {
  const { on } = useRow();
  const x0 = -4.7, W = 0.72;
  return (
    <group>
      <Cap x={-2.8} y={1.7} size={0.1} color={COL.slate}>p(positive), same cosines, different τ</Cap>
      {TAUS.map((r, i) => (on(1 + Math.min(i, 3)) ? <Col key={r.tau} x={x0 + i * W + 0.3} y0={-1.1} w={0.5} h={r.p[0] * 2.6} color={COL.grn} text={f2(r.p[0], 2)} name={`τ ${nt(r.tau)}`} size={0.09} /> : null))}
      {on(5) && <Cap x={-2.8} y={-1.7} size={0.095} color={COL.org}>smaller τ: the loss only listens to the hardest negative</Cap>}
    </group>
  );
}
const TB: Bx = { x0: -4.7, y0: -1.1, w: 3.4, h: 2.3, xr: [0, 5], yr: [0, 1.2] };
const rowsTauGen = [
  ...TAUS.map((r) => `τ ${nt(r.tau)}: p ${f3(r.p[0])}, loss ${f3(r.loss)}, hard share ${f3(r.hardShare)}`),
  'too large: loss stays high even when the order is right',
  'too small: one false negative dominates the whole push',
  'models use about 0.02 to 0.1, or learn τ during training',
];
function TauGenPic() {
  const { on } = useRow();
  const tk = TAUS.map((r, i): [number, string] => [i, nt(r.tau)]);
  return (
    <group>
      <Chart b={TB} title="loss and hard-negative share against τ" xl="τ" xt={tk} yt={[0, 0.5, 1]}
        series={[{ xy: TAUS.map((r, i) => [i, Math.min(r.loss, 1.2)] as [number, number]), color: COL.blu }, { xy: TAUS.map((r, i) => [i, r.hardShare] as [number, number]), color: COL.red }]} />
      {on(6) && <Cap x={-3.0} y={-1.75} size={0.095} color={COL.blu}>blue: loss. red: hard-negative share of the push</Cap>}
    </group>
  );
}
export const tauDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The same cosines at six temperatures', name: '1 same cosines', title: 'what τ does', tone: 'amber', rows: rowsTau, Pic: TauPic },
  { k: 'gen', cap: '2 · The general view: loss and focus against τ', name: '2 the sweep', title: 'soft against sharp', tone: 'violet', rows: rowsTauGen, Pic: TauGenPic },
];

export const PoolMovie = () => <Story defs={poolDefs} />;
export const NormMovie = () => <Story defs={normDefs} />;
export const InfoMovie = () => <Story defs={infoDefs} />;
export const TauMovie = () => <Story defs={tauDefs} />;
