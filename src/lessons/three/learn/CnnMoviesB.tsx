/**
 * CNN story movies, part B: receptive field, a full small CNN, what filters look like, 1x1 convolution, equivariance, the check questions.
 * Same running 8x8 digit; every number comes from cnnStoryData.ts.
 */
import type { ReactNode } from 'react';
import {
  Axes, CAM, COL, CX, Cap, Cells, CycleMovie, Label, Outline, R, StepCard, Sym, Tint, Win, ease, seg, sgn, sp, useSceneTime, Seg,
} from './CnnKit';
import {
  BOTTLE, CNN_PARAMS, CONV_MAPS, CORNER, CORNER_AT, CORNER_THR, DENSE_B, DIGIT7, EQUIV, FEAT, FILTER_NAMES, GABORS, GABOR_MAPS, HAND, HN, MAPS_11, MAP_VERT,
  MAP_VERT_SHIFT, ONE_POS, P11, POOLED, PROBS, QA, RF_PLAIN, RF_SIZES, RF_STRIDE, SCORES, SEVEN_PARTS, SHIFTED, VN, W11, absMax, rfStack, softmax,
  type Grid, type Layer,
} from './cnnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const n = (v: number) => v.toLocaleString('en-US');
const seq = (from: number, gap: number, len: number) => Array.from({ length: len }, (_, i) => from + i * gap);
const IX = -4.9;
const card = (title: string, rows: ReactNode[], times: number[], tone: 'amber' | 'teal' | 'violet' | 'rose' | 'blue' | 'green' = 'amber', y = 0.2) => <StepCard position={[CX, y, 0]} tone={tone} title={title} rows={rows} times={times} />;
type Cfg<K extends string> = { keys: readonly K[]; dur: Record<K, number>; cap: Record<K, string>; names: Record<K, string>; render: (k: K) => ReactNode };
function Mv<K extends string>({ keys, dur, cap, names, render }: Cfg<K>) {
  return <CycleMovie<K> keys={keys} dur={(k) => dur[k]} cap={(k) => cap[k]} name={(k) => names[k]} label="Scene" render={render} camera={CAM} />;
}

/* ================= 7. receptive field ================= */
/** the input range [lo, hi] (indices) seen by output unit i of a layer, going down one layer */
const below = (idx: number[], L: Layer) => { const s = new Set<number>(); idx.forEach((i) => { for (let a = 0; a < L.k; a++) s.add(i * L.s + a); }); return [...s].sort((a, b) => a - b); };
function RfLine({ layers, nIn, title, last = 1 }: { layers: Layer[]; nIn: number; title: string; last?: number }) {
  const t = useSceneTime(), c = 0.36, x0 = -4.9;
  const sizes = [nIn]; layers.forEach((L) => sizes.push(Math.floor((sizes[sizes.length - 1] - L.k) / L.s) + 1));
  const sets: number[][] = [[last]];
  for (let l = layers.length - 1; l >= 0; l--) sets.unshift(below(sets[0], layers[l]));
  // sets[l] = units of layer l (0 = input) that feed the chosen top unit
  const rf = rfStack(layers), ys = [-1.35, -0.45, 0.45, 1.35];
  const J = rf.map((r) => r.j);
  const xOf = (l: number, i: number) => x0 + (i * J[l] + ((rf[l].r - 1) / 2) + 0.5) * c;
  const L = layers.length, lvl = (l: number) => 0.7 + (L - l) * 1.2; // reveal time of layer l
  const terms = layers.map((Ly, i) => `${Ly.k - 1}${J[i] > 1 ? `·${J[i]}` : ''}`);
  const rows: ReactNode[] = [`layer ${L}: 1 unit`];
  for (let l = L - 1; l >= 0; l--) rows.push(`sees ${sets[l].length} ${l === 0 ? 'input pixels' : `units of layer ${l}`}`);
  rows.push(`r = 1 + ${terms.join(' + ')}`);
  rows.push(<>{'= '}{sp(COL.red, String(rf[L].r))}{' pixels'}</>);
  return (
    <group>
      {Array.from({ length: L + 1 }, (_, l) => (
        <group key={l}>
          <Label position={[x0 - 0.05, ys[l], 0.1]} size={0.12} color={COL.slate} anchorX="right">{l === 0 ? 'pixels' : `layer ${l}`}</Label>
          {Array.from({ length: sizes[l] }, (_, i) => {
            const on = sets[l].includes(i) && t >= lvl(l), top = l === L && i === last;
            return <R key={i} x={xOf(l, i) - c * 0.42} y={ys[l] - c * 0.42} w={c * 0.84} h={c * 0.84} color={top ? COL.red : on ? COL.org : '#cbd5e1'} opacity={on || top ? 0.95 : 0.7} z={0.05} />;
          })}
        </group>
      ))}
      {Array.from({ length: L }, (_, q) => { const l = L - q; return t >= lvl(l - 1) ? sets[l].flatMap((i) => Array.from({ length: layers[l - 1].k }, (_, a) => { const j = i * layers[l - 1].s + a; return <Seg key={`${l}-${i}-${a}`} a={[xOf(l, i), ys[l] - c * 0.42]} b={[xOf(l - 1, j), ys[l - 1] + c * 0.42]} color={COL.org} width={1.2} z={0.07} />; })) : null; })}
      <Label position={[-2.6, -1.85, 0.1]} size={0.13} color="#334155">{title}</Label>
      {card('trace one unit back', rows, [0.7, 1.9, 3.1, 4.3, 5.2, 5.9].slice(0, rows.length), 'violet', 0.3)}
    </group>
  );
}
type RfK = 'plain' | 'stride' | 'digit';
function RfDigit() {
  const t = useSceneTime();
  const cs = [0.26, 0.26, 0.26, 0.26], xs = [IX, -2.6, -1.0, 0.2], top = 1.2;
  const reg = [{ r: 0, s: 7 }, { r: 0, s: 5 }, { r: 0, s: 3 }, { r: 0, s: 1 }];
  const lvlT = [4.2, 3.0, 1.8, 0.6];
  return (
    <group>
      {[0, 1, 2, 3].map((l) => (
        <group key={l}>
          <Cap x={xs[l]} top={top} w={RF_SIZES[l] * cs[l]} dy={0.22} size={0.12}>{l === 0 ? 'digit 8×8' : `L${l} ${RF_SIZES[l]}×${RF_SIZES[l]}`}</Cap>
          <Cells x={xs[l]} top={top} cs={cs[l]} g={l === 0 ? DIGIT7 : Array.from({ length: RF_SIZES[l] }, () => Array(RF_SIZES[l]).fill(0))} nums={l === 0} numSize={0.11} color={l === 0 ? undefined : () => '#e2e8f0'} />
          {t >= lvlT[l] && <Tint x={xs[l]} top={top} cs={cs[l]} r={reg[l].r} c={0} h={reg[l].s} w={reg[l].s} color={l === 3 ? COL.red : COL.org} opacity={0.35} />}
          {t >= lvlT[l] && <Win x={xs[l]} top={top} cs={cs[l]} r={0} c={0} h={reg[l].s} w={reg[l].s} color={l === 3 ? COL.red : COL.org} width={2.4} />}
        </group>
      ))}
      <Label position={[-1.6, -1.55, 0.1]} size={0.12} color={COL.slate}>each layer: 3×3 kernel, stride 1, no padding</Label>
      {card('the top-left unit of layer 3', ['it is 1 unit', 'it sees 3×3 of layer 2', 'those see 5×5 of layer 1', 'those see 7×7 pixels', <>{'7×7 = 49 of 64 pixels: '}{sp(COL.red, 'most of the digit')}</>], [0.6, 1.8, 3.0, 4.2, 5.2], 'violet', 0.3)}
    </group>
  );
}
export function RfMovie() {
  return <Mv<RfK> keys={['plain', 'stride', 'digit']} dur={{ plain: 7.5, stride: 7.5, digit: 7.5 }}
    cap={{ plain: '1 · Trace one unit back through three 3×3 layers: 1 → 3 → 5 → 7 pixels', stride: '2 · A stride of 2 in layer 1 doubles the growth after it: 1 → 3 → 7 → 11', digit: '3 · On our 8×8 digit the last layer already sees 7×7 of it' }}
    names={{ plain: '1 three 3×3 layers', stride: '2 with a stride', digit: '3 on the digit' }}
    render={(k) => (k === 'plain' ? <RfLine layers={[{ k: 3, s: 1 }, { k: 3, s: 1 }, { k: 3, s: 1 }]} nIn={9} title={`receptive field ${RF_PLAIN.map((r) => r.r).join(' → ')}`} />
      : k === 'stride' ? <RfLine layers={[{ k: 3, s: 2 }, { k: 3, s: 1 }, { k: 3, s: 1 }]} nIn={15} last={1} title={`stride 2 first: ${RF_STRIDE.map((r) => r.r).join(' → ')}`} /> : <RfDigit />)} />;
}

/* ================= 8. a full small CNN ================= */
type FullK = 'forward' | 'softmax' | 'params';
function Slab({ x, top, maps, cs, label, sub, a, color }: { x: number; top: number; maps: Grid[]; cs: number; label: string; sub: string; a: number; color?: (v: number) => string }) {
  const w = maps[0].length * cs + 0.08;
  const pos = maps.length === 4 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]];
  const m = Math.max(...maps.flatMap((g) => g.flat()), 1);
  return (
    <group>
      {a > 0.05 && maps.map((g, q) => <Cells key={q} x={x + pos[q][0] * w} top={top - pos[q][1] * (w + 0.1)} cs={cs} g={g} mode="div" m={m} nums={false} color={color} />)}
      {a > 0.05 && <Label position={[x + (maps.length === 4 ? w : w / 2), top + 0.2, 0.1]} size={0.12} color={COL.ink}>{label}</Label>}
      {a > 0.05 && <Label position={[x + (maps.length === 4 ? w : w / 2), -1.1, 0.1]} size={0.12} color={COL.slate}>{sub}</Label>}
    </group>
  );
}
function FullForward() {
  const t = useSceneTime();
  const st = (s: number) => 0.5 + s * 1.3;
  const bars = T(t, st(4) + 0.4, st(4) + 1.4);
  return (
    <group>
      <Slab x={IX} top={0.7} maps={[DIGIT7]} cs={0.17} label="image" sub="8×8×1" a={1} color={(v) => `rgb(${248 - (v / 9) * 233},${250 - (v / 9) * 227},${252 - (v / 9) * 210})`} />
      <Slab x={-3.4} top={0.7} maps={CONV_MAPS} cs={0.1} label="conv + ReLU" sub="6×6×4" a={t >= st(1) ? 1 : 0} />
      <Slab x={-1.9} top={0.7} maps={POOLED} cs={0.16} label="max pool" sub="3×3×4" a={t >= st(2) ? 1 : 0} />
      {t >= st(3) && <Cells x={-0.55} top={0.75} cs={0.1} g={Array.from({ length: 9 }, (_, i) => [0, 1, 2, 3].map((f) => FEAT[f * 9 + i]))} mode="div" m={Math.max(...FEAT)} nums={false} />}
      {t >= st(3) && <Label position={[-0.35, 1.15, 0.1]} size={0.12} color={COL.ink}>flatten</Label>}
      {t >= st(3) && <Label position={[-0.35, -1.1, 0.1]} size={0.12} color={COL.slate}>36</Label>}
      {t >= st(4) && <Label position={[0.85, 1.15, 0.1]} size={0.12} color={COL.ink}>dense</Label>}
      {[0, 1, 2].map((c) => (
        <group key={c}>
          {t >= st(4) && <R x={0.3 + c * 0.45} y={-0.85} w={0.32} h={Math.max(0.02, PROBS[c] * 1.5 * bars)} color={[COL.org, COL.blu, COL.vio][c]} opacity={c === 0 ? 0.95 : 0.6} z={0.05} />}
          {t >= st(4) && <Label position={[0.46 + c * 0.45, -1.1, 0.1]} size={0.13} color={COL.ink}>{['7', '1', '0'][c]}</Label>}
          {bars > 0.95 && <Label position={[0.46 + c * 0.45, -0.85 + PROBS[c] * 1.5 + 0.13, 0.1]} size={0.11} color={COL.ink}>{PROBS[c].toFixed(2)}</Label>}
        </group>
      ))}
      {card('shapes at every layer', ['input   8×8×1 = 64', 'conv    6×6×4 = 144', 'pool    3×3×4 = 36', 'flatten 36 in a row', 'dense   3 scores', <>{'p("7") = '}{sp(COL.org, PROBS[0].toFixed(2))}</>], [0.5, st(1), st(2), st(3), st(4), st(4) + 1.4], 'green', 0.2)}
    </group>
  );
}
function FullSoftmax() {
  const t = useSceneTime();
  const mx = Math.max(...SCORES), e = SCORES.map((z) => Math.exp(z - mx)), s = e.reduce((a, b) => a + b, 0), p = softmax(SCORES);
  const a = T(t, 0.4, 1.2), b = T(t, 2.4, 3.2), c = T(t, 4.4, 5.2);
  const col = [COL.org, COL.blu, COL.vio], names = ['7', '1', '0'];
  const stage = (x: number, title: string, vals: number[], scale: number, fmt: (v: number) => string, g: number) => (
    <group>
      <Label position={[x + 0.7, 1.35, 0.1]} size={0.13} color={COL.ink}>{title}</Label>
      {vals.map((v, i) => (
        <group key={i}>
          <R x={x + 0.1 + i * 0.45} y={-0.9} w={0.34} h={Math.max(0.01, v * scale * g)} color={col[i]} opacity={i === 0 ? 0.95 : 0.6} z={0.05} />
          {g > 0.95 && <Label position={[x + 0.27 + i * 0.45, -0.9 + v * scale + 0.14, 0.1]} size={0.1} color={COL.ink}>{fmt(v)}</Label>}
          <Label position={[x + 0.27 + i * 0.45, -1.08, 0.1]} size={0.12} color={COL.slate}>{names[i]}</Label>
        </group>
      ))}
    </group>
  );
  return (
    <group>
      {stage(-4.8, '1 scores z', SCORES, 0.12, (v) => v.toFixed(1), a)}
      {b > 0.01 && stage(-3.0, '2 e^(z − 14.3)', e, 1.7, (v) => v.toFixed(2), b)}
      {c > 0.01 && stage(-1.2, '3 ÷ sum', p, 1.9, (v) => v.toFixed(2), c)}
      {card('softmax, one example', [`z = ${SCORES.map((v) => v.toFixed(1)).join(', ')}`, `z − max: ${SCORES.map((v) => (v - mx).toFixed(1)).join(', ')}`, `e^: ${e.map((v) => v.toFixed(3)).join(', ')}`, `sum = ${s.toFixed(3)}`, `÷ sum: ${p.map((v) => v.toFixed(2)).join(', ')}`, <>{'the digit is a '}{sp(COL.org, '7')}{`: ${(p[0] * 100).toFixed(0)}%`}</>], [0.5, 2.2, 2.9, 3.6, 4.6, 5.8], 'green', 0.2)}
    </group>
  );
}
function FullParams() {
  const t = useSceneTime();
  const L = [
    { name: 'conv 3×3 ×4', shape: '8×8×1 → 6×6×4', p: CNN_PARAMS.conv, why: '4 × (9 + 1)' },
    { name: 'ReLU', shape: '6×6×4', p: 0, why: 'nothing to learn' },
    { name: 'max pool 2×2', shape: '→ 3×3×4', p: 0, why: 'nothing to learn' },
    { name: 'flatten', shape: '→ 36', p: 0, why: 'nothing to learn' },
    { name: 'dense 36→3', shape: '→ 3', p: CNN_PARAMS.dense, why: '36 × 3 + 3' },
  ];
  return (
    <group>
      {L.map((l, i) => {
        const g = T(t, 0.5 + i * 0.9, 1.3 + i * 0.9), y = 1.3 - i * 0.62;
        return (
          <group key={l.name}>
            <Label position={[IX, y, 0.1]} size={0.14} color={COL.ink} anchorX="left">{l.name}</Label>
            <Label position={[IX, y - 0.24, 0.1]} size={0.11} color={COL.slate} anchorX="left">{l.shape}</Label>
            <R x={-2.2} y={y - 0.12} w={Math.max(0.03, (l.p / 111) * 2.8) * g} h={0.26} color={l.p ? COL.org : '#cbd5e1'} opacity={0.9} z={0.05} />
            {g > 0.95 && <Label position={[-2.1 + (l.p / 111) * 2.8 + 0.15, y + 0.01, 0.1]} size={0.13} color={COL.ink} anchorX="left">{`${l.p}`}</Label>}
          </group>
        );
      })}
      {card('learned numbers', [`conv: 4 × (9 + 1) = ${CNN_PARAMS.conv}`, `dense: 36 × 3 + 3 = ${CNN_PARAMS.dense}`, 'ReLU, pool, flatten: 0', <>{'total = '}{sp(COL.red, String(CNN_PARAMS.total))}</>, 'a dense net on 64 pixels: more'], [1.3, 2.6, 3.4, 4.8, 5.8], 'green', 0.2)}
    </group>
  );
}
export function FullCnnMovie() {
  return <Mv<FullK> keys={['forward', 'softmax', 'params']} dur={{ forward: 9.2, softmax: 8.5, params: 7.5 }}
    cap={{ forward: '1 · The digit goes through conv → ReLU → pool → flatten → dense: the shape at every layer', softmax: '2 · The last step on one example: three scores become three probabilities', params: '3 · Which layers hold learned numbers, and how many' }}
    names={{ forward: '1 forward pass', softmax: '2 softmax', params: '3 parameters' }} render={(k) => (k === 'forward' ? <FullForward /> : k === 'softmax' ? <FullSoftmax /> : <FullParams />)} />;
}

/* ================= 9. what learned filters look like ================= */
type LfK = 'layer1' | 'layer2' | 'layer3';
function Layer1() {
  const t = useSceneTime();
  const pos = [[-4.9, 1.3], [-2.2, 1.3], [-4.9, -0.2], [-2.2, -0.2]];
  return (
    <group>
      {GABORS.map((g, q) => {
        const [px, py] = pos[q], st = 0.5 + q * 1.2, m = absMax(GABOR_MAPS[q]);
        return (
          <group key={g.deg}>
            <Label position={[px + 1.2, py + 0.18, 0.1]} size={0.12} color={COL.ink}>{`filter at ${g.deg}°`}</Label>
            <Cells x={px} top={py} cs={0.2} g={g.k} mode="div" m={1} nums={false} />
            <Sym at={[px + 1.15, py - 0.5]} size={0.2}>→</Sym>
            <Cells x={px + 1.4} top={py} cs={0.25} g={GABOR_MAPS[q]} mode="div" m={m} nums={false} reveal={(i, j) => (t - st) * 20 > i * 4 + j} />
          </group>
        );
      })}
      {card('first layer: small, simple', ['5×5 stripes at 4 angles', 'orange = bright here', 'blue = dark here', 'each makes one response map', 'trained nets learn these shapes'], seq(0.6, 1.2, 5), 'violet', 0.0)}
    </group>
  );
}
function Layer2() {
  const t = useSceneTime(), C = CORNER_AT;
  const a = T(t, 0.4, 1.2), b = T(t, 2.4, 3.2), c = T(t, 5.2, 6.2);
  const mC = Math.max(...CORNER.flat());
  return (
    <group>
      <Cap x={IX} top={1.2} w={1.56} dy={0.22} size={0.12}>horizontal edge map</Cap>
      <Cells x={IX} top={1.2} cs={0.26} g={HN} mode="div" m={1} nums={false} reveal={() => a > 0.5} />
      <Win x={IX} top={1.2} cs={0.26} r={C.i} c={C.j} h={1} w={1} color={COL.red} width={2.4} />
      <Sym at={[-3.1, 0.4]} size={0.3}>+</Sym>
      <Cap x={-2.8} top={1.2} w={1.56} dy={0.22} size={0.12}>vertical edge map</Cap>
      <Cells x={-2.8} top={1.2} cs={0.26} g={VN} mode="div" m={1} nums={false} reveal={() => b > 0.5} />
      <Win x={-2.8} top={1.2} cs={0.26} r={C.i} c={C.j} h={1} w={1} color={COL.red} width={2.4} />
      <Sym at={[-1.0, 0.4]} size={0.3}>→</Sym>
      <Cap x={-0.65} top={1.2} w={1.56} dy={0.22} size={0.12}>corner map</Cap>
      <Cells x={-0.65} top={1.2} cs={0.26} g={CORNER} mode="div" m={mC} nums={false} reveal={() => c > 0.5} />
      {c > 0.5 && <Win x={-0.65} top={1.2} cs={0.26} r={C.i} c={C.j} h={1} w={1} color={COL.red} width={2.4} />}
      {card('a layer-2 unit: both edges', [`look at cell (${C.i},${C.j})`, <>{'horizontal = '}{sp(COL.org, C.h.toFixed(2))}</>, <>{'vertical = '}{sp(COL.org, C.vv.toFixed(2))}</>, `${C.h.toFixed(2)} + ${C.vv.toFixed(2)} − ${CORNER_THR} = ${C.v.toFixed(2)}`, 'fires only where both are on', 'that is a corner'], [0.6, 1.4, 2.6, 4.2, 5.4, 6.4], 'violet', 0.0)}
    </group>
  );
}
function Layer3() {
  const t = useSceneTime();
  const B = { x0: -4.9, y0: -1.3, w: 6.0, h: 2.7, xr: [0, 4] as [number, number], yr: [0, 25] as [number, number] };
  const m = Math.max(...SEVEN_PARTS);
  return (
    <group>
      <Axes b={B} title='what each filter adds to the score for "7"' yt={[0, 10, 20]}>
        {SEVEN_PARTS.map((v, i) => {
          const g = T(t, 0.6 + i * 0.9, 1.5 + i * 0.9), x = B.x0 + (i + 0.5) * 1.5;
          return (
            <group key={i}>
              <R x={x - 0.4} y={B.y0} w={0.8} h={(v / 25) * B.h * g} color={[COL.org, COL.blu, COL.vio, COL.teal][i]} opacity={0.9} z={0.05} />
              <Label position={[x, B.y0 - 0.17, 0.1]} size={0.13} color={COL.ink}>{FILTER_NAMES[i]}</Label>
              {g > 0.95 && <Label position={[x, B.y0 + (v / 25) * B.h + 0.14, 0.1]} size={0.12} color={COL.ink}>{v.toFixed(1)}</Label>}
            </group>
          );
        })}
      </Axes>
      {card('layer 3: the class "7"', ([...SEVEN_PARTS.map((v, i) => `${FILTER_NAMES[i]}: +${v.toFixed(1)}`), `bias: ${(DENSE_B[0] / 600).toFixed(1)}`, <>{'score = '}{sp(COL.red, SCORES[0].toFixed(1))}</>] as ReactNode[]), seq(0.9, 0.9, 4).concat([4.8, 5.6]), 'violet', 0.15)}
      {m < 0 && null}
    </group>
  );
}
export function FiltersMovie() {
  return <Mv<LfK> keys={['layer1', 'layer2', 'layer3']} dur={{ layer1: 7.8, layer2: 8.0, layer3: 7.2 }}
    cap={{ layer1: '1 · Layer 1 looks at tiny windows: oriented edges, which is what first-layer filters become', layer2: '2 · Layer 2 combines edge maps: a corner is a horizontal and a vertical edge together', layer3: '3 · The last layers add up pieces into one score per class' }}
    names={{ layer1: '1 layer 1: edges', layer2: '2 layer 2: corners', layer3: '3 last layer: classes' }} render={(k) => (k === 'layer1' ? <Layer1 /> : k === 'layer2' ? <Layer2 /> : <Layer3 />)} />;
}

/* ================= 10. 1x1 convolution ================= */
type OneK = 'hand' | 'map' | 'bottle';
function OneHand() {
  const t = useSceneTime(), O = ONE_POS;
  const cnt = Math.floor((t - 0.8) / 0.5), W = 0.4;
  const tops = 1.0;
  const vcol: Grid = O.v.map((v) => [v]);
  return (
    <group>
      {CONV_MAPS.map((g, q) => {
        const px = IX + (q % 2) * 1.35, py = 1.35 - Math.floor(q / 2) * 1.35;
        return (
          <group key={q}>
            <Label position={[px + 0.5, py + 0.17, 0.1]} size={0.11} color={COL.slate}>{FILTER_NAMES[q]}</Label>
            <Cells x={px} top={py} cs={0.16} g={g} mode="div" m={Math.max(...g.flat())} nums={false} />
            <Win x={px} top={py} cs={0.16} r={O.i} c={O.j} h={1} w={1} color={COL.red} width={2.2} />
          </group>
        );
      })}
      <Cap x={-2.2} top={tops} w={W} dy={0.2} size={0.1}>pixel</Cap>
      <Cells x={-2.2} top={tops} cs={W} g={vcol} mode="div" m={30} />
      {[0, 1].map((o) => {
        const wx = -1.6 + o * 1.7;
        const wcol: Grid = W11[o].map((w) => [w]), prod: Grid = O.v.map((v, c) => [v * W11[o][c]]);
        const base = o * 2.4, k = cnt - Math.round(base / 0.5);
        return (
          <group key={o}>
            <Cap x={wx} top={tops} w={W} dy={0.2} size={0.1}>{`w${o + 1}`}</Cap>
            <Cells x={wx} top={tops} cs={W} g={wcol} mode="div" m={1} />
            <Cap x={wx + 0.5} top={tops} w={W} dy={0.2} size={0.1}>×</Cap>
            <Cells x={wx + 0.5} top={tops} cs={W} g={prod} mode="div" m={30} reveal={(i) => k > i} />
            {k >= 4 && <Label position={[wx + 0.3, tops - 4 * W - 0.22, 0.1]} size={0.16} color={o ? COL.vio : COL.org}>{`out ${o + 1} = ${sgn(O.outs[o])}`}</Label>}
          </group>
        );
      })}
      {card('one pixel, four channels', [`values: ${O.v.join(', ')}`, <>{`out 1: ${O.v.map((v, c) => `${v}·${W11[0][c]}`).join(' + ')}`}</>, <>{'= '}{sp(COL.org, sgn(O.outs[0]))}</>, `out 2: ${O.v.map((v, c) => `${v}·${W11[1][c] < 0 ? `(−${-W11[1][c]})` : W11[1][c]}`).join(' + ')}`, <>{'= '}{sp(COL.vio, sgn(O.outs[1]))}</>, 'mixes channels, not neighbours'], [0.6, 1.4, 2.8, 3.8, 5.2, 6.4], 'rose', 0.0)}
    </group>
  );
}
function OneMap() {
  const t = useSceneTime();
  const idx = Math.floor(36 * seg(t, 0.6, 4.6));
  const m = Math.max(...MAPS_11.flat(2).map(Math.abs));
  return (
    <group>
      {CONV_MAPS.map((g, q) => (
        <group key={q}>
          <Label position={[IX + (q % 2) * 1.3 + 0.5, 1.5 - Math.floor(q / 2) * 1.45 + 0.07, 0.1]} size={0.11} color={COL.slate}>{FILTER_NAMES[q]}</Label>
          <Cells x={IX + (q % 2) * 1.3} top={1.4 - Math.floor(q / 2) * 1.45} cs={0.17} g={g} mode="div" m={Math.max(...g.flat())} nums={false} />
        </group>
      ))}
      <Label position={[-2.2, 1.1, 0.1]} size={0.14} color={COL.slate}>1×1 →</Label>
      {MAPS_11.map((g, o) => (
        <group key={o}>
          <Cap x={-1.85 + o * 1.6} top={1.3} w={1.44} dy={0.2} size={0.12}>{`new channel ${o + 1}`}</Cap>
          <Cells x={-1.85 + o * 1.6} top={1.3} cs={0.24} g={g} mode="div" m={m} nums={false} reveal={(i, j) => i * 6 + j <= idx} />
        </group>
      ))}
      {card('4 channels in, 2 out', ['same 6×6 size', 'every pixel mixed the same way', `weights: 4 × 2 = ${P11.weights}`, `+ 2 biases = ${P11.withBias}`, 'cheap way to change channel count'], seq(0.6, 1.1, 5), 'rose', 0.0)}
    </group>
  );
}
function OneBottle() {
  const t = useSceneTime(), sc = 4.4 / BOTTLE.direct;
  const g1 = T(t, 0.5, 1.8), g2 = T(t, 2.6, 4.2);
  const parts = [BOTTLE.down, BOTTLE.mid, BOTTLE.up], cols = [COL.blu, COL.org, COL.blu];
  let ax = IX;
  return (
    <group>
      <Label position={[IX, 1.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">one 3×3 layer, 256 → 256 channels</Label>
      <R x={IX} y={0.7} w={BOTTLE.direct * sc * g1} h={0.4} color={COL.org} opacity={0.9} z={0.05} />
      {g1 > 0.95 && <Label position={[IX + 4.6, 0.9, 0.1]} size={0.13} color={COL.ink} anchorX="left">{n(BOTTLE.direct)}</Label>}
      <Label position={[IX, 0.1, 0.1]} size={0.13} color={COL.ink} anchorX="left">1×1 down → 3×3 → 1×1 up (256 → 64 → 256)</Label>
      {parts.map((p, i) => { const w = p * sc * g2, x = ax; ax += p * sc; return <R key={i} x={x} y={-0.5} w={w} h={0.4} color={cols[i]} opacity={0.9} z={0.05} />; })}
      {g2 > 0.95 && <Label position={[IX + BOTTLE.total * sc + 0.15, -0.3, 0.1]} size={0.13} color={COL.ink} anchorX="left">{n(BOTTLE.total)}</Label>}
      {card('why 1×1 layers', [`3×3, 256→256: ${n(BOTTLE.direct)}`, `1×1, 256→64: ${n(BOTTLE.down)}`, `3×3, 64→64: ${n(BOTTLE.mid)}`, `1×1, 64→256: ${n(BOTTLE.up)}`, `total ${n(BOTTLE.total)}`, <>{'about '}{sp(COL.grn, `${(BOTTLE.direct / BOTTLE.total).toFixed(1)}×`)}{' fewer'}</>], [1.2, 2.8, 3.4, 4.0, 4.8, 5.6], 'rose', 0.0)}
    </group>
  );
}
export function OneByOneMovie() {
  return <Mv<OneK> keys={['hand', 'map', 'bottle']} dur={{ hand: 8.6, map: 7.5, bottle: 7.2 }}
    cap={{ hand: '1 · At one pixel, a 1×1 kernel is a dot product across the four channels', map: '2 · Do it at every pixel: same size, new channels', bottle: '3 · Used as a bottleneck it cuts the cost of a 3×3 layer about 8×' }}
    names={{ hand: '1 one pixel', map: '2 every pixel', bottle: '3 bottleneck' }} render={(k) => (k === 'hand' ? <OneHand /> : k === 'map' ? <OneMap /> : <OneBottle />)} />;
}

/* ================= 11. translation equivariance ================= */
type EqK = 'hand' | 'maps' | 'dense';
function EqHand() {
  const t = useSceneTime(), H = HAND, a = T(t, 0.4, 1.4), b = T(t, 2.4, 3.4);
  return (
    <group>
      <Cap x={IX} top={1.3} w={1.76} dy={0.22} size={0.12}>original</Cap>
      <Cells x={IX} top={1.3} cs={0.22} g={DIGIT7} nums={false} />
      <Win x={IX} top={1.3} cs={0.22} r={H.i} c={H.j} />
      <Cap x={-2.9} top={1.3} w={1.76} dy={0.22} size={0.12}>moved 1 pixel right</Cap>
      <Cells x={-2.9} top={1.3} cs={0.22} g={SHIFTED} nums={false} />
      {b > 0.5 && <Win x={-2.9} top={1.3} cs={0.22} r={H.i} c={H.j + 1} />}
      <Cap x={-4.4} top={-0.75} w={0.81} dy={0.2} size={0.12}>patch (1,4)</Cap>
      {a > 0.5 && <Cells x={-4.4} top={-0.75} cs={0.27} g={H.patch} />}
      <Cap x={-2.4} top={-0.75} w={0.81} dy={0.2} size={0.12}>patch (1,5)</Cap>
      {b > 0.5 && <Cells x={-2.4} top={-0.75} cs={0.27} g={EQUIV.patchShift} />}
      {b > 0.8 && <Label position={[-0.9, -0.45, 0.1]} size={0.15} color={COL.grn}>= same</Label>}
      {card('same answer', [`original patch: ${H.patch.flat().join(' ')}`, <>{'products sum to '}{sp(COL.org, sgn(H.sum))}</>, `moved patch: ${EQUIV.patchShift.flat().join(' ')}`, <>{'products sum to '}{sp(COL.org, sgn(EQUIV.same))}</>, 'only the position changed'], [0.8, 1.6, 3.0, 3.8, 4.8], 'green', 0.2)}
    </group>
  );
}
function EqMaps() {
  const t = useSceneTime(), H = HAND, m = absMax(MAP_VERT), a = T(t, 0.4, 1.4), b = T(t, 2.4, 3.4);
  return (
    <group>
      <Cap x={IX} top={1.2} w={1.8} dy={0.22} size={0.12}>map of the original</Cap>
      <Cells x={IX} top={1.2} cs={0.3} g={MAP_VERT} mode="div" m={m} numSize={0.1} reveal={() => a > 0.5} />
      <Win x={IX} top={1.2} cs={0.3} r={H.i} c={H.j} h={1} w={1} width={3} />
      <Sym at={[-2.45, 0.3]} size={0.15}>shift 1 →</Sym>
      <Cap x={-1.8} top={1.2} w={1.8} dy={0.22} size={0.12}>map of the moved digit</Cap>
      <Cells x={-1.8} top={1.2} cs={0.3} g={MAP_VERT_SHIFT} mode="div" m={m} numSize={0.1} reveal={() => b > 0.5} />
      {b > 0.5 && <Win x={-1.8} top={1.2} cs={0.3} r={H.i} c={H.j + 1} h={1} w={1} width={3} />}
      {card('the map moves too', ['same pattern, one column over', `value at (${H.i},${H.j}): ${sgn(MAP_VERT[H.i][H.j])}`, `value at (${H.i},${H.j + 1}): ${sgn(MAP_VERT_SHIFT[H.i][H.j + 1])}`, <>{'largest difference: '}{sp(COL.grn, String(EQUIV.maxDiff))}</>, 'that is equivariance'], [0.8, 1.6, 3.2, 4.2, 5.0], 'green', 0.2)}
    </group>
  );
}
function EqDense() {
  const t = useSceneTime(), a = T(t, 0.6, 1.8), b = T(t, 2.8, 4.0);
  const bar = (x: number, v: number, ref: number, color: string, label: string, val: string, g: number) => (
    <group>
      <R x={x} y={-1.1} w={0.7} h={Math.max(0.02, (v / ref) * 1.4 * g)} color={color} opacity={0.9} z={0.05} />
      <Label position={[x + 0.35, -1.3, 0.1]} size={0.12} color={COL.slate}>{label}</Label>
      {g > 0.95 && <Label position={[x + 0.35, -1.1 + (v / ref) * 1.4 + 0.14, 0.1]} size={0.13} color={COL.ink}>{val}</Label>}
    </group>
  );
  return (
    <group>
      <Label position={[-3.6, 1.3, 0.1]} size={0.13} color={COL.ink}>dense unit with a "7" template</Label>
      {bar(-4.5, EQUIV.tmpl, EQUIV.tmpl, COL.org, 'original', String(EQUIV.tmpl), a)}
      {bar(-3.5, EQUIV.tmplShift, EQUIV.tmpl, COL.red, 'moved', String(EQUIV.tmplShift), a)}
      <Label position={[-0.7, 1.3, 0.1]} size={0.13} color={COL.ink}>conv, then biggest value</Label>
      {bar(-1.4, EQUIV.gmax, EQUIV.gmax, COL.blu, 'original', String(EQUIV.gmax), b)}
      {bar(-0.4, EQUIV.gmaxShift, EQUIV.gmax, COL.grn, 'moved', String(EQUIV.gmaxShift), b)}
      {card('moving the digit', [`dense: ${EQUIV.tmpl} → ${EQUIV.tmplShift}`, 'it forgets the 7 moved', `conv + max: ${EQUIV.gmax} → ${EQUIV.gmaxShift}`, 'the same detector everywhere', <>{'so the answer is '}{sp(COL.grn, 'invariant')}</>], [1.2, 2.0, 3.4, 4.2, 5.0], 'green', 0.2)}
    </group>
  );
}
export function EquivMovie() {
  return <Mv<EqK> keys={['hand', 'maps', 'dense']} dur={{ hand: 7, maps: 7, dense: 7 }}
    cap={{ hand: '1 · Move the digit one pixel: the same nine numbers meet the same kernel', maps: '2 · So the feature map moves one pixel too: convolution is equivariant', dense: '3 · A dense unit loses the pattern; conv plus max keeps its answer' }}
    names={{ hand: '1 same patch', maps: '2 maps shift', dense: '3 vs a dense unit' }} render={(k) => (k === 'hand' ? <EqHand /> : k === 'maps' ? <EqMaps /> : <EqDense />)} />;
}

/* ================= 12. check questions, each worked ================= */
type QaK = 'size' | 'params' | 'rf';
function QaSize() {
  const t = useSceneTime(), q = QA.size, a = T(t, 0.4, 1.2), s = 2.2, os = (q.out / q.n) * s;
  return (
    <group>
      <R x={-4.5} y={-1.0} w={s} h={s} color="#e2e8f0" z={0.04} /><Outline x={-4.5} y={-1.0} w={s} h={s} color="#475569" z={0.08} />
      <Label position={[-3.4, -1.25, 0.1]} size={0.13} color={COL.ink}>32 × 32 input</Label>
      <R x={-4.5} y={1.2 - (5 / 32) * s} w={(5 / 32) * s} h={(5 / 32) * s} color={COL.org} opacity={0.8} z={0.1} />
      <Label position={[-4.1, 1.45, 0.1]} size={0.12} color={COL.org}>5×5 window</Label>
      <Sym at={[-1.8, 0.1]}>→</Sym>
      {a > 0.5 && <R x={-1.3} y={-1.0} w={os} h={os} color="#bfdbfe" z={0.04} />}
      {a > 0.5 && <Outline x={-1.3} y={-1.0} w={os} h={os} color={COL.blu} z={0.08} />}
      {a > 0.5 && <Label position={[-1.3 + os / 2, -1.25, 0.1]} size={0.13} color={COL.ink}>{`${q.out} × ${q.out} output`}</Label>}
      {card('Q1: output size', [`n = ${q.n}, k = ${q.k}, p = ${q.p}, s = ${q.s}`, `${q.n} + ${2 * q.p} − ${q.k} = ${q.n + 2 * q.p - q.k}`, `${q.n + 2 * q.p - q.k} ÷ ${q.s} = ${q.n + 2 * q.p - q.k}`, <>{'+ 1 = '}{sp(COL.red, String(q.out))}</>], [0.8, 1.8, 2.8, 3.8], 'amber', 0.2)}
    </group>
  );
}
function QaParams() {
  const t = useSceneTime(), q = QA.params;
  const a = T(t, 0.4, 1.2), b = T(t, 2.0, 2.8);
  const stack = (x: number, k: number, label: string, color: string) => (
    <group>
      {Array.from({ length: k }, (_, i) => <R key={i} x={x + (k - 1 - i) * 0.07} y={-0.6 + (k - 1 - i) * 0.07} w={1.1} h={1.1} color={color} opacity={0.3 + 0.6 * ((i + 1) / k)} z={0.05 + (k - i) * 0.001} />)}
      <Label position={[x + 0.6, -0.85, 0.1]} size={0.13} color={COL.ink}>{label}</Label>
    </group>
  );
  return (
    <group>
      {a > 0.5 && stack(-4.7, 5, '64 channels', COL.amb)}
      {a > 0.5 && <Sym at={[-3.2, -0.05]}>→</Sym>}
      {b > 0.5 && stack(-2.8, 7, '128 channels', COL.teal)}
      {card('Q2: parameters', [`one filter: 3×3×${q.cin} = ${3 * 3 * q.cin}`, `× ${q.cout} filters = ${n(3 * 3 * q.cin * q.cout)}`, `+ ${q.cout} biases`, <>{'= '}{sp(COL.red, n(q.total))}</>, 'no image size anywhere'], seq(0.8, 1.0, 5), 'amber', 0.2)}
    </group>
  );
}
function QaRf() {
  return <RfLine layers={[{ k: 3, s: 1 }, { k: 3, s: 1 }, { k: 3, s: 1 }]} nIn={9} title="Q3: three stacked 3×3 layers" />;
}
export function CheckMovie() {
  return <Mv<QaK> keys={['size', 'params', 'rf']} dur={{ size: 6, params: 6.5, rf: 7.5 }}
    cap={{ size: 'Output size of 32×32 input, 5×5 kernel, no padding, stride 1', params: 'Parameters of a 3×3 convolution from 64 to 128 channels', rf: 'Receptive field of three stacked 3×3 layers' }}
    names={{ size: 'Q1 output size', params: 'Q2 parameters', rf: 'Q3 receptive field' }} render={(k) => (k === 'size' ? <QaSize /> : k === 'params' ? <QaParams /> : <QaRf />)} />;
}
