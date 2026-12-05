/**
 * Cost and latency for a support bot with 10,000 requests a day. Prices and speeds are stated
 * assumptions; every cost, cache hit, routing decision and p95 is computed from them here.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { inp: '#bfdbfe', inpInk: '#1d4ed8', cached: '#ddd6fe', cachedInk: '#6d28d9', out: '#fde68a', outInk: '#92400e', hit: '#bbf7d0', hitInk: '#166534', sem: '#a7f3d0', miss: '#fecaca', missInk: '#b91c1c', small: '#fbcfe8', smallInk: '#9d174d', ink: '#0f172a', soft: '#475569', grey: '#e2e8f0' };
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), Math.max(0.02, h), 0.1]} radius={Math.min(0.04, w / 2.2, h / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);

/* ---------- assumptions (illustrative list-price shapes, $ per million tokens) ---------- */
export const MODELS = {
  large: { name: 'large model', inPerM: 3, cachedPerM: 0.3, outPerM: 15, overheadS: 0.25, prefillTokS: 5000, tpotS: 0.03 },
  small: { name: 'small model', inPerM: 0.25, cachedPerM: 0.025, outPerM: 1.25, overheadS: 0.15, prefillTokS: 20000, tpotS: 0.01 },
};
export const REQ = { system: 2000, history: 800, user: 100, output: 300 };
export const PER_DAY = 10000;
export const CACHE_HIT_S = 0.05;
type ModelKey = keyof typeof MODELS;

export function requestCost(model: ModelKey, promptCache: boolean) {
  const m = MODELS[model];
  const cachedTok = promptCache ? REQ.system : 0;
  const freshTok = REQ.system + REQ.history + REQ.user - cachedTok;
  const inp = (freshTok * m.inPerM) / 1e6, cached = (cachedTok * m.cachedPerM) / 1e6, out = (REQ.output * m.outPerM) / 1e6;
  return { inp, cached, out, total: inp + cached + out, freshTok, cachedTok };
}
/** TTFT = overhead + uncached prompt tokens / prefill speed; total = TTFT + output tokens × time per output token */
export function latency(model: ModelKey, promptCache: boolean, outTokens = REQ.output) {
  const m = MODELS[model];
  const c = requestCost(model, promptCache);
  const ttft = m.overheadS + c.freshTok / m.prefillTokS;
  return { ttft, tpot: m.tpotS, total: ttft + outTokens * m.tpotS };
}

/* ---------- the 20-query sample and the caches ---------- */
export const CACHED = ['how do i reset my password', 'where is my order', 'how do i get a refund', 'what are your opening hours'];
export const QUERIES = [
  'where is my order', 'How do I reset my password', 'how can i reset my password', 'my parcel arrived damaged and the box was wet',
  'how do i get a refund', 'can i get a refund please', 'what are your opening hours', 'I was charged twice for one order last week',
  'where is my order', 'what are your hours', 'change my delivery address', 'cancel my subscription', 'how do i get a refund',
  'the app crashes when I upload a photo of my receipt', 'where is my order now', 'reset my password', 'do you ship to canada',
  'explain the difference between your premium and business plans for a team of 40', 'what are your opening hours', 'update my email',
];
const wordSet = (s: string) => new Set(s.toLowerCase().match(/[a-z]+/g) ?? []);
/** Jaccard word overlap: a cheap stand-in for embedding cosine similarity */
export function jaccard(a: string, b: string) {
  const A = wordSet(a), B = wordSet(b);
  const inter = [...A].filter((w) => B.has(w)).length;
  return inter / (A.size + B.size - inter);
}
export const SEM_THRESHOLD = 0.6;
export type Route = 'exact' | 'semantic' | 'small' | 'large';
/** easy = short (≤ 6 words) and not a complaint; hard queries go to the large model */
export const isEasy = (q: string) => (q.match(/[a-z]+/gi) ?? []).length <= 6;
export function route(q: string, useSem: boolean, useRouter: boolean): { r: Route; sim: number } {
  const norm = q.toLowerCase().trim();
  if (CACHED.includes(norm)) return { r: 'exact', sim: 1 };
  const sim = Math.max(...CACHED.map((c) => jaccard(norm, c)));
  if (useSem && sim >= SEM_THRESHOLD) return { r: 'semantic', sim };
  return { r: useRouter && isEasy(q) ? 'small' : 'large', sim };
}
export const STAGES = ['baseline', '+ prompt cache', '+ semantic cache', '+ router'] as const;
export function simulate(stage: number) {
  const pcache = stage >= 1, sem = stage >= 2, router = stage >= 3;
  const rows = QUERIES.map((q) => {
    // baseline has no response cache at all; exact cache arrives together with the semantic cache
    const rr = stage >= 2 ? route(q, sem, router) : { r: (router && isEasy(q) ? 'small' : 'large') as Route, sim: 0 };
    const cost = rr.r === 'exact' || rr.r === 'semantic' ? 0 : requestCost(rr.r, pcache).total;
    const lat = rr.r === 'exact' || rr.r === 'semantic' ? CACHE_HIT_S : latency(rr.r, pcache).total;
    return { q, ...rr, cost, lat };
  });
  const meanCost = rows.reduce((s, r) => s + r.cost, 0) / rows.length;
  const lats = rows.map((r) => r.lat).sort((a, b) => a - b);
  const pct = (p: number) => lats[Math.ceil(p * lats.length) - 1];
  return { rows, perDay: meanCost * PER_DAY, p50: pct(0.5), p95: pct(0.95), count: (r: Route) => rows.filter((x) => x.r === r).length };
}

/* ---------- 1. one request: cost bars + latency timeline ---------- */
function RequestScene({ pcache }: { pcache: boolean }) {
  const t = useSceneTime();
  const c = requestCost('large', pcache), l = latency('large', pcache);
  const base = requestCost('large', false).total;
  const S = 7 / base;
  const g = seg(t, 0.2, 1.4);
  const parts = [
    { k: 'fresh input', v: c.inp, col: C.inp, ink: C.inpInk, tok: c.freshTok },
    { k: 'cached input', v: c.cached, col: C.cached, ink: C.cachedInk, tok: c.cachedTok },
    { k: 'output', v: c.out, col: C.out, ink: C.outInk, tok: REQ.output },
  ];
  let x = -3.5;
  const L = 7 / latency('large', false).total;
  return (
    <group>
      <Label position={[-4.5, 2.0, 0]} size={0.14} color={C.ink} anchorX="left">{`one request: ${REQ.system} system + ${REQ.history} history + ${REQ.user} user tokens in, ${REQ.output} out`}</Label>
      {parts.map((p) => {
        const w = p.v * S * g, x0 = x; x += p.v * S;
        return p.v > 0 ? <Block key={p.k} pos={[x0 + w / 2, 1.35, 0]} w={w} h={0.45} color={p.col} /> : null;
      })}
      <Label position={[3.65, 1.35, 0]} size={0.14} color={C.ink} anchorX="left">{`$${c.total.toFixed(4)}`}</Label>
      {parts.map((p, i) => (
        <Label key={'l' + p.k} position={[-4.5 + i * 3.1, 0.85, 0]} size={0.12} color={p.ink} anchorX="left">{`${p.k}: ${p.tok} tok = $${p.v.toFixed(4)}`}</Label>
      ))}
      <Label position={[-4.5, 0.2, 0]} size={0.14} color={C.ink} anchorX="left">latency of the same request</Label>
      <Block pos={[-3.5 + (l.ttft * L) / 2, -0.3, 0]} w={l.ttft * L} h={0.4} color={C.inp} />
      <Block pos={[-3.5 + l.ttft * L + ((l.total - l.ttft) * L) / 2, -0.3, 0]} w={(l.total - l.ttft) * L} h={0.4} color={C.out} />
      <Label position={[-3.5 + l.ttft * L, -0.75, 0]} size={0.12} color={C.inpInk}>{`TTFT ${l.ttft.toFixed(2)} s`}</Label>
      <Label position={[-3.5 + l.total * L, -0.75, 0]} size={0.12} color={C.outInk}>{`done ${l.total.toFixed(2)} s`}</Label>
      <Label position={[0, -1.45, 0]} size={0.15} color={C.ink}>{`× ${PER_DAY.toLocaleString()} requests a day = $${(c.total * PER_DAY).toFixed(0)} per day`}</Label>
      <Label position={[0, -1.85, 0]} size={0.13} color={C.soft}>{`output tokens cost ${MODELS.large.outPerM / MODELS.large.inPerM}× input tokens; each takes ${MODELS.large.tpotS * 1000} ms to generate`}</Label>
    </group>
  );
}
export function RequestMovie() {
  const [p, setP] = useState(false);
  return (
    <Movie3D key={String(p)} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => (p ? 'Prompt caching: the repeated system prompt is billed at a tenth and skips prefill' : 'Every token in and out is billed; output tokens are the slow and expensive part')}
      controls={<div className="lsn-pills" role="group" aria-label="Prompt cache"><button type="button" aria-pressed={!p} onClick={() => setP(false)}>No prompt cache</button><button type="button" aria-pressed={p} onClick={() => setP(true)}>Prompt cache</button></div>}>
      <RequestScene pcache={p} />
    </Movie3D>
  );
}

/* ---------- 2 + 3. caches and router over the 20-query sample ---------- */
const ROUTE_COL: Record<Route, [string, string, string]> = {
  exact: [C.hit, C.hitInk, 'exact cache hit'], semantic: [C.sem, C.hitInk, 'semantic hit'], small: [C.small, C.smallInk, 'small model'], large: [C.miss, C.missInk, 'large model'],
};
function MixScene({ stage }: { stage: number }) {
  const t = useSceneTime();
  const s = simulate(stage), b = simulate(0);
  const n = Math.round(seg(t, 0.2, 2.2) * QUERIES.length);
  return (
    <group>
      {s.rows.map((r, i) => {
        const col = i < 10 ? 0 : 1;
        const y = 1.85 - (i % 10) * 0.33;
        const x = col === 0 ? -4.6 : 0.1;
        const on = i < n;
        const [fill, ink] = ROUTE_COL[r.r];
        const q = r.q.length > 34 ? r.q.slice(0, 32) + '…' : r.q;
        return (
          <group key={'q' + i}>
            <Block pos={[x + 0.12, y, 0]} w={0.2} h={0.2} color={on ? fill : C.grey} />
            <Label position={[x + 0.3, y, 0]} size={0.11} color={on ? ink : C.soft} anchorX="left">{`${q}${on && r.r === 'semantic' ? ` (${r.sim.toFixed(2)})` : ''}`}</Label>
          </group>
        );
      })}
      {(['exact', 'semantic', 'small', 'large'] as Route[]).map((r, i) => (
        <group key={'k' + r} position={[-4.4 + i * 2.3, -1.6, 0]}>
          <Block pos={[0, 0, 0]} w={0.2} h={0.2} color={ROUTE_COL[r][0]} />
          <Label position={[0.18, 0, 0]} size={0.12} color={C.ink} anchorX="left">{`${ROUTE_COL[r][2]} ${s.count(r)}`}</Label>
        </group>
      ))}
      <Label position={[0, -2.05, 0]} size={0.15} color={C.ink}>{`cost per day $${s.perDay.toFixed(0)} (baseline $${b.perDay.toFixed(0)}) · p50 ${s.p50.toFixed(2)} s · p95 ${s.p95.toFixed(2)} s (baseline ${b.p95.toFixed(2)} s)`}</Label>
      <Label position={[0, -2.42, 0]} size={0.12} color={C.soft}>{`semantic match = word overlap ≥ ${SEM_THRESHOLD} with a cached question (stand-in for embedding similarity)`}</Label>
    </group>
  );
}
export function MixMovie({ start = 2 }: { start?: number }) {
  const [st, setSt] = useState(start);
  return (
    <Movie3D key={st} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => (st === 0 ? 'Baseline: every question goes to the large model' : st === 1 ? 'Prompt caching makes every large-model call cheaper and faster' : st === 2 ? 'Response caches answer repeated questions instantly, for free' : 'The router sends short, easy questions to a small model')}
      controls={<div className="lsn-pills" role="group" aria-label="Optimisation">{STAGES.map((x, i) => <button key={x} type="button" aria-pressed={st === i} onClick={() => setSt(i)}>{x}</button>)}</div>}>
      <MixScene stage={st} />
    </Movie3D>
  );
}
