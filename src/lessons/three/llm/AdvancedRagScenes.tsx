/**
 * Advanced RAG on the leave policy with a vague question. Every similarity is computed with the toy embedding:
 * original query vs an LLM-style rewrite vs multi-query (3 rewrites fused with RRF) vs HyDE (embed a hypothetical answer).
 * The rewrites are written here as fixed strings: they stand for what an LLM would produce.
 * Plus the arithmetic of long-context stuffing vs retrieving 5 chunks.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { AXES, cosine, embed, f2, rank, rrf, SECTIONS, SENTS } from './ChunkingScenes';

export const VAGUE = 'what about leftover days?';
export const GOLD = 8; // S9 "A manager may approve carryover of up to 3 days."
export const REWRITE = 'Can my manager approve carryover of unused leave to next year?';
export const MULTI = ['Can unused leave be carried over?', 'Who approves carryover of leftover days?', 'Does unused leave expire at year end?'];
export const HYDE = 'Usually a manager may approve carryover of some unused days.';
const sims = (text: string) => { const q = embed(text); return SENTS.map((s) => cosine(q, embed(s.t))); };
const goldRankOf = (order: number[]) => order.indexOf(GOLD) + 1;
export const METHODS = (() => {
  const one = (name: string, text: string, note: string) => { const s = sims(text); const o = rank(s); return { name, text, note, s, order: o, gold: goldRankOf(o), gsim: s[GOLD] }; };
  const ms = MULTI.map(sims);
  const fused = rrf(SENTS.length, ...ms.map(rank));
  const fo = rank(fused);
  return [
    one('original', VAGUE, 'the user typed it'),
    one('rewrite', REWRITE, 'an LLM rewrites it as a full question'),
    { name: 'multi-query', text: MULTI.join(' · '), note: '3 rewrites, each retrieved, fused with RRF', s: fused.map((v) => v / Math.max(...fused)), order: fo, gold: goldRankOf(fo), gsim: Math.max(...ms.map((s) => s[GOLD])) },
    one('HyDE', HYDE, 'embed a hypothetical answer, not the question'),
  ];
})();

/* long context vs retrieval: assumed price and sizes, stated in the lesson */
export const PRICE_PER_M = 3; // USD per million input tokens (a typical mid-size API price; an assumption)
export const HANDBOOK = 100_000, CHUNK = 300, K = 5, QTOK = 50;
export const RAG_TOK = K * CHUNK + QTOK, LONG_TOK = HANDBOOK + QTOK;
export const cost = (tok: number) => (tok / 1e6) * PRICE_PER_M;
export const PER_DAY = 10_000;

/* ================= drawing ================= */
function SimScene({ mi }: { mi: number }) {
  const t = useSceneTime();
  const m = METHODS[mi];
  const g = seg(t, 0.3, 1.4);
  return (
    <group>
      <Label position={[0, 2.38, 0]} size={0.13} color="#b91c1c" maxWidth={9.4}>{`${m.name}: "${m.text}"`}</Label>
      <Label position={[0, 1.84, 0]} size={0.12} color="#475569">{m.note}</Label>
      {m.order.slice(0, 6).map((i, r) => {
        const v = m.s[i] * g;
        const gold = i === GOLD;
        return (
          <group key={i} position={[-0.3, 1.4 - r * 0.5, 0]}>
            <RoundedBox args={[5.6, 0.4, 0.06]} position={[-1.6, 0, 0]} radius={0.04}><meshStandardMaterial color={gold ? '#dcfce7' : SECTIONS[SENTS[i].si].fill} /></RoundedBox>
            {gold && <Line points={[[-4.4, -0.2, 0.04], [1.2, -0.2, 0.04], [1.2, 0.2, 0.04], [-4.4, 0.2, 0.04], [-4.4, -0.2, 0.04]]} color="#15803d" lineWidth={2.2} />}
            <Label position={[-4.3, 0, 0.05]} size={0.098} color="#0f172a" anchorX="left">{`${r + 1}. ${SENTS[i].id} ${SENTS[i].t.length > 42 ? `${SENTS[i].t.slice(0, 40)}…` : SENTS[i].t}`}</Label>
            <mesh position={[1.4 + Math.max(0.005, v * 2.2) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, v * 2.2), 0.2, 0.05]} /><meshStandardMaterial color={gold ? '#86efac' : '#c4b5fd'} /></mesh>
            <Label position={[1.5 + v * 2.2 + 0.08, 0, 0.04]} size={0.12} color="#6d28d9" anchorX="left">{f2(m.s[i])}</Label>
          </group>
        );
      })}
      {t > 1.5 && <Label position={[0, -1.85, 0]} size={0.14} color={m.gold === 1 ? '#15803d' : '#b91c1c'}>{`gold S9 is rank ${m.gold}${mi === 2 ? ` (fused RRF score, scaled to the best = 1)` : `, cosine ${f2(m.gsim)}`}`}</Label>}
      {t > 1.5 && <Label position={[0, -2.2, 0]} size={0.12} color="#475569">{`top-2 retrieval ${m.gold <= 2 ? 'would include' : 'would miss'} the answer`}</Label>}
    </group>
  );
}
export function QueryMovie({ start = 0 }: { start?: number }) {
  const [mi, setMi] = useState(start);
  return (
    <Movie3D key={mi} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Same index: only the search text changes'}
      controls={<div className="lsn-pills" role="group" aria-label="Query method">{METHODS.map((m, i) => <button key={m.name} type="button" aria-pressed={mi === i} onClick={() => setMi(i)}>{m.name}</button>)}</div>}>
      <SimScene mi={mi} />
    </Movie3D>
  );
}

/* ---------- HyDE: compare the 8 concept numbers ---------- */
function SpaceScene() {
  const t = useSceneTime();
  const gv = embed(SENTS[GOLD].t);
  const cols = [{ n: 'vague question', v: embed(VAGUE), c: '#dc2626', f: '#fecaca' }, { n: 'rewrite', v: embed(REWRITE), c: '#c2410c', f: '#fed7aa' }, { n: 'HyDE answer', v: embed(HYDE), c: '#7c3aed', f: '#ddd6fe' }, { n: 'gold chunk S9', v: gv, c: '#15803d', f: '#bbf7d0' }];
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.13} color="#475569">the 8 numbers of each toy embedding; cosine = how alike the bar shapes are</Label>
      {AXES.map((a, r) => <Label key={a} position={[-3.3, 1.55 - r * 0.42, 0]} size={0.12} color="#475569" anchorX="right">{a}</Label>)}
      {cols.map((c, k) => {
        const g = seg(t, 0.3 + k * 0.35, 0.8 + k * 0.35);
        return (
          <group key={c.n} position={[-3.1 + k * 2.0, 0, 0]}>
            <Label position={[0.8, 1.95, 0]} size={0.13} color={c.c}>{c.n}</Label>
            {c.v.map((v, r) => (
              <group key={r} position={[0, 1.55 - r * 0.42, 0]}>
                <mesh position={[Math.max(0.005, v * 1.5 * g) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, v * 1.5 * g), 0.24, 0.05]} /><meshStandardMaterial color={c.f} /></mesh>
                {v > 0.005 && g > 0.9 && <Label position={[v * 1.5 + 0.06, 0, 0.04]} size={0.11} color={c.c} anchorX="left">{f2(v)}</Label>}
              </group>
            ))}
            {k < 3 && g > 0.9 && <Label position={[0.8, -1.95, 0]} size={0.14} color={c.c}>{`cos to S9 = ${f2(cosine(c.v, gv))}`}</Label>}
          </group>
        );
      })}
      <Label position={[0, -2.35, 0]} size={0.12} color="#475569">the vague question is pure "carryover"; the rewrite adds leave and approval; the HyDE answer has S9's shape</Label>
    </group>
  );
}
export function HydeMovie() {
  return (
    <Movie3D duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'HyDE: search with a guessed answer'}>
      <SpaceScene />
    </Movie3D>
  );
}

/* ---------- long context vs RAG ---------- */
function CostScene() {
  const t = useSceneTime();
  const g = seg(t, 0.3, 1.6);
  const H = (tok: number) => Math.max(0.02, (tok / LONG_TOK) * 3.4 * g);
  const bars = [{ n: `retrieve ${K} chunks`, tok: RAG_TOK, c: '#bbf7d0', ink: '#15803d', x: -2.2 }, { n: 'stuff the whole handbook', tok: LONG_TOK, c: '#fecaca', ink: '#b91c1c', x: 0.4 }];
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.14} color="#334155">{`input tokens per question, at an assumed $${PRICE_PER_M} per million input tokens`}</Label>
      {bars.map((b) => (
        <group key={b.n} position={[b.x, -1.7, 0]}>
          <mesh position={[0, H(b.tok) / 2, 0]}><boxGeometry args={[1.3, H(b.tok), 0.3]} /><meshStandardMaterial color={b.c} /></mesh>
          <Label position={[0, H(b.tok) + 0.22, 0]} size={0.13} color={b.ink}>{`${b.tok.toLocaleString()} tokens · $${cost(b.tok).toFixed(4)}`}</Label>
          <Label position={[0, -0.25, 0]} size={0.13} color="#0f172a">{b.n}</Label>
          <Label position={[0, -0.55, 0]} size={0.12} color="#475569">{`$${(cost(b.tok) * PER_DAY).toFixed(0)} per ${PER_DAY.toLocaleString()} questions`}</Label>
        </group>
      ))}
      <group position={[3.0, 0.9, 0]}>
        <Label position={[0, 0.75, 0]} size={0.13} color="#15803d">{`${(LONG_TOK / RAG_TOK).toFixed(0)}× fewer tokens with retrieval`}</Label>
        <Label position={[0, 0.05, 0]} size={0.12} color="#475569" maxWidth={2.8}>long context wins when the answer needs the whole document, or the corpus is small and rarely queried</Label>
        <Label position={[0, -1.0, 0]} size={0.12} color="#475569" maxWidth={2.8}>RAG wins on cost, latency, corpora larger than any window, and citations</Label>
      </group>
    </group>
  );
}
export function CostMovie() {
  return (
    <Movie3D duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Long context: pay for every token, every time'}>
      <CostScene />
    </Movie3D>
  );
}
