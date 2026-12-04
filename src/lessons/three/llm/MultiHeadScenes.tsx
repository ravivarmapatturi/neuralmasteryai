/**
 * Multi-head attention on the same 7-token sentence as the self-attention lesson.
 * d_model = 4, h = 2 heads, d_head = 2. Head 1 learned "which noun does this pronoun mean",
 * head 2 learned "which verb is about me". Weights are small hand-made stand-ins for trained ones.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

import { Arcs, IT, Mat, Op, Panel, TOKENS, TokenRow, X, matmul, softmax, transpose } from './SelfAttentionScenes';

/* ---------- the numbers ---------- */
export const HEADS = [
  { name: 'head 1: who is it?', col: '#16a34a',
    Wq: [[0.2, 0], [0, 0.3], [2.2, 0], [0, 0.2]], Wk: [[2.2, 0], [0, 0.2], [0, 0], [0, 0.3]], Wv: [[1, 0], [0, 0.2], [0, 0.4], [0.1, 0]] },
  { name: 'head 2: what happens to it?', col: '#2563eb',
    Wq: [[0, 0.2], [0, 0], [2.0, 0], [0, 0.4]], Wk: [[0, 0], [2.0, 0], [0, 0.2], [0, 0.6]], Wv: [[0, 0.2], [1, 0], [0, 0.3], [0.1, 0.1]] },
];
const DH = 2;
export function headCalc(h: (typeof HEADS)[number], causal = false) {
  const Q = matmul(X, h.Wq), K = matmul(X, h.Wk), V = matmul(X, h.Wv);
  const S = matmul(Q, transpose(K)).map((r, i) => r.map((s, j) => (causal && j > i ? -Infinity : s / Math.sqrt(DH))));
  const A = S.map(softmax);
  return { Q, K, V, S, A, O: matmul(A, V) };
}
export const H1 = headCalc(HEADS[0]), H2 = headCalc(HEADS[1]);
export const CONCAT = H1.O.map((r, i) => [...r, ...H2.O[i]]);
export const WO = [[1.0, 0.0, 0.2, 0.0], [0.0, 1.0, 0.0, 0.2], [0.2, 0.0, 1.0, 0.0], [0.0, 0.2, 0.0, 1.0]];
export const MHA = matmul(CONCAT, WO);
// a single head of width 4 (Wq of both heads side by side) for comparison
const SINGLE = { name: 'single head', col: '#f59e0b', Wq: HEADS[0].Wq.map((r, i) => [...r, ...HEADS[1].Wq[i]]), Wk: HEADS[0].Wk.map((r, i) => [...r, ...HEADS[1].Wk[i]]), Wv: HEADS[0].Wv.map((r, i) => [...r, ...HEADS[1].Wv[i]]) };
export const ONE = (() => { const Q = matmul(X, SINGLE.Wq), K = matmul(X, SINGLE.Wk); const S = matmul(Q, transpose(K)).map((r) => r.map((s) => s / 2)); return S.map(softmax); })();
const f2 = (v: number) => v.toFixed(2);

/* ---------- 1. one head = one mixture ---------- */
function OneHeadScene() {
  const t = useSceneTime();
  const w = ONE[IT];
  return (
    <group>
      <TokenRow focus={IT} />
      <Arcs from={IT} w={w} grow={seg(t, 0.6, 2)} />
      <Panel position={[0, 2.25, 0]} lines={[['one head = ONE set of weights for "it"', '#334155', 0.2], [`cat ${f2(w[1])} · ate ${f2(w[2])} · was ${f2(w[5])}: two jobs blur into one average`, '#b91c1c', 0.16]]} />
    </group>
  );
}
export function OneHeadMovie() {
  return (
    <Movie3D duration={2.6} camera={[0, 0.4, 10]} caption={() => '"it" needs two different things: which noun it means, and what is said about it. One softmax must split its weight between them'}>
      <OneHeadScene />
    </Movie3D>
  );
}

/* ---------- 2. split the width into heads ---------- */
function SplitScene() {
  const t = useSceneTime();
  const s = ease(seg(t, 0.8, 2.2));
  const cols = ['#16a34a', '#16a34a', '#2563eb', '#2563eb'];
  return (
    <group>
      <Label position={[0, 2.2, 0]} size={0.2} color="#334155">d_model = 4  =  h (2 heads) × d_head (2)</Label>
      {[0, 1, 2, 3].map((d) => (
        <group key={d} position={[-1.2 + d * 0.8 + (d >= 2 ? s * 1.2 : -s * 0.2), 0.9, 0]}>
          <RoundedBox args={[0.7, 0.7, 0.3]} radius={0.08}><meshPhysicalMaterial color={s > 0.5 ? cols[d] : '#94a3b8'} clearcoat={1} /></RoundedBox>
          <Label position={[0, 0, 0.2]} size={0.18} color="#ffffff">{`f${d + 1}`}</Label>
        </group>
      ))}
      {s > 0.95 && (
        <>
          <Label position={[-0.9, 0.2, 0]} size={0.17} color="#16a34a">head 1 works in 2 dims</Label>
          <Label position={[1.9, 0.2, 0]} size={0.17} color="#2563eb">head 2 works in 2 dims</Label>
          <Panel position={[0, -0.6, 0]} lines={[['each head gets its OWN Wq, Wk, Wv (4×2 each)', '#334155', 0.18], ['so each head can learn a different notion of "relevant"', '#475569', 0.16], ['total work ≈ one big head of width 4: nothing is wasted', '#475569', 0.16]]} />
        </>
      )}
    </group>
  );
}
export function SplitMovie() {
  return (
    <Movie3D duration={3.2} camera={[0, 0.4, 10]} caption={() => 'Split the model width into equal slices: one slice per head'}>
      <SplitScene />
    </Movie3D>
  );
}

/* ---------- 3. each head's own attention pattern ---------- */
function HeadScene({ hi }: { hi: 0 | 1 }) {
  const t = useSceneTime();
  const H = hi === 0 ? H1 : H2;
  const h = HEADS[hi];
  const w = H.A[IT];
  return (
    <group>
      <TokenRow focus={IT} />
      <Arcs from={IT} w={w} grow={seg(t, 0.6, 2)} />
      <Mat data={H.Q} x={-2.6} y={0.95} cell={0.3} title={`Q of ${hi === 0 ? 'head 1' : 'head 2'}`} rowLabels={TOKENS} hlRow={IT} />
      <Mat data={H.K} x={-0.6} y={0.95} cell={0.3} title="K" hlRow={hi === 0 ? 1 : 2} />
      <Panel position={[2.9, 2.0, 0]} lines={[[h.name, h.col, 0.2], [hi === 0 ? 'pronoun queries match "animal" keys' : 'pronoun queries match "action" keys', '#475569', 0.15], [hi === 0 ? `"it" → cat ${f2(w[1])}` : `"it" → ate ${f2(w[2])}, was ${f2(w[5])}`, h.col, 0.18], ['learned in training, not programmed', '#64748b', 0.13]]} />
    </group>
  );
}
export function HeadMovie({ initial = 0 }: { initial?: 0 | 1 }) {
  const [hi, setHi] = useState<0 | 1>(initial);
  return (
    <Movie3D key={hi} duration={2.6} camera={[0, 0.4, 10]} caption={() => (hi === 0 ? 'Head 1 has learned to link a pronoun to its noun' : 'Head 2, on the same sentence, links "it" to the verbs describing it')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Head">
          <button type="button" aria-pressed={hi === 0} onClick={() => setHi(0)}>Head 1</button>
          <button type="button" aria-pressed={hi === 1} onClick={() => setHi(1)}>Head 2</button>
        </div>
      }>
      <HeadScene hi={hi} />
    </Movie3D>
  );
}

/* ---------- 4. concat and Wo ---------- */
function ConcatScene() {
  const t = useSceneTime();
  const ph = t < 1.8 ? 0 : t < 3.6 ? 1 : 2;
  const c = 0.5;
  return (
    <group>
      <Mat data={[H1.O[IT]]} x={-3.6} y={1.2} cell={c} title="head 1 output" shape={false} cells={[0, 1].map((k) => ({ r: 0, c: k, color: '#bbf7d0' }))} />
      <Mat data={[H2.O[IT]]} x={-3.6} y={0.0} cell={c} title="head 2 output" shape={false} cells={[0, 1].map((k) => ({ r: 0, c: k, color: '#bfdbfe' }))} />
      {ph >= 1 && <Op position={[-2.5, 0.6, 0]} text="→" />}
      {ph >= 1 && <Mat data={[CONCAT[IT]]} x={-1.2} y={0.6} cell={c} title="concat (1×4)" shape={false} cells={[{ r: 0, c: 0, color: '#bbf7d0' }, { r: 0, c: 1, color: '#bbf7d0' }, { r: 0, c: 2, color: '#bfdbfe' }, { r: 0, c: 3, color: '#bfdbfe' }]} />}
      {ph >= 2 && (
        <group>
          <Op position={[0.25, 0.6, 0]} text="×" />
          <Mat data={WO} x={1.45} y={0.6} cell={0.42} title="Wo (4×4, learned)" shape={false} />
          <Op position={[2.6, 0.6, 0]} text="=" />
          <Mat data={[MHA[IT]]} x={3.85} y={0.6} cell={0.5} title='new "it" (1×4)' shape={false} cells={[0, 1, 2, 3].map((k) => ({ r: 0, c: k, color: '#fca5a5' }))} />
        </group>
      )}
      <Panel position={[0, -1.4, 0]} lines={ph === 0 ? [['each head returns a small 2-number result', '#334155', 0.17]] : ph === 1 ? [['concatenate: place them side by side → back to width 4', '#334155', 0.17]] : [['Wo mixes what the heads found into one vector', '#334155', 0.17], [`[${CONCAT[IT].map(f2).join(', ')}] × Wo = [${MHA[IT].map(f2).join(', ')}]`, '#b91c1c', 0.15]]} />
    </group>
  );
}
export function ConcatMovie() {
  return (
    <Movie3D duration={5.4} camera={[0, 0.3, 10]} caption={(t) => (t < 1.8 ? 'Two heads, two small outputs for "it"' : t < 3.6 ? 'Concatenate them: width 2 + 2 = 4' : 'Multiply by the output matrix Wo: one combined vector, same width as the input')}>
      <ConcatScene />
    </Movie3D>
  );
}

/* ---------- 5. all heads, all tokens ---------- */
function GridsScene({ focus }: { focus: number }) {
  return (
    <group>
      <Mat data={H1.A} x={-2.3} y={0.5} cell={0.36} title="head 1 weights" shape={false} rowLabels={TOKENS} colLabels={TOKENS.map((x) => x.slice(0, 4))} hlRow={focus} heat />
      <Mat data={H2.A} x={2.3} y={0.5} cell={0.36} title="head 2 weights" shape={false} rowLabels={TOKENS} colLabels={TOKENS.map((x) => x.slice(0, 4))} hlRow={focus} heat />
      <Label position={[0, -2.05, 0]} size={0.16} color="#475569">{`row "${TOKENS[focus]}": head 1 reads ${TOKENS[H1.A[focus].indexOf(Math.max(...H1.A[focus]))]}, head 2 reads ${TOKENS[H2.A[focus].indexOf(Math.max(...H2.A[focus]))]}`}</Label>
    </group>
  );
}
export function GridsMovie() {
  const [focus, setFocus] = useState(IT);
  return (
    <Movie3D key={focus} duration={1.5} camera={[0, 0.3, 10]} caption={() => 'Two complete attention patterns for the same sentence, computed in parallel'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Token">
          {TOKENS.map((tk, i) => <button key={i} type="button" aria-pressed={focus === i} onClick={() => setFocus(i)}>{tk}</button>)}
        </div>
      }>
      <GridsScene focus={focus} />
    </Movie3D>
  );
}

/* ---------- 6. real sizes and cost ---------- */
function SizesScene({ h }: { h: number }) {
  const d = 4096, dh = d / h;
  const t = useSceneTime();
  const g = ease(seg(t, 0, 1.2));
  const shown = Math.min(h, 32);
  return (
    <group>
      {Array.from({ length: shown }, (_, i) => (
        <mesh key={i} position={[-4 + (i + 0.5) * (8 / shown), 0.8, 0]} scale={[1, g, 1]}>
          <boxGeometry args={[(8 / shown) * 0.86, 1.2, 0.3]} />
          <meshPhysicalMaterial color={`hsl(${(i * 360) / shown}, 70%, 60%)`} clearcoat={1} />
        </mesh>
      ))}
      <Label position={[0, 1.75, 0]} size={0.2} color="#334155">{`d_model 4096 split into ${h} head${h > 1 ? 's' : ''} of ${dh} dims`}</Label>
      <Panel position={[0, -0.35, 0]} lines={[
        [`parameters: Wq, Wk, Wv, Wo = 4 × 4096² = 67 M per layer (same for any h)`, '#334155', 0.16],
        [`compute: h × n² × d_head = n² × 4096 (same for any h)`, '#334155', 0.16],
        [h === 1 ? 'one pattern per token: everything must share one softmax' : `${h} different patterns per token, for free`, h === 1 ? '#b91c1c' : '#15803d', 0.17],
        ['too many heads → each head is too narrow to score well', '#64748b', 0.14],
      ]} />
    </group>
  );
}
export function SizesMovie() {
  const [h, setH] = useState(32);
  return (
    <Movie3D key={h} duration={1.4} camera={[0, 0.3, 10]} caption={() => 'Splitting into heads does not add parameters or compute: it divides the same width'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Heads">
          {[1, 8, 32, 128].map((v) => <button key={v} type="button" aria-pressed={h === v} onClick={() => setH(v)}>{`${v} head${v > 1 ? 's' : ''}`}</button>)}
        </div>
      }>
      <SizesScene h={h} />
    </Movie3D>
  );
}

/* ---------- 7. MQA / GQA and the KV cache ---------- */
function KvScene({ groups }: { groups: number }) {
  const heads = 32, perGroup = heads / groups;
  // Llama-2-70B-like numbers: 80 layers, head dim 128, fp16, context 4096
  const bytes = (g: number) => 2 * 80 * g * 128 * 2 * 4096;
  const mx = bytes(32);
  const t = useSceneTime();
  const gg = ease(seg(t, 0, 1.2));
  const cfgs = useMemo(() => [{ g: 32, n: 'MHA (32 K/V)' }, { g: 8, n: 'GQA (8 K/V)' }, { g: 1, n: 'MQA (1 K/V)' }], []);
  return (
    <group>
      <group position={[-2.2, 0.9, 0]}>
        {Array.from({ length: heads }, (_, i) => (
          <mesh key={i} position={[-2 + (i % 16) * 0.26, 0.5 - Math.floor(i / 16) * 0.3, 0]}>
            <boxGeometry args={[0.2, 0.2, 0.2]} /><meshPhysicalMaterial color="#f59e0b" clearcoat={1} />
          </mesh>
        ))}
        <Label position={[0, 0.95, 0]} size={0.15} color="#b45309">32 query heads</Label>
        {Array.from({ length: groups }, (_, i) => {
          const start = i * perGroup, span = Math.min(perGroup, 16);
          const x = -2 + ((start % 16) + span / 2 - 0.5) * 0.26, y = -0.55 - Math.floor(start / 16) * 0.3;
          return (
            <mesh key={i} position={[x, y, 0]}>
              <boxGeometry args={[span * 0.26 - 0.06, 0.2, 0.2]} /><meshPhysicalMaterial color="#2563eb" clearcoat={1} />
            </mesh>
          );
        })}
        <Label position={[0, -1.25, 0]} size={0.15} color="#1d4ed8">{`${groups} shared key/value head${groups > 1 ? 's' : ''} (${perGroup} query heads each)`}</Label>
      </group>
      <group position={[3.0, -1.6, 0]}>
        {cfgs.map((c, i) => {
          const h = (bytes(c.g) / mx) * 3 * gg;
          return (
            <group key={c.g} position={[(i - 1) * 0.9, 0, 0]}>
              <mesh position={[0, Math.max(0.02, h) / 2, 0]}><boxGeometry args={[0.55, Math.max(0.02, h), 0.3]} /><meshPhysicalMaterial color={c.g === groups ? '#dc2626' : '#cbd5e1'} clearcoat={1} /></mesh>
              <Label position={[0, h + 0.2, 0]} size={0.13} color="#0f172a">{`${(bytes(c.g) / 1e9).toFixed(1)} GB`}</Label>
              <Label position={[0, -0.22, 0]} size={0.11} color="#475569">{c.n}</Label>
            </group>
          );
        })}
        <Label position={[0, 3.85, 0]} size={0.15} color="#334155">KV cache for one 4,096-token chat</Label>
      </group>
    </group>
  );
}
export function KvMovie() {
  const [g, setG] = useState(8);
  return (
    <Movie3D key={g} duration={1.4} camera={[0, 0.3, 10]} caption={() => 'Queries stay per head; keys and values can be shared by a group of heads, shrinking the KV cache'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Key/value heads">
          {[32, 8, 1].map((v) => <button key={v} type="button" aria-pressed={g === v} onClick={() => setG(v)}>{v === 32 ? 'MHA: 32 K/V heads' : v === 8 ? 'GQA: 8 groups' : 'MQA: 1 K/V head'}</button>)}
        </div>
      }>
      <KvScene groups={g} />
    </Movie3D>
  );
}
