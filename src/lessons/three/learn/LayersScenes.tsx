/**
 * Neural network layers, computed: parameter counts from the formulas (checked against the Learn page's PyTorch
 * output), BatchNorm vs LayerNorm on the same seeded tensor, and one attention head with and without a causal mask.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, Matrix, gaussFn, rng } from '../mech';

/* ---------- 1. parameter counts ---------- */
export const P = {
  linear: (i: number, o: number) => i * o + o,
  embedding: (v: number, d: number) => v * d,
  conv: (ci: number, co: number, k: number, dims: 1 | 2) => co * ci * k ** dims + co,
  depthwise: (c: number, k: number) => c * k * k + c,
  convT: (ci: number, co: number, k: number) => ci * co * k * k + co,
  lstm: (i: number, h: number) => 4 * (h * (i + h) + 2 * h),
  gru: (i: number, h: number) => 3 * (h * (i + h) + 2 * h),
  mha: (d: number) => 4 * (d * d + d),
  layernorm: (d: number) => 2 * d,
};
export const LAYER_ROWS = [
  { name: 'Linear 512→256', v: P.linear(512, 256), page: 131328 },
  { name: 'Embedding 32k×512', v: P.embedding(32000, 512), page: 16384000 },
  { name: 'Conv1d 64→128 k5', v: P.conv(64, 128, 5, 1), page: 41088 },
  { name: 'Conv2d 3→64 k3', v: P.conv(3, 64, 3, 2), page: 1792 },
  { name: 'depthwise 64 k3', v: P.depthwise(64, 3), page: 640 },
  { name: 'ConvT 64→32 k2', v: P.convT(64, 32, 2), page: 8224 },
  { name: 'LSTM 128→256', v: P.lstm(128, 256), page: 395264 },
  { name: 'GRU 128→256', v: P.gru(128, 256), page: 296448 },
  { name: 'MHA d=512', v: P.mha(512), page: 1050624 },
  { name: 'LayerNorm 512', v: P.layernorm(512), page: 1024 },
];
export const ALL_MATCH = LAYER_ROWS.every((r) => r.v === r.page);
function ParamScene() {
  const t = useSceneTime();
  return (
    <group>
      <Bars values={LAYER_ROWS.map((r) => Math.log10(r.v))} x={0} y={-1.9} width={0.5} gap={0.32} maxH={3.4} scaleMax={7.3}
        colors={['#2563eb', '#7c3aed', '#16a34a', '#16a34a', '#16a34a', '#16a34a', '#dc2626', '#dc2626', '#f59e0b', '#64748b']} grow={seg(t, 0.2, 2)} fmt={(_, i) => LAYER_ROWS[i].v.toLocaleString('en-US')} />
      {LAYER_ROWS.map((r, i) => <Label key={r.name} position={[-3.69 + i * 0.82, -2.15 - (i % 2) * 0.28, 0]} size={0.11} color="#475569">{r.name}</Label>)}
      <Label position={[0, 2.15, 0]} size={0.15} color="#334155">{`parameters from the formulas (bar height log10); ${ALL_MATCH ? 'all 10 match' : 'mismatch with'} PyTorch's counts on the Learn page`}</Label>
    </group>
  );
}
export function ParamMovie() {
  return (
    <Movie3D duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Parameter count = memory; shared-across-positions layers are tiny for the work they do'}>
      <ParamScene />
    </Movie3D>
  );
}

/* ---------- 2. BatchNorm vs LayerNorm ---------- */
const g = gaussFn(rng(61));
/** 4 examples × 5 features, each feature with its own scale and offset */
export const XN = Array.from({ length: 4 }, () => [0, 1, 2, 3, 4].map((j) => +(3 * j - 4 + (j + 1) * g()).toFixed(2)));
const norm = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; const s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length + 1e-5); return v.map((x) => (x - m) / s); };
export const BN = (() => { const cols = XN[0].map((_, j) => norm(XN.map((r) => r[j]))); return XN.map((_, i) => cols.map((c) => c[i])); })();
export const LN = XN.map(norm);
function NormScene({ kind }: { kind: 'bn' | 'ln' }) {
  const t = useSceneTime();
  const Y = kind === 'bn' ? BN : LN;
  const k = Math.min(kind === 'bn' ? 4 : 3, Math.floor(seg(t, 0.5, 3) * (kind === 'bn' ? 5 : 4)));
  return (
    <group>
      <Matrix data={XN} x={-2.3} y={0.1} cell={0.62} heat title="input: 4 examples × 5 features" highlight={kind === 'bn' ? { c: k } : { r: k }} rowLabels={['ex 1', 'ex 2', 'ex 3', 'ex 4']} />
      <Matrix data={Y} x={2.3} y={0.1} cell={0.62} heat title={kind === 'bn' ? 'BatchNorm: each column → mean 0, std 1' : 'LayerNorm: each row → mean 0, std 1'} highlight={kind === 'bn' ? { c: k } : { r: k }} />
      <Label position={[0, -1.85, 0]} size={0.14} color="#475569">{kind === 'bn' ? 'statistics across the batch: depends on the other examples, so train and eval differ' : 'statistics within one example: same in training and inference, any batch size'}</Label>
    </group>
  );
}
export function NormMovie() {
  const [k, setK] = useState<'bn' | 'ln'>('bn');
  return (
    <Movie3D key={k} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => 'Same tensor, same formula (x − mean)/std, different axis'}
      controls={<div className="lsn-pills" role="group" aria-label="Norm">{(['bn', 'ln'] as const).map((v) => <button key={v} type="button" aria-pressed={k === v} onClick={() => setK(v)}>{v === 'bn' ? 'BatchNorm' : 'LayerNorm'}</button>)}</div>}>
      <NormScene kind={k} />
    </Movie3D>
  );
}

/* ---------- 3. one attention head ---------- */
const ga = gaussFn(rng(71));
export const TOK = ['the', 'cat', 'sat', 'on', 'mat'];
const DK = 4;
const Qm = TOK.map(() => Array.from({ length: DK }, () => ga())), Km = TOK.map(() => Array.from({ length: DK }, () => ga()));
export function attnWeights(causal: boolean) {
  return Qm.map((q, i) => {
    const s = Km.map((k, j) => (causal && j > i ? -Infinity : q.reduce((a, x, d) => a + x * k[d], 0) / Math.sqrt(DK)));
    const m = Math.max(...s); const e = s.map((x) => Math.exp(x - m)); const Z = e.reduce((a, b) => a + b, 0);
    return e.map((x) => x / Z);
  });
}
export const ATT = { full: attnWeights(false), causal: attnWeights(true) };
function AttnScene({ causal }: { causal: boolean }) {
  const t = useSceneTime();
  const W = causal ? ATT.causal : ATT.full;
  const k = Math.min(4, Math.floor(seg(t, 0.4, 2.8) * 5));
  return (
    <group>
      <Matrix data={W} x={0} y={0} cell={0.62} heat title={causal ? 'softmax(QKᵀ/√d_k) with a causal mask' : 'softmax(QKᵀ/√d_k)'} highlight={{ r: k }} rowLabels={TOK} colLabels={TOK} />
      <Label position={[0, -2.0, 0]} size={0.14} color="#475569">{`row "${TOK[k]}": weights sum to ${W[k].reduce((a, b) => a + b, 0).toFixed(2)}; ${causal ? 'future tokens get exactly 0' : 'every token can read every other'}`}</Label>
    </group>
  );
}
export function AttnMovie() {
  const [c, setC] = useState(false);
  return (
    <Movie3D key={String(c)} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'One attention head on 5 tokens with seeded Q and K (d_k = 4): each row is a probability distribution over what to read'}
      controls={<div className="lsn-pills" role="group" aria-label="Mask">{[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={c === v} onClick={() => setC(v)}>{v ? 'causal (decoder)' : 'bidirectional (encoder)'}</button>)}</div>}>
      <AttnScene causal={c} />
    </Movie3D>
  );
}
