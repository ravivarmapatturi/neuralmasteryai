/**
 * Prompting vs RAG vs Fine-Tuning on ONE persistent world:
 * A Company Policy & Ticket Assistant handling 500 internal docs (updated daily)
 * and outputting strict structured JSON actions.
 * Costs, latencies and freshness lags are computed live from stated assumptions;
 * task accuracy profiles are labeled illustrative test-suite profiles.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Arrow, Label } from '../mech';

export type ApproachId = 'prompt' | 'rag' | 'ft' | 'ragft';

export interface ApproachSpec {
  id: ApproachId;
  name: string;
  short: string;
  color: string;
  bg: string;
  inTokens: number;
  outTokens: number;
  inPerM: number;
  outPerM: number;
  retPerReq: number;
  upfrontUSD: number;
  retMs: number;
  overheadMs: number;
  prefillTokS: number;
  msPerTok: number;
  freshMin: number; // minutes until a policy edit reflects in answers (for 500-doc corpus)
  canUpdate500Docs: boolean;
}

export const APPROACHES: Record<ApproachId, ApproachSpec> = {
  prompt: {
    id: 'prompt',
    name: 'Prompting (Frontier)',
    short: 'Prompt',
    color: '#2563eb',
    bg: '#dbeafe',
    inTokens: 3600,
    outTokens: 160,
    inPerM: 3.0,
    outPerM: 15.0,
    retPerReq: 0,
    upfrontUSD: 0,
    retMs: 0,
    overheadMs: 220,
    prefillTokS: 8000,
    msPerTok: 22,
    freshMin: 0,
    canUpdate500Docs: false,
  },
  rag: {
    id: 'rag',
    name: 'RAG (Mid LLM)',
    short: 'RAG',
    color: '#0d9488',
    bg: '#ccfbf1',
    inTokens: 1200,
    outTokens: 160,
    inPerM: 1.0,
    outPerM: 4.0,
    retPerReq: 0.0001,
    upfrontUSD: 20,
    retMs: 85,
    overheadMs: 180,
    prefillTokS: 12000,
    msPerTok: 14,
    freshMin: 5,
    canUpdate500Docs: true,
  },
  ft: {
    id: 'ft',
    name: 'Fine-Tuning (8B LoRA)',
    short: 'Fine-tune',
    color: '#d97706',
    bg: '#fef3c7',
    inTokens: 220,
    outTokens: 160,
    inPerM: 0.2,
    outPerM: 0.6,
    retPerReq: 0,
    upfrontUSD: 180,
    retMs: 0,
    overheadMs: 110,
    prefillTokS: 24000,
    msPerTok: 8,
    freshMin: 480,
    canUpdate500Docs: true,
  },
  ragft: {
    id: 'ragft',
    name: 'RAG + Fine-Tuned 8B',
    short: 'RAG + FT',
    color: '#7c3aed',
    bg: '#ede9fe',
    inTokens: 1150,
    outTokens: 160,
    inPerM: 0.2,
    outPerM: 0.6,
    retPerReq: 0.0001,
    upfrontUSD: 200,
    retMs: 85,
    overheadMs: 110,
    prefillTokS: 24000,
    msPerTok: 8,
    freshMin: 5,
    canUpdate500Docs: true,
  },
};

export const ORDER: ApproachId[] = ['prompt', 'rag', 'ft', 'ragft'];

export function costSummary(id: ApproachId, dailyReq: number, days = 30) {
  const a = APPROACHES[id];
  const perReq = (a.inTokens * a.inPerM) / 1e6 + (a.outTokens * a.outPerM) / 1e6 + a.retPerReq;
  const per1k = perReq * 1000;
  const inferMonth = perReq * dailyReq * days;
  const totalMonth = a.upfrontUSD + inferMonth;
  return { perReq, per1k, inferMonth, upfront: a.upfrontUSD, totalMonth };
}

export function latencySummary(id: ApproachId, stuffedTokens?: number) {
  const a = APPROACHES[id];
  const inp = stuffedTokens ?? a.inTokens;
  const ret = a.retMs;
  const prefill = (inp / a.prefillTokS) * 1000;
  const ttft = a.overheadMs + ret + prefill;
  const decode = a.outTokens * a.msPerTok;
  return { ret, overhead: a.overheadMs, prefill, ttft, decode, total: ttft + decode };
}

export type TaskKind = 'fresh' | 'schema' | 'general';
/** Illustrative accuracy profiles across 3 task types (each tests what the lever actually controls). */
export const TASK_ACCURACY: Record<TaskKind, { label: string; scores: Record<ApproachId, number>; note: string }> = {
  fresh: {
    label: 'Yesterday policy update (500 docs)',
    scores: { prompt: 0.24, rag: 0.91, ft: 0.28, ragft: 0.94 },
    note: 'Illustrative suite: RAG fetches today doc; Prompt & FT miss/remember stale 30-day rule',
  },
  schema: {
    label: 'Strict domain JSON & tone',
    scores: { prompt: 0.74, rag: 0.76, ft: 0.93, ragft: 0.95 },
    note: 'Illustrative suite: Fine-tuning bakes schema and habits directly into the 8B weights',
  },
  general: {
    label: 'General reasoning / summary',
    scores: { prompt: 0.92, rag: 0.86, ft: 0.84, ragft: 0.93 },
    note: 'Illustrative suite: Frontier prompting wins day 1 with $0 training & 0 retrieval noise',
  },
};

export function recommendApproach(changesDaily: boolean, strictStyle: boolean, highVolume: boolean): {
  best: ApproachId;
  reason: string;
} {
  if (changesDaily && (strictStyle || highVolume)) {
    return { best: 'ragft', reason: 'RAG supplies daily facts; fine-tuned 8B locks schema & cuts cost' };
  }
  if (changesDaily) {
    return { best: 'rag', reason: 'Index updates in 5 min keep answers fresh without retraining' };
  }
  if (strictStyle || highVolume) {
    return { best: 'ft', reason: 'Static rules + high volume or strict format favor fine-tuned 8B' };
  }
  return { best: 'prompt', reason: 'Low volume, general skill & $0 upfront make prompting fastest to ship' };
}

const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;

/* ---------- 1. Three levers: what each actually changes ---------- */
function ThreeLeversScene({ id }: { id: ApproachId }) {
  const a = APPROACHES[id];
  const usesDocs = id === 'rag' || id === 'ragft';
  const tunesWeights = id === 'ft' || id === 'ragft';
  const bigPrompt = id === 'prompt';
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.18} color={a.color}>
        {`${a.name}: what actually changes?`}
      </Label>
      {/* Query */}
      <group position={[-3.6, 0.2, 0]}>
        <RoundedBox args={[1.6, 0.9, 0.2]} radius={0.08}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
        <Label position={[0, 0.14, 0.14]} size={0.15} color="#0f172a">User query</Label>
        <Label position={[0, -0.14, 0.14]} size={0.14} color="#475569">"Refund policy?"</Label>
      </group>
      {/* Retriever / Docs */}
      <group position={[-1.0, 1.1, 0]}>
        <RoundedBox args={[2.1, 0.85, 0.2]} radius={0.08}>
          <meshStandardMaterial color={usesDocs ? '#ccfbf1' : '#f8fafc'} />
        </RoundedBox>
        <Label position={[0, 0.12, 0.14]} size={0.15} color={usesDocs ? '#0f766e' : '#94a3b8'}>
          {usesDocs ? 'Retriever + 500 Docs' : 'No external docs'}
        </Label>
        <Label position={[0, -0.15, 0.14]} size={0.14} color={usesDocs ? '#0f172a' : '#94a3b8'}>
          {usesDocs ? 'top-4 fresh chunks' : 'skipped'}
        </Label>
      </group>
      {/* Prompt / Context */}
      <group position={[-1.0, -0.6, 0]}>
        <RoundedBox args={[2.1, 0.85, 0.2]} radius={0.08}>
          <meshStandardMaterial color={bigPrompt ? '#dbeafe' : '#f8fafc'} />
        </RoundedBox>
        <Label position={[0, 0.12, 0.14]} size={0.15} color={bigPrompt ? '#1d4ed8' : '#334155'}>
          Prompt context
        </Label>
        <Label position={[0, -0.15, 0.14]} size={0.14} color="#475569">
          {`${a.inTokens.toLocaleString()} input tokens`}
        </Label>
      </group>
      {/* Weights */}
      <group position={[2.4, 0.2, 0]}>
        <RoundedBox args={[2.4, 1.35, 0.24]} radius={0.1}>
          <meshStandardMaterial color={tunesWeights ? '#fef3c7' : '#e2e8f0'} />
        </RoundedBox>
        <Label position={[0, 0.26, 0.16]} size={0.16} color={tunesWeights ? '#b45309' : '#334155'}>
          {tunesWeights ? 'Weights UPDATED' : 'Weights FROZEN'}
        </Label>
        <Label position={[0, -0.14, 0.16]} size={0.14} color="#0f172a">
          {tunesWeights ? '8B + LoRA adapters' : id === 'prompt' ? 'Frontier base model' : 'Mid base model'}
        </Label>
      </group>
      <Arrow from={[-2.75, 0.35, 0]} to={[-2.1, 1.0, 0]} color={usesDocs ? '#0d9488' : '#cbd5e1'} />
      <Arrow from={[-2.75, 0.05, 0]} to={[-2.1, -0.5, 0]} color="#2563eb" />
      <Arrow from={[0.1, 0.9, 0]} to={[1.15, 0.45, 0]} color={usesDocs ? '#0d9488' : '#cbd5e1'} />
      <Arrow from={[0.1, -0.5, 0]} to={[1.15, 0.0, 0]} color="#2563eb" />
      <Label position={[0, -1.75, 0]} size={0.15} color="#334155">
        {id === 'prompt'
          ? 'Prompting edits only instructions & examples — zero index, zero training ($0 upfront)'
          : id === 'rag'
          ? 'RAG swaps fresh retrieved text into every prompt — model weights never change'
          : id === 'ft'
          ? 'Fine-tuning updates weights via gradients — shrinks prompt to 220 tokens'
          : 'RAG + Fine-tuning separates jobs: RAG injects fresh facts; LoRA locks schema & cuts cost'}
      </Label>
    </group>
  );
}

export function ThreeLeversMovie() {
  const [id, setId] = useState<ApproachId>('prompt');
  return (
    <Movie3D
      key={id}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => `${APPROACHES[id].name}: inspect which box changes (Prompt vs Retriever vs Weights)`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Approach">
          {ORDER.map((k) => (
            <button key={k} type="button" aria-pressed={id === k} onClick={() => setId(k)}>
              {APPROACHES[k].short}
            </button>
          ))}
        </div>
      }
    >
      <ThreeLeversScene id={id} />
    </Movie3D>
  );
}

/* ---------- 2. Task accuracy comparison ---------- */
function TaskAccuracyScene({ task }: { task: TaskKind }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.2, 1.6));
  const info = TASK_ACCURACY[task];
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.18} color="#0f172a">{info.label}</Label>
      {ORDER.map((id, i) => {
        const a = APPROACHES[id];
        const s = info.scores[id];
        const h = Math.max(0.05, s * 2.5 * g);
        const x = -2.85 + i * 1.9;
        return (
          <group key={id} position={[x, -1.25, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.8, h, 0.26]} />
              <meshStandardMaterial color={a.color} />
            </mesh>
            {g > 0.8 && <Label position={[0, h + 0.24, 0]} size={0.17} color={a.color}>{pct(s)}</Label>}
            <Label position={[0, -0.28, 0]} size={0.15} color="#0f172a">{a.short}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.15, 0]} size={0.14} color="#475569">{info.note}</Label>
    </group>
  );
}

export function TaskAccuracyMovie() {
  const [task, setTask] = useState<TaskKind>('fresh');
  return (
    <Movie3D
      key={task}
      duration={2}
      camera={[0, 0.2, 9.8]}
      caption={() => TASK_ACCURACY[task].note}
      controls={
        <div className="lsn-pills" role="group" aria-label="Task type">
          <button type="button" aria-pressed={task === 'fresh'} onClick={() => setTask('fresh')}>New private fact</button>
          <button type="button" aria-pressed={task === 'schema'} onClick={() => setTask('schema')}>Strict JSON / style</button>
          <button type="button" aria-pressed={task === 'general'} onClick={() => setTask('general')}>General reasoning</button>
        </div>
      }
    >
      <TaskAccuracyScene task={task} />
    </Movie3D>
  );
}

/* ---------- 3. Freshness: policy changes at t = 0 ---------- */
function FreshnessScene({ mins }: { mins: number }) {
  const rows: { id: ApproachId; ans: string; ok: boolean; lag: string }[] = [
    {
      id: 'prompt',
      ans: 'Guesses or needs manual static prompt edit (500 docs too big)',
      ok: false,
      lag: 'Context limit on 500 docs',
    },
    {
      id: 'rag',
      ans: mins >= APPROACHES.rag.freshMin ? 'Answers "14 days" (cites updated doc!)' : 'Still indexing doc (30 days)',
      ok: mins >= APPROACHES.rag.freshMin,
      lag: '5 min index upsert',
    },
    {
      id: 'ft',
      ans: mins >= APPROACHES.ft.freshMin ? 'Answers "14 days" (after full retrain)' : 'STALE: answers old "30 days"!',
      ok: mins >= APPROACHES.ft.freshMin,
      lag: '480 min (8h retrain + eval)',
    },
    {
      id: 'ragft',
      ans: mins >= APPROACHES.ragft.freshMin ? 'Answers "14 days" in strict JSON!' : 'Indexing doc (5 min)',
      ok: mins >= APPROACHES.ragft.freshMin,
      lag: '5 min index upsert',
    },
  ];
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`Policy edited at t=0 ("Refund window: 30d -> 14d") · Now: t = ${mins >= 60 ? `${(mins / 60).toFixed(1)} hrs` : `${mins} min`}`}
      </Label>
      {rows.map((r, i) => {
        const a = APPROACHES[r.id];
        const y = 1.25 - i * 0.85;
        return (
          <group key={r.id} position={[0, y, 0]}>
            <RoundedBox args={[8.4, 0.68, 0.14]} radius={0.07}>
              <meshStandardMaterial color={r.ok ? '#dcfce7' : '#fee2e2'} />
            </RoundedBox>
            <Label position={[-3.95, 0.1, 0.1]} size={0.15} color={a.color} anchorX="left">{a.short}</Label>
            <Label position={[-3.95, -0.15, 0.1]} size={0.14} color="#475569" anchorX="left">{r.lag}</Label>
            <Label position={[-1.4, 0, 0.1]} size={0.15} color={r.ok ? '#15803d' : '#b91c1c'} anchorX="left">{r.ans}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.15, 0]} size={0.14} color="#475569">
        Weights change slowly (hours); retrieval indexes change in minutes — never fine-tune for volatile facts
      </Label>
    </group>
  );
}

export function FreshnessMovie() {
  const [mins, setMins] = useState(10);
  return (
    <Movie3D
      key={mins}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        mins < 5
          ? 'Right after a policy change (t < 5m), even RAG is finishing its embedding upsert'
          : mins < 480
          ? `At ${mins} min: RAG already reflects the 14-day policy while fine-tuned weights keep outputting stale 30-day answers`
          : 'At 8 hours: fine-tuning finally finishes retraining and deploying — until tomorrow edit happens'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Time after policy edit">
          {[1, 10, 120, 480].map((m) => (
            <button key={m} type="button" aria-pressed={mins === m} onClick={() => setMins(m)}>
              {m >= 60 ? `${m / 60} hrs` : `${m} min`}
            </button>
          ))}
        </div>
      }
    >
      <FreshnessScene mins={mins} />
    </Movie3D>
  );
}

/* ---------- 4. Cost & break-even ---------- */
function CostBreakEvenScene({ daily }: { daily: number }) {
  const sums = ORDER.map((id) => ({ id, ...costSummary(id, daily, 30) }));
  const maxTotal = Math.max(250, ...sums.map((s) => s.totalMonth));
  const scale = 4.3 / maxTotal;
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`30-day total cost (upfront setup + tokens) at ${daily.toLocaleString()} queries/day`}
      </Label>
      {sums.map((s, i) => {
        const a = APPROACHES[s.id];
        const y = 1.2 - i * 0.88;
        const wUp = s.upfront * scale;
        const wInf = s.inferMonth * scale;
        const x0 = -2.5;
        return (
          <group key={s.id} position={[0, y, 0]}>
            <Label position={[-2.68, 0, 0]} size={0.15} color={a.color} anchorX="right">{a.short}</Label>
            {wUp > 0.01 && (
              <mesh position={[x0 + wUp / 2, 0, 0]}>
                <boxGeometry args={[wUp, 0.48, 0.2]} /><meshStandardMaterial color="#94a3b8" />
              </mesh>
            )}
            {wInf > 0.01 && (
              <mesh position={[x0 + wUp + wInf / 2, 0, 0]}>
                <boxGeometry args={[wInf, 0.48, 0.2]} /><meshStandardMaterial color={a.color} />
              </mesh>
            )}
            <Label position={[x0 + wUp + wInf + 0.15, 0, 0]} size={0.15} color="#0f172a" anchorX="left">
              {`$${Math.round(s.totalMonth).toLocaleString()}/mo ($${f2(s.per1k)}/1k)`}
            </Label>
          </group>
        );
      })}
      <Label position={[0, -2.1, 0]} size={0.14} color="#475569">
        {daily <= 500
          ? 'At low volume: $0 upfront makes Prompting cheaper than $180 fine-tuning setup'
          : 'At high volume: replacing a 3,600-token frontier prompt with an 8B model pays back upfront training in days'}
      </Label>
    </group>
  );
}

export function CostBreakEvenMovie() {
  const [daily, setDaily] = useState(10000);
  return (
    <Movie3D
      key={daily}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        `At ${daily.toLocaleString()} req/day, Prompting costs $${Math.round(costSummary('prompt', daily).totalMonth).toLocaleString()}/mo vs Fine-tuned 8B $${Math.round(costSummary('ft', daily).totalMonth).toLocaleString()}/mo`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Daily traffic">
          {[200, 2000, 10000, 50000].map((v) => (
            <button key={v} type="button" aria-pressed={daily === v} onClick={() => setDaily(v)}>
              {`${v.toLocaleString()}/day`}
            </button>
          ))}
        </div>
      }
    >
      <CostBreakEvenScene daily={daily} />
    </Movie3D>
  );
}

/* ---------- 5. Latency anatomy ---------- */
function LatencyScene({ stuffed }: { stuffed: boolean }) {
  const rows = ORDER.map((id) => ({
    id,
    lat: latencySummary(id, id === 'prompt' && stuffed ? 32000 : undefined),
  }));
  const maxMs = Math.max(4500, ...rows.map((r) => r.lat.total));
  const scale = 5.2 / maxMs;
  const x0 = -2.5;
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`End-to-end latency breakdown (${stuffed ? '32k stuffed prompt' : 'normal prompt'} + 160 output tokens)`}
      </Label>
      {rows.map((r, i) => {
        const a = APPROACHES[r.id];
        const y = 1.2 - i * 0.88;
        const wRet = r.lat.ret * scale;
        const wPre = (r.lat.overhead + r.lat.prefill) * scale;
        const wDec = r.lat.decode * scale;
        return (
          <group key={r.id} position={[0, y, 0]}>
            <Label position={[-2.68, 0, 0]} size={0.15} color={a.color} anchorX="right">{a.short}</Label>
            {wRet > 0.01 && (
              <mesh position={[x0 + wRet / 2, 0, 0]}>
                <boxGeometry args={[wRet, 0.46, 0.2]} /><meshStandardMaterial color="#0d9488" />
              </mesh>
            )}
            <mesh position={[x0 + wRet + wPre / 2, 0, 0]}>
              <boxGeometry args={[wPre, 0.46, 0.2]} /><meshStandardMaterial color="#2563eb" />
            </mesh>
            <mesh position={[x0 + wRet + wPre + wDec / 2, 0, 0]}>
              <boxGeometry args={[wDec, 0.46, 0.2]} /><meshStandardMaterial color="#f59e0b" />
            </mesh>
            <Label position={[x0 + wRet + wPre + wDec + 0.15, 0, 0]} size={0.15} color="#0f172a" anchorX="left">
              {`${(r.lat.total / 1000).toFixed(2)} s`}
            </Label>
          </group>
        );
      })}
      <Label position={[0, -2.05, 0]} size={0.14} color="#475569">
        Teal = retrieval (85 ms) · Blue = prefill + overhead · Amber = token decode (8-22 ms/tok)
      </Label>
    </group>
  );
}

export function LatencyMovie() {
  const [stuffed, setStuffed] = useState(false);
  return (
    <Movie3D
      key={String(stuffed)}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        stuffed
          ? `Stuffing 32k doc tokens into the prompt slows prefill to ${(latencySummary('prompt', 32000).total / 1000).toFixed(2)}s vs RAG ${(latencySummary('rag').total / 1000).toFixed(2)}s`
          : `Fine-tuned 8B is fastest (${(latencySummary('ft').total / 1000).toFixed(2)}s): short 220-token prompt, zero retrieval hop, small fast weights`
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Prompt size">
          <button type="button" aria-pressed={!stuffed} onClick={() => setStuffed(false)}>Standard 3.6k prompt</button>
          <button type="button" aria-pressed={stuffed} onClick={() => setStuffed(true)}>Stuff 32k docs in prompt</button>
        </div>
      }
    >
      <LatencyScene stuffed={stuffed} />
    </Movie3D>
  );
}

/* ---------- 6. Where each lever fails ---------- */
type FailId = 'prompt' | 'rag' | 'ft';
const FAILS: Record<FailId, { title: string; col: string; cause: string; symptom: string; fix: string }> = {
  prompt: {
    title: 'Prompting fails: context overflow & drift',
    col: '#2563eb',
    cause: '500 docs exceed useful attention focus (lost-in-the-middle) & long few-shot instructions still drop edge JSON keys',
    symptom: 'High token bill ($13.20/1k), 4-8s latency, and silent compliance regressions',
    fix: 'Move corpus to RAG; move rigid schema habits into fine-tuning',
  },
  rag: {
    title: 'RAG fails: retrieval miss & multi-hop gaps',
    col: '#0d9488',
    cause: 'If chunking or embedding misses the true clause, the LLM sees irrelevant context and guesses plausibly',
    symptom: 'Confident hallucination even with citations enabled',
    fix: 'Fix chunking, hybrid BM25 + vector search, reranking, and abstain prompts',
  },
  ft: {
    title: 'Fine-tuning fails: stale knowledge & forgetting',
    col: '#d97706',
    cause: 'Training weights on facts freezes yesterday policies inside parameters; aggressive FT forgets general reasoning',
    symptom: 'Hallucinates old 30-day policy confidently; breaks on out-of-distribution tasks',
    fix: 'Use RAG for facts; keep LR low with LoRA and mix general instructions',
  },
};

function FailureModesScene({ fail }: { fail: FailId }) {
  const f = FAILS[fail];
  return (
    <group>
      <Label position={[0, 1.9, 0]} size={0.2} color={f.col}>{f.title}</Label>
      <group position={[-4.1, 0.95, 0]}>
        <Label position={[0, 0, 0]} size={0.16} color="#0f172a" anchorX="left">Why it happens:</Label>
        <Label position={[0, -0.38, 0]} size={0.14} color="#334155" anchorX="left" maxWidth={8.0}>{f.cause}</Label>
        <Label position={[0, -1.1, 0]} size={0.16} color="#b91c1c" anchorX="left">Production symptom:</Label>
        <Label position={[0, -1.48, 0]} size={0.14} color="#334155" anchorX="left" maxWidth={8.0}>{f.symptom}</Label>
        <Label position={[0, -2.2, 0]} size={0.16} color="#15803d" anchorX="left">Engineering fix:</Label>
        <Label position={[0, -2.58, 0]} size={0.14} color="#334155" anchorX="left" maxWidth={8.0}>{f.fix}</Label>
      </group>
    </group>
  );
}

export function FailureModesMovie() {
  const [fail, setFail] = useState<FailId>('rag');
  return (
    <Movie3D
      key={fail}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => FAILS[fail].title}
      controls={
        <div className="lsn-pills" role="group" aria-label="Failure mode">
          <button type="button" aria-pressed={fail === 'prompt'} onClick={() => setFail('prompt')}>Prompting fails</button>
          <button type="button" aria-pressed={fail === 'rag'} onClick={() => setFail('rag')}>RAG fails</button>
          <button type="button" aria-pressed={fail === 'ft'} onClick={() => setFail('ft')}>Fine-tuning fails</button>
        </div>
      }
    >
      <FailureModesScene fail={fail} />
    </Movie3D>
  );
}

/* ---------- 7. Combining RAG + Fine-tuning ---------- */
function HybridStackScene({ step }: { step: number }) {
  const id: ApproachId = step === 0 ? 'prompt' : step === 1 ? 'rag' : 'ragft';
  const c = costSummary(id, 10000);
  const l = latencySummary(id);
  const layers = [
    { name: '1. Structured system prompt', on: true, col: '#2563eb' },
    { name: '2. + Live RAG retriever (fresh 500 docs)', on: step >= 1, col: '#0d9488' },
    { name: '3. + LoRA 8B (schema + refusal + 8B cost)', on: step >= 2, col: '#7c3aed' },
  ];
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.18} color="#0f172a">
        Build the stack incrementally: each layer solves one distinct problem
      </Label>
      {layers.map((ly, i) => (
        <group key={ly.name} position={[-1.8, 1.0 - i * 0.88, 0]}>
          <RoundedBox args={[4.8, 0.66, 0.14]} radius={0.07}>
            <meshStandardMaterial color={ly.on ? '#f0fdf4' : '#f1f5f9'} />
          </RoundedBox>
          <Label position={[-2.2, 0, 0.1]} size={0.15} color={ly.on ? ly.col : '#94a3b8'} anchorX="left">{ly.name}</Label>
        </group>
      ))}
      <group position={[1.3, 0.9, 0]}>
        <Label position={[0, 0, 0]} size={0.16} color="#0f172a" anchorX="left">
          {`Monthly cost (10k/d): $${Math.round(c.totalMonth).toLocaleString()}`}
        </Label>
        <Label position={[0, -0.48, 0]} size={0.16} color="#0f172a" anchorX="left">
          {`Latency: ${(l.total / 1000).toFixed(2)} s`}
        </Label>
        <Label position={[0, -0.96, 0]} size={0.16} color={step >= 1 ? '#15803d' : '#b91c1c'} anchorX="left">
          {`Fresh policy acc (ill.): ${pct(TASK_ACCURACY.fresh.scores[id])}`}
        </Label>
        <Label position={[0, -1.44, 0]} size={0.16} color={step >= 2 ? '#15803d' : '#d97706'} anchorX="left">
          {`Schema acc (ill.): ${pct(TASK_ACCURACY.schema.scores[id])}`}
        </Label>
      </group>
    </group>
  );
}

export function HybridStackMovie() {
  const [step, setStep] = useState(2);
  return (
    <Movie3D
      key={step}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        step === 0
          ? 'Step 1 (Prompting alone): fast to launch, weak on private daily facts ($3,960/mo)'
          : step === 1
          ? 'Step 2 (+ RAG): fresh policy accuracy jumps to 91% and cost drops to $602/mo'
          : 'Step 3 (+ Fine-tuned 8B): locks strict JSON (95%), drops latency to 1.52s and cost to $317/mo'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Architecture stack">
          <button type="button" aria-pressed={step === 0} onClick={() => setStep(0)}>Prompt only</button>
          <button type="button" aria-pressed={step === 1} onClick={() => setStep(1)}>+ RAG</button>
          <button type="button" aria-pressed={step === 2} onClick={() => setStep(2)}>+ RAG + LoRA 8B</button>
        </div>
      }
    >
      <HybridStackScene step={step} />
    </Movie3D>
  );
}

/* ---------- 8. Interactive Decision Matrix ---------- */
function DecisionMatrixScene({ daily, strict, vol }: { daily: boolean; strict: boolean; vol: boolean }) {
  const rec = recommendApproach(daily, strict, vol);
  const winner = APPROACHES[rec.best];
  const dailyNum = vol ? 10000 : 200;
  const c = costSummary(rec.best, dailyNum);
  const l = latencySummary(rec.best);
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.18} color={winner.color}>
        {`Recommended: ${winner.name}`}
      </Label>
      {ORDER.map((id, i) => {
        const a = APPROACHES[id];
        const win = id === rec.best;
        const x = -3.3 + i * 2.2;
        return (
          <group key={id} position={[x, 0.75, 0]}>
            <RoundedBox args={[2.0, 1.35, 0.2]} radius={0.09}>
              <meshStandardMaterial color={win ? a.bg : '#f8fafc'} />
            </RoundedBox>
            <Label position={[0, 0.35, 0.14]} size={0.15} color={win ? a.color : '#64748b'}>{a.short}</Label>
            <Label position={[0, 0.0, 0.14]} size={0.14} color="#0f172a">
              {`$${Math.round(costSummary(id, dailyNum).totalMonth).toLocaleString()}/mo`}
            </Label>
            <Label position={[0, -0.32, 0.14]} size={0.14} color="#475569">
              {`${(latencySummary(id).total / 1000).toFixed(2)}s · ${a.freshMin === 0 ? 'static' : a.freshMin + 'm'}`}
            </Label>
          </group>
        );
      })}
      <Label position={[0, -0.55, 0]} size={0.16} color="#0f172a">{rec.reason}</Label>
      <Label position={[0, -1.1, 0]} size={0.15} color={winner.color}>
        {`Winner metrics (${dailyNum.toLocaleString()} req/d): $${Math.round(c.totalMonth).toLocaleString()}/mo · ${(l.total / 1000).toFixed(2)}s · fresh lag ${winner.freshMin} min`}
      </Label>
      <Label position={[0, -1.7, 0]} size={0.14} color="#475569">
        {`Flags -> fresh facts: ${daily ? 'Yes' : 'No'} | strict style/schema: ${strict ? 'Yes' : 'No'} | high traffic: ${vol ? '10k/d' : '200/d'}`}
      </Label>
    </group>
  );
}

export function DecisionMatrixMovie() {
  const [daily, setDaily] = useState(true);
  const [strict, setStrict] = useState(true);
  const [vol, setVol] = useState(true);
  return (
    <Movie3D
      key={`${daily}-${strict}-${vol}`}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => `Best fit: ${APPROACHES[recommendApproach(daily, strict, vol).best].name} — ${recommendApproach(daily, strict, vol).reason}`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Task constraints">
          <button type="button" aria-pressed={daily} onClick={() => setDaily((x) => !x)}>
            {`Daily changing docs: ${daily ? 'YES' : 'NO'}`}
          </button>
          <button type="button" aria-pressed={strict} onClick={() => setStrict((x) => !x)}>
            {`Strict JSON / tone: ${strict ? 'YES' : 'NO'}`}
          </button>
          <button type="button" aria-pressed={vol} onClick={() => setVol((x) => !x)}>
            {`Volume: ${vol ? '10k/day (high)' : '200/day (low)'}`}
          </button>
        </div>
      }
    >
      <DecisionMatrixScene daily={daily} strict={strict} vol={vol} />
    </Movie3D>
  );
}

/* ---------- 9. Interview check ---------- */
const DEC_VIEWS = [
  { id: 'rule', label: 'Knowledge vs Form' },
  { id: 'long', label: '100k Context vs RAG' },
  { id: 'stale', label: 'Stale FT Risk' },
  { id: 'combo', label: 'RAG + FT' },
] as const;

function DecisionInterviewScene({ focus }: { focus: (typeof DEC_VIEWS)[number]['id'] }) {
  const lines: [string, string][] =
    focus === 'rule'
      ? [
          ['Rule of thumb: RAG for knowledge, FT for behavior', '#0d9488'],
          ['RAG injects external private/fresh facts at query time', '#0f172a'],
          ['Fine-tuning teaches format, tone, tool calls & routing', '#0f172a'],
          ['Prompting tests the task first in hours for $0 upfront', '#475569'],
        ]
      : focus === 'long'
      ? [
          ['Why not stuff 100k tokens instead of RAG?', '#2563eb'],
          [`Prefill cost & TTFT scale with input: 32k prompt = ${(latencySummary('prompt', 32000).total / 1000).toFixed(2)}s`, '#b91c1c'],
          ['Attention degrades on buried facts (lost in the middle)', '#0f172a'],
          ['RAG picks top chunks + returns exact source citations', '#15803d'],
        ]
      : focus === 'stale'
      ? [
          ['Why fine-tuning struggles on volatile facts:', '#d97706'],
          ['Retrain + eval + deploy lag here = 8 hours (480 min)', '#b91c1c'],
          ['Old weights keep conflicting with new facts', '#0f172a'],
          ['No source attribution -> silent hallucination risk', '#475569'],
        ]
      : [
          ['When to combine RAG + Fine-tuning:', '#7c3aed'],
          [`Cost at 10k/d: $${Math.round(costSummary('ragft', 10000).totalMonth)}/mo vs $${Math.round(costSummary('prompt', 10000).totalMonth)}/mo`, '#15803d'],
          ['RAG keeps policy docs live (5 min index updates)', '#0f172a'],
          ['LoRA 8B teaches strict JSON, citation & refusal style', '#0f172a'],
        ];
  return (
    <group>
      <group position={[-4.2, 1.4, 0]}>
        {lines.map(([txt, col], i) => (
          <Label key={txt} position={[0, -i * 0.65, 0]} size={i === 0 ? 0.19 : 0.16} color={col} anchorX="left">
            {txt}
          </Label>
        ))}
      </group>
    </group>
  );
}

export function DecisionInterviewMovie() {
  const [focus, setFocus] = useState<(typeof DEC_VIEWS)[number]['id']>('rule');
  return (
    <Movie3D
      key={focus}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => 'Interview check: pick an engineering trade-off to inspect its quantitative argument'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Interview topic">
          {DEC_VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={focus === v.id} onClick={() => setFocus(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      }
    >
      <DecisionInterviewScene focus={focus} />
    </Movie3D>
  );
}

/* ---------- 10. Recap: the adaptation ladder ---------- */
const STEPS_RECAP = [
  { name: '1. Start with Prompting', sub: '$0 upfront, build eval set & baseline' },
  { name: '2. Add RAG for Knowledge', sub: 'Fresh private docs, 5m updates, citations' },
  { name: '3. Fine-Tune for Behavior & Cost', sub: 'Strict schema, 8B speed (1.40s, $0.14/1k)' },
  { name: '4. Combine RAG + LoRA', sub: 'Fresh facts + tuned habits in production' },
];

function DecisionRecapScene() {
  const t = useSceneTime();
  const active = Math.min(3, Math.floor(seg(t, 0.1, 7.2) * 4));
  const ids: ApproachId[] = ['prompt', 'rag', 'ft', 'ragft'];
  const curId = ids[active];
  const c = costSummary(curId, 10000);
  const l = latencySummary(curId);
  return (
    <group>
      {STEPS_RECAP.map((s, i) => {
        const y = 1.35 - i * 0.9;
        const on = i === active;
        const a = APPROACHES[ids[i]];
        return (
          <group key={s.name} position={[-1.9, y, 0]}>
            <RoundedBox args={[4.9, 0.72, 0.14]} radius={0.07}>
              <meshStandardMaterial color={on ? a.bg : '#f8fafc'} />
            </RoundedBox>
            <Label position={[-2.25, 0.14, 0.1]} size={0.15} color={on ? a.color : '#334155'} anchorX="left">{s.name}</Label>
            <Label position={[-2.25, -0.14, 0.1]} size={0.14} color="#475569" anchorX="left">{s.sub}</Label>
          </group>
        );
      })}
      <group position={[1.1, 0.35, 0]}>
        <Label position={[0, 0.6, 0]} size={0.17} color={APPROACHES[curId].color} anchorX="left">
          {APPROACHES[curId].short}
        </Label>
        <Label position={[0, 0.15, 0]} size={0.15} color="#0f172a" anchorX="left">
          {`Cost: $${f2(c.per1k)} / 1k queries`}
        </Label>
        <Label position={[0, -0.3, 0]} size={0.15} color="#0f172a" anchorX="left">
          {`Latency: ${(l.total / 1000).toFixed(2)} s`}
        </Label>
        <Label position={[0, -0.75, 0]} size={0.15} color="#475569" anchorX="left">
          {`Freshness: ${APPROACHES[curId].freshMin === 0 ? 'prompt-only' : APPROACHES[curId].freshMin + ' min'}`}
        </Label>
      </group>
    </group>
  );
}

export function DecisionRecapMovie() {
  return (
    <Movie3D
      duration={8}
      camera={[0, 0.2, 9.8]}
      caption={(t) => {
        const i = Math.min(3, Math.floor(seg(t, 0.1, 7.2) * 4));
        return `Recap (${STEPS_RECAP[i].name}): escalate from prompting -> RAG -> fine-tuning only for what fails`;
      }}
    >
      <DecisionRecapScene />
    </Movie3D>
  );
}
