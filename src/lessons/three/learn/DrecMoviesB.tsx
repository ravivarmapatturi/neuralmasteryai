/**
 * Deep-recommender story movies, part 2: wide and deep, the cross layer, factorisation machines, attention over the history.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: drecStoryData.ts.
 */
import { DCN, FM, ITEMS, ITEM_E, SEQ, WD, dot, nz, v2 } from './drecStoryData';
import { softmax } from './drecMath';
import { Arr, Card, Cell, COL, Grid, Hbar, Label, Mv, Node, Vec, VB, dur, sp, useRow } from './DrecKit';
import { Axes, Dot, Seg, bx, by, type Bx } from './ProbKit';

const n3 = (v: number) => nz(v, 3);

/* ================= 5. wide and deep ================= */
type W5 = 'hand' | 'flow' | 'why';
function W5Hand() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">Caro (id 2) looks at Romcom (id 4)</Label>
      <Label position={[-4.75, 1.25, 0.1]} size={0.12} color={COL.teal} anchorX="left">deep input: user row | item row</Label>
      {WD.x.map((v, i) => s(1) && <Cell key={i} x={-4.4 + i * 0.6 + (i > 2 ? 0.15 : 0)} y={0.9} w={0.56} h={0.36} fill={i < 3 ? '#bfdbfe' : '#fed7aa'} text={nz(v, 1)} />)}
      <Label position={[-4.75, 0.4, 0.1]} size={0.12} color={COL.teal} anchorX="left">hidden layer (2 units, ReLU)</Label>
      {WD.h.map((v, k) => s(2 + k) && <Cell key={k} x={-4.3 + k * 0.8} y={0.05} w={0.7} h={0.36} fill="#99f6e4" text={nz(v, 2)} />)}
      <Label position={[-4.75, -0.55, 0.1]} size={0.12} color={COL.vio} anchorX="left">wide: crossed flag × 1.5, item flag × 0.3, bias</Label>
      {s(5) && <Cell x={-4.0} y={-0.95} w={1.3} h={0.36} fill="#ddd6fe" text={`wide ${nz(WD.wide, 2)}`} />}
      {s(4) && <Cell x={-1.7} y={0.05} w={1.5} h={0.36} fill="#99f6e4" text={`deep ${nz(WD.deep, 3)}`} />}
      {s(6) && <Cell x={-1.6} y={-0.95} w={2.6} h={0.4} fill="#bbf7d0" text={`p = ${n3(WD.p)}`} size={0.15} />}
      <Card title="one example, both parts" tone="violet" rows={['deep input: 3 user + 3 item numbers', `h1 = ReLU(0.5·−0.3 … +0.6·0.9 +0.1) = ${nz(WD.h[0], 2)}`, `h2 = ReLU(−0.2·−0.3 … +0.7·0.9 −0.1) = ${nz(WD.h[1], 2)}`, `deep = 1.2×${nz(WD.h[0], 2)} + 0.8×${nz(WD.h[1], 2)} − 0.4 = ${n3(WD.deep)}`, `wide = 1×1.5 + 1×0.3 − 0.5 = ${nz(WD.wide, 2)}`, 'wide flag: likes romance AND romance item', <>{`logit ${nz(WD.wide, 2)} + ${n3(WD.deep)} = ${n3(WD.z)}, p = `}{sp(COL.grn, n3(WD.p))}</>, 'weights are made up for the example']} />
    </group>
  );
}
function W5Flow() {
  const s = useRow();
  return (
    <group>
      <Node x={-3.7} y={0.9} w={1.9} h={0.7} label="wide: crossed flags" color={COL.vio} size={0.13} />
      <Node x={-3.7} y={-0.9} w={1.9} h={0.7} label="deep: embeddings, MLP" color={COL.teal} size={0.13} />
      {s(1) && <Arr a={[-2.7, 0.9]} b={[-1.0, 0.15]} color={COL.vio} />}
      {s(2) && <Arr a={[-2.7, -0.9]} b={[-1.0, -0.15]} color={COL.teal} />}
      {s(1) && <Label position={[-2.0, 0.78, 0.1]} size={0.12} color={COL.vio}>{nz(WD.wide, 2)}</Label>}
      {s(2) && <Label position={[-2.0, -0.78, 0.1]} size={0.12} color={COL.teal}>{n3(WD.deep)}</Label>}
      {s(3) && <Node x={-0.6} y={0} w={0.7} h={0.5} label="add" color={COL.ink} size={0.13} />}
      {s(4) && <Arr a={[-0.2, 0]} b={[0.5, 0]} color={COL.ink} />}
      {s(4) && <Node x={0.9} y={0} w={0.7} h={0.5} label="σ" color={COL.grn} size={0.16} />}
      {s(4) && <Label position={[0.9, -0.5, 0.1]} size={0.13} color={COL.grn}>{`p = ${n3(WD.p)}`}</Label>}
      <Label position={[-3.7, 1.5, 0.1]} size={0.115} color={COL.slate}>memorises a pair it has seen</Label>
      <Label position={[-3.7, -1.5, 0.1]} size={0.115} color={COL.slate}>generalises to pairs it has not</Label>
      <Card title="two paths, one logit" tone="violet" rows={['wide: one weight per crossed flag', 'deep: embeddings into a small MLP', `wide ${nz(WD.wide, 2)} + deep ${n3(WD.deep)}`, `= ${n3(WD.z)}`, `σ(${n3(WD.z)}) = ${n3(WD.p)}`, 'both are trained together', 'on the same log loss']} />
    </group>
  );
}
function W5Why() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">same example, with and without the crossed flag</Label>
      <VB x={-3.4} y0={-1.1} w={0.9} h={WD.p * 2.4} color={COL.grn} label="with flag" text={n3(WD.p)} />
      {s(4) && <VB x={-1.9} y0={-1.1} w={0.9} h={WD.pNo * 2.4} color="#94a3b8" label="without" text={n3(WD.pNo)} />}
      <Card title="what the cross adds" tone="violet" rows={['without the flag, wide = 0.3 − 0.5', `= ${nz(WD.wideNoCross, 2)}`, `logit = ${nz(WD.wideNoCross, 2)} + ${n3(WD.deep)} = ${n3(WD.zNo)}`, `p = σ(${n3(WD.zNo)}) = ${n3(WD.pNo)}`, `with the flag p = ${n3(WD.p)}`, `the flag moves p by ${n3(WD.p - WD.pNo)}`, 'cost: someone has to pick the crosses', 'the next two steps learn them']} />
    </group>
  );
}
export function WideDeepMovie() {
  return <Mv<W5> keys={['hand', 'flow', 'why']} dur={{ hand: dur(8), flow: dur(7), why: dur(8) }}
    cap={{ hand: '1 · Caro and Romcom through both parts', flow: '2 · Two paths add into one logit', why: '3 · What the hand-made cross buys' }} names={{ hand: '1 by hand', flow: '2 picture', why: '3 the cross' }}
    render={(k) => (k === 'hand' ? <W5Hand /> : k === 'flow' ? <W5Flow /> : <W5Why />)} />;
}

/* ================= 6. DCN cross layer ================= */
type D6 = 'hand' | 'grid' | 'stack';
const M3 = (m: number[][]) => m.map((r) => r.map((v) => nz(v, 3)));
function D6Hand() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">x₁ = x₀ (x₀ᵀ w) + b + x₀, three numbers in, three out</Label>
      <Vec x={-4.6} top={1.0} v={DCN.x0} cs={0.32} name="x0" />
      {s(1) && <Label position={[-4.6, -0.2, 0.1]} size={0.13} color={COL.org} anchorX="left">{`x0ᵀw = ${n3(DCN.s)}`}</Label>}
      <Vec x={-3.4} top={1.0} v={DCN.scaled} cs={0.32} name="x0 · s" show={s(2)} />
      <Vec x={-2.3} top={1.0} v={DCN.b} cs={0.32} name="b" show={s(3)} />
      <Vec x={-1.2} top={1.0} v={DCN.x1} cs={0.32} name="x1" show={s(4)} />
      {s(4) && <Label position={[-4.6, -0.6, 0.1]} size={0.13} color={COL.slate} anchorX="left">x0·s + b + x0 = x1</Label>}
      <Card title="a cross layer, one row at a time" tone="rose" rows={[`x0 = ${v2(DCN.x0, 1)}, w = ${v2(DCN.w, 1)}`, `x0ᵀw = 0.3 − 0.2 + 0.2 = ${n3(DCN.s)}`, `x0 × ${n3(DCN.s)} = ${v2(DCN.scaled)}`, `+ b ${v2(DCN.b, 1)} = ${v2(DCN.scaled.map((v, i) => v + DCN.b[i]))}`, <>{'+ x0 = x1 = '}{sp(COL.red, v2(DCN.x1))}</>, `first number: 1×(0.3−0.2+0.2)+0.1+1 = ${n3(DCN.x1[0])}`, 'each output holds products of', 'two inputs: the pair crosses']} />
    </group>
  );
}
function D6Grid() {
  const s = useRow();
  const P = DCN.x0.map((a) => DCN.x0.map((b, j) => a * DCN.w[j] * b));
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">cell (i, j) = x0[i] · w[j] · x0[j]; each row sums to x0[i] · s</Label>
      <Grid x={-4.2} top={1.25} cw={0.9} ch={0.42} rows={['x0[0]', 'x0[1]', 'x0[2]']} cols={['·w0·x0[0]', '·w1·x0[1]', '·w2·x0[2]']} vals={M3(P)} shade={P.map((r) => r.map((v) => Math.abs(v) / 0.7))} hiRow={s(1) ? 0 : undefined} />
      {P.map((r, i) => s(2 + i) && <Label key={i} position={[-1.35, 1.25 - (i + 0.5) * 0.42, 0.1]} size={0.13} color={COL.red} anchorX="left">{`= ${n3(r.reduce((a, b) => a + b, 0))}`}</Label>)}
      <Card title="every pair appears" tone="rose" rows={['row 0: 1·0.3·1, 1·−0.1·2, 1·0.4·0.5', `= ${DCN.terms0.map((v) => nz(v, 3)).join(' + ')} = ${n3(DCN.terms0.reduce((a, b) => a + b, 0))}`, 'matches x0[0] × s = 0.3', `row 1 sums to ${n3(P[1].reduce((a, b) => a + b, 0))}`, `row 2 sums to ${n3(P[2].reduce((a, b) => a + b, 0))}`, 'a cheap way to get all 3×3 products', 'with only 3 weights (w)', 'plus b and the skip x0']} />
    </group>
  );
}
function D6Stack() {
  const s = useRow();
  const d = 1000;
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">stack layers: x₂ = x₀ (x₁ᵀ w₂) + b₂ + x₁</Label>
      <Vec x={-4.6} top={1.0} v={DCN.x0} cs={0.32} name="x0" />
      <Vec x={-3.4} top={1.0} v={DCN.x1} cs={0.32} name="x1" show={s(1)} />
      <Vec x={-2.2} top={1.0} v={DCN.x2.map((v) => Math.round(v * 100) / 100)} cs={0.32} name="x2" show={s(3)} />
      {s(1) && <Arr a={[-4.0, 0.5]} b={[-3.5, 0.5]} />}
      {s(3) && <Arr a={[-2.8, 0.5]} b={[-2.3, 0.5]} />}
      <Card title="layer two, then why stack" tone="rose" rows={[`x1ᵀw2 = 1.4×0.2+2.6×0.1+0.55×−0.3 = ${n3(DCN.s2)}`, `x0 × ${n3(DCN.s2)} = ${v2(DCN.x0.map((v) => v * DCN.s2))}`, `+ b2 ${v2(DCN.b2, 1)} + x1`, <>{'x2 = '}{sp(COL.red, v2(DCN.x2, 4))}</>, 'x1 mixes 2 inputs per term; x2, 3', 'l layers: products up to l+1 inputs', `weights: 2 × d per layer: ${2 * d} for d = ${d}`, `a weight per pair: ${((d * (d + 1)) / 2).toLocaleString('en-US')}`]} />
    </group>
  );
}
export function CrossMovie() {
  return <Mv<D6> keys={['hand', 'grid', 'stack']} dur={{ hand: dur(7), grid: dur(8), stack: dur(8) }}
    cap={{ hand: '1 · One cross layer on three numbers', grid: '2 · Where the pair products come from', stack: '3 · A second layer, and why it is cheap' }} names={{ hand: '1 by hand', grid: '2 the grid', stack: '3 stacking' }}
    render={(k) => (k === 'hand' ? <D6Hand /> : k === 'grid' ? <D6Grid /> : <D6Stack />)} />;
}

/* ================= 7. factorisation machine ================= */
type F7 = 'hand' | 'trick' | 'plane';
const FB: Bx = { x0: -4.5, y0: -1.5, w: 4.4, h: 3.0, xr: [-0.7, 0.8], yr: [-0.5, 0.8] };
function F7Hand() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">three active features, each with a weight and a 2-number vector</Label>
      <Grid x={-4.2} top={1.25} cw={1.0} ch={0.4} rows={FM.names} cols={['w', 'v1', 'v2']} vals={FM.names.map((_, i) => [nz(FM.w[i], 1), nz(FM.V[i][0], 1), nz(FM.V[i][1], 1)])} />
      {FM.pairs.map((p, k) => s(2 + k) && <Label key={k} position={[-4.75, -0.3 - k * 0.3, 0.1]} size={0.125} color={COL.vio} anchorX="left">{`pair (${p.a + 1}, ${p.b + 1}): ${n3(p.dot)}`}</Label>)}
      <Card title="y = w0 + Σw + Σ pair dots" tone="violet" rows={['bias w0 = 0.1, all x = 1', 'linear: 0.1+0.2+0.4−0.1 = 0.6', `v1·v2 = 0.5×0.3 − 0.2×0.6 = ${n3(FM.pairs[0].dot)}`, `v1·v3 = 0.5×−0.4 − 0.2×0.5 = ${n3(FM.pairs[1].dot)}`, `v2·v3 = 0.3×−0.4 + 0.6×0.5 = ${n3(FM.pairs[2].dot)}`, `pairwise sum = ${n3(FM.pair)}`, <>{`y = 0.6 + (${n3(FM.pair)}) = ${nz(FM.y, 2)}, p = `}{sp(COL.vio, n3(FM.p))}</>, 'all numbers are made up']} />
    </group>
  );
}
function F7Trick() {
  const s = useRow();
  const n = 40;
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">same sum without visiting each pair: ½ [ (Σ v)² − Σ v² ] per factor</Label>
      <Grid x={-4.2} top={1.25} cw={1.1} ch={0.4} rows={['Σ v', '(Σ v)²', 'Σ v²', '½ (difference)']} cols={['factor 1', 'factor 2']} vals={[FM.sumV.map((v) => nz(v, 2)), FM.sumV.map((v) => nz(v * v, 2)), FM.sq.map((v) => nz(v, 2)), FM.trick.map((v) => nz(v, 3))]} fill={(r) => (r === 3 ? '#ddd6fe' : '#f1f5f9')} />
      {s(5) && <Label position={[-4.75, -0.7, 0.1]} size={0.13} color={COL.vio} anchorX="left">{`${n3(FM.trick[0])} + ${n3(FM.trick[1])} = ${n3(FM.trickSum)}   (same as the three pair dots)`}</Label>}
      <Card title="the identity" tone="violet" rows={['factor 1: Σ v = 0.5+0.3−0.4 = 0.4', `(0.4)² = 0.16, Σ v² = 0.5, ½(0.16−0.5) = ${n3(FM.trick[0])}`, 'factor 2: Σ v = 0.9, ½(0.81−0.65)', `= ${n3(FM.trick[1])}`, `sum ${n3(FM.trickSum)} = pairwise ${n3(FM.pair)}`, `${n} active features: ${(n * (n - 1)) / 2} pairs`, `trick: ${n} × k work, not ${(n * (n - 1)) / 2} × k`, 'one vector per feature, shared by all pairs']} />
    </group>
  );
}
function F7Plane() {
  const s = useRow();
  const col = [COL.blu, COL.org, COL.grn];
  const o: [number, number] = [bx(FB, 0), by(FB, 0)];
  return (
    <group>
      <Axes b={FB} title="the three feature vectors" xt={[-0.5, 0, 0.5]} yt={[-0.5, 0, 0.5]} ts={0.1}>
        {FM.V.map((v, i) => s(i + 1) && <group key={i}><Arr a={o} b={[bx(FB, v[0]), by(FB, v[1])]} color={col[i]} width={3} /><Label position={[bx(FB, v[0]) + 0.1, by(FB, v[1]) + 0.2, 0.2]} size={0.11} color={col[i]}>{FM.names[i].split(' = ')[1]}</Label></group>)}
        <Dot p={o} r={0.05} color={COL.ink} />
      </Axes>
      <Card title="pair score = alignment" tone="violet" rows={['each feature: an arrow', 'user (blue) and item (orange): near 90°', `dot ${n3(FM.pairs[0].dot)}, almost no interaction`, 'user and device point apart', `dot ${n3(FM.pairs[1].dot)}: a negative cross`, 'item and device lean the same way', `dot ${n3(FM.pairs[2].dot)}: a positive cross`, 'learned from the log, not hand-written']} />
    </group>
  );
}
export function FmMovie() {
  return <Mv<F7> keys={['hand', 'trick', 'plane']} dur={{ hand: dur(8), trick: dur(8), plane: dur(8) }}
    cap={{ hand: '1 · Three features, three pair dot products', trick: '2 · The same sum in one pass', plane: '3 · Pair strength is how aligned two vectors are' }} names={{ hand: '1 by hand', trick: '2 the trick', plane: '3 picture' }}
    render={(k) => (k === 'hand' ? <F7Hand /> : k === 'trick' ? <F7Trick /> : <F7Plane />)} />;
}

/* ================= 8. sequence recommender ================= */
type Q8 = 'hand' | 'bars' | 'avg';
function Q8Hand() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">history Heist, Noir, Space; what comes next?</Label>
      {SEQ.hist.map((h, j) => <Node key={j} x={-4.0 + j * 1.5} y={1.05} w={1.2} h={0.4} label={ITEMS[h]} color={j === 2 ? COL.org : COL.slate} size={0.13} />)}
      {SEQ.hist.map((_, j) => s(3) && <Hbar key={j} x0={-4.5 + j * 1.5} y={0.55} len={SEQ.a[j] * 1.8} h={0.18} color={COL.blu} text={n3(SEQ.a[j])} />)}
      {s(4) && <Label position={[-4.75, 0.1, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`context = ${v2(SEQ.ctx, 3)}`}</Label>}
      {SEQ.cand.map((c, k) => s(6) && <Hbar key={k} x0={-3.4} y={-0.45 - k * 0.32} len={SEQ.pr[k] * 3} h={0.2} color={k === 0 ? COL.grn : '#cbd5e1'} text={n3(SEQ.pr[k])} label={ITEMS[c]} lx={-3.5} />)}
      <Card title="attention over the history" tone="blue" rows={['query = last item, Space', `q·keys = ${SEQ.raw.map((v) => nz(v, 2)).join(', ')} (Heist, Noir, Space)`, `÷ √3: ${SEQ.sc.map((v) => nz(v, 3)).join(', ')}`, `softmax: ${SEQ.a.map((v) => nz(v, 3)).join(', ')}`, `context = Σ weight × row = ${v2(SEQ.ctx, 3)}`, `scores: Robot ${n3(SEQ.cs[0])}, Romcom ${n3(SEQ.cs[1])}, Cooking ${n3(SEQ.cs[2])}`, <>{`softmax → next: Robot `}{sp(COL.grn, n3(SEQ.pr[0]))}</>, 'keys and values are the item rows']} />
    </group>
  );
}
function Q8Bars() {
  const s = useRow();
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">how much each past item counts toward the next one</Label>
      {SEQ.hist.map((h, j) => <group key={j}><VB x={-3.8 + j * 1.2} y0={-1.0} w={0.7} h={s(1 + j) ? SEQ.a[j] * 3 : 0.02} color={COL.blu} label={ITEMS[h]} text={s(1 + j) ? n3(SEQ.a[j]) : undefined} /></group>)}
      {s(5) && <Label position={[-2.4, 1.1, 0.1]} size={0.12} color={COL.org}>the latest item counts most here</Label>}
      <Card title="a weighted sum" tone="blue" rows={['attention = softmax of similarity', `Heist ${n3(SEQ.a[0])}`, `Noir ${n3(SEQ.a[1])}`, `Space ${n3(SEQ.a[2])}`, `they add to ${n3(SEQ.a.reduce((a, b) => a + b, 0))}`, 'real models add position, so', 'order and recency can matter']} />
    </group>
  );
}
function Q8Avg() {
  const s = useRow();
  const pu = softmax(SEQ.cu);
  return (
    <group>
      <Label position={[-4.75, 1.78, 0.1]} size={0.13} color={COL.slate} anchorX="left">history averaged with equal weights, against attention</Label>
      {SEQ.cand.map((c, k) => <group key={k}>
        <Hbar x0={-3.4} y={0.9 - k * 0.55} len={SEQ.pr[k] * 3} h={0.2} color={COL.blu} text={n3(SEQ.pr[k])} label={ITEMS[c]} lx={-3.5} />
        {s(3) && <Hbar x0={-3.4} y={0.68 - k * 0.55} len={pu[k] * 3} h={0.16} color="#94a3b8" text={n3(pu[k])} />}
      </group>)}
      <Label position={[-4.75, -1.1, 0.1]} size={0.115} color={COL.slate} anchorX="left">blue: attention   grey: equal weights</Label>
      <Card title="same history, flat average" tone="blue" rows={[`equal weights 1/3: ${v2(SEQ.uniform, 3)}`, `scores ${SEQ.cu.map((v) => nz(v, 3)).join(', ')}`, `softmax ${pu.map((v) => nz(v, 3)).join(', ')}`, `attention gave Robot ${n3(SEQ.pr[0])}`, 'both choose Robot here: the history', 'is too short for them to differ much', 'weights matter with long histories']} />
    </group>
  );
}
export function SeqMovie() {
  return <Mv<Q8> keys={['hand', 'bars', 'avg']} dur={{ hand: dur(8), bars: dur(7), avg: dur(7) }}
    cap={{ hand: '1 · Next item from a three-item history', bars: '2 · The attention weights', avg: '3 · Attention against a flat average' }} names={{ hand: '1 by hand', bars: '2 weights', avg: '3 vs average' }}
    render={(k) => (k === 'hand' ? <Q8Hand /> : k === 'bars' ? <Q8Bars /> : <Q8Avg />)} />;
}
void Seg; void dot; void ITEM_E; void Cell; void n3;
