/**
 * Bi-encoder vs ColBERT vs cross-encoder on one query and three passages.
 * Token vectors are 4-D toy embeddings with readable axes [password, reset, negation, team];
 * every score below is computed from them. The cross-encoder is a one-layer joint attention:
 * each query token attends over the passage tokens, and "not" carries a negative value.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Arrow } from '../mech';
import { Mat } from './SelfAttentionScenes';

export const TV: Record<string, number[]> = {
  reset: [0.2, 1, 0, 0], password: [1, 0.2, 0, 0], 'sign-in': [0.7, 0.1, 0, 0], page: [0.1, 0, 0, 0.1],
  not: [0, 0.6, 1, 0], support: [0.2, 0, 0, 0.2], asks: [0, 0.1, 0, 0.1],
  invite: [0, 0.2, 0, 1], teammates: [0, 0, 0, 1], workspace: [0.1, 0, 0, 0.8],
};
export const QUERY = ['reset', 'password'];
export const PASS: { id: string; text: string; toks: string[] }[] = [
  { id: 'P1', text: 'Reset your password from the sign-in page', toks: ['reset', 'password', 'sign-in', 'page'] },
  { id: 'P2', text: 'Do NOT reset your password unless support asks', toks: ['not', 'reset', 'password', 'support', 'asks'] },
  { id: 'P3', text: 'Invite teammates to your workspace', toks: ['invite', 'teammates', 'workspace'] },
];
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const nrm = (a: number[]) => Math.hypot(...a) || 1;
export const cos = (a: number[], b: number[]) => dot(a, b) / (nrm(a) * nrm(b));
export const meanVec = (ts: string[]) => [0, 1, 2, 3].map((d) => ts.reduce((s, t) => s + TV[t][d], 0) / ts.length);
export const biScore = (ts: string[]) => cos(meanVec(QUERY), meanVec(ts));
export const maxSimGrid = (ts: string[]) => QUERY.map((q) => ts.map((t) => cos(TV[q], TV[t])));
export const colbertScore = (ts: string[]) => maxSimGrid(ts).reduce((s, r) => s + Math.max(...r), 0);
export function crossAttn(ts: string[]) {
  return QUERY.map((q) => { const z = ts.map((t) => dot(TV[q], TV[t]) / 0.3); const m = Math.max(...z); const e = z.map((x) => Math.exp(x - m)); const Z = e.reduce((a, b) => a + b, 0); return e.map((x) => x / Z); });
}
export const crossValue = (q: string, t: string) => (t === 'not' ? -1.5 : cos(TV[q], TV[t]));
export const crossScore = (ts: string[]) => { const A = crossAttn(ts); return QUERY.reduce((s, q, i) => s + ts.reduce((ss, t, j) => ss + A[i][j] * crossValue(q, t), 0), 0) / QUERY.length; };
const f3 = (v: number) => v.toFixed(3);

function Card({ x, y, text, w = 4.2, hl = false, col = '#f8fafc', edge = '#94a3b8' }: { x: number; y: number; text: string; w?: number; hl?: boolean; col?: string; edge?: string }) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[w, 0.5, 0.12]} radius={0.07}><meshStandardMaterial color={hl ? '#fef3c7' : col} /></RoundedBox>
      <Line points={[[-w / 2, -0.25, 0.07], [w / 2, -0.25, 0.07], [w / 2, 0.25, 0.07], [-w / 2, 0.25, 0.07], [-w / 2, -0.25, 0.07]]} color={hl ? '#b45309' : edge} lineWidth={hl ? 2.4 : 1.2} />
      <Label position={[0, 0, 0.1]} size={0.14} color="#0f172a">{text}</Label>
    </group>
  );
}
function ScoreBars({ scores, x, y, title, mx, col }: { scores: number[]; x: number; y: number; title: string; mx: number; col: string }) {
  return (
    <group position={[x, y, 0]}>
      <Label position={[0, 1.8, 0]} size={0.15} color="#334155">{title}</Label>
      {scores.map((s, i) => {
        const h = Math.max(0.02, (Math.max(0, s) / mx) * 1.8);
        return (
          <group key={i} position={[(i - 1) * 0.7, -0.5, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.45, h, 0.2]} /><meshPhysicalMaterial color={i === 1 ? '#dc2626' : i === 0 ? '#16a34a' : '#cbd5e1'} clearcoat={0.4} /></mesh>
            <Label position={[0, h + 0.17, 0]} size={0.13} color="#0f172a">{f3(s)}</Label>
            <Label position={[0, -0.2, 0]} size={0.13} color={col}>{PASS[i].id}</Label>
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 1. the task ---------- */
function TaskScene() {
  return (
    <group>
      <Card x={0} y={1.75} text={'query: "reset my password"'} col="#fee2e2" edge="#b91c1c" w={3.6} />
      {PASS.map((p, i) => <Card key={p.id} x={0} y={0.55 - i * 0.75} text={`${p.id}: ${p.text}`} w={5.4} col={i === 1 ? '#fff7ed' : '#f8fafc'} edge={i === 1 ? '#c2410c' : '#94a3b8'} />)}
      <Label position={[0, -2.0, 0]} size={0.16} color="#b45309">P2 uses the same words as P1 but means the opposite: a good ranker must put P1 first</Label>
    </group>
  );
}
export function TaskMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Three ways to score a (query, passage) pair, from fastest to most accurate'}>
      <TaskScene />
    </Movie3D>
  );
}

/* ---------- 2. bi-encoder ---------- */
function BiScene({ pi }: { pi: number }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.3, 1.5));
  const p = PASS[pi];
  const qv = meanVec(QUERY), pv = meanVec(p.toks);
  return (
    <group>
      <Card x={-3.1} y={1.6} text={'"reset my password"'} w={2.4} col="#fee2e2" edge="#b91c1c" />
      <Card x={-3.1} y={-0.4} text={p.text.slice(0, 26) + (p.text.length > 26 ? '…' : '')} w={2.6} />
      <Arrow from={[-1.8, 1.6, 0]} to={[-0.9, 1.6, 0]} color="#7c3aed" width={2} head={0.14} />
      <Arrow from={[-1.7, -0.4, 0]} to={[-0.9, -0.4, 0]} color="#7c3aed" width={2} head={0.14} />
      <Label position={[-1.35, 0.6, 0]} size={0.13} color="#7c3aed">same encoder, separately</Label>
      <group scale={Math.max(0.001, g)}>
        <Mat data={[qv]} x={0.6} y={1.6} cell={0.5} title="query vector (mean of tokens)" shape={false} />
        <Mat data={[pv]} x={0.6} y={-0.4} cell={0.5} title={`${p.id} vector (pre-computed, cached)`} shape={false} />
      </group>
      <Label position={[0.6, -1.4, 0]} size={0.18} color="#b45309">{`cos = ${f3(biScore(p.toks))}`}</Label>
      <ScoreBars scores={PASS.map((x) => biScore(x.toks))} x={3.7} y={0.2} title="bi-encoder scores" mx={1} col="#334155" />
      <Label position={[0, -2.15, 0]} size={0.14} color="#475569">each text is squeezed into ONE vector before the two ever meet: P2's "not" barely moves the average</Label>
    </group>
  );
}
export function BiMovie() {
  const [pi, setPi] = useState(1);
  return (
    <Movie3D key={pi} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Bi-encoder: encode query and passage independently, compare the two vectors'}
      controls={<div className="lsn-pills" role="group" aria-label="Passage">{PASS.map((p, i) => <button key={p.id} type="button" aria-pressed={pi === i} onClick={() => setPi(i)}>{p.id}</button>)}</div>}>
      <BiScene pi={pi} />
    </Movie3D>
  );
}

/* ---------- 3. ColBERT ---------- */
function ColbertScene({ pi }: { pi: number }) {
  const p = PASS[pi];
  const G = maxSimGrid(p.toks);
  const best = G.map((r) => r.indexOf(Math.max(...r)));
  return (
    <group>
      <Mat data={G} x={-1.2} y={0.6} cell={0.6} title={`cos(query token, ${p.id} token)`} shape={false} rowLabels={QUERY} colLabels={p.toks} cells={best.map((c, r) => ({ r, c, color: '#fde68a' }))} />
      <Label position={[-1.2, -0.65, 0]} size={0.16} color="#334155">{`MaxSim: take each row's best match and add them: ${G.map((r) => f3(Math.max(...r))).join(' + ')} = ${f3(colbertScore(p.toks))}`}</Label>
      <ScoreBars scores={PASS.map((x) => colbertScore(x.toks))} x={3.7} y={0.2} title="ColBERT scores" mx={2} col="#334155" />
      <Label position={[0, -1.95, 0]} size={0.14} color="#475569">one vector per TOKEN is stored for every passage (late interaction): finer matching, much more storage</Label>
    </group>
  );
}
export function ColbertMovie() {
  const [pi, setPi] = useState(1);
  return (
    <Movie3D key={pi} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'ColBERT: compare every query token with every passage token, keep the best match per query token'}
      controls={<div className="lsn-pills" role="group" aria-label="Passage">{PASS.map((p, i) => <button key={p.id} type="button" aria-pressed={pi === i} onClick={() => setPi(i)}>{p.id}</button>)}</div>}>
      <ColbertScene pi={pi} />
    </Movie3D>
  );
}

/* ---------- 4. cross-encoder ---------- */
function CrossScene({ pi }: { pi: number }) {
  const p = PASS[pi];
  const A = crossAttn(p.toks);
  const V = QUERY.map((q) => p.toks.map((t) => crossValue(q, t)));
  return (
    <group>
      <Card x={-1.5} y={2.0} text={`[CLS] reset password [SEP] ${p.toks.join(' ')}`} w={5.2} col="#ede9fe" edge="#7c3aed" />
      <Mat data={A} x={-2.6} y={0.35} cell={0.52} title="attention: query → passage" shape={false} rowLabels={QUERY} colLabels={p.toks} heat />
      <Mat data={V} x={0.85} y={0.35} cell={0.52} title="value (not = −1.5)" shape={false} colLabels={p.toks} />
      <Label position={[-0.9, -0.95, 0]} size={0.16} color="#334155">{`score = mean over query tokens of Σ attention × value = ${f3(crossScore(p.toks))}`}</Label>
      <ScoreBars scores={PASS.map((x) => crossScore(x.toks))} x={3.75} y={0.2} title="cross-encoder scores" mx={1} col="#334155" />
      <Label position={[0, -1.95, 0]} size={0.14} color="#475569">query and passage are read TOGETHER, so "reset" can attend to "not": P2 drops well below P1</Label>
    </group>
  );
}
export function CrossMovie() {
  const [pi, setPi] = useState(1);
  return (
    <Movie3D key={pi} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Cross-encoder: one transformer reads query + passage together and outputs a relevance score'}
      controls={<div className="lsn-pills" role="group" aria-label="Passage">{PASS.map((p, i) => <button key={p.id} type="button" aria-pressed={pi === i} onClick={() => setPi(i)}>{p.id}</button>)}</div>}>
      <CrossScene pi={pi} />
    </Movie3D>
  );
}

/* ---------- 5. cost at scale ---------- */
export const COST = { docs: 1_000_000, tokPerDoc: 200, dim: 768, colDim: 128, crossMs: 15, embedMs: 15, annMs: 5 };
function CostScene() {
  const rows = [
    { n: 'Bi-encoder', store: (COST.docs * COST.dim * 4) / 1e9, lat: COST.embedMs + COST.annMs, acc: 'good', col: '#2563eb' },
    { n: 'ColBERT', store: (COST.docs * COST.tokPerDoc * COST.colDim * 2) / 1e9, lat: COST.embedMs + 40, acc: 'better', col: '#7c3aed' },
    { n: 'Cross-encoder (all docs)', store: 0, lat: (COST.docs * COST.crossMs) / 1000, acc: 'best', col: '#c2410c' },
  ];
  return (
    <group>
      {rows.map((r, i) => (
        <group key={r.n} position={[0, 1.4 - i * 1.15, 0]}>
          <Card x={-3.0} y={0} text={r.n} w={2.6} col="#ffffff" edge={r.col} />
          <Label position={[-0.6, 0.12, 0]} size={0.15} color="#334155" anchorX="left">{`index storage: ${r.store ? r.store.toFixed(0) + ' GB' : 'none (nothing pre-computed)'}`}</Label>
          <Label position={[-0.6, -0.18, 0]} size={0.15} color={r.lat > 1000 ? '#b91c1c' : '#15803d'} anchorX="left">{`per-query latency: ${r.lat > 1000 ? (r.lat / 3600).toFixed(1) + ' hours of GPU time' : '≈ ' + r.lat + ' ms'}`}</Label>
          <Label position={[3.6, 0, 0]} size={0.15} color={r.col}>{`accuracy: ${r.acc}`}</Label>
        </group>
      ))}
      <Label position={[0, -2.1, 0]} size={0.14} color="#475569">1 million passages · 200 tokens each · 768-d vectors (bi) · 128-d per token, fp16 (ColBERT) · 15 ms per cross-encoder pair</Label>
    </group>
  );
}
export function CostMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'The trade-off: the most accurate scorer is far too slow to run over a whole collection'}>
      <CostScene />
    </Movie3D>
  );
}

/* ---------- 6. retrieve then re-rank ---------- */
function PipeScene() {
  const t = useSceneTime();
  const st = Math.min(2, Math.floor(seg(t, 0.3, 5) * 3));
  const stages = [
    { x: -3.4, name: '1,000,000 passages', c: '#f1f5f9', e: '#475569' },
    { x: -0.4, name: 'bi-encoder / BM25 → top 100', c: '#dbeafe', e: '#2563eb' },
    { x: 2.8, name: 'cross-encoder → top 5', c: '#ffedd5', e: '#c2410c' },
  ];
  return (
    <group>
      {stages.map((s, i) => (
        <group key={i} position={[s.x, 0.5, i <= st ? 0.12 : 0]}>
          <RoundedBox args={[2.6, 0.9 - i * 0.15, 0.3]} radius={0.08}><meshStandardMaterial color={s.c} transparent opacity={i <= st ? 1 : 0.35} /></RoundedBox>
          <Line points={[[-1.3, -0.4, 0.16], [1.3, -0.4, 0.16], [1.3, 0.4, 0.16], [-1.3, 0.4, 0.16], [-1.3, -0.4, 0.16]]} color={s.e} lineWidth={i === st ? 3.5 : 1.4} />
          <Label position={[0, 0, 0.2]} size={0.14} color="#0f172a">{s.name}</Label>
        </group>
      ))}
      <Arrow from={[-2.05, 0.5, 0.2]} to={[-1.75, 0.5, 0.2]} color="#1e293b" width={2} head={0.14} />
      <Arrow from={[0.95, 0.5, 0.2]} to={[1.45, 0.5, 0.2]} color="#1e293b" width={2} head={0.14} />
      <Label position={[0, -0.85, 0]} size={0.16} color="#334155">fast but rough recall first, slow but precise scoring only on the shortlist</Label>
      <Label position={[0, -1.3, 0]} size={0.15} color="#15803d">{`100 × 15 ms ≈ 1.5 s of cross-encoder work per query instead of ${((COST.docs * COST.crossMs) / 3.6e6).toFixed(1)} hours`}</Label>
    </group>
  );
}
export function PipeMovie() {
  return (
    <Movie3D duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Retrieve with a bi-encoder, then re-rank the shortlist with a cross-encoder'}>
      <PipeScene />
    </Movie3D>
  );
}
