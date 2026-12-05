/**
 * Fine-tuning an encoder (BERT-base) for classification: [CLS] head, task heads, what gets trained, LR schedule.
 * Parameter counts are the real bert-base-uncased numbers (hidden 768, 12 layers, vocab 30,522).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const H = 768;
export const LAYER = 4 * (H * H + H) + (H * 3072 + 3072) + (3072 * H + H) + 2 * 2 * H; // 7,087,872
export const EMB = 30522 * H + 512 * H + 2 * H + 2 * H; // 23,837,184
export const POOL = H * H + H;
export const TOTAL = EMB + 12 * LAYER + POOL; // 109,482,240
export const HEAD = H * 2 + 2; // 1,538
const fmt = (n: number) => n.toLocaleString('en-US');

const TOKS = ['[CLS]', 'the', 'plot', 'was', 'not', 'good', '[SEP]'];
const PROBS = [0.12, 0.88];

/* ---------- 1. pipeline ---------- */
function PipeScene() {
  const t = useSceneTime();
  const a = seg(t, 0.2, 1.4), b = seg(t, 1.4, 2.8), c = seg(t, 2.8, 4.2), d = seg(t, 4.2, 5.4);
  return (
    <group>
      {TOKS.map((s, i) => (
        <group key={s + i} position={[-3.9 + i * 1.3, -1.6, 0]}>
          <RoundedBox args={[1.1, 0.45, 0.12]} radius={0.06}><meshStandardMaterial color={i === 0 ? '#fef3c7' : '#f1f5f9'} /></RoundedBox>
          <Label position={[0, 0, 0.1]} size={0.13} color="#0f172a">{s}</Label>
        </group>
      ))}
      <group position={[0, -0.35, 0]} scale={[1, Math.max(0.01, a), 1]}>
        <RoundedBox args={[9.1, 1.4, 0.3]} radius={0.1}><meshStandardMaterial color="#e0e7ff" /></RoundedBox>
      </group>
      {a > 0.6 && <Label position={[0, -0.35, 0.2]} size={0.17} color="#3730a3">BERT encoder: 12 layers, every token sees every token</Label>}
      {b > 0 && <group position={[-3.9, 1.0, 0]}>
        <Line points={[[0, -0.6, 0], [0, -0.6 + 0.4 * b, 0]]} color="#b45309" lineWidth={3} />
        {b > 0.5 && <>
          <RoundedBox args={[1.5, 0.5, 0.12]} radius={0.06}><meshStandardMaterial color="#fef3c7" /></RoundedBox>
          <Label position={[0, 0, 0.1]} size={0.13} color="#92400e">h_[CLS] (768)</Label>
        </>}
      </group>}
      {c > 0 && <group position={[-0.6, 1.0, 0]}>
        <Line points={[[-2.55, 0, 0], [-2.55 + 1.0 * c, 0, 0]]} color="#475569" lineWidth={2} />
        {c > 0.5 && <>
          <RoundedBox args={[3.1, 0.6, 0.12]} radius={0.06}><meshStandardMaterial color="#ede9fe" /></RoundedBox>
          <Label position={[0, 0, 0.1]} size={0.13} color="#5b21b6">{`head W (2×768) + b: ${fmt(HEAD)} params`}</Label>
        </>}
      </group>}
      {d > 0 && <group position={[2.4, 1.0, 0]}>
        {PROBS.map((p, i) => (
          <group key={i} position={[i * 1.4, 0, 0]}>
            <mesh position={[0, -0.3 + (p * 1.4 * d) / 2, 0]}><boxGeometry args={[0.6, Math.max(0.01, p * 1.4 * d), 0.2]} /><meshStandardMaterial color={i ? '#dc2626' : '#16a34a'} /></mesh>
            <Label position={[0, -0.55, 0]} size={0.13} color="#334155">{i ? `negative ${p.toFixed(2)}` : `positive ${p.toFixed(2)}`}</Label>
          </group>
        ))}
      </group>}
      <Label position={[0, 2.25, 0]} size={0.13} color="#475569">loss = −ln p(true label); its gradient flows back through the head and (if unfrozen) every encoder layer</Label>
    </group>
  );
}
export function PipeMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Sequence classification: one vector ([CLS]) → one small linear layer → softmax'}>
      <PipeScene />
    </Movie3D>
  );
}

/* ---------- 2. task heads ---------- */
const NER = ['O', 'B-PER', 'I-PER', 'O', 'B-LOC'];
const NTOK = ['met', 'Ada', 'Lovelace', 'in', 'London'];
const QA = ['Paris', 'is', 'the', 'capital', 'of', 'France'];
function HeadScene({ kind }: { kind: number }) {
  return (
    <group>
      <group position={[0, -0.6, 0]}><RoundedBox args={[9, 1.0, 0.3]} radius={0.1}><meshStandardMaterial color="#e0e7ff" /></RoundedBox></group>
      <Label position={[0, -0.6, 0.2]} size={0.16} color="#3730a3">same pretrained encoder</Label>
      {kind === 0 && <>
        <Label position={[0, 0.5, 0]} size={0.15} color="#92400e">only the [CLS] output is used</Label>
        <Label position={[0, 1.0, 0]} size={0.17} color="#5b21b6">head: 768 → number of classes (sentiment, topic, spam …)</Label>
      </>}
      {kind === 1 && NTOK.map((s, i) => (
        <group key={s} position={[-3.6 + i * 1.8, 0, 0]}>
          <Label position={[0, -1.4, 0]} size={0.14} color="#0f172a">{s}</Label>
          <Line points={[[0, -0.1, 0], [0, 0.45, 0]]} color="#475569" lineWidth={2} />
          <RoundedBox position={[0, 0.75, 0]} args={[1.3, 0.45, 0.12]} radius={0.06}><meshStandardMaterial color={NER[i] === 'O' ? '#f1f5f9' : '#dcfce7'} /></RoundedBox>
          <Label position={[0, 0.75, 0.1]} size={0.13} color="#0f172a">{NER[i]}</Label>
        </group>
      ))}
      {kind === 2 && QA.map((s, i) => (
        <group key={s} position={[-3.75 + i * 1.5, 0, 0]}>
          <Label position={[0, -1.4, 0]} size={0.14} color="#0f172a">{s}</Label>
          <mesh position={[0, 0.2 + (i === 0 ? 0.5 : 0.08), 0]}><boxGeometry args={[0.4, i === 0 ? 1.0 : 0.16, 0.15]} /><meshStandardMaterial color="#16a34a" /></mesh>
          <mesh position={[0.45, 0.2 + (i === 0 ? 0.45 : 0.06), 0]}><boxGeometry args={[0.4, i === 0 ? 0.9 : 0.12, 0.15]} /><meshStandardMaterial color="#c2410c" /></mesh>
        </group>
      ))}
      {kind === 1 && <Label position={[0, 1.55, 0]} size={0.15} color="#5b21b6">token classification: the same 768 → labels head on every token</Label>}
      {kind === 2 && <Label position={[0, 1.65, 0]} size={0.15} color="#5b21b6">question answering: green = start score, orange = end score per token; answer = best span</Label>}
      {kind === 2 && <Label position={[0, -2.0, 0]} size={0.13} color="#475569">question "What is the capital of France?" is packed before the passage: [CLS] question [SEP] passage [SEP]</Label>}
    </group>
  );
}
export function HeadMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'One encoder, different heads: which outputs you read decides the task'}
      controls={<div className="lsn-pills" role="group" aria-label="Task">{['Sentence', 'Token (NER)', 'Span (QA)'].map((s, i) => <button key={s} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{s}</button>)}</div>}>
      <HeadScene kind={k} />
    </Movie3D>
  );
}

/* ---------- 3. what gets trained ---------- */
export const MODES = [
  { n: 'Head only (frozen encoder)', p: HEAD },
  { n: 'Top 2 layers + head', p: 2 * LAYER + POOL + HEAD },
  { n: 'Full fine-tuning', p: TOTAL + HEAD },
];
function TrainScene({ mode }: { mode: number }) {
  const trained = (i: number) => mode === 2 || (mode === 1 && i >= 10);
  return (
    <group>
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} position={[-2.2, -2.0 + i * 0.32, 0]}>
          <RoundedBox args={[3.2, 0.26, 0.2]} radius={0.04}><meshStandardMaterial color={trained(i) ? '#fed7aa' : '#e2e8f0'} /></RoundedBox>
          <Label position={[-1.9, 0, 0]} size={0.1} color="#475569" anchorX="right">{`layer ${i + 1}`}</Label>
        </group>
      ))}
      <group position={[-2.2, 2.0, 0]}><RoundedBox args={[3.2, 0.32, 0.2]} radius={0.04}><meshStandardMaterial color="#fdba74" /></RoundedBox></group>
      <Label position={[-2.2, 2.0, 0.15]} size={0.11} color="#7c2d12">classification head</Label>
      <Label position={[-2.2, -2.45, 0]} size={0.11} color={mode === 2 ? '#c2410c' : '#475569'}>{mode === 2 ? 'embeddings (trained)' : 'embeddings (frozen)'}</Label>
      <group position={[2.6, 0.3, 0]}>
        <Label position={[0, 1.0, 0]} size={0.16} color="#334155">{MODES[mode].n}</Label>
        <Label position={[0, 0.45, 0]} size={0.22} color="#c2410c">{`${fmt(MODES[mode].p)} trainable`}</Label>
        <Label position={[0, 0.0, 0]} size={0.14} color="#475569">{`${(() => { const v = (MODES[mode].p / (TOTAL + HEAD)) * 100; return v >= 1 ? v.toFixed(1) : v.toPrecision(2); })()}% of ${fmt(TOTAL + HEAD)}`}</Label>
        <Label position={[0, -0.6, 0]} size={0.13} color="#475569">{mode === 0 ? 'fast and safe, but features never adapt' : mode === 1 ? 'top layers adapt; low layers keep general syntax' : 'usually best accuracy; needs care (low LR) to avoid forgetting'}</Label>
      </group>
      <Label position={[0, -2.75, 0]} size={0.12} color="#475569">orange = updated by the optimizer · grey = frozen</Label>
    </group>
  );
}
export function TrainMovie() {
  const [m, setM] = useState(2);
  return (
    <Movie3D key={m} duration={1} camera={[0, 0, 9.6]} caption={() => 'Real bert-base-uncased parameter counts'}
      controls={<div className="lsn-pills" role="group" aria-label="What to train">{['Head only', 'Top 2 + head', 'Everything'].map((s, i) => <button key={s} type="button" aria-pressed={m === i} onClick={() => setM(i)}>{s}</button>)}</div>}>
      <TrainScene mode={m} />
    </Movie3D>
  );
}

/* ---------- 4. learning-rate schedule ---------- */
export const STEPS_TOTAL = 3 * Math.ceil(8000 / 32); // 3 epochs of 8,000 examples at batch 32 = 750 steps
export const WARM = Math.round(0.1 * STEPS_TOTAL);
export const lrAt = (s: number, peak = 2e-5) => (s < WARM ? peak * (s / WARM) : peak * Math.max(0, (STEPS_TOTAL - s) / (STEPS_TOTAL - WARM)));
function SchedScene() {
  const t = useSceneTime();
  const k = Math.round(seg(t, 0.2, 4.5) * STEPS_TOTAL);
  const X = (s: number) => -4 + (s / STEPS_TOTAL) * 8, Y = (lr: number) => -1.5 + (lr / 2e-5) * 2.8;
  const pts = Array.from({ length: k + 1 }, (_, s) => [X(s), Y(lrAt(s)), 0] as [number, number, number]);
  return (
    <group>
      <Line points={[[-4, -1.5, 0], [4, -1.5, 0]]} color="#94a3b8" lineWidth={1.4} />
      <Line points={[[-4, -1.5, 0], [-4, 1.5, 0]]} color="#94a3b8" lineWidth={1.4} />
      {[1, 2].map((e) => <Line key={e} points={[[X(e * 250), -1.5, 0], [X(e * 250), 1.4, 0]]} color="#e2e8f0" lineWidth={1} />)}
      {pts.length > 1 && <Line points={pts} color="#c2410c" lineWidth={3} />}
      <Label position={[X(WARM), 1.6, 0]} size={0.13} color="#c2410c">{`peak 2e-5 after ${WARM} warm-up steps`}</Label>
      <Label position={[0, -1.85, 0]} size={0.13} color="#475569">{`training step (8,000 reviews, batch 32, 3 epochs = ${STEPS_TOTAL} steps)`}</Label>
      <Label position={[-4.15, 0, 0]} size={0.12} color="#475569" anchorX="right">learning rate</Label>
      <Label position={[2.2, 0.9, 0]} size={0.15} color="#334155">{`step ${k}: lr = ${lrAt(k).toExponential(2)}`}</Label>
    </group>
  );
}
export function SchedMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0, 9.6]} caption={() => 'Linear warm-up then linear decay: the standard BERT fine-tuning schedule'}>
      <SchedScene />
    </Movie3D>
  );
}
