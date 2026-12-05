/**
 * Fine-tuning an embedding model on a domain where a general model confuses two topics.
 * Texts have 3 features: [about money, about orders, bank/dispute involved]. The "model" weights each feature (w);
 * a general model barely uses feature 3. Fine-tuning = real MNRL gradient descent on w with in-batch negatives.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const DOCS: { t: string; v: number[]; topic: 0 | 1 }[] = [
  { t: 'Refunds go back to your card in 5 days', v: [0.9, 0.3, 0], topic: 0 },
  { t: 'Return the item to get a refund', v: [0.8, 0.45, 0], topic: 0 },
  { t: 'Partial refunds for damaged orders', v: [0.85, 0.2, 0], topic: 0 },
  { t: 'Refund for a cancelled order', v: [0.7, 0.5, 0], topic: 0 },
  { t: 'Your bank opened a chargeback on this payment', v: [0.86, 0.3, 1], topic: 1 },
  { t: 'Dispute an order with your card issuer', v: [0.78, 0.46, 1], topic: 1 },
  { t: 'Chargeback fees and evidence', v: [0.84, 0.22, 1], topic: 1 },
  { t: 'Bank reversed my order payment', v: [0.71, 0.5, 1], topic: 1 },
];
export const TRAINQ: { t: string; v: number[]; doc: number }[] = [
  { t: 'my bank took the money back', v: [0.88, 0.28, 0.9], doc: 4 },
  { t: 'sent it back, where is my money', v: [0.8, 0.44, 0.1], doc: 1 },
  { t: 'card company reversed the order', v: [0.72, 0.52, 1], doc: 7 },
  { t: 'refund for a broken item', v: [0.83, 0.24, 0], doc: 2 },
];
export const TESTQ: { t: string; v: number[]; topic: 0 | 1 }[] = [
  { t: 'when will the refund reach my card', v: [0.86, 0.3, 0], topic: 0 },
  { t: 'my bank is disputing a payment', v: [0.9, 0.3, 1], topic: 1 },
  { t: 'refund after I returned the parcel', v: [0.78, 0.46, 0], topic: 0 },
  { t: 'issuer reversed my order', v: [0.8, 0.45, 1], topic: 1 },
  { t: 'refund for the damaged part', v: [0.84, 0.22, 0], topic: 0 },
  { t: 'chargeback on a damaged order', v: [0.85, 0.2, 1], topic: 1 },
];
export const W0 = [1, 1, 0.005];
const emb = (w: number[], v: number[]) => v.map((x, i) => x * w[i]);
const cos = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
const lse = (v: number[]) => { const m = Math.max(...v); return m + Math.log(v.reduce((s, x) => s + Math.exp(x - m), 0)); };
export const nearest = (w: number[], q: number[]) => { let best = -9, bi = 0; DOCS.forEach((d, i) => { const s = cos(emb(w, q), emb(w, d.v)); if (s > best) { best = s; bi = i; } }); return bi; };
export const recall1 = (w: number[]) => TESTQ.filter((q) => DOCS[nearest(w, q.v)].topic === q.topic).length / TESTQ.length;
export const mnrl = (w: number[]) => TRAINQ.reduce((s, q, i) => { const r = TRAINQ.map((qq) => cos(emb(w, q.v), emb(w, DOCS[qq.doc].v)) / 0.05); return s - (r[i] - lse(r)); }, 0) / TRAINQ.length;
export function finetune(steps: number) {
  let w = [...W0];
  const hist = [{ w: [...w], L: mnrl(w), r: recall1(w) }];
  for (let s = 0; s < steps; s++) {
    const g = w.map((_, k) => { const p = [...w], m = [...w]; p[k] += 1e-4; m[k] -= 1e-4; return (mnrl(p) - mnrl(m)) / 2e-4; });
    w = w.map((x, k) => x - 0.05 * g[k]);
    hist.push({ w: [...w], L: mnrl(w), r: recall1(w) });
  }
  return hist;
}
const f2 = (v: number) => v.toFixed(2);
const TCOL = ['#c2410c', '#7c3aed'], TFILL = ['#ffedd5', '#ede9fe'];
/** display: x from the angle in the money/orders plane, y from the weighted bank feature */
const XY = (w: number[], v: number[]): Vec3 => { const e = emb(w, v); const ang = Math.atan2(v[1], v[0]); return [-4.0 + (ang - 0.2) * 8.0, -1.4 + Math.min(1.6, (e[2] / Math.hypot(...e)) * 4.5), 0]; };

function Space({ w, showTest = true, link = true }: { w: number[]; showTest?: boolean; link?: boolean }) {
  return (
    <group>
      <Line points={[[-4.3, -1.55, 0], [0.4, -1.55, 0]]} color="#cbd5e1" lineWidth={1.2} />
      <Label position={[-1.95, -1.85, 0]} size={0.12} color="#475569">money ↔ orders (what a general model sees)</Label>
      <Label position={[-4.45, 0.2, 0]} size={0.12} color="#475569" anchorX="right">bank / dispute ↑</Label>
      {DOCS.map((d, i) => (
        <group key={i} position={XY(w, d.v)}>
          <mesh><sphereGeometry args={[0.11, 18, 18]} /><meshStandardMaterial color={TCOL[d.topic]} /></mesh>
        </group>
      ))}
      {showTest && TESTQ.map((q, i) => {
        const p = XY(w, q.v), nd = nearest(w, q.v), ok = DOCS[nd].topic === q.topic;
        return (
          <group key={`q${i}`}>
            <mesh position={p}><octahedronGeometry args={[0.12]} /><meshStandardMaterial color={TCOL[q.topic]} /></mesh>
            {link && <Line points={[p, XY(w, DOCS[nd].v)]} color={ok ? '#16a34a' : '#dc2626'} lineWidth={2} />}
          </group>
        );
      })}
      <Label position={[-1.95, 2.15, 0]} size={0.12} color="#475569">orange = refund · purple = chargeback · dots = documents · diamonds = test questions</Label>
    </group>
  );
}

/* ---------- 1. the problem ---------- */
export function ProblemMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'A general embedding model puts refunds and chargebacks on top of each other'}>
      <group>
        <Space w={W0} />
        <group position={[2.9, 1.0, 0]}>
          <Label position={[0, 0.45, 0]} size={0.16} color="#334155">general-purpose model</Label>
          <Label position={[0, 0.05, 0]} size={0.14} color="#475569">both topics talk about money and orders;</Label>
          <Label position={[0, -0.25, 0]} size={0.14} color="#475569">the bank/dispute detail is nearly ignored</Label>
          <Label position={[0, -0.75, 0]} size={0.2} color="#b91c1c">{`recall@1 on 6 test questions: ${Math.round(recall1(W0) * 100)}%`}</Label>
          <Label position={[0, -1.15, 0]} size={0.13} color="#475569">red line = nearest document is the wrong topic</Label>
        </group>
      </group>
    </Movie3D>
  );
}

/* ---------- 2. training pairs ---------- */
export function PairsMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Training data: real user questions paired with the document that answered them'}>
      <group>
        {TRAINQ.map((q, i) => (
          <group key={i} position={[0, 1.6 - i * 0.85, 0]}>
            <group position={[-2.6, 0, 0]}>
              <RoundedBox args={[3.6, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.14} color="#0f172a">{`"${q.t}"`}</Label>
            </group>
            <Line points={[[-0.75, 0, 0.05], [0.65, 0, 0.05]]} color="#16a34a" lineWidth={2.4} />
            <group position={[2.6, 0, 0]}>
              <RoundedBox args={[3.9, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color={TFILL[DOCS[q.doc].topic]} /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.13} color="#0f172a">{DOCS[q.doc].t}</Label>
            </group>
          </group>
        ))}
        <Label position={[0, -2.05, 0]} size={0.14} color="#475569">within one batch, every other row’s document is a negative (MNRL); hard negatives = same words, other topic</Label>
      </group>
    </Movie3D>
  );
}

/* ---------- 3. fine-tuning ---------- */
function TrainScene() {
  const t = useSceneTime();
  const hist = useMemo(() => finetune(40), []);
  const k = Math.min(40, Math.floor(seg(t, 0.3, 6.5) * 41));
  const h = hist[k];
  return (
    <group>
      <Space w={h.w} />
      <group position={[2.9, 1.1, 0]}>
        <Label position={[0, 0.45, 0]} size={0.16} color="#334155">{`training step ${k} of 40`}</Label>
        <Label position={[0, 0.05, 0]} size={0.15} color="#475569">{`MNRL loss ${f2(h.L)}`}</Label>
        <Label position={[0, -0.3, 0]} size={0.15} color="#7c3aed">{`weight on bank/dispute: ${h.w[2].toFixed(3)}`}</Label>
        <Label position={[0, -0.8, 0]} size={0.2} color={h.r > 0.5 ? '#15803d' : '#b91c1c'}>{`recall@1: ${Math.round(h.r * 100)}%`}</Label>
      </group>
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={() => 'Fine-tuning learns that the bank/dispute detail matters here: the two topics separate'}>
      <TrainScene />
    </Movie3D>
  );
}

/* ---------- 4. before / after ---------- */
function CompareScene({ after }: { after: boolean }) {
  const w = useMemo(() => (after ? finetune(40)[40].w : W0), [after]);
  return (
    <group>
      <Space w={w} />
      <group position={[2.9, 1.4, 0]}>
        <Label position={[0, 0.4, 0]} size={0.17} color="#334155">{after ? 'fine-tuned model' : 'general model'}</Label>
        {TESTQ.map((q, i) => {
          const ok = DOCS[nearest(w, q.v)].topic === q.topic;
          return <Label key={i} position={[0, -i * 0.32, 0]} size={0.12} color={ok ? '#15803d' : '#b91c1c'}>{`${ok ? '✓' : '✗'} ${q.t}`}</Label>;
        })}
        <Label position={[0, -2.1, 0]} size={0.2} color={after ? '#15803d' : '#b91c1c'}>{`recall@1 = ${Math.round(recall1(w) * 100)}%`}</Label>
      </group>
    </group>
  );
}
export function CompareMovie() {
  const [after, setAfter] = useState(true);
  return (
    <Movie3D key={String(after)} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Always measure on held-out questions the model never saw in training'}
      controls={<div className="lsn-pills" role="group" aria-label="Model"><button type="button" aria-pressed={!after} onClick={() => setAfter(false)}>Before</button><button type="button" aria-pressed={after} onClick={() => setAfter(true)}>After fine-tuning</button></div>}>
      <CompareScene after={after} />
    </Movie3D>
  );
}
