/**
 * Context engineering for a coding agent at turn 40. Every token count, kept/dropped decision and
 * compaction curve shown here is computed by the functions in this file.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { sys: '#a5b4fc', tools: '#93c5fd', recent: '#86efac', docs: '#fcd34d', old: '#f9a8d4', out: '#cbd5e1', ink: '#0f172a', soft: '#475569', bad: '#dc2626' };

/* ---------- the window contents at turn 40 (token counts are the stated sizes of each piece) ---------- */
export type Piece = { id: string; group: 'sys' | 'tools' | 'recent' | 'docs' | 'old' | 'out'; label: string; tokens: number; rank: number };
export const TURN_TOKENS = 350; // average tokens per past turn (message + tool output), assumption
export const TURNS = 40;
export const KEEP_RECENT = 6;
export const DOC_SCORES = [0.82, 0.79, 0.71, 0.66, 0.58, 0.52, 0.47, 0.41];
export const DOC_TOKENS = 500;
export const TOOL_COUNT = 12, TOOL_TOKENS = 250;

export function pieces(): Piece[] {
  const p: Piece[] = [
    { id: 'sys', group: 'sys', label: 'system prompt', tokens: 1200, rank: 0 },
    { id: 'out', group: 'out', label: 'reserved for the answer', tokens: 2000, rank: 0 },
    { id: 'user', group: 'recent', label: 'current user message', tokens: 150, rank: 0 },
  ];
  p.push({ id: 'tools', group: 'tools', label: `${TOOL_COUNT} tool schemas`, tokens: TOOL_COUNT * TOOL_TOKENS, rank: 0 });
  for (let i = 0; i < KEEP_RECENT; i++) p.push({ id: `r${i}`, group: 'recent', label: `turn ${TURNS - i}`, tokens: TURN_TOKENS, rank: 1 });
  DOC_SCORES.forEach((s, i) => p.push({ id: `d${i}`, group: 'docs', label: `doc ${i + 1} (sim ${s.toFixed(2)})`, tokens: DOC_TOKENS, rank: 3 }));
  for (let t = TURNS - KEEP_RECENT; t >= 1; t--) p.push({ id: `o${t}`, group: 'old', label: `turn ${t}`, tokens: TURN_TOKENS, rank: 4 });
  return p;
}
export const TOTAL_WANTED = pieces().reduce((s, x) => s + x.tokens, 0);

/** Greedy allocator: walk pieces in priority order (pinned system/answer/user/tools, recent turns, docs by similarity, older turns newest first); keep each if it fits. */
export function allocate(budget: number) {
  let used = 0;
  const kept: Piece[] = [], dropped: Piece[] = [];
  for (const x of pieces()) {
    if (used + x.tokens <= budget) { kept.push(x); used += x.tokens; } else dropped.push(x);
  }
  const by = (g: Piece['group'], arr: Piece[]) => arr.filter((x) => x.group === g).reduce((s, x) => s + x.tokens, 0);
  const groups = (['sys', 'tools', 'recent', 'docs', 'old', 'out'] as const).map((g) => ({ g, kept: by(g, kept), dropped: by(g, dropped) }));
  return { used, kept, dropped, groups, docsKept: kept.filter((x) => x.group === 'docs').length, oldKept: kept.filter((x) => x.group === 'old').length };
}
export const BUDGETS = [8000, 16000, 32000];

/* ---------- compaction: tokens in the prompt at each turn ---------- */
export const FIXED = 1200 + TOOL_COUNT * TOOL_TOKENS + 150; // system + tools + user message
export const COMPACT_AT = 6000, SUMMARY_TOKENS = 600;
export function historyCurve(compact: boolean) {
  const out: number[] = [];
  let hist = 0, compactions = 0;
  for (let t = 1; t <= TURNS; t++) {
    hist += TURN_TOKENS;
    if (compact && hist > COMPACT_AT) { hist = SUMMARY_TOKENS + KEEP_RECENT * TURN_TOKENS; compactions++; }
    out.push(FIXED + hist);
  }
  return { tokens: out, compactions, last: out[out.length - 1], total: out.reduce((s, v) => s + v, 0) };
}

/* ---------- lost in the middle (shape after Liu et al. 2023, 20 documents; illustrative values) ---------- */
export const POSITION_ACC = [0.75, 0.66, 0.58, 0.54, 0.53, 0.55, 0.63]; // answer doc at position 1, 4, 7, 10, 13, 16, 20
export const POSITIONS = [1, 4, 7, 10, 13, 16, 20];

/* ---------- drawing helpers ---------- */
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), h, 0.14]} radius={Math.min(0.05, w / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);
const NAMES: Record<Piece['group'], string> = { sys: 'system', tools: 'tools', recent: 'recent turns', docs: 'retrieved docs', old: 'older history', out: 'answer reserve' };

/* ---------- 1. the budget bar ---------- */
function BudgetScene({ budget }: { budget: number }) {
  const t = useSceneTime();
  const a = allocate(budget);
  const grow = ease(seg(t, 0.2, 1.6));
  const W = 9, scale = W / TOTAL_WANTED;
  let x = -4.5;
  const winW = budget * scale;
  return (
    <group>
      <Label position={[-4.5, 1.95, 0]} size={0.15} color={C.ink} anchorX="left">{`everything the agent could send: ${TOTAL_WANTED.toLocaleString()} tokens`}</Label>
      {a.groups.map(({ g, kept, dropped }) => {
        const all = kept + dropped;
        const x0 = x; x += all * scale;
        return (
          <group key={g}>
            {kept > 0 && <Block pos={[x0 + (kept * scale) / 2, 1.35, 0]} w={kept * scale * grow} h={0.5} color={C[g]} />}
            {dropped > 0 && <Block pos={[x0 + kept * scale + (dropped * scale) / 2, 1.35, 0]} w={dropped * scale} h={0.5} color="#e2e8f0" />}
          </group>
        );
      })}
      <Line points={[[-4.5 + winW, 1.75, 0.1], [-4.5 + winW, 0.95, 0.1]]} color={C.bad} lineWidth={3} />
      <Label position={[Math.min(3.2, -4.5 + winW), 0.78, 0]} size={0.13} color={C.bad}>{`window ${budget / 1000}k`}</Label>
      {a.groups.map(({ g, kept, dropped }, i) => (
        <group key={'row' + g} position={[0, 0.3 - i * 0.36, 0]}>
          <Block pos={[-4.3, 0, 0]} w={0.28} h={0.22} color={C[g]} />
          <Label position={[-4.05, 0, 0]} size={0.13} color={C.ink} anchorX="left">{NAMES[g]}</Label>
          <Label position={[-1.2, 0, 0]} size={0.13} color="#166534" anchorX="left">{`kept ${kept.toLocaleString()}`}</Label>
          <Label position={[1.1, 0, 0]} size={0.13} color={dropped ? C.bad : C.soft} anchorX="left">{dropped ? `dropped ${dropped.toLocaleString()}` : 'nothing dropped'}</Label>
        </group>
      ))}
      <Label position={[0, -2.3, 0]} size={0.15} color={C.ink}>{`used ${a.used.toLocaleString()} of ${budget.toLocaleString()} · docs kept ${a.docsKept}/${DOC_SCORES.length} · older turns kept ${a.oldKept}/${TURNS - KEEP_RECENT}`}</Label>
    </group>
  );
}
export function BudgetMovie() {
  const [b, setB] = useState(1);
  return (
    <Movie3D key={b} duration={2} camera={[0, 0.2, 9.6]} caption={() => (b === 0 ? 'A small window: pinned pieces and most recent turns only, no room for documents' : b === 1 ? 'Medium window: retrieval fits, old history does not' : 'Large window: almost everything fits, but it costs tokens every turn')}
      controls={<div className="lsn-pills" role="group" aria-label="Window size">{BUDGETS.map((v, i) => <button key={v} type="button" aria-pressed={b === i} onClick={() => setB(i)}>{`${v / 1000}k window`}</button>)}</div>}>
      <BudgetScene budget={BUDGETS[b]} />
    </Movie3D>
  );
}

/* ---------- 2. compaction ---------- */
function CompactScene({ compact }: { compact: boolean }) {
  const t = useSceneTime();
  const raw = historyCurve(false), cmp = historyCurve(true);
  const shown = Math.max(2, Math.round(seg(t, 0.2, 4) * TURNS));
  const X = (i: number) => -4 + (i / (TURNS - 1)) * 7.6;
  const Y = (v: number) => -1.9 + (v / 20000) * 3.6;
  const pts = (arr: number[]) => arr.slice(0, shown).map((v, i): Vec3 => [X(i), Y(v), 0]);
  return (
    <group>
      <Line points={[[-4, -1.9, 0], [3.7, -1.9, 0]]} color="#94a3b8" lineWidth={1.5} />
      <Line points={[[-4, -1.9, 0], [-4, 1.8, 0]]} color="#94a3b8" lineWidth={1.5} />
      {[0, 5000, 10000, 15000, 20000].map((v) => <Label key={v} position={[-4.15, Y(v), 0]} size={0.12} color={C.soft} anchorX="right">{`${v / 1000}k`}</Label>)}
      {[1, 10, 20, 30, 40].map((v) => <Label key={'x' + v} position={[X(v - 1), -2.12, 0]} size={0.12} color={C.soft}>{`turn ${v}`}</Label>)}
      <Line points={pts(raw.tokens)} color={C.bad} lineWidth={3} />
      {compact && <Line points={pts(cmp.tokens)} color="#16a34a" lineWidth={3} />}
      <Label position={[3.9, Y(raw.last), 0]} size={0.13} color={C.bad} anchorX="left">{`${(raw.last / 1000).toFixed(1)}k`}</Label>
      {compact && <Label position={[3.9, Y(cmp.last), 0]} size={0.13} color="#166534" anchorX="left">{`${(cmp.last / 1000).toFixed(1)}k`}</Label>}
      <Label position={[-1.5, 1.95, 0]} size={0.14} color={C.ink}>
        {compact ? `summarise old turns into ${SUMMARY_TOKENS} tokens when history passes ${COMPACT_AT / 1000}k (${cmp.compactions} compactions)` : `no compaction: every turn adds ~${TURN_TOKENS} tokens forever`}
      </Label>
      <Label position={[0, -2.45, 0]} size={0.14} color={C.ink}>
        {compact ? `tokens sent over 40 turns: ${raw.total.toLocaleString()} → ${cmp.total.toLocaleString()}` : `tokens sent over 40 turns: ${raw.total.toLocaleString()}`}
      </Label>
    </group>
  );
}
export function CompactMovie() {
  const [on, setOn] = useState(true);
  return (
    <Movie3D key={String(on)} duration={4.4} camera={[0, 0.2, 9.6]} caption={() => (on ? 'Compaction swaps old turns for a short summary, so the prompt stops growing' : 'Without compaction the prompt grows with every turn')}
      controls={<div className="lsn-pills" role="group" aria-label="Compaction"><button type="button" aria-pressed={!on} onClick={() => setOn(false)}>No compaction</button><button type="button" aria-pressed={on} onClick={() => setOn(true)}>Compaction</button></div>}>
      <CompactScene compact={on} />
    </Movie3D>
  );
}

/* ---------- 3. lost in the middle + reordering ---------- */
export function reorderForEnds(scores: number[]) {
  // best doc first, 2nd best last, 3rd second, 4th second-to-last ... so the weakest land in the middle
  const idx = scores.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s);
  const out: number[] = new Array(scores.length);
  let lo = 0, hi = scores.length - 1;
  idx.forEach((d, k) => { if (k % 2 === 0) out[lo++] = d.i; else out[hi--] = d.i; });
  return out;
}
function MiddleScene({ reorder }: { reorder: boolean }) {
  const t = useSceneTime();
  const X = (p: number) => -4 + ((p - 1) / 19) * 4;
  const Y = (a: number) => -1.6 + ((a - 0.4) / 0.4) * 3;
  const pts = POSITIONS.map((p, i): Vec3 => [X(p), Y(POSITION_ACC[i]), 0]);
  const order = reorder ? reorderForEnds(DOC_SCORES) : DOC_SCORES.map((_, i) => i);
  const k = Math.round(seg(t, 0.3, 2.5) * order.length);
  return (
    <group>
      <Label position={[-2, 1.95, 0]} size={0.14} color={C.ink}>accuracy vs where the answer sits (20 docs)</Label>
      <Line points={[[-4, -1.6, 0], [0.1, -1.6, 0]]} color="#94a3b8" lineWidth={1.5} />
      <Line points={pts} color="#7c3aed" lineWidth={3} />
      {pts.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.07, 14, 14]} /><meshStandardMaterial color="#7c3aed" /></mesh>)}
      {[0.5, 0.6, 0.7].map((v) => <Label key={v} position={[-4.15, Y(v), 0]} size={0.12} color={C.soft} anchorX="right">{`${Math.round(v * 100)}%`}</Label>)}
      {[1, 10, 20].map((v) => <Label key={'p' + v} position={[X(v), -1.85, 0]} size={0.12} color={C.soft}>{`pos ${v}`}</Label>)}
      <Label position={[-2, -2.25, 0]} size={0.13} color={C.soft}>middle positions are read worst (shape from Liu et al., 2023)</Label>
      <Label position={[2.6, 1.95, 0]} size={0.14} color={C.ink}>{reorder ? 'strongest docs at the two ends' : 'docs in retrieval order'}</Label>
      {order.slice(0, k).map((d, i) => {
        const s = DOC_SCORES[d];
        const edge = i < 2 || i >= order.length - 2;
        return (
          <group key={'d' + d} position={[2.6, 1.5 - i * 0.44, 0]}>
            <Block pos={[0, 0, 0]} w={1.6 * s + 0.3} h={0.32} color={edge ? C.docs : '#fef3c7'} />
            <Label position={[-1.35, 0, 0]} size={0.12} color={C.soft} anchorX="right">{`slot ${i + 1}`}</Label>
            <Label position={[0, 0, 0.1]} size={0.12} color={C.ink}>{`doc ${d + 1} · ${s.toFixed(2)}`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function MiddleMovie() {
  const [r, setR] = useState(false);
  return (
    <Movie3D key={String(r)} duration={2.8} camera={[0, 0.2, 9.6]} caption={() => (r ? 'Reordered: the weakest documents fall into the middle, where attention is weakest' : 'Models use the start and end of a long prompt best; the middle gets lost')}
      controls={<div className="lsn-pills" role="group" aria-label="Order"><button type="button" aria-pressed={!r} onClick={() => setR(false)}>Retrieval order</button><button type="button" aria-pressed={r} onClick={() => setR(true)}>Ends first</button></div>}>
      <MiddleScene reorder={r} />
    </Movie3D>
  );
}
