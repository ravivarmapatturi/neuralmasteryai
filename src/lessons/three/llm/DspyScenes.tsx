/**
 * Automatic prompt optimization in the style of DSPy: a signature, a module whose prompt = instruction +
 * demos, a metric, and a random-search optimizer that scores (instruction, demo set) candidates on a dev set.
 * The "LM" is a transparent toy (it uses label hints in the instruction and word overlap with the demos),
 * so every score is computed by running the real loop.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { rng } from '../mech';

export const LABELS = ['refund', 'shipping', 'product'] as const;
export interface Ex { text: string; y: number }
export const TRAIN: Ex[] = [
  { text: 'I want my money back for this order', y: 0 },
  { text: 'Where is my package, tracking has not moved', y: 1 },
  { text: 'Does this jacket come in a larger size', y: 2 },
  { text: 'You charged me twice, please return the money', y: 0 },
  { text: 'My delivery is three days late', y: 1 },
  { text: 'Is the battery replaceable', y: 2 },
  { text: 'Can I return the shoes for a refund', y: 0 },
  { text: 'Package arrived at the wrong address', y: 1 },
  { text: 'What colour options does the lamp have', y: 2 },
  { text: 'Cancel the order and give my money back', y: 0 },
  { text: 'How long does shipping to Canada take', y: 1 },
  { text: 'Does the speaker work with my phone', y: 2 },
];
export const DEV: Ex[] = [
  { text: 'Please refund my last order', y: 0 },
  { text: 'The tracking number does not work', y: 1 },
  { text: 'Which size fits a tall person', y: 2 },
  { text: 'I was charged but never got anything', y: 0 },
  { text: 'When will my package arrive', y: 1 },
  { text: 'Does the battery last a full day', y: 2 },
  { text: 'I returned it, where is my money', y: 0 },
  { text: 'Delivery went to my neighbour', y: 1 },
  { text: 'Is the lamp available in blue', y: 2 },
  { text: 'Is there a phone app for the speaker', y: 2 },
];
export const TEST: Ex[] = [
  { text: 'Money back please, the item broke', y: 0 },
  { text: 'My package is stuck in customs', y: 1 },
  { text: 'Does the jacket come in a smaller size', y: 2 },
  { text: 'You charged my card twice', y: 0 },
  { text: 'Delivery is late again', y: 1 },
  { text: 'What size is the medium', y: 2 },
  { text: 'Can I get a refund for the lamp', y: 0 },
  { text: 'Is shipping free over 50 dollars', y: 1 },
  { text: 'Does the speaker battery last long', y: 2 },
  { text: 'Return label for my order please', y: 0 },
];
export const INSTRUCTIONS = [
  { text: 'Classify the message.', hints: [[], [], []] as string[][] },
  { text: 'Classify the message as refund, shipping or product.', hints: [['refund'], ['shipping'], ['product']] },
  { text: 'Classify the message. refund = money back, return, charged. shipping = delivery, package, tracking, arrive. product = size, colour, battery, works.', hints: [['money', 'return', 'charged'], ['delivery', 'package', 'tracking', 'arrive'], ['size', 'colour', 'battery', 'works']] },
];
const STOP = new Set(['the', 'and', 'for', 'this', 'does', 'have', 'with', 'what', 'where', 'when', 'please', 'want', 'which', 'there', 'will']);
const stem = (w: string) => w.slice(0, 5);
const toks = (s: string) => new Set((s.toLowerCase().match(/[a-z]+/g) ?? ([] as string[])).filter((w) => w.length >= 3 && !STOP.has(w)).map(stem));
/** toy LM: label hints from the instruction (×0.5 each) + word overlap with each demo of that label; no evidence → first label */
export function lm(q: string, instr: number, demos: Ex[]) {
  const w = toks(q);
  const s = [0, 0, 0];
  INSTRUCTIONS[instr].hints.forEach((h, l) => h.forEach((x) => { if (w.has(stem(x))) s[l] += 0.5; }));
  demos.forEach((d) => { toks(d.text).forEach((x) => { if (w.has(x)) s[d.y] += 1; }); });
  return s.indexOf(Math.max(...s));
}
/** metric: exact match */
export const score = (set: Ex[], instr: number, demos: Ex[]) => set.filter((e) => lm(e.text, instr, demos) === e.y).length / set.length;

export interface Trial { instr: number; demos: Ex[]; dev: number; best: number }
/** random search: for each candidate, pick an instruction and k demos from the train set, score on dev, keep the best */
export function optimize(trials = 24, k = 3, seed = 3): { trials: Trial[]; bestIdx: number } {
  const r = rng(seed);
  const out: Trial[] = [];
  let best = -1, bestIdx = 0;
  for (let t = 0; t < trials; t++) {
    const instr = t % 3;
    const pool = [...TRAIN];
    const demos: Ex[] = [];
    for (let j = 0; j < k; j++) demos.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    const dev = score(DEV, instr, demos);
    if (dev > best) { best = dev; bestIdx = t; }
    out.push({ instr, demos, dev, best });
  }
  return { trials: out, bestIdx };
}
export const OPT = optimize();
export const BEST = OPT.trials[OPT.bestIdx];
/** the hand-written baseline: label-name instruction, no demos */
export const HAND = { dev: score(DEV, 1, []), test: score(TEST, 1, []) };
export const COMPILED = { dev: BEST.dev, test: score(TEST, BEST.instr, BEST.demos) };
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const LCOL = ['#2563eb', '#c2410c', '#7c3aed'];

/* ---------- 1. signature → module → metric ---------- */
const BLOCKS = [
  { name: 'Signature', body: 'message -> label', fill: '#dbeafe', ink: '#1d4ed8' },
  { name: 'Module', body: 'Predict(signature): instruction + demos', fill: '#dcfce7', ink: '#15803d' },
  { name: 'Metric', body: 'label == gold ? 1 : 0', fill: '#fef3c7', ink: '#b45309' },
  { name: 'Optimizer', body: 'try candidates, keep best dev score', fill: '#fce7f3', ink: '#be185d' },
];
function ProgramScene() {
  const t = useSceneTime();
  return (
    <group>
      {BLOCKS.map((b, i) => (
        <group key={b.name} position={[-3.45 + i * 2.3, 1.15, 0]} scale={0.3 + 0.7 * seg(t, 0.2 + i * 0.4, 0.6 + i * 0.4)}>
          <RoundedBox args={[2.1, 1.2, 0.12]} radius={0.08}><meshStandardMaterial color={b.fill} /></RoundedBox>
          <Label position={[0, 0.3, 0.1]} size={0.16} color={b.ink}>{b.name}</Label>
          <Label position={[0, -0.15, 0.1]} size={0.12} color="#334155" maxWidth={1.9}>{b.body}</Label>
        </group>
      ))}
      <Label position={[0, -0.05, 0]} size={0.14} color="#334155">{`data: ${TRAIN.length} train examples (demo pool) · ${DEV.length} dev (scoring) · ${TEST.length} test (held out)`}</Label>
      {DEV.slice(0, 5).map((e, i) => {
        const p = lm(e.text, 1, []);
        return (
          <group key={e.text} position={[-0.6, -0.55 - i * 0.42, 0]} scale={0.3 + 0.7 * seg(t, 1.8 + i * 0.15, 2.1 + i * 0.15)}>
            <Label position={[-0.2, 0, 0]} size={0.12} color="#0f172a" anchorX="right">{e.text}</Label>
            <Label position={[0.1, 0, 0]} size={0.12} color={LCOL[p]} anchorX="left">{`→ ${LABELS[p]}`}</Label>
            <Label position={[1.6, 0, 0]} size={0.12} color={p === e.y ? '#15803d' : '#b91c1c'} anchorX="left">{p === e.y ? 'metric 1' : `metric 0 (gold: ${LABELS[e.y]})`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function ProgramMovie() {
  return (
    <Movie3D duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'You write the program and the metric; the prompt text becomes a parameter'}>
      <ProgramScene />
    </Movie3D>
  );
}

/* ---------- 2. the optimizer loop ---------- */
function OptScene() {
  const t = useSceneTime();
  const n = OPT.trials.length;
  const k = Math.min(n - 1, Math.floor(seg(t, 0.2, 5.6) * n));
  const X = (i: number) => -4.0 + (i / (n - 1)) * 5.0;
  const Y = (v: number) => -1.8 + v * 3.4;
  const cur = OPT.trials[k];
  const bestLine: Vec3[] = OPT.trials.slice(0, k + 1).map((tr, i) => [X(i), Y(tr.best), 0.02]);
  return (
    <group>
      <Line points={[[-4.2, -1.8, 0], [1.2, -1.8, 0]]} color="#334155" lineWidth={1.5} />
      <Line points={[[-4.2, -1.8, 0], [-4.2, 1.7, 0]]} color="#334155" lineWidth={1.5} />
      {[0, 0.5, 1].map((v) => <Label key={v} position={[-4.45, Y(v), 0]} size={0.12} color="#64748b">{pct(v)}</Label>)}
      <Label position={[-1.5, -2.1, 0]} size={0.13} color="#334155">{`candidate 1 → ${n}`}</Label>
      <Line points={[[-4.2, Y(HAND.dev), 0], [1.2, Y(HAND.dev), 0]]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
      <Label position={[-1.5, Y(HAND.dev) + 0.17, 0]} size={0.12} color="#64748b">{`hand-written prompt: ${pct(HAND.dev)}`}</Label>
      {OPT.trials.slice(0, k + 1).map((tr, i) => <mesh key={`d${i}`} position={[X(i), Y(tr.dev), 0]}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color={LCOL[tr.instr]} /></mesh>)}
      {bestLine.length > 1 && <Line points={bestLine} color="#16a34a" lineWidth={3} />}
      <group position={[3.05, 0.2, 0]}>
        <RoundedBox args={[3.0, 3.6, 0.1]} radius={0.08}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
        <Label position={[0, 1.5, 0.1]} size={0.14} color="#0f172a">{`candidate ${k + 1}: dev ${pct(cur.dev)}`}</Label>
        <Label position={[0, 1.15, 0.1]} size={0.12} color={LCOL[cur.instr]}>{`instruction ${cur.instr + 1} of 3`}</Label>
        {cur.demos.map((d, j) => <Label key={d.text} position={[0, 0.65 - j * 0.55, 0.1]} size={0.11} color={LCOL[d.y]} maxWidth={2.7}>{`${d.text} → ${LABELS[d.y]}`}</Label>)}
        <Label position={[0, -1.4, 0.1]} size={0.13} color="#15803d">{`best so far: ${pct(cur.best)}`}</Label>
      </group>
      <Label position={[-1.5, 2.05, 0]} size={0.13} color="#334155">dev accuracy per candidate (dot colour = instruction)</Label>
    </group>
  );
}
export function OptMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Random search: sample instruction + 3 demos, run on the dev set, keep the best'}>
      <OptScene />
    </Movie3D>
  );
}

/* ---------- 3. compiled vs hand-written ---------- */
function CompareScene({ show }: { show: 'dev' | 'test' }) {
  const t = useSceneTime();
  const rows = [{ name: 'hand-written', v: HAND[show], fill: '#e2e8f0' }, { name: 'compiled (optimizer)', v: COMPILED[show], fill: '#bbf7d0' }];
  return (
    <group>
      {rows.map((r, i) => {
        const w = r.v * 5.0 * seg(t, 0.2 + i * 0.4, 1.0 + i * 0.4);
        return (
          <group key={r.name} position={[-2.4, 1.3 - i * 0.9, 0]}>
            <Label position={[-0.2, 0, 0]} size={0.14} color="#334155" anchorX="right">{r.name}</Label>
            <mesh position={[w / 2, 0, 0]}><boxGeometry args={[Math.max(0.02, w), 0.5, 0.25]} /><meshStandardMaterial color={r.fill} /></mesh>
            <Label position={[w + 0.4, 0, 0]} size={0.15} color="#0f172a">{pct(r.v)}</Label>
          </group>
        );
      })}
      <Label position={[0, -0.6, 0]} size={0.13} color="#334155" maxWidth={8.6}>{`compiled prompt = "${INSTRUCTIONS[BEST.instr].text}" + ${BEST.demos.length} demos`}</Label>
      <Label position={[0, -1.6, 0]} size={0.14} color={show === 'test' ? '#b45309' : '#334155'}>{show === 'test' ? 'test set was never seen by the optimizer: this is the honest number' : 'dev set: the optimizer chose the candidate with this score, so it is optimistic'}</Label>
    </group>
  );
}
export function CompareMovie() {
  const [show, setShow] = useState<'dev' | 'test'>('test');
  return (
    <Movie3D key={show} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Compiled vs hand-written prompt'}
      controls={<div className="lsn-pills" role="group" aria-label="Split"><button type="button" aria-pressed={show === 'dev'} onClick={() => setShow('dev')}>Dev set</button><button type="button" aria-pressed={show === 'test'} onClick={() => setShow('test')}>Held-out test</button></div>}>
      <CompareScene show={show} />
    </Movie3D>
  );
}
