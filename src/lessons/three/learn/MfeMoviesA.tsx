/**
 * Matrix-factorization story, part 1: the table, one prediction by hand, the loss, one SGD update.
 * Each scene order: arithmetic on one concrete example (card rows appear), then the picture, then the general view.
 */
import { Arr, Axes, COL, Dot, HBars, Label, Node, Pt, R, Seg, Story, TasteAxes, Txt, VecBox, bx, by, rateFill, useRow, Grid, MB, sp, type Bx, type Sc } from './MfeKit';
import {
  ALPHA_BIG, B, ETA, GAPS, GAP_A, H2, H3, H4, IN, LAM, LOO, MASKED_ALS, MU, N_OBS, NI, NU, PARAMS, PEN_L, R as RT, RMSE_L, SPARSE, SSE_L, UN, UCOL, ICOL, UL, VL, ZERO_FILL, angle, f1, f2, f3, fv, norm, predL,
} from './mfeStoryData';

void ALPHA_BIG; void B; void MU; void Dot; void Seg; void sp; void R; void Axes; void Node;
const known = (u: number) => RT[u].filter((v) => v !== null).length;
const rowTxt = (u: number) => RT[u].map((v) => (v === null ? '?' : String(v))).join(', ');
const NF = (n: number) => n.toLocaleString('en-US');

/* ================= 1. the table ================= */
const r1h = () => [...UN.map((n, u) => `${n}: ${rowTxt(u)}  →  ${known(u)} known`), `${[0, 1, 2, 3].map(known).join(' + ')} = ${N_OBS} known cells`, `${NU * NI} − ${N_OBS} = ${GAPS.length} blanks`, `${GAPS.length} / ${NU * NI} = ${Math.round(SPARSE * 100)}% of the table is missing`];
function H1() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.13} color={COL.ink}>four people rated four topics from 1 to 5; blanks are never-rated</Txt>
      <Grid x={-4.2} top={1.4} cs={0.9} ch={0.5} cells={(u, i) => (RT[u][i] === null ? { t: '?', fill: '#fef3c7', color: COL.amb } : { t: String(RT[u][i]), fill: rateFill(RT[u][i] as number) })} show={(u) => on(u)} hs={0.1} size={0.18} />
      {on(5) && <Txt x={-4.85} y={-0.9} color={COL.amb}>{`${GAPS.length} blanks: these are the cells we want to predict`}</Txt>}
    </group>
  );
}
const r1p = () => [`R: ${NU} × ${NI} = ${NU * NI} cells`, `U: ${NU} users × 2 = ${NU * 2} numbers`, `V: ${NI} items × 2 = ${NI * 2} numbers`, `U and V together: ${PARAMS} numbers`, `known ratings to learn from: ${N_OBS}`, 'toy size: no saving here', `a big table: ${NF(1e6)} × ${NF(1e5)} = ${NF(1e11)} cells`, `k = 64: (${NF(1e6)} + ${NF(1e5)}) × 64 = ${NF(1.1e6 * 64)} numbers`];
function P1() {
  const { on } = useRow();
  const box = (x: number, top: number, w: number, h: number, c: string, t: string, show: boolean) => show && (
    <group>
      <R x={x} y={top - h} w={w} h={h} color={c} opacity={0.35} z={0.04} />
      <Label position={[x + w / 2, top - h / 2, 0.1]} size={0.15} color={COL.ink}>{t}</Label>
    </group>
  );
  return (
    <group>
      {box(-4.8, 1.2, 1.6, 1.6, '#93c5fd', 'R  4 × 4', on(0))}
      {on(0) && <Label position={[-2.95, 0.4, 0.1]} size={0.3} color={COL.ink}>≈</Label>}
      {box(-2.6, 1.2, 0.8, 1.6, '#86efac', 'U  4 × 2', on(1))}
      {on(1) && <Label position={[-1.65, 0.4, 0.1]} size={0.28} color={COL.ink}>×</Label>}
      {box(-1.4, 0.8, 1.6, 0.8, '#fdba74', 'Vᵀ  2 × 4', on(2))}
      {on(0) && <Txt x={-4.8} y={-0.85} size={0.11} color={COL.slate}>each rating is one row of U times one column of Vᵀ</Txt>}
      {on(5) && <Txt x={-4.8} y={-1.25} size={0.12} color={COL.amb}>{`${PARAMS} numbers for ${N_OBS} ratings: no saving yet`}</Txt>}
    </group>
  );
}
const r1g = () => ['rank k = 2: two hidden numbers each', 'rating ≈ u · v = u₁v₁ + u₂v₂', 'learn u and v from the known cells only', 'then fill every blank with u · v', 'nobody says what the numbers mean'];
function G1() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && <Node x={-4.3} y={0.9} w={1.5} h={0.5} label="user vector u" color={COL.blu} fill="#dbeafe" size={0.14} />}
      {on(0) && <Node x={-4.3} y={-0.1} w={1.5} h={0.5} label="item vector v" color={COL.org} fill="#ffedd5" size={0.14} />}
      {on(1) && <Arr a={[-3.5, 0.9]} b={[-2.3, 0.55]} color={COL.slate} />}
      {on(1) && <Arr a={[-3.5, -0.1]} b={[-2.3, 0.35]} color={COL.slate} />}
      {on(1) && <Node x={-1.7} y={0.45} w={1.1} h={0.5} label="u · v" color={COL.vio} fill="#ede9fe" size={0.16} />}
      {on(1) && <Arr a={[-1.15, 0.45]} b={[-0.5, 0.45]} color={COL.slate} />}
      {on(1) && <Node x={0.1} y={0.45} w={1.2} h={0.5} label="rating" color={COL.grn} fill="#dcfce7" size={0.15} />}
      {on(3) && <Txt x={-4.85} y={-1.1} color={COL.slate}>the same u and v are reused for every cell in that row and column</Txt>}
    </group>
  );
}
export function TableMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Count what is known', title: 'the table', tone: 'blue', rows: r1h(), Draw: H1 },
    { key: 'pic', name: '2 the picture', cap: '2 · One table as two thin ones', title: 'sizes', tone: 'teal', rows: r1p(), Draw: P1 },
    { key: 'gen', name: '3 the general view', cap: '3 · Two small vectors per cell', title: 'the idea', tone: 'violet', rows: r1g(), Draw: G1 },
  ];
  return <Story scenes={S} />;
}

/* ================= 2. predict one blank ================= */
const A2 = GAP_A, UAL = UL[A2.u], VTT = VL[A2.i];
const r2h = () => [`Alice u = ${fv(UAL)}`, `TwoTower v = ${fv(VTT)}`, `${f2(UAL[0])} × ${f2(VTT[0])} = ${f3(H2.p1)}`, `${f2(UAL[1])} × ${f2(VTT[1])} = ${f3(H2.p2)}`, `${f3(H2.p1)} + ${f3(H2.p2)} = ${f3(H2.s)}`, `Alice × TwoTower: predicted ${f2(H2.s)} stars`, 'that cell was blank'];
function H2c() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.13} color={COL.ink}>multiply matching entries, then add</Txt>
      <VecBox x={-3.9} y={1.2} v={UAL} name="u" color={COL.blu} fill="#dbeafe" />
      <VecBox x={-3.9} y={0.55} v={VTT} name="v" color={COL.org} fill="#ffedd5" />
      {on(2) && <VecBox x={-3.9} y={-0.2} v={[H2.p1, H2.p2]} name="products" color={COL.vio} fill="#ede9fe" d={3} w={0.9} />}
      {on(4) && <Txt x={-3.9} y={-0.75} size={0.2} color={COL.grn}>{`sum = ${f3(H2.s)}`}</Txt>}
      {on(5) && <Txt x={-4.85} y={-1.3} color={COL.slate}>{`Alice's tastes and TwoTower's tastes line up: ${f1(H2.s)} out of 5`}</Txt>}
    </group>
  );
}
const aAng = angle(UAL), tAng = angle(VTT);
const r2p = () => [`Alice points at ${f1(aAng)}°`, `TwoTower points at ${f1(tAng)}°`, `angle between them: ${f1(aAng - tAng)}°`, `cos of that angle = ${f3(H2.cosUV)}`, `lengths: ${f3(H2.nu)} and ${f3(H2.nv)}`, `${f3(H2.nu)} × ${f3(H2.nv)} × ${f3(H2.cosUV)} = ${f3(H2.nu * H2.nv * H2.cosUV)}`, 'dot = length × length × cos'];
function P2() {
  const { on } = useRow();
  return (
    <group>
      <TasteAxes>
        {on(0) && <Pt v={UAL} label="Alice" kind="u" k={0} arrow dy={0.1} />}
        {on(1) && <Pt v={VTT} label="TwoTower" kind="i" k={2} arrow dy={0.1} />}
      </TasteAxes>
      {on(2) && <Txt x={-1.0} y={0.9} size={0.11} color={COL.slate}>small angle = similar taste</Txt>}
    </group>
  );
}
const GN = ['Alice × TwoTower', 'Bob × GraphRAG', 'Charlie × Algebra', 'Diana × VecSearch'];
const r2g = () => ['the four blanks, predicted:', ...GAPS.map((g, k) => `${GN[k]}  ${f2(predL(g.u, g.i))}`), 'two blanks fall below 1 star: the model has no floor', 'show them clipped to 1..5'];
function G2() {
  const { on } = useRow();
  return (
    <group>
      <Grid x={-4.2} top={1.4} cs={0.9} ch={0.5} cells={(u, i) => (RT[u][i] === null ? { t: f2(predL(u, i)), fill: predL(u, i) < 1 ? '#fecaca' : '#fde68a', color: COL.ink } : { t: String(RT[u][i]), fill: rateFill(RT[u][i] as number) })}
        show={(u, i) => RT[u][i] !== null || on(1 + GAPS.findIndex((g) => g.u === u && g.i === i))} hs={0.1} size={0.15} />
      {on(5) && <Txt x={-4.85} y={-0.9} color={COL.red}>red cells: predicted below the 1-star floor</Txt>}
    </group>
  );
}
export function PredictMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Fill one blank: a dot product', title: 'Alice × TwoTower', tone: 'blue', rows: r2h(), Draw: H2c },
    { key: 'pic', name: '2 the picture', cap: '2 · The same number as an angle', title: 'two arrows', tone: 'amber', rows: r2p(), Draw: P2 },
    { key: 'gen', name: '3 the general view', cap: '3 · All four blanks', title: 'the filled table', tone: 'violet', rows: r2g(), Draw: G2 },
  ];
  return <Story scenes={S} />;
}

/* ================= 3. the loss ================= */
const NAME_I = (i: number) => IN[i];
const r3h = () => ["Alice's known ratings against her vector", ...H3.alice.map((x) => `${NAME_I(x.i)}: ${x.r} − ${f3(x.p)} = ${f3(x.e)}, squared ${f3(x.e2)}`), `Alice's squared errors add to ${f3(H3.aliceSum)}`, `all ${N_OBS} known cells: ${f3(H3.sseHand)}`, `penalty: ${LAM} × ${f3(H3.sumNorm)} = ${f3(H3.penHand)}`, `loss = ${f3(H3.sseHand)} + ${f3(H3.penHand)} = ${f3(H3.total)}`];
function H3c() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>each cell: rating / predicted (blank cells have nothing to compare)</Txt>
      <Grid x={-4.3} top={1.4} cs={1.0} ch={0.5} cells={(u, i) => (RT[u][i] === null ? { t: '–', fill: '#f1f5f9', color: COL.slate } : { t: `${RT[u][i]} / ${f2(H3.rows.find((x) => x.u === u && x.i === i)!.p)}`, fill: u === 0 ? '#dbeafe' : '#f8fafc' })}
        show={(u) => (u === 0 ? on(1) : on(5))} hs={0.1} size={0.12} />
      {on(4) && <Txt x={-4.85} y={-0.85} color={COL.blu}>{`Alice's row: ${f3(H3.aliceSum)}`}</Txt>}
      {on(7) && <Txt x={-4.85} y={-1.3} size={0.16} color={COL.grn}>{`loss ${f3(H3.total)}`}</Txt>}
    </group>
  );
}
const big = H3.rows.reduce((a, b) => (b.e2 > a.e2 ? b : a)), small = H3.rows.reduce((a, b) => (b.e2 < a.e2 ? b : a));
const r3p = () => [`largest: ${f3(big.e2)}  (${UN[big.u]} × ${NAME_I(big.i)})`, `smallest: ${f3(small.e2)}  (${UN[small.u]} × ${NAME_I(small.i)})`, 'blank cells: no rating, so no error', `fit part: ${f3(H3.sseHand)}`, `penalty part: ${f3(H3.penHand)}`, `RMSE of the fit: ${f3(RMSE_L)}`, `penalty is ${f1(H3.penHand / H3.sseHand)} times the fit error`];
function P3() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>squared error of every known cell (darker = bigger)</Txt>
      <Grid x={-4.3} top={1.4} cs={1.0} ch={0.5} cells={(u, i) => (RT[u][i] === null ? { t: '–', fill: '#f1f5f9', color: COL.slate } : (() => { const e2 = H3.rows.find((x) => x.u === u && x.i === i)!.e2; return { t: f3(e2), fill: `rgb(254,${Math.round(240 - 340 * e2)},${Math.round(240 - 340 * e2)})` }; })())}
        show={() => on(0)} hs={0.1} size={0.13} />
      {on(3) && <Txt x={-4.85} y={-0.85} color={COL.slate}>{`fit ${f3(H3.sseHand)}   penalty ${f3(H3.penHand)}`}</Txt>}
    </group>
  );
}
const r3g = () => ['hide one known rating, refit, predict it', `always guess the mean ${f1(MU)}: ${f3(B.looMu)}`, ...LOO.map((l) => `λ = ${l.lam}: error ${f3(l.mae)}`), `blanks as zeros: every blank → ${f2(ZERO_FILL.mean)}`, `known cells only: blanks → ${MASKED_ALS.gapPred.map((p) => f2(p)).join(', ')}`, 'λ = 0.1 loses to the mean; λ = 1 wins'];
function G3() {
  const { on } = useRow();
  const items = [{ label: 'guess 3.5', v: B.looMu, text: f3(B.looMu), color: COL.slate }, ...LOO.map((l, k) => ({ label: `λ = ${l.lam}`, v: l.mae, text: f3(l.mae), color: [COL.red, COL.amb, COL.grn][k] }))];
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.12} color={COL.ink}>average error when a known rating is hidden (12 hold-outs)</Txt>
      <HBars x={-4.85} top={1.35} w={4.7} items={items} max={3.6} bh={0.34} gap={0.22} size={0.13} labW={1.2} show={(i) => (on(Math.min(1 + i, 4)) ? 1 : 0)} />
      {on(5) && <Txt x={-4.85} y={-0.95} size={0.11} color={COL.slate}>{`blanks as zeros: fits known cells (${f3(ZERO_FILL.obsRmse)})`}</Txt>}
      {on(5) && <Txt x={-4.85} y={-1.2} size={0.11} color={COL.slate}>{`but believes every blank is ${f2(ZERO_FILL.mean)}`}</Txt>}
    </group>
  );
}
export function LossMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · Squared errors, then the penalty', title: 'the loss', tone: 'blue', rows: r3h(), Draw: H3c },
    { key: 'pic', name: '2 the picture', cap: '2 · Where the error sits', title: 'error map', tone: 'rose', rows: r3p(), Draw: P3 },
    { key: 'gen', name: '3 the general view', cap: '3 · Why λ and known-only', title: 'hold-outs', tone: 'violet', rows: r3g(), Draw: G3 },
  ];
  return <Story scenes={S} />;
}

/* ================= 4. one SGD update ================= */
const h4 = H4;
const r4h = () => [`pick Alice × Algebra, rating ${h4.o.r}`, `u = ${fv(h4.u)}   v = ${fv(h4.v)}`, `prediction: ${f3(h4.pr.p1)} + ${f3(h4.pr.p2)} = ${f3(h4.p)}`, `error e = ${h4.o.r} − ${f3(h4.p)} = ${f3(h4.e)}`, `e·v = ${fv(h4.ev_u, 3)}, e·u = ${fv(h4.ev_v, 3)}`, `u ← u + ${ETA}(e·v − ${f3(h4.g)}·u) = ${fv(h4.un, 3)}`, `v ← v + ${ETA}(e·u − ${f3(h4.g)}·v) = ${fv(h4.vn, 3)}`, `new prediction ${f3(h4.pn)}, error ${f3(h4.en)}`];
function H4c() {
  const { on } = useRow();
  return (
    <group>
      <Txt x={-4.85} y={1.85} size={0.13} color={COL.ink}>one rating, one nudge to its two vectors</Txt>
      <VecBox x={-4.0} y={1.3} v={h4.u} name="u" color={COL.blu} fill="#dbeafe" />
      <VecBox x={-4.0} y={0.7} v={h4.v} name="v" color={COL.org} fill="#ffedd5" />
      {on(2) && <Txt x={-4.85} y={0.15} color={COL.slate}>{`prediction ${f3(h4.p)} (target ${h4.o.r})`}</Txt>}
      {on(5) && <VecBox x={-4.0} y={-0.4} v={h4.un} name="new u" color={COL.blu} fill="#bfdbfe" d={3} w={0.8} />}
      {on(6) && <VecBox x={-4.0} y={-1.0} v={h4.vn} name="new v" color={COL.org} fill="#fed7aa" d={3} w={0.8} />}
      {on(7) && <Txt x={-4.85} y={-1.55} color={COL.grn}>{`prediction ${f3(h4.p)} → ${f3(h4.pn)}`}</Txt>}
    </group>
  );
}
const B4: Bx = { x0: -4.9, y0: -1.7, w: 3.5, h: 3.4, xr: [0, 0.6], yr: [0, 0.6] };
const r4p = () => [`u moved by (+${f3(h4.un[0] - h4.u[0])}, +${f3(h4.un[1] - h4.u[1])})`, `v moved by (+${f3(h4.vn[0] - h4.v[0])}, +${f3(h4.vn[1] - h4.v[1])})`, 'each moves toward what the other looks like', `prediction ${f3(h4.p)} → ${f3(h4.pn)}`, `it closed ${f3(h4.pn - h4.p)} of the ${f3(h4.e)} gap`];
function P4() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={B4} title="zoomed in: before (small) and after (big)" xl="hidden dim 1" yl="hidden dim 2" xt={[0, 0.2, 0.4, 0.6]} yt={[0, 0.2, 0.4, 0.6]} ts={0.1}>
        <Pt b={B4} v={h4.u} kind="u" k={0} arrow ghost label="Alice before" dx={-0.1} dy={-0.15} size={0.09} />
        <Pt b={B4} v={h4.v} kind="i" k={0} arrow ghost label="Algebra before" dx={0.1} dy={-0.18} size={0.09} />
        {on(0) && <Pt b={B4} v={h4.un} kind="u" k={0} arrow label="Alice after" dx={0.1} dy={0.12} size={0.1} />}
        {on(1) && <Pt b={B4} v={h4.vn} kind="i" k={0} arrow label="Algebra after" dx={0.1} dy={-0.05} size={0.1} />}
      </Axes>
    </group>
  );
}
const r4g = () => ['for any known rating r:', 'e = r − u · v', 'u ← u + η (e·v − (λ/3)·u)', 'v ← v + η (e·u − (λ/3)·v)', `η = ${ETA}, λ = ${LAM}; each vector sits in 3 ratings`, 'one pass = the 12 ratings in shuffled order', 'then repeat the pass'];
function G4() {
  const { on } = useRow();
  const N = (x: number, y: number, l: string, c: string, f: string, w = 1.5) => <Node x={x} y={y} w={w} h={0.46} label={l} color={c} fill={f} size={0.12} />;
  return (
    <group>
      {on(0) && N(-4.0, 1.2, 'pick a known rating', COL.slate, '#f1f5f9', 2.0)}
      {on(1) && N(-4.0, 0.5, 'predict u · v', COL.blu, '#dbeafe', 2.0)}
      {on(1) && N(-4.0, -0.2, 'error e = r − u · v', COL.red, '#fee2e2', 2.0)}
      {on(2) && N(-4.0, -0.9, 'nudge u and v', COL.grn, '#dcfce7', 2.0)}
      {on(0) && <Arr a={[-4.0, 0.95]} b={[-4.0, 0.76]} color={COL.slate} />}
      {on(1) && <Arr a={[-4.0, 0.25]} b={[-4.0, 0.04]} color={COL.slate} />}
      {on(2) && <Arr a={[-4.0, -0.45]} b={[-4.0, -0.66]} color={COL.slate} />}
      {on(5) && <Txt x={-2.8} y={0.1} size={0.12} color={COL.slate}>one rating at a time, twelve per pass:</Txt>}
      {on(5) && <Txt x={-2.8} y={-0.2} size={0.12} color={COL.slate}>cheap, but the step size η needs care</Txt>}
    </group>
  );
}
export function SgdStepMovie() {
  const S: Sc[] = [
    { key: 'hand', name: '1 by hand', cap: '1 · One rating, one update', title: 'Alice × Algebra', tone: 'blue', rows: r4h(), Draw: H4c },
    { key: 'pic', name: '2 the picture', cap: '2 · What the nudge does', title: 'two vectors move', tone: 'green', rows: r4p(), Draw: P4 },
    { key: 'gen', name: '3 the general view', cap: '3 · The rule for any rating', title: 'the update rule', tone: 'violet', rows: r4g(), Draw: G4 },
  ];
  return <Story scenes={S} />;
}
void bx; void by; void MB; void UCOL; void ICOL; void PEN_L; void SSE_L; void norm; void H3;
