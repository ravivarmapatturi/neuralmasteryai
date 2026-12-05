/**
 * ReAct vs Plan-and-Execute vs Reflection on one tiny tool world: "When will order A17 arrive?".
 * The tools are real lookups in a JS object; every observation, call count and token count shown is computed here.
 * Tokens are estimated as ceil(characters / 4), the usual rule of thumb for English text.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

/* LOGIC START */
export const WORLD = {
  orders: { A17: { item: 'desk lamp', qty: 2, city: 'Hyderabad' } } as Record<string, { item: string; qty: number; city: string }>,
  stock: { 'desk lamp': { Pune: 1, Chennai: 5, Delhi: 0 } } as Record<string, Record<string, number>>,
  km: { 'Pune|Hyderabad': 560, 'Chennai|Hyderabad': 630, 'Delhi|Hyderabad': 1500 } as Record<string, number>,
};
export const QUESTION = 'When will order A17 arrive?';
export const days = (km: number) => 1 + Math.ceil(km / 300);

type Call = { tool: 'get_order'; id: string } | { tool: 'get_stock'; item: string } | { tool: 'get_distance'; from: string; to: string };
export function runTool(c: Call): string {
  if (c.tool === 'get_order') return JSON.stringify(WORLD.orders[c.id] ?? null);
  if (c.tool === 'get_stock') return JSON.stringify(WORLD.stock[c.item] ?? {});
  return `${WORLD.km[`${c.from}|${c.to}`] ?? 'unknown'} km`;
}
export const callText = (c: Call) => (c.tool === 'get_order' ? `get_order("${c.id}")` : c.tool === 'get_stock' ? `get_stock("${c.item}")` : `get_distance("${c.from}", "${c.to}")`);
export const tok = (s: string) => Math.ceil(s.length / 4);

export const SYSTEM = 'You are a shipping assistant. Tools: get_order(id) -> {item, qty, city}; get_stock(item) -> {warehouse: units}; get_distance(from, to) -> km. Delivery days = 1 + ceil(km / 300). Use the format Thought / Action / Observation, then Final.';

const order = WORLD.orders.A17;
const stock = WORLD.stock[order.item];
/** the correct rule: nearest warehouse that holds at least qty units */
const enough = Object.keys(stock).filter((w) => stock[w] >= order.qty);
export const RIGHT_WH = enough.sort((a, b) => WORLD.km[`${a}|${order.city}`] - WORLD.km[`${b}|${order.city}`])[0];
/** the sloppy rule: nearest warehouse with any stock (ignores qty) */
const any = Object.keys(stock).filter((w) => stock[w] > 0);
export const WRONG_WH = any.sort((a, b) => WORLD.km[`${a}|${order.city}`] - WORLD.km[`${b}|${order.city}`])[0];
export const RIGHT_KM = WORLD.km[`${RIGHT_WH}|${order.city}`];
export const WRONG_KM = WORLD.km[`${WRONG_WH}|${order.city}`];
export const RIGHT_DAYS = days(RIGHT_KM);
export const WRONG_DAYS = days(WRONG_KM);

export interface Step { kind: 'llm' | 'tool'; who: string; text: string; inTok: number; outTok: number }
export interface Run { name: string; steps: Step[]; answer: string; correct: boolean; llmCalls: number; toolCalls: number; inTok: number; outTok: number }

function summarise(name: string, steps: Step[], answer: string, correct: boolean): Run {
  const llm = steps.filter((s) => s.kind === 'llm');
  return {
    name, steps, answer, correct, llmCalls: llm.length, toolCalls: steps.length - llm.length,
    inTok: llm.reduce((a, s) => a + s.inTok, 0), outTok: llm.reduce((a, s) => a + s.outTok, 0),
  };
}

/** ReAct: every LLM call re-reads the system prompt, question and the whole trace so far */
function reactLoop(thoughts: { thought: string; call: Call | null }[], startTrace = '', who = 'ReAct') {
  let trace = startTrace;
  const steps: Step[] = [];
  for (const th of thoughts) {
    const input = `${SYSTEM}\nQuestion: ${QUESTION}\n${trace}`;
    const out = `Thought: ${th.thought}\n${th.call ? `Action: ${callText(th.call)}` : ''}`;
    steps.push({ kind: 'llm', who, text: out, inTok: tok(input), outTok: tok(out) });
    trace += out + '\n';
    if (th.call) {
      const obs = `Observation: ${runTool(th.call)}`;
      steps.push({ kind: 'tool', who: th.call.tool, text: obs, inTok: 0, outTok: 0 });
      trace += obs + '\n';
    }
  }
  return { steps, trace };
}

const finalText = (wh: string, km: number) => `Final: ships from ${wh}, ${km} km, arrives in ${days(km)} days.`;

export const REACT: Run = (() => {
  const { steps } = reactLoop([
    { thought: 'I need the order first.', call: { tool: 'get_order', id: 'A17' } },
    { thought: `Find a warehouse with at least ${order.qty} units.`, call: { tool: 'get_stock', item: order.item } },
    { thought: `${RIGHT_WH} is the nearest with enough stock. How far is it?`, call: { tool: 'get_distance', from: RIGHT_WH, to: order.city } },
    { thought: finalText(RIGHT_WH, RIGHT_KM), call: null },
  ]);
  return summarise('ReAct', steps, `${RIGHT_WH}, ${RIGHT_DAYS} days`, true);
})();

/** Plan-and-Execute: one planner call writes all steps; a small executor call per step sees only the plan + its inputs */
export const PLAN_TEXT = `1. get_order("A17")\n2. get_stock(item from 1)\n3. pick nearest warehouse with stock >= qty; get_distance(it, city from 1)\n4. answer with 1 + ceil(km / 300) days`;
export const PLAN: Run = (() => {
  const steps: Step[] = [];
  const pin = `${SYSTEM}\nQuestion: ${QUESTION}\nWrite a numbered plan.`;
  steps.push({ kind: 'llm', who: 'planner', text: 'plan: 4 steps', inTok: tok(pin), outTok: tok(PLAN_TEXT) });
  const calls: Call[] = [{ tool: 'get_order', id: 'A17' }, { tool: 'get_stock', item: order.item }, { tool: 'get_distance', from: RIGHT_WH, to: order.city }];
  let prev = '';
  calls.forEach((c, i) => {
    const ein = `Plan step ${i + 1}: ${PLAN_TEXT.split('\n')[i]}\nPrevious result: ${prev}`;
    const eout = `Action: ${callText(c)}`;
    steps.push({ kind: 'llm', who: 'executor', text: eout, inTok: tok(ein), outTok: tok(eout) });
    prev = runTool(c);
    steps.push({ kind: 'tool', who: c.tool, text: `Observation: ${prev}`, inTok: 0, outTok: 0 });
  });
  const fin = `Question: ${QUESTION}\nPlan:\n${PLAN_TEXT}\nResults: ${calls.map(runTool).join(' | ')}`;
  const fout = finalText(RIGHT_WH, RIGHT_KM);
  steps.push({ kind: 'llm', who: 'final', text: fout, inTok: tok(fin), outTok: tok(fout) });
  return summarise('Plan-and-Execute', steps, `${RIGHT_WH}, ${RIGHT_DAYS} days`, true);
})();

/** Reflection: a sloppy first attempt, a critic call that checks it against the observations, then a retry */
export const CRITIQUE = `Critique: stock in ${WRONG_WH} is ${stock[WRONG_WH]} but the order needs ${order.qty}. Answer is wrong; pick a warehouse with >= ${order.qty}.`;
export const REFLECT: Run = (() => {
  const first = reactLoop([
    { thought: 'I need the order first.', call: { tool: 'get_order', id: 'A17' } },
    { thought: 'Find a warehouse that has the item.', call: { tool: 'get_stock', item: order.item } },
    { thought: `${WRONG_WH} has it and is nearest. How far?`, call: { tool: 'get_distance', from: WRONG_WH, to: order.city } },
    { thought: finalText(WRONG_WH, WRONG_KM), call: null },
  ], '', 'attempt 1');
  const criticIn = `Check this answer against the observations.\nQuestion: ${QUESTION}\n${first.trace}`;
  const critic: Step = { kind: 'llm', who: 'critic', text: CRITIQUE, inTok: tok(criticIn), outTok: tok(CRITIQUE) };
  const retry = reactLoop([
    { thought: `${RIGHT_WH} has ${stock[RIGHT_WH]} units. How far is it?`, call: { tool: 'get_distance', from: RIGHT_WH, to: order.city } },
    { thought: finalText(RIGHT_WH, RIGHT_KM), call: null },
  ], first.trace + CRITIQUE + '\n', 'attempt 2');
  return summarise('Reflection', [...first.steps, critic, ...retry.steps], `${RIGHT_WH}, ${RIGHT_DAYS} days`, true);
})();
export const FIRST_ATTEMPT_ANSWER = `${WRONG_WH}, ${WRONG_DAYS} days`;
export const RUNS = [REACT, PLAN, REFLECT];
/** input tokens of each ReAct LLM call, to show the trace growing */
export const REACT_IN = REACT.steps.filter((s) => s.kind === 'llm').map((s) => s.inTok);
/* LOGIC END */

const C = { llm: '#6366f1', tool: '#f59e0b', ok: '#16a34a', bad: '#dc2626', ink: '#0f172a', soft: '#475569', crit: '#db2777' };
const FILL: Record<string, string> = { '#6366f1': '#e0e7ff', '#f59e0b': '#fef3c7', '#16a34a': '#dcfce7', '#dc2626': '#fee2e2', '#db2777': '#fce7f3', '#64748b': '#f1f5f9' };

function Chip({ pos, w, h, color, title, sub, dim = false }: { pos: Vec3; w: number; h: number; color: string; title: string; sub?: string; dim?: boolean }) {
  return (
    <group position={pos}>
      <RoundedBox args={[w, h, 0.16]} radius={0.06}><meshStandardMaterial color={dim ? '#f1f5f9' : FILL[color] ?? '#f1f5f9'} /></RoundedBox>
      <Label position={[0, sub ? 0.1 : 0, 0.12]} size={0.13} color={dim ? '#94a3b8' : C.ink}>{title}</Label>
      {sub && <Label position={[0, -0.13, 0.12]} size={0.11} color={dim ? '#94a3b8' : C.soft}>{sub}</Label>}
    </group>
  );
}

/* ---------- 1. the ReAct trace, call by call ---------- */
const TRACE_LINES = (() => {
  const out: { text: string; color: string }[] = [];
  REACT.steps.forEach((s) => {
    if (s.kind === 'tool') out.push({ text: s.text, color: C.tool });
    else s.text.split('\n').filter(Boolean).forEach((l) => out.push({ text: l, color: l.startsWith('Action') ? C.llm : l.startsWith('Final') ? C.ok : C.soft }));
  });
  return out;
})();
/** how many trace lines exist after LLM call k (1-based) */
const linesAfter = (k: number) => {
  let n = 0, calls = 0;
  for (const s of REACT.steps) {
    if (s.kind === 'llm') { calls++; if (calls > k) break; n += s.text.split('\n').filter(Boolean).length; } else n += 1;
  }
  return n;
};

function TraceScene({ k }: { k: number }) {
  const t = useSceneTime();
  const shown = linesAfter(k);
  const prev = linesAfter(k - 1);
  const mx = Math.max(...REACT_IN);
  return (
    <group>
      <Label position={[-4.5, 2.0, 0]} size={0.14} color={C.ink} anchorX="left">{`Question: ${QUESTION}`}</Label>
      {TRACE_LINES.slice(0, shown).map((l, i) => (
        <Label key={`tl-${i}`} position={[-4.5, 1.6 - i * 0.33, 0]} size={0.12} color={i >= prev && t < 0.3 ? '#94a3b8' : l.color} anchorX="left">{l.text}</Label>
      ))}
      <Label position={[3.3, 2.0, 0]} size={0.13} color={C.ink}>input tokens per LLM call</Label>
      {REACT_IN.map((v, i) => {
        const h = (v / mx) * 2.6 * (i < k ? ease(seg(t, 0, 0.8)) || 1 : 0);
        return (
          <group key={`bar-${i}`} position={[2.45 + i * 0.58, -1.9, 0]}>
            {i < k && <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.42, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={i === k - 1 ? '#a5b4fc' : '#c7d2fe'} /></mesh>}
            {i < k && <Label position={[0, h + 0.17, 0.2]} size={0.11} color={C.ink}>{String(v)}</Label>}
            <Label position={[0, -0.2, 0.2]} size={0.11} color={C.soft}>{`call ${i + 1}`}</Label>
          </group>
        );
      })}
      <Label position={[-4.5, -2.35, 0]} size={0.13} color={C.soft} anchorX="left">{`each call re-reads system prompt + question + the whole trace so far`}</Label>
    </group>
  );
}
export function ReactTraceMovie({ start = 1 }: { start?: number }) {
  const [k, setK] = useState(start);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => (k < REACT_IN.length ? `ReAct call ${k}: think, act, then read the observation` : 'ReAct call 4: enough evidence, write the final answer')}
      controls={<label className="m3d-range">LLM call <b>{k}</b><input type="range" min={1} max={REACT_IN.length} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>}>
      <TraceScene k={k} />
    </Movie3D>
  );
}

/* ---------- 2. three patterns, same task ---------- */
function PatternScene({ run, idx }: { run: Run; idx: number }) {
  const t = useSceneTime();
  const n = run.steps.length;
  const shown = Math.round(seg(t, 0.2, 0.2 + n * 0.35) * n);
  const perRow = 7;
  const colOf = (s: Step) => (s.kind === 'tool' ? C.tool : s.who === 'critic' ? C.crit : s.who === 'attempt 1' ? '#64748b' : C.llm);
  return (
    <group>
      {run.steps.map((s, i) => {
        const r = Math.floor(i / perRow), c = i % perRow;
        return (
          <Chip key={`${idx}-${i}`} pos={[-3.9 + c * 1.3, 1.6 - r * 0.85, 0]} w={1.2} h={0.66} color={colOf(s)} dim={i >= shown}
            title={s.kind === 'tool' ? s.who : s.who} sub={s.kind === 'llm' ? `${s.inTok} in` : 'tool run'} />
        );
      })}
      {shown >= n && (
        <>
          <Label position={[0, -0.75, 0]} size={0.15} color={C.ink}>{`LLM calls ${run.llmCalls} · tool calls ${run.toolCalls} · input tokens ${run.inTok} · output tokens ${run.outTok}`}</Label>
          {idx === 2 && <Label position={[0, -1.25, 0]} size={0.13} color={C.bad}>{`attempt 1 answered "${FIRST_ATTEMPT_ANSWER}" · the critic caught it`}</Label>}
          <Label position={[0, -1.75, 0]} size={0.17} color={run.correct ? C.ok : C.bad}>{`answer: ${run.answer}`}</Label>
        </>
      )}
      <Label position={[0, -2.35, 0]} size={0.12} color={C.soft}>indigo = LLM call · amber = tool run · pink = critic · grey = discarded attempt</Label>
    </group>
  );
}
export function PatternsMovie({ start = 0 }: { start?: number }) {
  const [i, setI] = useState(start);
  const run = RUNS[i];
  const caps = ['ReAct: think, act, observe, one step at a time', 'Plan-and-Execute: plan once, run cheap steps, then answer', 'Reflection: answer, critique against evidence, retry'];
  return (
    <Movie3D key={i} duration={0.4 + run.steps.length * 0.35} camera={[0, 0.2, 9.6]} caption={() => caps[i]}
      controls={
        <div className="lsn-pills" role="group" aria-label="Pattern">
          {RUNS.map((r, j) => <button key={r.name} type="button" aria-pressed={i === j} onClick={() => setI(j)}>{r.name}</button>)}
        </div>
      }>
      <PatternScene run={run} idx={i} />
    </Movie3D>
  );
}
