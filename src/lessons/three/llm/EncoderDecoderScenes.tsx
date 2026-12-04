/**
 * Encoder-only (BERT), decoder-only (GPT) and encoder-decoder (T5), with toy numbers computed here.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Halo } from '../fx';
import { A_CAUSAL, A_FULL, Mat, Panel, TOKENS, softmax } from './SelfAttentionScenes';

const f2 = (v: number) => v.toFixed(2);
type Arch = 'enc' | 'dec' | 'encdec';
export const ARCH: Record<Arch, { name: string; ex: string; col: string }> = {
  enc: { name: 'Encoder-only', ex: 'BERT, RoBERTa, embedding models', col: '#16a34a' },
  dec: { name: 'Decoder-only', ex: 'GPT, Llama, Claude, Mistral', col: '#2563eb' },
  encdec: { name: 'Encoder-decoder', ex: 'T5, BART, original Transformer, Whisper', col: '#8b5cf6' },
};

/* ---------- toy masked-word prediction ---------- */
export const CANDS = ['cat', 'dog', 'car', 'idea'];
const CAND_V = [[1.0, 0.9, 0.1], [0.95, 0.85, 0.1], [0.1, 0.1, 0.9], [0.0, 0.2, 0.1]];
const CTX: Record<string, number[]> = { The: [0.1, 0.1, 0.1], ate: [0.9, 0.7, 0], because: [0, 0, 0], it: [0.5, 0.5, 0], was: [0, 0.1, 0], hungry: [0.8, 0.9, 0] };
export const MLM_SENT = ['The', '[MASK]', 'ate', 'because', 'it', 'was', 'hungry'];
export function predictMask(leftOnly: boolean) {
  const ctxWords = leftOnly ? ['The'] : ['The', 'ate', 'because', 'it', 'was', 'hungry'];
  const c = [0, 1, 2].map((d) => ctxWords.reduce((s, w) => s + CTX[w][d], 0));
  const scores = CAND_V.map((v) => 2 * v.reduce((s, x, d) => s + x * c[d], 0));
  return { ctxWords, c, scores, p: softmax(scores) };
}

/* ---------- toy cross-attention ---------- */
export const SRC = ['the', 'cat', 'ate'];
export const TGT = ['le', 'chat', 'a', 'mangé'];
const SRC_K = [[1, 0], [0, 1], [-1, 0.2]];
const TGT_Q = [[2, 0], [0, 2], [-2, 0.4], [-2, 0.6]];
export const CROSS = TGT_Q.map((q) => softmax(SRC_K.map((k) => (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2)));

/* ---------- shared visuals ---------- */
function Stack({ position, label, col, n = 3, masked, height = 0.42 }: { position: Vec3; label: string; col: string; n?: number; masked?: boolean; height?: number }) {
  return (
    <group position={position}>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[0, i * (height + 0.08), 0]}>
          <RoundedBox args={[1.7, height, 0.3]} radius={0.08}><meshPhysicalMaterial color={col} clearcoat={1} roughness={0.3} /></RoundedBox>
          <Label position={[0, 0, 0.2]} size={0.13} color="#ffffff">{masked ? 'causal self-attn + FFN' : 'full self-attn + FFN'}</Label>
        </group>
      ))}
      <Label position={[0, n * (height + 0.08) + 0.12, 0]} size={0.17} color={col}>{label}</Label>
    </group>
  );
}
function Tokens({ words, x0, y, col = '#f8fafc', w = 0.8, hl = -1, size = 0.14 }: { words: string[]; x0: number; y: number; col?: string; w?: number; hl?: number; size?: number }) {
  return (
    <group>
      {words.map((t, i) => (
        <group key={i} position={[x0 + i * (w + 0.06), y, 0]}>
          {i === hl && <Halo position={[0, 0, -0.15]} size={1.2} color="#f59e0b" />}
          <RoundedBox args={[w, 0.36, 0.16]} radius={0.07}><meshPhysicalMaterial color={i === hl ? '#fde68a' : col} clearcoat={1} /></RoundedBox>
          <Label position={[0, 0, 0.12]} size={size} color="#0f172a">{t}</Label>
        </group>
      ))}
    </group>
  );
}

/* ---------- 1. three families ---------- */
function FamiliesScene({ sel }: { sel: Arch }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.2, 1.2));
  const c = (a: Arch, col: string) => (sel === a ? col : '#cbd5e1');
  return (
    <group scale={[1, Math.max(0.01, g), 1]}>
      <Stack position={[-3.7, -1.0, 0]} label="encoder (BERT)" col={c('enc', ARCH.enc.col)} />
      <Label position={[-3.7, -1.55, 0]} size={0.14} color="#475569">reads whole text → vectors</Label>
      <Stack position={[-0.9, -1.0, 0]} label="decoder (GPT)" col={c('dec', ARCH.dec.col)} masked />
      <Label position={[-0.9, -1.55, 0]} size={0.14} color="#475569">reads left → writes next token</Label>
      <Stack position={[1.9, -1.0, 0]} label="encoder" col={c('encdec', ARCH.enc.col)} n={2} />
      <Stack position={[4.0, -1.0, 0]} label="decoder" col={c('encdec', ARCH.dec.col)} n={2} masked />
      <Line points={[[2.75, -0.5, 0.2], [3.15, -0.5, 0.2]]} color={sel === 'encdec' ? '#8b5cf6' : '#cbd5e1'} lineWidth={5} />
      <Label position={[2.95, 0.55, 0]} size={0.13} color={sel === 'encdec' ? '#6d28d9' : '#94a3b8'}>cross-attention</Label>
      <Label position={[2.95, -1.55, 0]} size={0.14} color="#475569">read source → write target (T5)</Label>
      <Panel position={[0, 1.95, 0]} lines={[[`${ARCH[sel].name}`, ARCH[sel].col, 0.22], [ARCH[sel].ex, '#475569', 0.15]]} />
    </group>
  );
}
export function FamiliesMovie() {
  const [sel, setSel] = useState<Arch>('dec');
  return (
    <Movie3D key={sel} duration={1.6} camera={[0, 0.3, 10]} caption={() => 'All three are built from the same transformer blocks; they differ in what each token may see and what they are trained to predict'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Architecture">
          {(['enc', 'dec', 'encdec'] as Arch[]).map((a) => <button key={a} type="button" aria-pressed={sel === a} onClick={() => setSel(a)}>{ARCH[a].name}</button>)}
        </div>
      }>
      <FamiliesScene sel={sel} />
    </Movie3D>
  );
}

/* ---------- 2. the mask is the difference ---------- */
function MaskScene({ causal }: { causal: boolean }) {
  return (
    <group>
      <Mat data={causal ? A_CAUSAL : A_FULL} x={-1.3} y={0.15} cell={0.42} title={causal ? 'decoder: causal mask' : 'encoder: no mask'} shape={false} rowLabels={TOKENS} colLabels={TOKENS.map((x) => x.slice(0, 4))} heat hlRow={4} />
      <Panel position={[3.2, 1.5, 0]} lines={causal
        ? [['row "it" can use: The … it', '#1d4ed8', 0.18], ['future cells are exactly 0', '#475569', 0.15], ['each word sees only the past', '#475569', 0.15], ['→ can generate left to right', '#15803d', 0.16]]
        : [['row "it" can use every word,', '#15803d', 0.18], ['including "was" and "hungry"', '#15803d', 0.18], ['both sides of context', '#475569', 0.15], ['→ cannot generate (it peeks)', '#b91c1c', 0.16]]} />
    </group>
  );
}
export function MaskMovie() {
  const [causal, setCausal] = useState(false);
  return (
    <Movie3D key={String(causal)} duration={1.4} camera={[0, 0.3, 10]} caption={() => 'Same sentence, same weights: the only architectural difference is the attention mask'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Mask">
          <button type="button" aria-pressed={!causal} onClick={() => setCausal(false)}>Encoder (full)</button>
          <button type="button" aria-pressed={causal} onClick={() => setCausal(true)}>Decoder (causal)</button>
        </div>
      }>
      <MaskScene causal={causal} />
    </Movie3D>
  );
}

/* ---------- 3. BERT: masked language modelling ---------- */
function MlmScene({ leftOnly }: { leftOnly: boolean }) {
  const t = useSceneTime();
  const { ctxWords, c, p } = predictMask(leftOnly);
  const g = ease(seg(t, 0.8, 2.2));
  return (
    <group>
      <Tokens words={MLM_SENT} x0={-3.9} y={1.6} w={1.1} hl={1} size={0.17} />
      {MLM_SENT.map((w, i) => i !== 1 && (
        <Line key={i} points={[[-3.9 + i * 1.16, 1.4, 0], [-2.74, 0.65, 0]]} color={ctxWords.includes(w) ? '#16a34a' : '#e2e8f0'} lineWidth={ctxWords.includes(w) ? 2.4 : 1} dashed={!ctxWords.includes(w)} dashSize={0.08} gapSize={0.06} />
      ))}
      <Label position={[-2.74, 0.45, 0]} size={0.14} color="#334155">{`context vector [${c.map(f2).join(', ')}]`}</Label>
      {CANDS.map((w, i) => {
        const h = p[i] * 2.0 * g;
        return (
          <group key={w} position={[0.6 + i * 1.0, -1.9, 0]}>
            <mesh position={[0, Math.max(0.01, h) / 2, 0]}><boxGeometry args={[0.55, Math.max(0.01, h), 0.3]} /><meshPhysicalMaterial color={i < 2 ? '#16a34a' : '#94a3b8'} clearcoat={1} /></mesh>
            <Label position={[0, h + 0.18, 0]} size={0.15} color="#0f172a">{f2(p[i])}</Label>
            <Label position={[0, -0.22, 0]} size={0.15} color="#334155">{w}</Label>
          </group>
        );
      })}
      <Panel position={[-2.8, -0.4, 0]} lines={leftOnly ? [['sees only "The"', '#b91c1c', 0.17], ['almost a coin flip', '#475569', 0.15]] : [['sees "ate … hungry" too', '#15803d', 0.17], ['animals that eat win', '#475569', 0.15]]} />
    </group>
  );
}
export function MlmMovie() {
  const [leftOnly, setLeftOnly] = useState(false);
  return (
    <Movie3D key={String(leftOnly)} duration={2.6} camera={[0, 0.3, 10]} caption={() => 'BERT training: hide ~15% of words and predict them from the words on BOTH sides'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Context">
          <button type="button" aria-pressed={!leftOnly} onClick={() => setLeftOnly(false)}>Both sides (encoder)</button>
          <button type="button" aria-pressed={leftOnly} onClick={() => setLeftOnly(true)}>Left only</button>
        </div>
      }>
      <MlmScene leftOnly={leftOnly} />
    </Movie3D>
  );
}

/* ---------- 4. GPT: every position predicts the next token ---------- */
function NextScene() {
  const t = useSceneTime();
  const k = Math.min(6, Math.floor(seg(t, 0.4, 6.4) * 7));
  return (
    <group>
      <Label position={[-4.6, 1.1, 0]} size={0.15} color="#334155" anchorX="left">input</Label>
      <Tokens words={TOKENS} x0={-3.4} y={1.1} w={1.0} hl={k} size={0.16} />
      <Label position={[-4.6, -0.6, 0]} size={0.15} color="#334155" anchorX="left">target</Label>
      <Tokens words={[...TOKENS.slice(1), '.']} x0={-3.4} y={-0.6} w={1.0} col="#dbeafe" hl={k} size={0.16} />
      {TOKENS.map((_, i) => i <= k && (
        <Line key={i} points={[[-3.4 + i * 1.06, 0.9, 0], [-3.4 + i * 1.06, -0.4, 0]]} color="#2563eb" lineWidth={i === k ? 3 : 1.4} />
      ))}
      <Panel position={[0, -1.6, 0]} lines={[[`position ${k + 1}: sees "${TOKENS.slice(0, k + 1).join(' ')}", must predict "${[...TOKENS.slice(1), '.'][k]}"`, '#1d4ed8', 0.17], ['one sentence = 7 training examples at once (the causal mask makes this honest)', '#475569', 0.14]]} />
    </group>
  );
}
export function NextMovie() {
  return (
    <Movie3D duration={7.4} camera={[0, 0.3, 10]} caption={() => 'GPT training: the target is the input shifted by one. Every position learns at the same time'}>
      <NextScene />
    </Movie3D>
  );
}

/* ---------- 5. T5: encoder + decoder + cross-attention ---------- */
function CrossScene() {
  const t = useSceneTime();
  const k = Math.min(3, Math.floor(seg(t, 0.8, 6.8) * 4));
  const srcX = (i: number) => -3.2 + i * 1.1, tgtX = (i: number) => 0.6 + i * 1.1;
  return (
    <group>
      <Label position={[-2.1, 1.95, 0]} size={0.17} color="#15803d">encoder reads the source (full attention)</Label>
      <Tokens words={SRC} x0={-3.2} y={1.45} w={1.0} col="#dcfce7" size={0.17} />
      <Label position={[2.25, -1.45, 0]} size={0.17} color="#1d4ed8">decoder writes the target (causal)</Label>
      <Tokens words={TGT.slice(0, k + 1)} x0={0.6} y={-0.95} w={1.0} col="#dbeafe" hl={k} size={0.17} />
      {CROSS[k].map((w, j) => (
        <Line key={j} points={[[tgtX(k), -0.75, 0], [srcX(j), 1.25, 0]]} color="#8b5cf6" lineWidth={1 + w * 12} transparent opacity={0.3 + w * 0.7} />
      ))}
      {CROSS[k].map((w, j) => <Label key={`l${j}`} position={[srcX(j), 0.95, 0.1]} size={0.15} color="#6d28d9">{f2(w)}</Label>)}
      <Mat data={CROSS} x={3.9} y={1.4} cell={0.36} title="cross-attention" shape={false} rowLabels={TGT} colLabels={SRC} heat hlRow={k} />
      <Panel position={[-2.0, -1.75, 0]} lines={[['queries from the decoder,', '#334155', 0.15], ['keys and values from the encoder', '#334155', 0.15]]} />
    </group>
  );
}
export function CrossMovie() {
  return (
    <Movie3D duration={7.4} camera={[0, 0.3, 10]} caption={(t) => `Writing "${TGT[Math.min(3, Math.floor(seg(t, 0.8, 6.8) * 4))]}": cross-attention looks back at the source sentence to decide what to translate next`}>
      <CrossScene />
    </Movie3D>
  );
}

/* ---------- 6. which architecture for which task ---------- */
const TASKS: { task: string; arch: Arch; why: string }[] = [
  { task: 'Classify a review as positive/negative', arch: 'enc', why: 'needs one vector for the whole text, both directions' },
  { task: 'Embed documents for semantic search', arch: 'enc', why: 'bidirectional vectors, fast, small' },
  { task: 'Tag names in a sentence (NER)', arch: 'enc', why: 'per-token labels with full context' },
  { task: 'Chat assistant / write code', arch: 'dec', why: 'open-ended generation, one token at a time' },
  { task: 'Translate English → French', arch: 'encdec', why: 'clear input → output; decoder-only also works at scale' },
  { task: 'Speech → text (Whisper)', arch: 'encdec', why: 'encoder for audio, decoder writes text' },
];
function TasksScene({ k }: { k: number }) {
  return (
    <group>
      {TASKS.map((tk, i) => (
        <group key={i} position={[-2.0, 2.0 - i * 0.62, 0]}>
          <RoundedBox args={[5.4, 0.48, 0.12]} radius={0.08}><meshPhysicalMaterial color={i === k ? '#fef3c7' : '#f8fafc'} clearcoat={0.6} /></RoundedBox>
          <Label position={[-2.55, 0, 0.1]} size={0.16} color="#0f172a" anchorX="left">{tk.task}</Label>
          {i <= k && (
            <group position={[3.6, 0, 0]}>
              <RoundedBox args={[1.6, 0.42, 0.12]} radius={0.08}><meshPhysicalMaterial color={ARCH[tk.arch].col} clearcoat={1} /></RoundedBox>
              <Label position={[0, 0, 0.1]} size={0.14} color="#ffffff">{ARCH[tk.arch].name}</Label>
            </group>
          )}
        </group>
      ))}
      <Label position={[0, -1.95, 0]} size={0.16} color="#475569">{TASKS[k].why}</Label>
    </group>
  );
}
export function TasksMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.3, 10]} caption={() => 'Pick a task to see which architecture fits it and why'}
      controls={
        <label className="m3d-range">task <b>{k + 1}</b>
          <input type="range" min={0} max={TASKS.length - 1} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
        </label>
      }>
      <TasksScene k={k} />
    </Movie3D>
  );
}
