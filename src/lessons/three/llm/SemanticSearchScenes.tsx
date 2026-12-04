import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Label, type Vec3 } from '../mech';

type Faq = { id: string; title: string; text: string; vector: [number, number, number] };
type Query = { text: string; vector: [number, number, number]; answer: string; exact?: string };

const FAQS: Faq[] = [
  { id: 'A', title: 'Refund timing', text: 'Cancel your plan to receive a refund for the unused billing period.', vector: [0.98, 0.12, 0.08] },
  { id: 'B', title: 'Change card', text: 'Update the payment card from billing settings.', vector: [0.86, 0.28, 0.05] },
  { id: 'C', title: 'Download receipt', text: 'Open billing history to download a payment receipt.', vector: [0.78, 0.39, 0.02] },
  { id: 'D', title: 'Sign in again', text: 'Reset your password and sign in with the new credentials.', vector: [0.08, 0.98, 0.04] },
  { id: 'E', title: 'Locked account', text: 'Wait ten minutes after too many failed sign-in attempts.', vector: [0.18, 0.91, 0.12] },
  { id: 'F', title: 'Invite teammate', text: 'Invite a teammate from the workspace members page.', vector: [0.35, 0.76, 0.18] },
  { id: 'G', title: 'Restore backup', text: 'Choose a saved snapshot to restore deleted workspace data.', vector: [0.08, 0.12, 0.98] },
  { id: 'H', title: 'Export records', text: 'Export workspace records as a CSV file.', vector: [0.24, 0.28, 0.88] },
  { id: 'I', title: 'Remove workspace', text: 'Delete a workspace from its danger-zone settings.', vector: [0.29, 0.42, 0.72] },
  { id: 'J', title: 'PX-417 error', text: 'Error PX-417 means the API key has expired; create a new key.', vector: [0.06, 0.68, 0.21] },
  { id: 'K', title: 'API key setup', text: 'Create an API key in developer settings and store it securely.', vector: [0.11, 0.72, 0.28] },
  { id: 'L', title: 'Cancel renewal', text: 'Turn off automatic renewal in subscription settings.', vector: [0.91, 0.22, 0.06] },
];
export const FAQ_COUNT = FAQS.length;

const QUERIES: Query[] = [
  { text: 'I paid but want my money returned', vector: [1, 0.1, 0.04], answer: 'A' },
  { text: 'PX-417', vector: [0, 0, 0], answer: 'J', exact: 'PX-417' },
  { text: 'I cannot get into my account', vector: [0.08, 1, 0.04], answer: 'D' },
];

const tokenize = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const norm = (a: number[]) => Math.sqrt(dot(a, a));
const cosine = (a: number[], b: number[]) => norm(a) === 0 || norm(b) === 0 ? 0 : dot(a, b) / (norm(a) * norm(b));
const f2 = (x: number) => x.toFixed(2);
const TERMS: string[][] = FAQS.map((d) => tokenize(d.text));
const AVGDL = TERMS.reduce((sum, t) => sum + t.length, 0) / FAQS.length;

function bm25(query: Query) {
  const q = [...new Set(tokenize(query.text))];
  const k1 = 1.2, b = 0.75;
  return FAQS.map((faq, i) => {
    const words = TERMS[i];
    const score = q.reduce((total, term) => {
      const df = TERMS.filter((doc) => doc.includes(term)).length;
      if (!df) return total;
      const tf = words.filter((word) => word === term).length;
      const idf = Math.log(1 + (FAQS.length - df + 0.5) / (df + 0.5));
      const lengthNorm = 1 - b + b * words.length / AVGDL;
      return total + idf * (tf * (k1 + 1)) / (tf + k1 * lengthNorm);
    }, 0);
    return { faq, score };
  }).sort((a, b2) => b2.score - a.score || a.faq.id.localeCompare(b2.faq.id));
}
function dense(query: Query) {
  return FAQS.map((faq) => ({ faq, score: cosine(query.vector, faq.vector) }))
    .sort((a, b) => b.score - a.score || a.faq.id.localeCompare(b.faq.id));
}

function softmax(scores: number[], temperature: number) {
  const exps = scores.map((s) => Math.exp(s / temperature));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((x) => x / sum);
}

function rrf(query: Query) {
  const lexical = bm25(query), semantic = dense(query);
  const lexicalHasSignal = lexical.some((x) => x.score > 0);
  const denseHasSignal = semantic.some((x) => x.score > 0);
  return FAQS.map((faq) => {
    const lr = lexical.findIndex((x) => x.faq.id === faq.id) + 1;
    const dr = semantic.findIndex((x) => x.faq.id === faq.id) + 1;
    const lexicalVote = lexicalHasSignal ? 1 / (60 + lr) : 0;
    const denseVote = denseHasSignal ? 1 / (60 + dr) : 0;
    return { faq, score: lexicalVote + denseVote };
  }).sort((a, b) => b.score - a.score || a.faq.id.localeCompare(b.faq.id));
}

export type SearchMode = 'world' | 'keyword-miss' | 'matrix' | 'cosine' | 'ranking' | 'softmax' | 'code-failure' | 'hybrid' | 'limits' | 'interview' | 'recap';

function point(faq: Faq): Vec3 {
  const index = FAQS.indexOf(faq);
  const spread = (index % 4 - 1.5) * 0.16;
  return [-2.55 + faq.vector[0] * 1.7 + spread, -0.5 + faq.vector[1] * 1.35 + ((index % 3) - 1) * 0.11, (faq.vector[2] - 0.4) * 1.55];
}

function World({ mode, queryIndex, topK, temperature }: { mode: SearchMode; queryIndex: number; topK: number; temperature: number }) {
  const time = useSceneTime();
  const replayStep = Math.floor(time / 3) % 4;
  const replayMode: SearchMode = mode === 'recap' ? (['keyword-miss', 'cosine', 'code-failure', 'hybrid'][replayStep] as SearchMode) : mode;
  const activeQueryIndex = mode === 'recap' && replayStep >= 2 ? 1 : queryIndex;
  const query = QUERIES[activeQueryIndex];
  const denseScores = dense(query);
  const lexicalScores = bm25(query);
  const fused = rrf(query);
  const probabilities = softmax(denseScores.map((x) => x.score), temperature);
  const probs = new Map(denseScores.map((x, i) => [x.faq.id, probabilities[i]]));
  const result = replayMode === 'hybrid' ? fused : replayMode === 'keyword-miss' || replayMode === 'code-failure' ? lexicalScores : denseScores;
  const visible = result.slice(0, replayMode === 'limits' || replayMode === 'ranking' ? topK : 5);
  const best = visible[0]?.faq;
  const target = FAQS.find((x) => x.id === query.answer)!;
  const hit = visible.some((x) => x.faq.id === target.id);
  const matrix = replayMode === 'matrix';
  const showScores = replayMode !== 'world';
  const queryPos: Vec3 = query.vector.every((x) => x === 0) ? [-4.2, 1.65, 0] : [-2.55 + query.vector[0] * 1.7, -0.5 + query.vector[1] * 1.35, (query.vector[2] - 0.4) * 1.55];
  return (
    <group>
      <Line points={[[-4.6, -1.85, 0], [-0.4, -1.85, 0]]} color="#94a3b8" lineWidth={1.4} />
      <Line points={[[-4.6, -1.85, 0], [-4.6, 1.65, 0]]} color="#94a3b8" lineWidth={1.4} />
      <Label position={[-2.65, -2.12, 0]} size={0.15} color="#475569">billing meaning →</Label>
      <Label position={[-4.42, 1.9, 0]} size={0.15} color="#475569">account</Label>
      <Label position={[-4.42, 1.68, 0]} size={0.15} color="#475569">access ↑</Label>
      <Label position={[-2.35, -1.55, 1.45]} size={0.15} color="#475569">backup depth</Label>
      <Label position={[-2.65, 2.27, 0]} size={0.19} color="#334155">{`${FAQ_COUNT} FAQ answers in a 3D view of their vectors`}</Label>
      {FAQS.map((faq) => {
        const p = point(faq);
        const isHit = visible.some((r) => r.faq.id === faq.id);
        const color = faq.id === target.id && (replayMode === 'code-failure' || replayMode === 'hybrid') ? '#16a34a' : isHit ? '#f59e0b' : '#64748b';
        return <group key={faq.id}>
          <Ball position={p} color={color} r={isHit ? 0.105 : 0.075} glow={isHit ? 0.4 : 0} />
          <Label position={[p[0], p[1] + 0.19, p[2]]} size={0.15} color="#334155">{faq.id}</Label>
        </group>;
      })}
      <Ball position={queryPos} color="#dc2626" r={0.14} glow={0.7} />
      <Label position={[queryPos[0], queryPos[1] + 0.24, queryPos[2]]} size={0.16} color="#b91c1c">query q</Label>
      {best && replayMode !== 'world' && replayMode !== 'matrix' && <Line points={[queryPos, point(best)]} color={hit ? '#16a34a' : '#dc2626'} lineWidth={2.5} dashed />}
      <Label position={[2.62, 2.18, 0]} anchorX="left" maxWidth={2.25} size={0.17} color="#334155">{matrix ? 'Document matrix D (one row per answer)' : replayMode === 'keyword-miss' ? 'BM25 score • higher ranks first' : replayMode === 'hybrid' ? 'RRF score • rank fusion' : replayMode === 'softmax' ? `softmax • temperature ${f2(temperature)}` : replayMode === 'code-failure' ? 'Dense cosine / BM25 exact match' : 'Ranked answers • live computed scores'}</Label>
      {matrix ? <>
        {FAQS.map((faq, i) => <Label key={faq.id} position={[2.62, 1.86 - i * 0.32, 0]} anchorX="left" size={0.145} color="#334155">{`${faq.id}  [${f2(faq.vector[0])}, ${f2(faq.vector[1])}, ${f2(faq.vector[2])}]`}</Label>)}
        <Label position={[2.62, -2.06, 0]} anchorX="left" size={0.17} color="#b91c1c">{`Query q = [${query.vector.map(f2).join(', ')}]`}</Label>
      </> : visible.slice(0, 7).map((item, i) => {
        const y = 1.78 - i * 0.4;
        const rawDense = denseScores.find((x) => x.faq.id === item.faq.id)!.score;
        const rawLex = lexicalScores.find((x) => x.faq.id === item.faq.id)!.score;
        const score = replayMode === 'softmax' ? probs.get(item.faq.id)! : item.score;
        const label = replayMode === 'code-failure' ? `cos ${f2(rawDense)}  BM25 ${f2(rawLex)}` : `${f2(score)}  ${item.faq.title}`;
        const bar = replayMode === 'hybrid'
          ? Math.max(0.03, score / (result[0]?.score || 1) * 1.1)
          : replayMode === 'softmax'
            ? score * 1.1
            : Math.max(0.03, Math.min(1.1, score * 1.15));
        return <group key={item.faq.id}>
          <Line points={[[2.62, y - 0.12, 0], [2.62 + bar, y - 0.12, 0]]} color={i === 0 ? '#f59e0b' : '#60a5fa'} lineWidth={4} />
          <Label position={[2.62, y + 0.08, 0]} anchorX="left" maxWidth={2.25} size={0.155} color={i === 0 ? '#b45309' : '#334155'}>{`${i + 1}. ${item.faq.id}  ${label}`}</Label>
        </group>;
      })}
      {showScores && replayMode === 'code-failure' && <Label position={[2.62, -1.5, 0]} anchorX="left" size={0.18} color="#15803d">{`Exact target ${target.id}: ${hit ? 'retrieved' : 'outside top-k'}`}</Label>}
      {replayMode === 'limits' && <Label position={[2.62, -1.5, 0]} anchorX="left" size={0.18} color={hit ? '#15803d' : '#b91c1c'}>{`Recall@${topK} = ${hit ? '1' : '0'} on this labelled query`}</Label>}
      {replayMode === 'world' && <Label position={[2.62, 1.75, 0]} anchorX="left" maxWidth={4.1} size={0.18} color="#475569">{`Question: ${query.text}`}</Label>}
      {mode === 'recap' && <Label position={[2.62, -1.55, 0]} anchorX="left" maxWidth={2.25} size={0.17} color="#475569">{`Replay: ${replayStep === 0 ? 'lexical miss' : replayStep === 1 ? 'semantic hit' : replayStep === 2 ? 'exact-code miss' : 'hybrid recovery'}`}</Label>}
    </group>
  );
}

export function SearchWorldMovie({ mode }: { mode: SearchMode }) {
  const defaultQuery = mode === 'code-failure' ? 1 : mode === 'limits' ? 2 : 0;
  const [queryIndex, setQueryIndex] = useState(defaultQuery);
  const [topK, setTopK] = useState(3);
  const [temperature, setTemperature] = useState(0.25);
  const controls = <div className="lsn-calc">
    {(mode === 'keyword-miss' || mode === 'cosine' || mode === 'ranking' || mode === 'softmax' || mode === 'code-failure' || mode === 'hybrid' || mode === 'limits') && <label className="m3d-range">Question
      <select value={queryIndex} onChange={(e) => setQueryIndex(Number(e.target.value))}>
        {QUERIES.map((q, i) => <option key={q.text} value={i}>{q.text}</option>)}
      </select>
    </label>}
    {(mode === 'ranking' || mode === 'limits') && <label className="m3d-range">top-k <b>{topK}</b><input type="range" min={1} max={6} step={1} value={topK} onChange={(e) => setTopK(Number(e.target.value))} /></label>}
    {mode === 'softmax' && <label className="m3d-range">temperature <b>{temperature.toFixed(2)}</b><input type="range" min={0.08} max={1} step={0.02} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} /></label>}
    <p className="m3d-controls__note">Computed over the same FAQ corpus; the controls update the query, ranking or score distribution live.</p>
  </div>;
  return <Movie3D duration={mode === 'recap' ? 12 : 5} loop={mode === 'recap'} camera={[0, 2.2, 13]} caption={() => 'Move the question through the same answer cloud; nearest directions and ranked answers update from the scene data.'} controls={controls}>
    <World mode={mode} queryIndex={queryIndex} topK={topK} temperature={temperature} />
  </Movie3D>;
}
