/**
 * The RAG pipeline end to end on the leave policy: ingest → chunk (one sentence each) → embed (toy 8-concept vectors)
 * → store → retrieve top-2 by cosine → assemble the prompt → grounded answer with citations.
 * The "generator" is extractive (it quotes the best retrieved chunk), to show exactly what a grounded model can and
 * cannot know; a real LLM would phrase it, but it is limited to the same context.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { AXES, cosine, embed, f2, QUESTIONS, rank, SECTIONS, SENTS } from './ChunkingScenes';

export const TOPK = 2;
export const SYSTEM = 'Answer only from the context and cite chunk ids. If it is not there, say so.';
/** pipeline questions: two that work, one that fails because the wrong chunk wins retrieval */
export const PQ = [QUESTIONS[0], QUESTIONS[2], QUESTIONS[1]];
export function runRag(qi: number) {
  const Q = PQ[qi];
  const qv = embed(Q.q);
  const s = SENTS.map((x) => cosine(qv, embed(x.t)));
  const top = rank(s).slice(0, TOPK);
  const context = top.map((i) => `[${SENTS[i].id}] ${SENTS[i].t}`);
  const prompt = [`System: ${SYSTEM}`, 'Context:', ...context, `Question: ${Q.q}`];
  const promptWords = prompt.join(' ').split(/\s+/).length;
  const best = top[0];
  const answer = `${SENTS[best].t} [${SENTS[best].id}]`;
  return { Q, qv, s, top, prompt, promptWords, answer, correct: top[0] === Q.gold, goldRank: rank(s).indexOf(Q.gold) + 1 };
}

const STAGES = ['ingest', 'chunk', 'embed', 'store', 'retrieve', 'augment', 'generate'];
const STAGE_COL = ['#dbeafe', '#fef3c7', '#ede9fe', '#e0f2fe', '#fce7f3', '#dcfce7', '#ffedd5'];
function StageStrip({ t, t0 = 0.2, dt = 0.45 }: { t: number; t0?: number; dt?: number }) {
  const cur = Math.min(STAGES.length - 1, Math.floor(Math.max(0, t - t0) / dt));
  return (
    <group position={[0, 1.95, 0]}>
      {STAGES.map((s, i) => (
        <group key={s} position={[-3.9 + i * 1.3, 0, 0]}>
          <RoundedBox args={[1.15, 0.42, 0.08]} radius={0.06}><meshStandardMaterial color={i <= cur ? STAGE_COL[i] : '#f1f5f9'} /></RoundedBox>
          {i === cur && <Line points={[[-0.575, -0.21, 0.05], [0.575, -0.21, 0.05], [0.575, 0.21, 0.05], [-0.575, 0.21, 0.05], [-0.575, -0.21, 0.05]]} color="#334155" lineWidth={2} />}
          <Label position={[0, 0, 0.06]} size={0.13} color={i <= cur ? '#0f172a' : '#94a3b8'}>{`${i + 1}. ${s}`}</Label>
          {i < STAGES.length - 1 && <Label position={[0.65, 0, 0.06]} size={0.12} color="#94a3b8">›</Label>}
        </group>
      ))}
    </group>
  );
}

/* ---------- 1. pipeline ---------- */
function PipeScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const r = runRag(qi);
  const showQ = seg(t, 1.1, 1.6), showR = seg(t, 1.9, 2.6);
  return (
    <group>
      <StageStrip t={t} />
      <Label position={[0, 1.45, 0]} size={0.14} color="#b91c1c">{`question: "${r.Q.q}"`}</Label>
      {/* query embedding bars */}
      <group position={[-3.0, -0.2, 0]}>
        <Label position={[0, 1.15, 0]} size={0.13} color="#6d28d9">query embedding (8 concept axes)</Label>
        {AXES.map((a, i) => {
          const v = r.qv[i] * showQ;
          return (
            <group key={a} position={[0, 0.8 - i * 0.3, 0]}>
              <Label position={[-0.3, 0, 0]} size={0.11} color="#475569" anchorX="right">{a}</Label>
              <mesh position={[-0.2 + Math.max(0.005, v * 1.6) / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, v * 1.6), 0.16, 0.05]} /><meshStandardMaterial color="#c4b5fd" /></mesh>
              {v > 0.01 && <Label position={[-0.1 + v * 1.6, 0, 0.04]} size={0.11} color="#6d28d9" anchorX="left">{f2(r.qv[i])}</Label>}
            </group>
          );
        })}
      </group>
      {/* store: all 10 chunks with cosine */}
      <group position={[2.05, 0.8, 0]}>
        <Label position={[0, 0.3, 0]} size={0.13} color="#334155">{`vector store: 10 chunks, cosine to the query, top ${TOPK} retrieved`}</Label>
        {SENTS.map((x, i) => {
          const hit = r.top.includes(i) && showR > 0.99;
          return (
            <group key={x.id} position={[0, -i * 0.3, 0]}>
              <RoundedBox args={[4.9, 0.26, 0.05]} radius={0.03}><meshStandardMaterial color={hit ? '#fce7f3' : SECTIONS[x.si].fill} /></RoundedBox>
              {hit && <Line points={[[-2.45, -0.13, 0.03], [2.45, -0.13, 0.03], [2.45, 0.13, 0.03], [-2.45, 0.13, 0.03], [-2.45, -0.13, 0.03]]} color="#be185d" lineWidth={2} />}
              <Label position={[-2.4, 0, 0.04]} size={0.11} color="#0f172a" anchorX="left">{`${x.id} ${x.t.length > 44 ? `${x.t.slice(0, 42)}…` : x.t}`}</Label>
              {showR > 0 && <Label position={[2.4, 0, 0.04]} size={0.11} color="#be185d" anchorX="right">{f2(r.s[i] * showR)}</Label>}
            </group>
          );
        })}
      </group>
    </group>
  );
}
const PILLS = (qi: number, set: (v: number) => void) => <div className="lsn-pills" role="group" aria-label="Question">{PQ.map((q, i) => <button key={q.q} type="button" aria-pressed={qi === i} onClick={() => set(i)}>{q.q}</button>)}</div>;
export function PipelineMovie() {
  const [qi, setQi] = useState(0);
  return (
    <Movie3D key={qi} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => 'Offline: ingest, chunk, embed, store. Online: embed the question and retrieve'} controls={PILLS(qi, setQi)}>
      <PipeScene qi={qi} />
    </Movie3D>
  );
}

/* ---------- 2. augment + generate ---------- */
function PromptScene({ qi }: { qi: number }) {
  const t = useSceneTime();
  const r = runRag(qi);
  return (
    <group>
      <StageStrip t={t + 2.2} />
      <group position={[0, 1.2, 0]}>
        <RoundedBox args={[8.8, 2.05, 0.06]} position={[0, -0.85, -0.05]} radius={0.06}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
        <Label position={[-4.25, 0.0, 0]} size={0.13} color="#334155" anchorX="left">{`assembled prompt (${r.promptWords} words)`}</Label>
        {r.prompt.map((line, i) => (
          <group key={i} scale={[1, Math.max(0.001, seg(t, 0.2 + i * 0.2, 0.4 + i * 0.2)), 1]}>
            <Label position={[-4.2, -0.35 - i * 0.3, 0]} size={0.12} color={line.startsWith('[') ? '#be185d' : line.startsWith('Question') ? '#b91c1c' : '#475569'} anchorX="left">{line}</Label>
          </group>
        ))}
      </group>
      {t > 1.7 && <group position={[0, -1.35, 0]}>
        <Label position={[0, 0.2, 0]} size={0.14} color="#334155">grounded answer (quotes the top chunk, cites it)</Label>
        <Label position={[0, -0.15, 0]} size={0.14} color={r.correct ? '#15803d' : '#b91c1c'} maxWidth={8.6}>{r.answer}</Label>
        <Label position={[0, -0.6, 0]} size={0.13} color={r.correct ? '#15803d' : '#b91c1c'} maxWidth={8.6}>{r.correct ? `correct: the gold chunk ${SENTS[r.Q.gold].id} was retrieved first` : `wrong: the answer is in ${SENTS[r.Q.gold].id} ("${SENTS[r.Q.gold].t}"), which ranked ${r.goldRank} and never reached the prompt`}</Label>
      </group>}
    </group>
  );
}
export function PromptMovie() {
  const [qi, setQi] = useState(0);
  return (
    <Movie3D key={qi} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => (qi === 2 ? 'Wrong chunk in, wrong answer out, with a confident citation' : 'Retrieved chunks are pasted into the prompt with ids the model can cite')} controls={PILLS(qi, setQi)}>
      <PromptScene qi={qi} />
    </Movie3D>
  );
}
