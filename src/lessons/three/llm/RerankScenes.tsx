/**
 * Two-stage retrieval on the 10 policy sentences from the chunking lesson.
 * Stage 1: BM25 and toy dense cosine, fused with reciprocal rank fusion (k = 60), real numbers.
 * Stage 2: a toy re-ranker that reads question and chunk together: token-level MaxSim (every question word
 * looks for its best-matching chunk word) plus an answer-type check (who → a role, how soon → a time, can I → a permission).
 * It stands in for a cross-encoder, which learns such interactions with full attention over both texts.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { bm25, cosine, embed, f2, QUESTIONS, rank, rrf, SECTIONS, SENTS, tok } from './ChunkingScenes';

const TEXTS = SENTS.map((s) => s.t);
export const firstStage = (q: string) => {
  const b = bm25(q, TEXTS);
  const qe = embed(q);
  const d = TEXTS.map((t) => cosine(qe, embed(t)));
  const rb = rank(b).filter((i) => b[i] > 0), rd = rank(d);
  const r = rrf(TEXTS.length, rb, rd);
  return { b, d, rb, rd, r, rr: rank(r) };
};
const ROLE = new Set(['manager', 'hr', 'director', 'employees']);
const TIME = /\b(within|before|by|after)\b|\d+ days/;
const PERMIT = /\b(may|can|approve|approves)\b/;
/** answer-type check: which kind of answer the question wants, and whether the chunk has that kind */
export function answerType(q: string, chunk: string) {
  const ql = q.toLowerCase(), c = chunk.toLowerCase();
  if (/^who\b/.test(ql)) return tok(c).some((w) => ROLE.has(w)) ? 1 : 0;
  if (/how soon|when|how long/.test(ql)) return TIME.test(c) ? 1 : 0;
  if (/^(can|may) i\b/.test(ql)) return PERMIT.test(c) ? 1 : 0;
  return 0;
}
/** MaxSim: average over query words (that the toy vocabulary knows) of the best cosine with any chunk word */
export function maxSim(q: string, chunk: string) {
  const qw = tok(q).map(embed).filter((v) => v.some((x) => x));
  const cw = tok(chunk).map(embed).filter((v) => v.some((x) => x));
  if (!qw.length || !cw.length) return 0;
  return qw.reduce((s, v) => s + Math.max(...cw.map((u) => cosine(v, u))), 0) / qw.length;
}
export const rerankScore = (q: string, chunk: string) => maxSim(q, chunk) + 0.5 * answerType(q, chunk);
export function twoStage(qi: number, shortlist = 5) {
  const Q = QUESTIONS[qi];
  const fs = firstStage(Q.q);
  const short = fs.rr.slice(0, shortlist);
  const rs = short.map((i) => ({ i, ms: maxSim(Q.q, TEXTS[i]), at: answerType(Q.q, TEXTS[i]), s: rerankScore(Q.q, TEXTS[i]) }));
  const final = [...rs].sort((a, b) => b.s - a.s || a.i - b.i);
  return { Q, fs, short, rs, final, goldBefore: fs.rr.indexOf(Q.gold) + 1, goldAfter: final.findIndex((x) => x.i === Q.gold) + 1 };
}

/* ================= drawing ================= */
const SC = (i: number) => SECTIONS[SENTS[i].si];
function Item({ i, y, val, gold, w = 2.8, hl }: { i: number; y: number; val: string; gold: boolean; w?: number; hl?: boolean }) {
  return (
    <group position={[0, y, 0]}>
      <RoundedBox args={[w, 0.34, 0.06]} radius={0.04}><meshStandardMaterial color={gold ? '#dcfce7' : SC(i).fill} /></RoundedBox>
      {(gold || hl) && <Line points={[[-w / 2, -0.17, 0.04], [w / 2, -0.17, 0.04], [w / 2, 0.17, 0.04], [-w / 2, 0.17, 0.04], [-w / 2, -0.17, 0.04]]} color={gold ? '#15803d' : '#7c3aed'} lineWidth={2} />}
      <Label position={[-w / 2 + 0.08, 0, 0.06]} size={0.12} color="#0f172a" anchorX="left">{`${SENTS[i].id} ${SENTS[i].t.length > 26 ? `${SENTS[i].t.slice(0, 24)}…` : SENTS[i].t}`}</Label>
      <Label position={[w / 2 - 0.06, 0, 0.06]} size={0.12} color="#6d28d9" anchorX="right">{val}</Label>
    </group>
  );
}
function Column({ x, title, order, vals, gold, n = 6, t0, t, col }: { x: number; title: string; order: number[]; vals: (i: number) => string; gold: number; n?: number; t0: number; t: number; col: string }) {
  return (
    <group position={[x, 1.75, 0]}>
      <Label position={[0, 0.3, 0]} size={0.14} color={col}>{title}</Label>
      {order.slice(0, n).map((i, r) => <group key={i} scale={[1, Math.max(0.001, seg(t, t0 + r * 0.12, t0 + 0.3 + r * 0.12)), 1]}><Item i={i} y={-r * 0.44} val={vals(i)} gold={i === gold} /></group>)}
    </group>
  );
}

/* ---------- 1. hybrid first stage ---------- */
function HybridScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const { Q, fs } = twoStage(qi);
  const rk = (l: number[], i: number) => (l.indexOf(i) >= 0 ? l.indexOf(i) + 1 : 0);
  return (
    <group>
      <Label position={[0, 2.45, 0]} size={0.14} color="#b91c1c">{`question: "${Q.q}"`}</Label>
      <Column x={-3.05} title="BM25 (keywords)" order={fs.rb} vals={(i) => f2(fs.b[i])} gold={Q.gold} t0={0.2} t={t} col="#c2410c" />
      <Column x={0} title="dense cosine (meaning)" order={fs.rd} vals={(i) => f2(fs.d[i])} gold={Q.gold} t0={0.8} t={t} col="#1d4ed8" />
      <Column x={3.05} title="RRF fused, k = 60" order={fs.rr} vals={(i) => (fs.r[i] * 1000).toFixed(1)} gold={Q.gold} t0={1.5} t={t} col="#6d28d9" />
      {t > 2.3 && <>
        <Label position={[0, -1.15, 0]} size={0.13} color="#475569">{`RRF(d) = 1/(60 + rank in BM25) + 1/(60 + rank in dense), shown ×1000`}</Label>
        <Label position={[0, -1.5, 0]} size={0.13} color="#475569">{`gold ${SENTS[Q.gold].id}: BM25 rank ${rk(fs.rb, Q.gold) || '—'}, dense rank ${rk(fs.rd, Q.gold)}, fused rank ${rk(fs.rr, Q.gold)}`}</Label>
        <Label position={[0, -1.85, 0]} size={0.13} color="#15803d">{`= ${rk(fs.rb, Q.gold) ? `1/${60 + rk(fs.rb, Q.gold)} + ` : ''}1/${60 + rk(fs.rd, Q.gold)} = ${(fs.r[Q.gold] * 1000).toFixed(1)} ×10⁻³ (green outline = gold answer)`}</Label>
      </>}
    </group>
  );
}
const QPILLS = (qi: number, set: (v: number) => void) => <div className="lsn-pills" role="group" aria-label="Question">{QUESTIONS.map((q, i) => <button key={q.q} type="button" aria-pressed={qi === i} onClick={() => set(i)}>{q.q}</button>)}</div>;
export function HybridMovie() {
  const [qi, setQi] = useState(1);
  return (
    <Movie3D key={qi} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'Two first-stage retrievers, fused by rank, not by raw score'} controls={QPILLS(qi, setQi)}>
      <HybridScene qi={qi} />
    </Movie3D>
  );
}

/* ---------- 2. re-ranking the shortlist ---------- */
function RerankScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const r = twoStage(qi);
  const mv = seg(t, 1.2, 2.2);
  return (
    <group>
      <Label position={[0, 2.45, 0]} size={0.14} color="#b91c1c">{`question: "${r.Q.q}"`}</Label>
      <Label position={[-2.6, 1.95, 0]} size={0.14} color="#6d28d9">RRF shortlist (top 5)</Label>
      <Label position={[2.0, 1.95, 0]} size={0.14} color="#15803d">after re-ranking</Label>
      {r.short.map((i, k) => {
        const k2 = r.final.findIndex((x) => x.i === i);
        const rs = r.rs.find((x) => x.i === i)!;
        const y0 = 1.5 - k * 0.6, y1 = 1.5 - k2 * 0.6;
        const x = -2.6 + mv * 4.6, y = y0 + (y1 - y0) * mv;
        return (
          <group key={i} position={[x, y, 0]}>
            <Item i={i} y={0} w={3.4} gold={i === r.Q.gold} hl={k2 < 3 && mv > 0.99} val={mv > 0.05 ? `${f2(rs.ms)} + ${rs.at ? '0.50' : '0'} = ${f2(rs.s)}` : `#${k + 1}`} />
          </group>
        );
      })}
      {t > 2.3 && <>
        <Label position={[0, -1.6, 0]} size={0.13} color="#475569">re-rank score = MaxSim (each question word's best match in the chunk) + 0.5 if the chunk has the answer type</Label>
        <Label position={[0, -1.95, 0]} size={0.14} color={r.goldAfter <= 3 ? '#15803d' : '#b91c1c'}>{`gold ${SENTS[r.Q.gold].id}: rank ${r.goldBefore} → rank ${r.goldAfter}; purple outline = top 3 sent to the prompt`}</Label>
      </>}
    </group>
  );
}
export function RerankMovie() {
  const [qi, setQi] = useState(1);
  return (
    <Movie3D key={qi} duration={2.8} camera={[0, 0.2, 9.6]} caption={() => 'The re-ranker reads question and chunk together, only for the shortlist'} controls={QPILLS(qi, setQi)}>
      <RerankScene qi={qi} />
    </Movie3D>
  );
}
