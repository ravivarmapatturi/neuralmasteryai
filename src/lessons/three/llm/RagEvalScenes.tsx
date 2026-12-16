/**
 * Evaluating RAG on 10 labelled questions over the leave policy.
 * Retrieval is the real toy dense retriever from the pipeline lesson; recall@k, precision@k and MRR are computed live.
 * Generation: each question has a fixed toy answer (labelled data) split into claims; a claim counts as supported when
 * every one of its key phrases appears in the retrieved context (a string check standing in for an NLI model or LLM judge).
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { cosine, embed, f2, rank, SENTS } from './ChunkingScenes';

export interface Claim { text: string; keys: string[] }
export const EVAL: { q: string; gold: number[]; claims: Claim[] }[] = [
  { q: 'How many paid leave days do employees get?', gold: [0], claims: [{ text: 'Employees get 20 days of paid leave a year.', keys: ['20 days', 'paid leave'] }] },
  { q: 'How fast is leave earned?', gold: [1], claims: [{ text: 'About 1.7 days per month.', keys: ['1.7 days'] }] },
  { q: 'When do I need a doctor note for sick leave?', gold: [2], claims: [{ text: 'After 3 days of sick leave.', keys: ['sick leave', 'after 3 days'] }, { text: 'The note must arrive within 24 hours.', keys: ['24 hours'] }] },
  { q: 'How early must I submit a leave request?', gold: [3], claims: [{ text: 'Submit it 5 days before you go.', keys: ['5 days before'] }] },
  { q: 'How soon must a manager approve a leave request?', gold: [4], claims: [{ text: 'The manager approves within 2 days.', keys: ['within 2 days'] }] },
  { q: 'Who approves my time off when my boss is on holiday?', gold: [5], claims: [{ text: 'HR approves it instead.', keys: ['hr approves'] }] },
  { q: 'Who must sign off a long leave request?', gold: [6], claims: [{ text: 'A director signs off requests longer than 10 days.', keys: ['director', '10 days'] }] },
  { q: 'When does unused leave expire?', gold: [7], claims: [{ text: 'On December 31.', keys: ['december 31'] }] },
  { q: 'Can I keep unused vacation days into next year?', gold: [8], claims: [{ text: 'No: unused leave expires on December 31.', keys: ['unused leave expires', 'december 31'] }] },
  { q: 'By when must carried-over days be used?', gold: [9], claims: [{ text: 'By March 31.', keys: ['march 31'] }, { text: 'Unused carried-over days are paid out.', keys: ['paid out'] }] },
];
const VEC = SENTS.map((s) => embed(s.t));
export const RETRIEVED = EVAL.map((e) => { const qv = embed(e.q); return rank(VEC.map((v) => cosine(qv, v))); });
export const CTX_K = 2; // the generator sees the top 2 chunks

export function retrievalMetrics(k: number) {
  const rows = EVAL.map((e, i) => {
    const top = RETRIEVED[i].slice(0, k);
    const hits = top.filter((d) => e.gold.includes(d)).length;
    const first = RETRIEVED[i].findIndex((d) => e.gold.includes(d)) + 1;
    return { top, recall: hits / e.gold.length, precision: hits / k, first, rr: 1 / first };
  });
  const avg = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
  return { rows, recall: avg((r) => r.recall), precision: avg((r) => r.precision), mrr: avg((r) => r.rr) };
}
export function faithfulness(i: number) {
  const ctx = RETRIEVED[i].slice(0, CTX_K).map((d) => SENTS[d].t.toLowerCase()).join(' ');
  const checks = EVAL[i].claims.map((c) => ({ ...c, ok: c.keys.every((k) => ctx.includes(k)) }));
  return { checks, score: checks.filter((c) => c.ok).length / checks.length, ctxIds: RETRIEVED[i].slice(0, CTX_K) };
}
/** where each question's failure comes from (the toy answer is correct only when the gold chunk reached the generator and every claim is supported) */
export const DIAG = EVAL.map((e, i) => {
  const inCtx = RETRIEVED[i].slice(0, CTX_K).some((d) => e.gold.includes(d));
  const f = faithfulness(i);
  return { kind: !inCtx ? 'retrieval miss' : f.score < 1 ? 'unfaithful answer' : 'correct', inCtx, faith: f.score };
});
export const COUNT = (kind: string) => DIAG.filter((d) => d.kind === kind).length;

/* ================= drawing ================= */
function MetricsScene({ k }: { k: number }) {
  const t = useSceneTime();
  const m = retrievalMetrics(k);
  return (
    <group>
      <Label position={[-4.45, 2.2, 0]} size={0.12} color="#475569" anchorX="left">question</Label>
      <Label position={[1.4, 2.2, 0]} size={0.12} color="#475569">{`top ${k} retrieved`}</Label>
      <Label position={[3.3, 2.2, 0]} size={0.12} color="#475569">gold rank</Label>
      <Label position={[4.45, 2.2, 0]} size={0.12} color="#475569">1/rank</Label>
      {EVAL.map((e, i) => {
        const r = m.rows[i];
        const g = Math.max(0.001, seg(t, 0.2 + i * 0.12, 0.5 + i * 0.12));
        return (
          <group key={e.q} position={[0, 1.85 - i * 0.38, 0]} scale={[1, g, 1]}>
            <Label position={[-4.45, 0, 0]} size={0.115} color="#0f172a" anchorX="left">{`${i + 1}. ${e.q.length > 36 ? `${e.q.slice(0, 34)}…` : e.q}`}</Label>
            {r.top.map((d, j) => {
              const hit = e.gold.includes(d);
              return (
                <group key={d} position={[0.85 + j * 0.55, 0, 0]}>
                  <RoundedBox args={[0.48, 0.28, 0.05]} radius={0.04}><meshStandardMaterial color={hit ? '#bbf7d0' : '#f1f5f9'} /></RoundedBox>
                  <Label position={[0, 0, 0.04]} size={0.11} color={hit ? '#15803d' : '#64748b'}>{SENTS[d].id}</Label>
                </group>
              );
            })}
            <Label position={[3.3, 0, 0]} size={0.12} color={r.first <= k ? '#15803d' : '#b91c1c'}>{`${r.first}`}</Label>
            <Label position={[4.45, 0, 0]} size={0.12} color="#6d28d9">{f2(r.rr)}</Label>
          </group>
        );
      })}
      {t > 1.6 && <Label position={[0, -2.25, 0]} size={0.14} color="#334155">{`recall@${k} = ${f2(m.recall)}   ·   precision@${k} = ${f2(m.precision)}   ·   MRR = ${f2(m.mrr)}`}</Label>}
    </group>
  );
}
export function MetricsMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Retrieval metrics need only chunk labels'}
      controls={<div className="lsn-pills" role="group" aria-label="k">{[1, 2, 3].map((v) => <button key={v} type="button" aria-pressed={k === v} onClick={() => setK(v)}>{`k = ${v}`}</button>)}</div>}>
      <MetricsScene k={k} />
    </Movie3D>
  );
}

/* ---------- faithfulness ---------- */
export const FAITH_QS = [4, 2, 9, 8];
function FaithScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const f = faithfulness(qi);
  const e = EVAL[qi];
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.14} color="#b91c1c">{`question: "${e.q}"`}</Label>
      <Label position={[-4.4, 1.75, 0]} size={0.13} color="#be185d" anchorX="left">{`retrieved context (top ${CTX_K}):`}</Label>
      {f.ctxIds.map((d, j) => <Label key={d} position={[-4.2, 1.4 - j * 0.32, 0]} size={0.12} color={e.gold.includes(d) ? '#15803d' : '#475569'} anchorX="left">{`[${SENTS[d].id}] ${SENTS[d].t}${e.gold.includes(d) ? '  (gold)' : ''}`}</Label>)}
      <Label position={[-4.4, 0.55, 0]} size={0.13} color="#334155" anchorX="left">answer, split into claims:</Label>
      {f.checks.map((c, j) => {
        const g = seg(t, 0.4 + j * 0.5, 0.8 + j * 0.5);
        return (
          <group key={c.text} position={[0, 0.1 - j * 0.72, 0]}>
            <RoundedBox args={[8.8, 0.62, 0.05]} radius={0.05}><meshStandardMaterial color={g > 0.99 ? (c.ok ? '#dcfce7' : '#fee2e2') : '#f8fafc'} /></RoundedBox>
            <Label position={[-4.25, 0.13, 0.04]} size={0.12} color="#0f172a" anchorX="left">{`claim ${j + 1}: ${c.text}`}</Label>
            {g > 0.99 && <Label position={[-4.0, -0.15, 0.04]} size={0.115} color={c.ok ? '#15803d' : '#b91c1c'} anchorX="left">{c.ok ? `supported ✓ ("${c.keys.join('", "')}" in context)` : `not in context ✗`}</Label>}
          </group>
        );
      })}
      {t > 1.6 && <>
        <Label position={[0, -1.7, 0]} size={0.15} color={f.score === 1 ? '#15803d' : '#b91c1c'}>{`faithfulness = supported claims / claims = ${f.checks.filter((c) => c.ok).length}/${f.checks.length} = ${f2(f.score)}`}</Label>
        <Label position={[0, -2.1, 0]} size={0.12} color="#475569" maxWidth={8.8}>{qi === 8 ? 'faithful to its context, yet wrong: the gold chunk S9 never reached the generator (a retrieval error)' : f.score < 1 ? 'the right chunk was retrieved, but the model added a fact it did not read (a generation error)' : 'every claim can be traced to a retrieved chunk'}</Label>
      </>}
    </group>
  );
}
export function FaithMovie({ start = FAITH_QS[0] }: { start?: number }) {
  const [qi, setQi] = useState(start);
  return (
    <Movie3D key={qi} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => 'Faithful: every claim backed by context?'}
      controls={<div className="lsn-pills" role="group" aria-label="Question">{FAITH_QS.map((i) => <button key={i} type="button" aria-pressed={qi === i} onClick={() => setQi(i)}>{`Q${i + 1}`}</button>)}</div>}>
      <FaithScene qi={qi} />
    </Movie3D>
  );
}

/* ---------- where errors come from ---------- */
const KIND_COL: Record<string, [string, string]> = { correct: ['#bbf7d0', '#15803d'], 'retrieval miss': ['#fed7aa', '#c2410c'], 'unfaithful answer': ['#fecaca', '#b91c1c'] };
function DiagScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.2, 0]} size={0.14} color="#334155">{`10 questions, generator sees top ${CTX_K}: each one classified`}</Label>
      {DIAG.map((d, i) => {
        const [fill, ink] = KIND_COL[d.kind];
        const g = Math.max(0.001, seg(t, 0.2 + i * 0.12, 0.5 + i * 0.12));
        return (
          <group key={i} position={[-3.6 + (i % 5) * 1.8, 1.2 - Math.floor(i / 5) * 1.35, 0]} scale={[g, g, 1]}>
            <RoundedBox args={[1.6, 1.1, 0.1]} radius={0.08}><meshStandardMaterial color={fill} /></RoundedBox>
            <Label position={[0, 0.3, 0.07]} size={0.14} color="#0f172a">{`Q${i + 1}`}</Label>
            <Label position={[0, 0.0, 0.07]} size={0.11} color={ink}>{d.kind === 'unfaithful answer' ? 'unfaithful' : d.kind}</Label>
            <Label position={[0, -0.3, 0.07]} size={0.11} color="#475569">{`faith ${f2(d.faith)}`}</Label>
          </group>
        );
      })}
      {t > 1.6 && ['correct', 'retrieval miss', 'unfaithful answer'].map((k, j) => <Label key={k} position={[-3 + j * 3, -1.65, 0]} size={0.14} color={KIND_COL[k][1]}>{`${k}: ${COUNT(k)}`}</Label>)}
      {t > 1.6 && <Label position={[0, -2.15, 0]} size={0.12} color="#475569">fix retrieval misses with chunking, hybrid search, re-ranking, rewriting; fix unfaithful answers with prompts, citations, a verifier</Label>}
    </group>
  );
}
export function DiagMovie() {
  return (
    <Movie3D duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Split the two failure sources first'}>
      <DiagScene />
    </Movie3D>
  );
}
