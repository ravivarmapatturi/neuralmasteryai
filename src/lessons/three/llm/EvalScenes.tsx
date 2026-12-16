/**
 * Evaluating a support bot on 20 labelled test cases, two prompt versions. Pass rates, agreement,
 * Cohen's kappa and regressions are computed here from the toy labels below.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { pass: '#bbf7d0', passInk: '#166534', fail: '#fecaca', failInk: '#b91c1c', ink: '#0f172a', soft: '#475569', a: '#bfdbfe', aInk: '#1d4ed8', b: '#e9d5ff', bInk: '#6d28d9', grey: '#e2e8f0' };
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[w, h, 0.12]} radius={0.05}><meshStandardMaterial color={color} /></RoundedBox>
);

/* ---------- the toy test set ---------- */
export const TOPICS = ['refund', 'shipping', 'account', 'other'];
export const CASES = Array.from({ length: 20 }, (_, i) => `${TOPICS[Math.floor(i / 5)]} ${(i % 5) + 1}`);
const bits = (s: string) => s.replace(/\s/g, '').split('').map((c) => c === '1');
/** human verdicts (the ground truth) */
export const HUMAN = { A: bits('11011 10111 01110 11011'), B: bits('00011 11111 11111 11011') };
/** exact match against a reference answer: strict, misses correct paraphrases */
export const EXACT = { A: bits('10001 10010 00100 01010'), B: bits('00010 10101 01010 10010') };
/** LLM judge rubric score 1–5 (pass if ≥ 4) */
export const RUBRIC = {
  A: [5, 4, 2, 5, 4, 5, 2, 4, 5, 4, 1, 4, 5, 3, 2, 4, 5, 2, 4, 5],
  B: [2, 3, 2, 5, 4, 4, 5, 5, 4, 3, 5, 4, 5, 4, 5, 4, 5, 2, 4, 5],
};
export const PASS_AT = 4;
export const JUDGE = { A: RUBRIC.A.map((r) => r >= PASS_AT), B: RUBRIC.B.map((r) => r >= PASS_AT) };
export type Ver = 'A' | 'B';
export type Metric = 'human' | 'exact' | 'judge';
export const verdicts = (m: Metric, v: Ver) => (m === 'human' ? HUMAN[v] : m === 'exact' ? EXACT[v] : JUDGE[v]);
export const passRate = (xs: boolean[]) => xs.filter(Boolean).length / xs.length;

/** Cohen's kappa between two raters on yes/no labels: (observed − chance) / (1 − chance) */
export function kappa(x: boolean[], y: boolean[]) {
  const n = x.length;
  let a = 0, b = 0, c = 0, d = 0;
  x.forEach((xi, i) => { const yi = y[i]; if (xi && yi) a++; else if (xi && !yi) b++; else if (!xi && yi) c++; else d++; });
  const po = (a + d) / n;
  const pe = ((a + b) / n) * ((a + c) / n) + ((c + d) / n) * ((b + d) / n);
  return { a, b, c, d, po, pe, k: (po - pe) / (1 - pe) };
}
/** agreement of a metric with humans, pooled over both versions (40 judgements) */
export const agreement = (m: Metric) => kappa([...HUMAN.A, ...HUMAN.B], [...verdicts(m, 'A'), ...verdicts(m, 'B')]);
export const REGRESSIONS = CASES.filter((_, i) => HUMAN.A[i] && !HUMAN.B[i]);
export const FIXES = CASES.filter((_, i) => !HUMAN.A[i] && HUMAN.B[i]);
export const topicRate = (v: Ver, topic: string) => passRate(HUMAN[v].filter((_, i) => CASES[i].startsWith(topic)));

/* ---------- 1. the scorecard ---------- */
function ScoreScene({ metric }: { metric: Metric }) {
  const t = useSceneTime();
  return (
    <group>
      {(['A', 'B'] as Ver[]).map((v, r) => {
        const xs = verdicts(metric, v);
        const y = 1.2 - r * 1.9;
        const n = Math.round(seg(t, 0.2 + r * 1.4, 1.4 + r * 1.4) * 20);
        return (
          <group key={v}>
            <Label position={[-4.6, y + 0.65, 0]} size={0.15} color={v === 'A' ? C.aInk : C.bInk} anchorX="left">{`prompt ${v}`}</Label>
            {CASES.map((c, i) => {
              const x = -4.2 + (i % 10) * 0.86 + ((i % 10) >= 5 ? 0.2 : 0), yy = y - Math.floor(i / 10) * 0.66;
              const on = i < n;
              return (
                <group key={c} position={[x, yy, 0]}>
                  <Block pos={[0, 0, 0]} w={0.78} h={0.32} color={on ? (xs[i] ? C.pass : C.fail) : C.grey} />
                  {i % 5 === 2 && <Label position={[0, 0.27, 0.08]} size={0.1} color={C.soft}>{c.split(' ')[0]}</Label>}
                  <Label position={[0, 0, 0.08]} size={0.11} color={C.ink}>{metric === 'judge' && on ? `#${i + 1}: ${RUBRIC[v][i]}/5` : `#${i + 1}`}</Label>
                </group>
              );
            })}
            {n === 20 && <Label position={[4.6, y + 0.65, 0]} size={0.15} color={C.ink} anchorX="right">{`pass rate ${Math.round(passRate(xs) * 100)}%`}</Label>}
          </group>
        );
      })}
      <Label position={[0, -2.45, 0]} size={0.14} color={C.soft}>{metric === 'human' ? 'human labels: the ground truth, slow and costly' : metric === 'exact' ? 'exact match: answer text must equal the reference' : `LLM judge: rubric 1–5, pass if ≥ ${PASS_AT}`}</Label>
    </group>
  );
}
export function ScoreMovie() {
  const [m, setM] = useState<Metric>('human');
  return (
    <Movie3D key={m} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => (m === 'human' ? 'Each case gets pass or fail: the scorecard' : m === 'exact' ? 'Exact match fails reworded good answers' : 'An LLM judge scores each answer on a rubric')}
      controls={<div className="lsn-pills" role="group" aria-label="Metric">{(['human', 'exact', 'judge'] as Metric[]).map((x) => <button key={x} type="button" aria-pressed={m === x} onClick={() => setM(x)}>{x === 'human' ? 'Human labels' : x === 'exact' ? 'Exact match' : 'LLM judge'}</button>)}</div>}>
      <ScoreScene metric={m} />
    </Movie3D>
  );
}

/* ---------- 2. judge vs human agreement (2 × 2 table + kappa) ---------- */
function AgreeScene({ metric }: { metric: 'exact' | 'judge' }) {
  const t = useSceneTime();
  const k = agreement(metric);
  const cells = [
    { v: k.a, x: -1.6, y: 0.6, txt: 'both pass', agree: true },
    { v: k.c, x: 0.6, y: 0.6, txt: 'human ✗, scorer ✓', agree: false },
    { v: k.b, x: -1.6, y: -0.6, txt: 'human ✓, scorer ✗', agree: false },
    { v: k.d, x: 0.6, y: -0.6, txt: 'both fail', agree: true },
  ];
  const p = ease(seg(t, 0.2, 1.4));
  return (
    <group>
      <Label position={[-0.5, 1.95, 0]} size={0.15} color={C.ink}>{`human vs ${metric === 'judge' ? 'LLM judge' : 'exact match'}, 40 judgements (A and B)`}</Label>
      {cells.map((c) => (
        <group key={c.txt} position={[c.x, c.y, 0]}>
          <Block pos={[0, 0, 0]} w={2.0} h={1.0} color={c.agree ? C.pass : C.fail} />
          <Label position={[0, 0.15, 0.08]} size={0.26} color={C.ink}>{String(Math.round(c.v * p))}</Label>
          <Label position={[0, -0.25, 0.08]} size={0.11} color={C.soft}>{c.txt}</Label>
        </group>
      ))}
      <group position={[3.5, 0.3, 0]}>
        <Label position={[0, 0.9, 0]} size={0.14} color={C.ink}>{`observed agreement ${k.po.toFixed(2)}`}</Label>
        <Label position={[0, 0.5, 0]} size={0.14} color={C.ink}>{`agreement by chance ${k.pe.toFixed(2)}`}</Label>
        <Label position={[0, -0.05, 0]} size={0.22} color={k.k > 0.6 ? C.passInk : C.failInk}>{`kappa = ${k.k.toFixed(2)}`}</Label>
        <Label position={[0, -0.45, 0]} size={0.12} color={C.soft}>{k.k > 0.8 ? 'almost perfect agreement' : k.k > 0.6 ? 'substantial agreement' : k.k > 0.4 ? 'moderate agreement' : k.k > 0.2 ? 'only fair agreement' : 'barely better than chance'}</Label>
      </group>
      <Label position={[0, -1.85, 0]} size={0.15} color={C.ink}>{'κ = (observed − chance) / (1 − chance)'}</Label>
    </group>
  );
}
export function AgreeMovie() {
  const [m, setM] = useState<'exact' | 'judge'>('judge');
  return (
    <Movie3D key={m} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => (m === 'judge' ? 'First check the judge agrees with humans' : 'Exact match disagrees with humans more')}
      controls={<div className="lsn-pills" role="group" aria-label="Metric"><button type="button" aria-pressed={m === 'judge'} onClick={() => setM('judge')}>LLM judge</button><button type="button" aria-pressed={m === 'exact'} onClick={() => setM('exact')}>Exact match</button></div>}>
      <AgreeScene metric={m} />
    </Movie3D>
  );
}

/* ---------- 3. A vs B per topic, regression caught ---------- */
function CompareScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color={C.ink}>{`overall: A ${Math.round(passRate(HUMAN.A) * 100)}% → B ${Math.round(passRate(HUMAN.B) * 100)}%, but look per topic`}</Label>
      {TOPICS.map((tp, i) => {
        const x = -3.3 + i * 2.2;
        const a = topicRate('A', tp), b = topicRate('B', tp);
        const g = ease(seg(t, 0.3 + i * 0.3, 1.3 + i * 0.3));
        return (
          <group key={tp}>
            <Block pos={[x - 0.35, -1.5 + (a * 2.6 * g) / 2, 0]} w={0.6} h={Math.max(0.02, a * 2.6 * g)} color={C.a} />
            <Block pos={[x + 0.35, -1.5 + (b * 2.6 * g) / 2, 0]} w={0.6} h={Math.max(0.02, b * 2.6 * g)} color={b < a ? C.fail : C.b} />
            <Label position={[x - 0.35, -1.35 + a * 2.6 * g, 0.1]} size={0.12} color={C.aInk}>{`${Math.round(a * 100)}%`}</Label>
            <Label position={[x + 0.35, -1.35 + b * 2.6 * g + 0.15, 0.1]} size={0.12} color={b < a ? C.failInk : C.bInk}>{`${Math.round(b * 100)}%`}</Label>
            <Label position={[x, -1.75, 0]} size={0.14} color={C.ink}>{tp}</Label>
          </group>
        );
      })}
      {t > 2.4 && <Label position={[0, -2.2, 0]} size={0.14} color={C.failInk}>{`regressions (A passed, B fails): ${REGRESSIONS.join(', ')}`}</Label>}
      <Label position={[-4.4, 1.55, 0]} size={0.12} color={C.aInk} anchorX="left">■ prompt A</Label>
      <Label position={[-3.1, 1.55, 0]} size={0.12} color={C.bInk} anchorX="left">■ prompt B</Label>
    </group>
  );
}
export const CompareMovie = () => (
  <Movie3D duration={3} camera={[0, 0.2, 9.6]} caption={(t) => (t < 2.4 ? 'B looks better overall' : 'Per-case comparison reveals what B broke')}>
    <CompareScene />
  </Movie3D>
);
