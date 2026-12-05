/**
 * Token embeddings with real numbers. Toy vocabulary of 8 tokens, d = 3 so vectors can be drawn as arrows.
 * The "trained" table is a small hand-made stand-in for what training produces; the "untrained" table is seeded random.
 * Every product, cosine, gradient, logit and parameter count below is computed here.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState, type ReactNode } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow, rng } from '../mech';
import { Mat } from './SelfAttentionScenes';

/* ---------- the numbers ---------- */
export const VOCAB = ['the', 'cat', 'dog', 'sat', 'ran', 'on', 'mat', 'rug'];
export const V = VOCAB.length, D = 3;
export const COL = ['#475569', '#16a34a', '#0d9488', '#2563eb', '#7c3aed', '#64748b', '#c2410c', '#d97706'];
export const FILL = ['#f1f5f9', '#dcfce7', '#ccfbf1', '#dbeafe', '#ede9fe', '#f1f5f9', '#ffedd5', '#fef3c7'];
export const E: number[][] = [
  [0.10, 0.15, 0.90], // the
  [0.90, 0.20, 0.10], // cat
  [0.80, 0.30, 0.20], // dog
  [0.15, 0.90, 0.20], // sat
  [0.25, 0.85, 0.10], // ran
  [0.20, 0.25, 0.80], // on
  [0.45, -0.35, 0.60], // mat
  [0.50, -0.30, 0.65], // rug
];
const R0 = rng(11);
export const E0: number[][] = Array.from({ length: V }, () => Array.from({ length: D }, () => +((R0() - 0.5) * 1.2).toFixed(2)));
export const SENT = [0, 1, 3, 5, 0, 6]; // the cat sat on the mat
export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (a: number[]) => Math.sqrt(dot(a, a));
export const cos = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b));
export const softmax = (v: number[]) => { const m = Math.max(...v); const e = v.map((x) => Math.exp(x - m)); const z = e.reduce((a, b) => a + b, 0); return e.map((x) => x / z); };
export const oneHot = (i: number) => Array.from({ length: V }, (_, j) => (j === i ? 1 : 0));
export const f2 = (v: number) => v.toFixed(2);
const vecS = (v: number[]) => `[${v.map(f2).join(', ')}]`;

/* ---------- shared visuals ---------- */
function Chip({ position, text, i, on = true, w = 0.9 }: { position: Vec3; text: string; i: number; on?: boolean; w?: number }) {
  const h = 0.4;
  return (
    <group position={position}>
      <RoundedBox args={[w, h, 0.16]} radius={0.07}><meshStandardMaterial color={on ? FILL[i] : '#ffffff'} /></RoundedBox>
      <Line points={[[-w / 2, -h / 2, 0.09], [w / 2, -h / 2, 0.09], [w / 2, h / 2, 0.09], [-w / 2, h / 2, 0.09], [-w / 2, -h / 2, 0.09]]} color={on ? COL[i] : '#cbd5e1'} lineWidth={on ? 2.2 : 1} />
      <Label position={[0, 0, 0.12]} size={0.16} color={on ? COL[i] : '#94a3b8'}>{text}</Label>
    </group>
  );
}
function Pills<T extends string | number | boolean>({ label, value, set, opts }: { label: string; value: T; set: (v: T) => void; opts: [NoInfer<T>, string][] }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {opts.map(([v, l]) => <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => set(v)}>{l}</button>)}
    </div>
  );
}

/** A small 3D coordinate frame; vectors become arrows from the origin. */
const S = 2.3;
const P = (v: number[]): Vec3 => [v[0] * S, v[1] * S, v[2] * S];
function Space({ children, position = [-1.2, -1.3, 0] }: { children: ReactNode; position?: Vec3 }) {
  return (
    <group position={position} rotation={[0.22, -0.62, 0]}>
      {[0, 1, 2].map((a) => {
        const lo: Vec3 = [0, 0, 0], hi: Vec3 = [0, 0, 0];
        lo[a] = -0.25 * S; hi[a] = 1.12 * S;
        const lab: Vec3 = [0, 0, 0]; lab[a] = 1.22 * S;
        return (
          <group key={a}>
            <Line points={[lo, hi]} color="#94a3b8" lineWidth={1.3} />
            <Label position={lab} size={0.13} color="#64748b">{`dim ${a + 1}`}</Label>
          </group>
        );
      })}
      {children}
    </group>
  );
}

/* ---------- 1. ids are just labels ---------- */
function IdScene() {
  const t = useSceneTime();
  const k = Math.min(SENT.length, Math.floor(seg(t, 0.3, 3.3) * (SENT.length + 1)));
  const g = ease(seg(t, 3.6, 4.6));
  const nx = (id: number) => -3.5 + id;
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.17} color="#334155">the sentence, cut into tokens, each replaced by its vocabulary id</Label>
      {SENT.map((id, i) => (
        <group key={i}>
          <Chip position={[-3.25 + i * 1.3, 1.65, 0]} text={VOCAB[id]} i={id} on={i < k} />
          {i < k && <Label position={[-3.25 + i * 1.3, 1.15, 0]} size={0.2} color={COL[id]}>{`id ${id}`}</Label>}
        </group>
      ))}
      {/* number line of ids */}
      <Line points={[[-3.9, -0.3, 0], [3.9, -0.3, 0]]} color="#94a3b8" lineWidth={1.5} />
      {VOCAB.map((w, id) => (
        <group key={id}>
          <mesh position={[nx(id), -0.3, 0]}><sphereGeometry args={[0.08, 16, 16]} /><meshStandardMaterial color={COL[id]} /></mesh>
          <Label position={[nx(id), -0.62, 0]} size={0.14} color="#64748b">{String(id)}</Label>
          <Label position={[nx(id), 0.05, 0]} size={0.16} color={COL[id]}>{w}</Label>
        </group>
      ))}
      <Label position={[-4.6, -0.3, 0]} size={0.13} color="#64748b" anchorX="left">id</Label>
      {g > 0.02 && (
        <group>
          <Line points={[[nx(1), -0.95, 0], [nx(2), -0.95, 0]]} color="#16a34a" lineWidth={3} />
          <Line points={[[nx(2), -1.3, 0], [nx(3), -1.3, 0]]} color="#b91c1c" lineWidth={3} />
          <Label position={[-1.5, -1.75, 0]} size={0.15} color="#15803d" anchorX="right">{`|cat − dog| = |1 − 2| = ${Math.abs(1 - 2)}`}</Label>
          <Label position={[-1.2, -1.75, 0]} size={0.15} color="#b91c1c" anchorX="left">{`|dog − sat| = |2 − 3| = ${Math.abs(2 - 3)}`}</Label>
          <Label position={[0, -2.2, 0]} size={0.15} color="#334155">as numbers, "dog" is exactly as close to "sat" as to "cat", and 7 × "on" ≠ anything meaningful</Label>
        </group>
      )}
    </group>
  );
}
export function IdMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={(t) => (t < 3.6 ? 'Each token becomes an integer id: its row number in the vocabulary' : 'An id is a name tag, not a measurement: differences between ids mean nothing')}>
      <IdScene />
    </Movie3D>
  );
}

/* ---------- 2. one-hot vectors and why they fail ---------- */
const PAIRS: [number, number][] = [[1, 2], [1, 6], [3, 4]];
function OneHotScene({ pair }: { pair: number }) {
  const [a, b] = PAIRS[pair];
  const I = VOCAB.map((_, i) => oneHot(i));
  const va = I[a], vb = I[b];
  const terms = va.map((x, j) => `${x}·${vb[j]}`).join(' + ');
  const d = Math.sqrt(va.reduce((s, x, j) => s + (x - vb[j]) ** 2, 0));
  return (
    <group>
      <Mat data={I} x={-2.4} y={0.35} cell={0.36} digits={0} title="one-hot vectors (8 tokens, 8 numbers each)" shape={false} rowLabels={VOCAB} colLabels={VOCAB.map((_, i) => String(i))}
        cells={[...va.map((_, c) => ({ r: a, c, color: FILL[a] })), ...vb.map((_, c) => ({ r: b, c, color: FILL[b] }))]} />
      <group position={[2.65, 1.75, 0]}>
        <Label position={[0, 0, 0]} size={0.19} color="#334155">{`"${VOCAB[a]}" vs "${VOCAB[b]}"`}</Label>
        <Label position={[0, -0.45, 0]} size={0.13} color="#475569">{`dot = ${terms}`}</Label>
        <Label position={[0, -0.8, 0]} size={0.17} color="#b91c1c">{`dot = ${dot(va, vb)}   so   cosine = ${f2(cos(va, vb))}`}</Label>
        <Label position={[0, -1.2, 0]} size={0.17} color="#b91c1c">{`distance = √2 = ${f2(d)}`}</Label>
        <Label position={[0, -1.7, 0]} size={0.15} color="#334155">the same for EVERY pair of tokens:</Label>
        <Label position={[0, -1.98, 0]} size={0.15} color="#334155">no token is closer to any other</Label>
        <Label position={[0, -2.55, 0]} size={0.15} color="#475569">{`GPT-2: each one-hot has ${(50257).toLocaleString('en-US')} numbers,`}</Label>
        <Label position={[0, -2.83, 0]} size={0.15} color="#475569">{`${(50256).toLocaleString('en-US')} of them zero`}</Label>
      </group>
    </group>
  );
}
export function OneHotMovie() {
  const [pair, setPair] = useState(0);
  return (
    <Movie3D key={pair} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'One-hot: a single 1 at the token\'s id. Any two different tokens share no 1, so their dot product is 0'}
      controls={<Pills<number> label="Pair" value={pair} set={setPair} opts={PAIRS.map(([a, b], i) => [i, `${VOCAB[a]} vs ${VOCAB[b]}`] as [number, string])} />}>
      <OneHotScene pair={pair} />
    </Movie3D>
  );
}

/* ---------- 3. the embedding table: lookup = take a row ---------- */
function TableScene() {
  const t = useSceneTime();
  const k = Math.min(SENT.length - 1, Math.floor(seg(t, 0.4, 6.4) * SENT.length));
  const id = SENT[k];
  const ry = (r: number) => 1.45 - r * 0.4;
  return (
    <group>
      {SENT.map((tid, i) => (
        <group key={i}>
          <Chip position={[-4.1, 1.75 - i * 0.62, 0]} text={VOCAB[tid]} i={tid} on={i <= k} w={0.8} />
          <Label position={[-3.25, 1.75 - i * 0.62, 0]} size={0.14} color={i <= k ? COL[tid] : '#94a3b8'} anchorX="left">{`id ${tid}`}</Label>
        </group>
      ))}
      <Mat data={E} x={-0.4} y={0.05} cell={0.4} title="embedding table E  (V × d = 8 × 3)" shape={false} rowLabels={VOCAB.map((w, i) => `${i} ${w}`)} colLabels={['d1', 'd2', 'd3']}
        cells={[0, 1, 2].map((c) => ({ r: id, c, color: FILL[id] }))} />
      <Line points={[[-2.6, 1.75 - k * 0.62, 0.1], [-1.65, ry(id), 0.1]]} color={COL[id]} lineWidth={2.4} />
      <Mat data={SENT.slice(0, k + 1).map((r) => E[r])} x={3.1} y={1.45 - (k * 0.4) / 2} cell={0.4} title={`X: ${k + 1} rows × 3`} shape={false}
        rowLabels={SENT.slice(0, k + 1).map((r) => VOCAB[r])} cells={[0, 1, 2].map((c) => ({ r: k, c, color: FILL[id] }))} />
      <Label position={[0, -2.25, 0]} size={0.15} color="#334155">{`"${VOCAB[id]}" (id ${id}) → copy row ${id} = ${vecS(E[id])}${k === 4 ? '   (same row as the first "the")' : ''}`}</Label>
    </group>
  );
}
export function TableMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={(t) => { const k = Math.min(SENT.length - 1, Math.floor(seg(t, 0.4, 6.4) * SENT.length)); return `Token ${k + 1} of 6: "${VOCAB[SENT[k]]}" has id ${SENT[k]}, so it gets row ${SENT[k]} of E`; }}>
      <TableScene />
    </Movie3D>
  );
}

/* ---------- 4. one-hot × E = the same row ---------- */
function ProductScene({ tok }: { tok: number }) {
  const t = useSceneTime();
  const j = Math.min(2, Math.floor(seg(t, 0.6, 6.6) * 3));
  const h = oneHot(tok);
  const prod = E.map((row, r) => row.map((v) => v * h[r]));
  const out = [0, 1, 2].map((c) => prod.reduce((s, r) => s + r[c], 0));
  const terms = h.map((x, r) => `${x}×${f2(E[r][j])}`).join(' + ');
  const shown = out.map((v, c) => (c <= j ? v : NaN));
  return (
    <group>
      <Mat data={h.map((x) => [x])} x={-3.9} y={0.35} cell={0.38} digits={0} title="one-hot" shape={false} rowLabels={VOCAB} cells={[{ r: tok, c: 0, color: FILL[tok] }]} />
      <Label position={[-3.25, 0.35, 0]} size={0.3} color="#334155">×</Label>
      <Mat data={E} x={-1.6} y={0.35} cell={0.38} title="E (8 × 3)" shape={false} hlCol={j} colLabels={['d1', 'd2', 'd3']} />
      <Label position={[-0.4, 0.35, 0]} size={0.3} color="#334155">→</Label>
      <Mat data={prod} x={1.0} y={0.35} cell={0.38} title="each row × its weight" shape={false} cells={[0, 1, 2].map((c) => ({ r: tok, c, color: FILL[tok] }))} />
      <Label position={[2.2, 0.35, 0]} size={0.24} color="#334155">sum ↓</Label>
      <group position={[3.75, 0.35, 0]}>
        <Label position={[0, 0.75, 0]} size={0.16} color="#334155">result (1 × 3)</Label>
        {shown.map((v, c) => (
          <group key={c} position={[(c - 1) * 0.5, 0.3, 0]}>
            <mesh><boxGeometry args={[0.46, 0.4, 0.06]} /><meshStandardMaterial color={Number.isNaN(v) ? '#ffffff' : FILL[tok]} /></mesh>
            {!Number.isNaN(v) && <Label position={[0, 0, 0.06]} size={0.13} color="#0f172a">{f2(v)}</Label>}
          </group>
        ))}
        <Label position={[0, -0.3, 0]} size={0.15} color={COL[tok]}>{`row ${tok} of E = ${vecS(E[tok])}`}</Label>
        <Label position={[0, -0.6, 0]} size={0.15} color="#15803d">{out.every((v, c) => Math.abs(v - E[tok][c]) < 1e-12) ? 'identical ✓' : ''}</Label>
      </group>
      <Label position={[0, -1.55, 0]} size={0.14} color="#334155">{`column d${j + 1}:  ${terms} = ${f2(out[j])}`}</Label>
      <Label position={[0, -1.95, 0]} size={0.15} color="#475569">{`here: ${V * D} multiplies, ${V * D - D} of them by zero.  GPT-2: ${(50257 * 768).toLocaleString('en-US')} multiplies per token, vs copying 768 numbers`}</Label>
    </group>
  );
}
export function ProductMovie() {
  const [tok, setTok] = useState(1);
  return (
    <Movie3D key={tok} duration={7.2} camera={[0, 0.2, 9.6]} caption={(t) => { const j = Math.min(2, Math.floor(seg(t, 0.6, 6.6) * 3)); return `Column d${j + 1}: multiply each of the 8 one-hot numbers by column d${j + 1} of E and add. Only the "1" survives`; }}
      controls={<Pills<number> label="Token" value={tok} set={setTok} opts={[[1, 'cat'], [3, 'sat'], [6, 'mat']]} />}>
      <ProductScene tok={tok} />
    </Movie3D>
  );
}

/* ---------- 5. geometry: untrained vs trained ---------- */
const GPAIRS: [number, number][] = [[1, 2], [3, 4], [6, 7], [1, 6], [1, 3]];
function GeometryScene({ trained, grow }: { trained: boolean; grow?: boolean }) {
  const t = useSceneTime();
  const g = grow ? ease(seg(t, 0.2, 1.6)) : 1;
  const T = trained ? E : E0;
  return (
    <group>
      <Space>
        {T.map((v, i) => <Arrow key={i} from={[0, 0, 0]} to={P(v.map((x) => x * Math.max(0.02, g)))} color={COL[i]} width={2.4} head={0.16} />)}
        {g > 0.95 && T.map((v, i) => { const p = P(v); const n = norm(p) || 1; return <Label key={i} position={[p[0] + (p[0] / n) * 0.28, p[1] + (p[1] / n) * 0.28 + 0.06, p[2] + (p[2] / n) * 0.28]} size={0.16} color={COL[i]}>{VOCAB[i]}</Label>; })}
      </Space>
      <group position={[3.55, 2.1, 0]}>
        <Label position={[0, 0, 0]} size={0.2} color={trained ? '#15803d' : '#b91c1c'}>{trained ? 'after training' : 'before training (random)'}</Label>
        <Label position={[0, -0.36, 0]} size={0.14} color="#64748b">cosine similarity</Label>
        {GPAIRS.map(([a, b], i) => {
          const c = cos(T[a], T[b]);
          return <Label key={i} position={[0, -0.75 - i * 0.38, 0]} size={0.16} color={c > 0.8 ? '#15803d' : c < 0.3 ? '#b91c1c' : '#334155'}>{`${VOCAB[a]} · ${VOCAB[b]}:  ${c >= 0 ? ' ' : ''}${f2(c)}`}</Label>;
        })}
      </group>
    </group>
  );
}
export function GeometryMovie() {
  const [trained, setTrained] = useState(false);
  return (
    <Movie3D key={String(trained)} duration={2} camera={[0, 0.2, 9.6]} caption={() => (trained ? 'Trained: animals point one way, verbs another, floor coverings a third. Drag to rotate' : `Random start: arrows point anywhere. cat · dog is only ${f2(cos(E0[1], E0[2]))}; related words are not close yet`)}
      controls={<Pills<boolean> label="Table" value={trained} set={setTrained} opts={[[false, 'Untrained table'], [true, 'Trained table']]} />}>
      <GeometryScene trained={trained} grow />
    </Movie3D>
  );
}

/* ---------- 6. cosine similarity, computed ---------- */
function CosScene({ a }: { a: number }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.2, 1.4));
  const others = VOCAB.map((_, i) => i).filter((i) => i !== a).sort((x, y) => cos(E[a], E[y]) - cos(E[a], E[x]));
  const b = others[0];
  const prods = E[a].map((x, i) => x * E[b][i]);
  return (
    <group>
      <Label position={[-2.3, 2.35, 0]} size={0.17} color="#334155">{`cosine of "${VOCAB[a]}" with every other token`}</Label>
      {others.map((i, r) => {
        const c = cos(E[a], E[i]);
        const w = Math.max(0.01, Math.abs(c) * 3.2 * g);
        const y = 1.85 - r * 0.42;
        return (
          <group key={i}>
            <Label position={[-4.1, y, 0]} size={0.15} color={COL[i]} anchorX="right">{VOCAB[i]}</Label>
            <mesh position={[-4.0 + (c >= 0 ? w / 2 : -w / 2), y, 0]}><boxGeometry args={[w, 0.28, 0.08]} /><meshStandardMaterial color={c >= 0 ? FILL[i] : '#fee2e2'} /></mesh>
            <Line points={[[-4.0, y - 0.14, 0.05], [-4.0 + w * Math.sign(c || 1), y - 0.14, 0.05], [-4.0 + w * Math.sign(c || 1), y + 0.14, 0.05], [-4.0, y + 0.14, 0.05]]} color={COL[i]} lineWidth={1.4} />
            {g > 0.95 && <Label position={[-4.0 + w + 0.32, y, 0]} size={0.14} color="#0f172a">{f2(c)}</Label>}
          </group>
        );
      })}
      <group position={[2.65, 1.9, 0]}>
        <Label position={[0, 0.4, 0]} size={0.17} color="#334155">{`nearest: "${VOCAB[b]}"`}</Label>
        <Label position={[0, 0, 0]} size={0.14} color={COL[a]}>{`${VOCAB[a]} = ${vecS(E[a])}`}</Label>
        <Label position={[0, -0.3, 0]} size={0.14} color={COL[b]}>{`${VOCAB[b]} = ${vecS(E[b])}`}</Label>
        <Label position={[0, -0.7, 0]} size={0.14} color="#334155">{`1. dot = ${prods.map(f2).join(' + ')} = ${f2(dot(E[a], E[b]))}`}</Label>
        <Label position={[0, -1.05, 0]} size={0.14} color="#334155">{`2. lengths: |${VOCAB[a]}| = ${f2(norm(E[a]))},  |${VOCAB[b]}| = ${f2(norm(E[b]))}`}</Label>
        <Label position={[0, -1.4, 0]} size={0.14} color="#334155">{`3. cos = ${f2(dot(E[a], E[b]))} / (${f2(norm(E[a]))} × ${f2(norm(E[b]))}) = ${f2(cos(E[a], E[b]))}`}</Label>
        <Label position={[0, -1.95, 0]} size={0.14} color="#475569">1 = same direction, 0 = unrelated,</Label>
        <Label position={[0, -2.22, 0]} size={0.14} color="#475569">−1 = opposite. Length does not matter</Label>
      </group>
    </group>
  );
}
export function CosMovie() {
  const [a, setA] = useState(1);
  return (
    <Movie3D key={a} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => `Nearest neighbours of "${VOCAB[a]}": cosine = dot product divided by both lengths`}
      controls={<Pills<number> label="Token" value={a} set={setA} opts={[[1, 'cat'], [3, 'sat'], [6, 'mat'], [0, 'the']]} />}>
      <CosScene a={a} />
    </Movie3D>
  );
}

/* ---------- 7. learning: the gradient only touches looked-up rows ---------- */
const DOG = 2, CAT = 1, LR = 0.6;
/** Output-side vectors the model uses to predict "sat" and "ran" (held fixed in this toy). */
export const CTX: [number, number[]][] = [[3, [0.8, 0.35, 0.1]], [4, [0.75, 0.3, 0.2]]];
const sig = (x: number) => 1 / (1 + Math.exp(-x));
/** Toy objective for the pair (dog, next word): loss = −log σ(e_dog · c_next). */
export function trainDog(steps: number) {
  let e = [...E0[DOG]];
  const hist: { e: number[]; grad: number[]; loss: number; next: number }[] = [];
  for (let s = 0; s <= steps; s++) {
    const [next, c] = CTX[s % 2];
    const z = dot(e, c);
    const grad = c.map((x) => -(1 - sig(z)) * x);
    hist.push({ e: [...e], grad, loss: -Math.log(sig(z)), next });
    e = e.map((x, i) => x - LR * grad[i]);
  }
  return hist;
}
function LearnScene({ steps }: { steps: number }) {
  const hist = trainDog(steps);
  const cur = hist[steps];
  const table = E0.map((r, i) => (i === DOG ? cur.e : r));
  const G = VOCAB.map((_, i) => (i === DOG ? cur.grad : [0, 0, 0]));
  const after = cur.e.map((x, i) => x - LR * cur.grad[i]);
  return (
    <group>
      <Label position={[0, -2.25, 0]} size={0.16} color="#334155">{`training example: "the dog ${VOCAB[cur.next]}" → the loss only used row ${DOG} ("dog")`}</Label>
      <Mat data={table} x={-3.0} y={0.25} cell={0.42} title={`E after ${steps} updates`} shape={false} rowLabels={VOCAB} cells={[0, 1, 2].map((c) => ({ r: DOG, c, color: FILL[DOG] }))} />
      <Mat data={G} x={-0.2} y={0.25} cell={0.42} title="gradient of the loss w.r.t. E" shape={false} cells={[0, 1, 2].map((c) => ({ r: DOG, c, color: '#fee2e2' }))} />
      <Label position={[-0.2, -1.6, 0]} size={0.14} color="#b91c1c">7 of 8 rows: gradient exactly 0</Label>
      <group position={[3.3, 1.4, 0]}>
        <Label position={[0, 0.2, 0]} size={0.15} color="#334155">{`update: row − ${LR} × gradient`}</Label>
        <Label position={[0, -0.15, 0]} size={0.14} color={COL[DOG]}>{`${vecS(cur.e)} →`}</Label>
        <Label position={[0, -0.45, 0]} size={0.14} color={COL[DOG]}>{vecS(after)}</Label>
        <Label position={[0, -0.95, 0]} size={0.16} color="#334155">{`loss = ${cur.loss.toFixed(3)}`}</Label>
        <Label position={[0, -1.35, 0]} size={0.16} color="#15803d">{`cos(dog, cat) = ${f2(cos(cur.e, E[CAT]))}`}</Label>
        <Label position={[0, -1.7, 0]} size={0.13} color="#64748b">{`(started at ${f2(cos(E0[DOG], E[CAT]))})`}</Label>
        <Label position={[0, -2.2, 0]} size={0.13} color="#475569">dog keeps appearing where cat does,</Label>
        <Label position={[0, -2.46, 0]} size={0.13} color="#475569">so it is pushed toward the same direction</Label>
      </group>
    </group>
  );
}
export function LearnMovie() {
  const [steps, setSteps] = useState(0);
  return (
    <Movie3D key={steps} duration={1} camera={[0, 0.2, 9.6]} caption={() => (steps === 0 ? 'Before any update: "dog" is a random row. Move the slider to run gradient-descent steps' : `After ${steps} steps only the "dog" row has moved; every other row is untouched`)}
      controls={<label className="m3d-range">updates <b>{steps}</b><input type="range" min={0} max={20} step={1} value={steps} onChange={(e) => setSteps(Number(e.target.value))} /></label>}>
      <LearnScene steps={steps} />
    </Movie3D>
  );
}

/* ---------- 8. parameter cost V × d ---------- */
export const MODELS = {
  toy: { name: 'this toy', V: 8, d: 3, total: 8 * 3, tied: true },
  gpt2: { name: 'GPT-2 small', V: 50257, d: 768, total: 124_439_808, tied: true },
  l3_8b: { name: 'Llama-3 8B', V: 128256, d: 4096, total: 8_030_261_248, tied: false },
  l3_70b: { name: 'Llama-3 70B', V: 128256, d: 8192, total: 70_553_706_496, tied: false },
} as const;
export type ModelKey = keyof typeof MODELS;
const fmtN = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} M` : n.toLocaleString('en-US'));
export function embCost(k: ModelKey) {
  const m = MODELS[k];
  const one = m.V * m.d;
  const emb = m.tied ? one : 2 * one;
  return { ...m, one, emb, share: emb / m.total, bytes: one * 2 };
}
function CostScene({ k }: { k: ModelKey }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.2, 1.4));
  const c = embCost(k);
  const W = 8.4;
  return (
    <group>
      <Label position={[0, 2.3, 0]} size={0.2} color="#0f172a">{`${c.name}:  V × d = ${c.V.toLocaleString('en-US')} × ${c.d.toLocaleString('en-US')} = ${c.one.toLocaleString('en-US')} numbers`}</Label>
      <Label position={[0, 1.85, 0]} size={0.15} color="#475569">{`one row per token, ${c.d.toLocaleString('en-US')} learned numbers per row;  in 16-bit floats that table alone is ${fmtN(c.bytes)}B`}</Label>
      {/* stacked bar: embedding share of all parameters */}
      <group position={[-W / 2, 0.75, 0]}>
        <mesh position={[(W * c.share * g) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, W * c.share * g), 0.6, 0.1]} /><meshStandardMaterial color="#fbcfe8" /></mesh>
        <mesh position={[W * c.share * g + (W * (1 - c.share * g)) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, W * (1 - c.share * g)), 0.6, 0.1]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
        <Line points={[[0, -0.3, 0.06], [W, -0.3, 0.06], [W, 0.3, 0.06], [0, 0.3, 0.06], [0, -0.3, 0.06]]} color="#475569" lineWidth={1.4} />
        <Line points={[[W * c.share * g, -0.3, 0.06], [W * c.share * g, 0.3, 0.06]]} color="#be185d" lineWidth={2} />
      </group>
      <Label position={[-4.2, 0.0, 0]} size={0.16} color="#be185d" anchorX="left">{`embedding ${c.tied ? '(shared in and out)' : 'in + separate output head'}: ${fmtN(c.emb)} = ${(c.share * 100).toFixed(1)}% of all parameters`}</Label>
      <Label position={[-4.2, -0.4, 0]} size={0.16} color="#475569" anchorX="left">{`everything else (attention, feed-forward, norms): ${fmtN(c.total - c.emb)}`}</Label>
      <Label position={[-4.2, -1.0, 0]} size={0.15} color="#334155" anchorX="left">{`a one-hot input would be ${c.V.toLocaleString('en-US')} numbers per token; the embedding is ${c.d.toLocaleString('en-US')}  (${(c.V / c.d).toFixed(1)}× smaller)`}</Label>
      <Label position={[-4.2, -1.45, 0]} size={0.15} color="#334155" anchorX="left">{`bigger vocabulary → more rows → more parameters, and each step only trains the rows it used`}</Label>
    </group>
  );
}
export function CostMovie() {
  const [k, setK] = useState<ModelKey>('gpt2');
  return (
    <Movie3D key={k} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Pink = the embedding table(s), grey = the rest of the model. Small models spend a big share on the vocabulary'}
      controls={<Pills<'toy' | 'gpt2' | 'l3_8b' | 'l3_70b'> label="Model" value={k} set={setK} opts={[['toy', 'Toy (8 × 3)'], ['gpt2', 'GPT-2 small'], ['l3_8b', 'Llama-3 8B'], ['l3_70b', 'Llama-3 70B']]} />}>
      <CostScene k={k} />
    </Movie3D>
  );
}

/* ---------- 9. tied input/output embeddings ---------- */
export const H = [2.0, -2.0, 2.0]; // final hidden vector after "the cat sat on the"
const R1 = rng(5);
export const W_OUT = E.map((r) => r.map((v) => +(v + (R1() - 0.5) * 0.9).toFixed(2)));
function TiedScene({ tied }: { tied: boolean }) {
  const t = useSceneTime();
  const W = tied ? E : W_OUT;
  const WT = W[0].map((_, c) => W.map((r) => r[c]));
  const logits = W.map((r) => dot(H, r));
  const p = softmax(logits);
  const j = Math.min(V - 1, Math.floor(seg(t, 0.4, 6.0) * V));
  const g = ease(seg(t, 6.0, 7.0));
  return (
    <group>
      <Mat data={[H]} x={-3.9} y={1.7} cell={0.42} title="h (last position)" shape={false} />
      <Label position={[-3.0, 1.7, 0]} size={0.28} color="#334155">×</Label>
      <Mat data={WT} x={0.15} y={1.3} cell={0.42} title={tied ? 'E^T  (the SAME table, rows turned into columns)' : 'W_out^T  (a separate 3 × 8 table)'} shape={false} colLabels={VOCAB} hlCol={j} />
      <Label position={[0, 0.55, 0]} size={0.15} color="#334155">{`logit("${VOCAB[j]}") = ${H.map((h, i) => `${f2(h)}×${f2(W[j][i])}`).join(' + ')} = ${f2(logits[j])}`}</Label>
      {/* probability bars */}
      {VOCAB.map((w, i) => {
        const x = -3.15 + i * 0.9, hgt = Math.max(0.01, p[i] * 3.2 * (i <= j ? 1 : 0));
        return (
          <group key={i}>
            <mesh position={[x, -1.95 + hgt / 2, 0]}><boxGeometry args={[0.5, hgt, 0.1]} /><meshStandardMaterial color={FILL[i]} /></mesh>
            <Line points={[[x - 0.25, -1.95, 0.06], [x - 0.25, -1.95 + hgt, 0.06], [x + 0.25, -1.95 + hgt, 0.06], [x + 0.25, -1.95, 0.06]]} color={COL[i]} lineWidth={1.4} />
            <Label position={[x, -2.2, 0]} size={0.14} color={COL[i]}>{w}</Label>
            {g > 0.5 && <Label position={[x, -1.82 + hgt, 0]} size={0.12} color="#0f172a">{f2(p[i])}</Label>}
          </group>
        );
      })}
      <Label position={[4.2, -0.3, 0]} size={0.14} color="#334155">softmax → P(next)</Label>
      <Label position={[4.2, -0.8, 0]} size={0.14} color={tied ? '#15803d' : '#b91c1c'}>{tied ? 'tied: 0 extra numbers' : `untied: +${V * D} numbers`}</Label>
      <Label position={[4.2, -1.1, 0]} size={0.13} color="#475569">{tied ? `GPT-2 saves ${(50257 * 768).toLocaleString('en-US')}` : `Llama-3 8B: +${(128256 * 4096).toLocaleString('en-US')}`}</Label>
    </group>
  );
}
export function TiedMovie() {
  const [tied, setTied] = useState(true);
  return (
    <Movie3D key={String(tied)} duration={7.2} camera={[0, 0.2, 9.6]} caption={(t) => (t < 6 ? 'Output score for each word = dot product of h with that word\'s column' : tied ? 'Tied: the input table, transposed, also scores the next word. "mat" and "rug" win' : 'Untied: a second V × d table does the scoring, with its own learned numbers')}
      controls={<Pills<boolean> label="Output head" value={tied} set={setTied} opts={[[true, 'Tied (reuse E)'], [false, 'Untied (separate W_out)']]} />}>
      <TiedScene tied={tied} />
    </Movie3D>
  );
}

/* ---------- 10. static vs contextual: "bank" ---------- */
export const BW = ['muddy', 'river', 'cash', 'at', 'bank'];
export const BE: number[][] = [[0.15, 0.85, 0.1], [0.05, 1.0, 0.3], [1.0, 0.05, 0.25], [0.15, 0.1, 0.6], [0.55, 0.55, 0.3]];
const BCOL = ['#0d9488', '#0369a1', '#a16207', '#64748b', '#be185d'];
export const BSENT = [[0, 1, 4], [2, 3, 4]];
/** One attention step with raw vectors (no learned W_q, W_k, W_v): bank's scores, weights, mixed output. */
export function contextual(s: number) {
  const ids = BSENT[s];
  const q = BE[4];
  const scores = ids.map((i) => dot(q, BE[i]) / Math.sqrt(D));
  const w = softmax(scores);
  const out = [0, 1, 2].map((c) => ids.reduce((acc, i, k) => acc + w[k] * BE[i][c], 0));
  return { ids, scores, w, out };
}
function BankScene({ s }: { s: number }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.4, 1.8));
  const A = contextual(0), B = contextual(1);
  const cur = s === 0 ? A : B;
  const outCol = s === 0 ? '#0369a1' : '#a16207';
  return (
    <group>
      <Space position={[-2.6, -1.4, 0]}>
        {cur.ids.filter((i) => i !== 4).map((i) => <Arrow key={i} from={[0, 0, 0]} to={P(BE[i])} color={BCOL[i]} width={1.6} head={0.13} label={BW[i]} />)}
        <Arrow from={[0, 0, 0]} to={P(BE[4])} color="#be185d" width={2.6} head={0.16} label="bank (static)" />
        {g > 0.02 && <Arrow from={[0, 0, 0]} to={P(BE[4].map((v, c) => lerp(v, cur.out[c], g)))} color={outCol} width={3} head={0.17} />}
      </Space>
      <group position={[2.6, 2.1, 0]}>
        <Label position={[0, 0.15, 0]} size={0.19} color="#0f172a">{`"${cur.ids.map((i) => BW[i]).join(' ')}"`}</Label>
        <Label position={[0, -0.25, 0]} size={0.14} color="#475569">{`static row for bank: ${vecS(BE[4])} (same in both)`}</Label>
        {cur.ids.map((i, k) => <Label key={i} position={[0, -0.65 - k * 0.32, 0]} size={0.14} color={BCOL[i]}>{`weight on "${BW[i]}" = ${f2(cur.w[k])}`}</Label>)}
        <Label position={[0, -1.7, 0]} size={0.15} color={outCol}>{`bank after attention = ${vecS(cur.out)}`}</Label>
        <Label position={[0, -2.25, 0]} size={0.15} color="#334155">{`static vs static: cos = ${f2(cos(BE[4], BE[4]))}`}</Label>
        <Label position={[0, -2.6, 0]} size={0.15} color="#334155">{`river-bank vs cash-bank after attention: cos = ${f2(cos(A.out, B.out))}`}</Label>
      </group>
    </group>
  );
}
export function BankMovie() {
  const [s, setS] = useState(0);
  return (
    <Movie3D key={s} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => (s === 0 ? 'Same static row for "bank"; after mixing in its neighbours it leans toward river' : 'Same static row for "bank"; in this sentence it leans toward cash')}
      controls={<Pills<number> label="Sentence" value={s} set={setS} opts={[[0, 'muddy river bank'], [1, 'cash at bank']]} />}>
      <BankScene s={s} />
    </Movie3D>
  );
}

/* ---------- 11/12. the whole pipeline for one token ---------- */
function PipeScene({ shapes }: { shapes: boolean }) {
  const t = useSceneTime();
  const tok = 1;
  const a = ease(seg(t, 0.2, 1.0)), b = ease(seg(t, 1.2, 2.2)), c = ease(seg(t, 2.4, 3.4)), d = ease(seg(t, 3.6, 4.6));
  const xs = [-4.4, -3.0, -1.2, 3.0];
  return (
    <group>
      <group scale={Math.max(0.001, a)} position={[xs[0], 0.6, 0]}>
        <Chip position={[0, 0.5, 0]} text="cat" i={tok} />
        <Label position={[0, -0.1, 0]} size={0.18} color={COL[tok]}>{`id ${tok}`}</Label>
        <Label position={[0, -0.6, 0]} size={0.13} color="#64748b">{shapes ? 'input ids: (B, T)' : '1. tokenize'}</Label>
      </group>
      <group scale={Math.max(0.001, b)}>
        <Mat data={oneHot(tok).map((x) => [x])} x={xs[1]} y={0.6} cell={0.3} digits={0} title={shapes ? 'one-hot: V numbers' : '2. one-hot (in theory)'} shape={false} cells={[{ r: tok, c: 0, color: FILL[tok] }]} />
      </group>
      <group scale={Math.max(0.001, c)}>
        <Mat data={E} x={xs[2]} y={0.6} cell={0.3} title={shapes ? 'E: (V, d)' : '3. take row 1 of E'} shape={false} rowLabels={VOCAB} cells={[0, 1, 2].map((cc) => ({ r: tok, c: cc, color: FILL[tok] }))} />
      </group>
      <group scale={Math.max(0.001, d)}>
        <Label position={[xs[3] + 0.9, 1.25, 0]} size={0.16} color="#334155" anchorX="left">{shapes ? 'output: (B, T, d)' : '4. a point in space'}</Label>
        <group position={[xs[3] - 0.6, -0.2, 0]} scale={0.68}>
          <Space position={[0, 0, 0]}>
            {[1, 2, 6].map((i) => <Arrow key={i} from={[0, 0, 0]} to={[E[i][0] * 1.4, E[i][1] * 1.4, E[i][2] * 1.4]} color={COL[i]} width={2} head={0.12} label={VOCAB[i]} />)}
          </Space>
        </group>
      </group>
      <Label position={[0, -1.75, 0]} size={0.15} color="#334155">{shapes ? 'GPT-2: (B, T) ids → (B, T, 768);  one table of 50,257 × 768 learned numbers' : `cat → id 1 → row ${vecS(E[1])} → close to dog (cos ${f2(cos(E[1], E[2]))}), far from mat (cos ${f2(cos(E[1], E[6]))})`}</Label>
      <Label position={[0, -2.15, 0]} size={0.15} color="#475569">then attention turns this static vector into a contextual one</Label>
    </group>
  );
}
export function PipeMovie({ shapes = false }: { shapes?: boolean }) {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={(t) => (shapes ? 'Interview view: the same pipeline with tensor shapes' : t < 1.2 ? 'Recap 1: text → token id' : t < 2.4 ? 'Recap 2: the id as a one-hot vector (the maths view)' : t < 3.6 ? 'Recap 3: one-hot × E = take one row (the fast view)' : 'Recap 4: the row is a learned point; similar tokens sit close')}>
      <PipeScene shapes={shapes} />
    </Movie3D>
  );
}
