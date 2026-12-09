/**
 * Linear attention and SSMs computed: the associativity trick checked numerically, a fixed-size state used as a
 * key-value memory (additive vs delta rule vs an uncompressed KV cache), and a fixed vs selective SSM recurrence.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Curve, Label, Matrix, Plot2D, Scatter, gaussFn, rng, type Frame } from '../mech';

type M = number[][];
const mm = (A: M, B: M): M => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const tr = (A: M): M => A[0].map((_, j) => A.map((r) => r[j]));
const elu1 = (x: number) => (x > 0 ? x + 1 : Math.exp(x)); // φ(x) = elu(x) + 1, Katharopoulos et al.

/* ---------- 1. associativity ---------- */
export const NQ = 8, DQ = 3;
const g1 = gaussFn(rng(17));
const rand = (r: number, c: number) => Array.from({ length: r }, () => Array.from({ length: c }, () => +g1().toFixed(2)));
export const Q = rand(NQ, DQ).map((r) => r.map(elu1)), K = rand(NQ, DQ).map((r) => r.map(elu1)), V = rand(NQ, DQ);
export const LEFT = mm(mm(Q, tr(K)), V); // (φQ φK^T) V: builds the n×n matrix
export const STATE = mm(tr(K), V); // φK^T V: d×d, independent of n
export const RIGHT = mm(Q, STATE);
export const ASSOC_DIFF = Math.max(...LEFT.flatMap((r, i) => r.map((v, j) => Math.abs(v - RIGHT[i][j]))));
export const ops = (n: number, d: number) => ({ quad: n * n * d * 2, lin: n * d * d * 2 });
function AssocScene({ order }: { order: 'left' | 'right' }) {
  const t = useSceneTime();
  const A = mm(Q, tr(K));
  const show = seg(t, 0.3, 1.2);
  return (
    <group>
      {order === 'left'
        ? <Matrix data={A} x={-2.2} y={0.1} cell={0.36} heat title={`φ(Q)φ(K)ᵀ: ${NQ}×${NQ}, grows as n²`} fmt={(v) => v.toFixed(1)} />
        : <Matrix data={STATE} x={-2.2} y={0.1} cell={0.55} heat title={`φ(K)ᵀV: ${DQ}×${DQ}, fixed size`} fmt={(v) => v.toFixed(2)} />}
      {show > 0.5 && <Matrix data={order === 'left' ? LEFT : RIGHT} x={2.6} y={0.1} cell={0.36} title="output (n × d)" fmt={(v) => v.toFixed(2)} />}
      <Label position={[0, -2.0, 0]} size={0.15} color="#334155">{`both orders give the same output: largest difference ${ASSOC_DIFF.toExponential(1)}`}</Label>
      <Label position={[0, -2.35, 0]} size={0.13} color="#475569">{`at n = 32,768, d = 128: ${(ops(32768, 128).quad / 1e9).toFixed(0)} G vs ${(ops(32768, 128).lin / 1e9).toFixed(1)} G multiply-adds`}</Label>
    </group>
  );
}
export function AssocMovie() {
  const [o, setO] = useState<'left' | 'right'>('left');
  return (
    <Movie3D key={o} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Drop the softmax and the product is associative: multiply K and V first, and the n×n matrix never exists'}
      controls={<div className="lsn-pills" role="group" aria-label="Order">{(['left', 'right'] as const).map((v) => <button key={v} type="button" aria-pressed={o === v} onClick={() => setO(v)}>{v === 'left' ? '(QKᵀ)V' : 'Q(KᵀV)'}</button>)}</div>}>
      <AssocScene order={o} />
    </Movie3D>
  );
}

/* ---------- 2. a fixed-size state as memory ---------- */
export const DM = 8;
/** Write n random (unit key, value) pairs into a DM×DM state, then read every key back; mean relative error. */
export function recall(n: number, rule: 'add' | 'delta' | 'cache', seed = 3) {
  const g = gaussFn(rng(seed));
  const keys = Array.from({ length: n }, () => { const k = Array.from({ length: DM }, () => g()); const s = Math.hypot(...k); return k.map((x) => x / s); });
  const vals = Array.from({ length: n }, () => Array.from({ length: DM }, () => g()));
  if (rule === 'cache') return 0; // softmax attention keeps every (k, v): with a sharp softmax, reading key i returns v_i
  let S: M = Array.from({ length: DM }, () => new Array(DM).fill(0));
  keys.forEach((k, i) => {
    const read = S[0].map((_, j) => S.reduce((s, row, a) => s + row[j] * k[a], 0));
    const w = rule === 'add' ? vals[i] : vals[i].map((v, j) => v - read[j]);
    S = S.map((row, a) => row.map((x, j) => x + k[a] * w[j]));
  });
  // errors on the most recent min(n, DM) writes and on all writes
  const errs = keys.map((k, i) => { const r = S[0].map((_, j) => S.reduce((s, row, a) => s + row[j] * k[a], 0)); return Math.hypot(...r.map((x, j) => x - vals[i][j])) / Math.hypot(...vals[i]); });
  return errs.reduce((a, b) => a + b, 0) / n;
}
export const NS_ = [2, 4, 8, 16, 32];
export const RECALL = { add: NS_.map((n) => recall(n, 'add')), delta: NS_.map((n) => recall(n, 'delta')) };
/** overwrite test: write (k, v1) then (k, v2); read k */
export const OVERWRITE = (() => {
  const v1 = [1, 2, 0, 0, 0, 0, 0, 0], v2 = [-3, 1, 0, 0, 0, 0, 0, 0];
  const add = v1.map((x, j) => x + v2[j]); // S = k v1ᵀ + k v2ᵀ, read k
  const delta = v2; // second write erases along k first
  return { v1, v2, add: add.slice(0, 2), delta: delta.slice(0, 2) };
})();
function RecallScene({ rule }: { rule: 'add' | 'delta' }) {
  const t = useSceneTime();
  const vals = RECALL[rule];
  return (
    <group>
      <Bars values={vals} labels={NS_.map((n) => `${n} pairs`)} x={0} y={-1.6} width={0.8} gap={0.5} maxH={3} scaleMax={Math.max(...RECALL.add, ...RECALL.delta)} colors={vals.map((_, i) => (NS_[i] <= DM ? '#2563eb' : '#dc2626'))} grow={seg(t, 0.2, 1.6)} fmt={(v) => v.toFixed(2)} />
      <Label position={[0, 2.1, 0]} size={0.16} color="#334155">{rule === 'add' ? 'additive update S += k vᵀ: interference from the start' : 'delta rule S += k (v − Sᵀk)ᵀ: erase along k, then write'}</Label>
      <Label position={[0, 1.75, 0]} size={0.14} color="#475569">{`mean relative error reading back every stored value from one ${DM}×${DM} state (red: more pairs than d = ${DM})`}</Label>
      <Label position={[0, -2.25, 0]} size={0.13} color="#475569">softmax attention with a KV cache stores every pair separately: no such limit, but memory grows with n</Label>
    </group>
  );
}
export function RecallMovie() {
  const [r, setR] = useState<'add' | 'delta'>('add');
  return (
    <Movie3D key={r} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'A fixed-size state is a compressed memory: write n random key-value pairs, then try to read them back'}
      controls={<div className="lsn-pills" role="group" aria-label="Update rule">{(['add', 'delta'] as const).map((v) => <button key={v} type="button" aria-pressed={r === v} onClick={() => setR(v)}>{v === 'add' ? 'linear attention (add)' : 'delta rule'}</button>)}</div>}>
      <RecallScene rule={r} />
    </Movie3D>
  );
}

/* ---------- 3. fixed vs selective SSM ---------- */
/** 40 tokens of noise with one marked token at t = 5 carrying value 1; the model must still output it at t = 39. */
export const LEN = 40, MARK = 5;
const g3 = gaussFn(rng(29));
export const XS = Array.from({ length: LEN }, (_, i) => (i === MARK ? 1 : 0.3 * g3()));
export const IS_MARK = XS.map((_, i) => i === MARK);
/** S4-like: h = a h + (1 - a) x with a fixed a. Selective (Mamba-like): Δ_t depends on the token, so a_t = exp(-Δ_t). */
export function runSSM(selective: boolean, a = 0.9) {
  let h = 0;
  return XS.map((x, i) => {
    const at = selective ? (IS_MARK[i] ? 0 : 1) : a; // large Δ on the marked token (reset and write), Δ ≈ 0 elsewhere (ignore)
    h = at * h + (1 - at) * x;
    return h;
  });
}
export const SSM = { fixed: runSSM(false), slow: runSSM(false, 0.99), selective: runSSM(true) };
const FS: Frame = { ox: -4.2, oy: -1.0, sx: 0.215, sy: 2.4, xMin: 0, xMax: 39, yMin: -0.3, yMax: 1.1 };
function SsmScene({ kind }: { kind: 'fixed' | 'slow' | 'selective' }) {
  const t = useSceneTime();
  const h = SSM[kind];
  const col = kind === 'selective' ? '#16a34a' : kind === 'slow' ? '#7c3aed' : '#dc2626';
  return (
    <group>
      <Plot2D f={FS} grow={seg(t, 0, 0.4)} xTicks={[0, 10, 20, 30, 39]} yTicks={[0, 1]} grid={false} xLabel="token position" />
      <Scatter f={FS} pts={XS.map((x, i) => [i, Math.max(-0.3, Math.min(1.1, x))] as [number, number])} colors={XS.map((_, i) => (IS_MARK[i] ? '#f59e0b' : '#94a3b8'))} size={0.06} show={seg(t, 0.2, 1)} />
      <Curve f={FS} fn={(x) => h[Math.min(LEN - 1, Math.round(x))]} samples={39} color={col} width={4} draw={seg(t, 0.8, 3)} />
      <Label position={[-4.1, 2.2, 0]} size={0.15} color={col} anchorX="left">{kind === 'selective' ? 'selective: the token decides Δ (write on the marked token, skip noise)' : `fixed a = ${kind === 'slow' ? '0.99' : '0.9'} for every token`}</Label>
      <Label position={[-4.1, 1.88, 0]} size={0.14} color="#334155" anchorX="left">{`state at the last token: ${h[LEN - 1].toFixed(3)} (target 1.000)`}</Label>
    </group>
  );
}
export function SsmMovie() {
  const [k, setK] = useState<'fixed' | 'slow' | 'selective'>('fixed');
  return (
    <Movie3D key={k} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'Remember the orange token through 34 noise tokens with one scalar state h = a·h + (1 − a)·x'}
      controls={<div className="lsn-pills" role="group" aria-label="SSM">{(['fixed', 'slow', 'selective'] as const).map((v) => <button key={v} type="button" aria-pressed={k === v} onClick={() => setK(v)}>{v === 'fixed' ? 'S4-like a = 0.9' : v === 'slow' ? 'S4-like a = 0.99' : 'selective (Mamba)'}</button>)}</div>}>
      <SsmScene kind={k} />
    </Movie3D>
  );
}
