/**
 * The RAG pipeline as one animated 3D scene, using the module's running example:
 * the leave policy splits into its 4 chunks, each chunk becomes a point in a 3D "meaning space", the question
 * becomes a point too, its nearest chunks light up, fly into the prompt, and the LLM produces the cited answer.
 * Positions come from the real toy embeddings (8 named axes projected to 3), scores are real cosines.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { Halo, PulseRing, FlowArrow } from '../fx';
import { cosine, embed } from './ChunkingScenes';
import { holdsAnswer, QUESTION, recursiveSplit, SECTIONS_MD } from '../../rag/ragWorld';

const COLORS = ['#0072b2', '#d55e00', '#009e73', '#cc79a7'];
const CHUNKS = recursiveSplit(200, 20);
const sectionOf = (start: number) => SECTIONS_MD.find((s) => start >= s.start - 20 && start < s.end)?.heading ?? SECTIONS_MD[0].heading;
const VECS = CHUNKS.map((c) => embed(c.text));
const QV = embed(QUESTION);
const SCORES = VECS.map((v) => cosine(QV, v));
const ORDER = [...SCORES.keys()].sort((a, b) => SCORES[b] - SCORES[a]);
const K = 2;
const TOP = ORDER.slice(0, K);

/* 8 named axes → 3D: x = approval + timing, y = request, z = leave/amount vs carryover. Space centred at SPACE. */
const SPACE: Vec3 = [0.3, -0.1, 0];
const proj = (v: number[]): Vec3 => [SPACE[0] + ((v[2] + v[3]) - 0.6) * 1.6, SPACE[1] + (v[1] - 0.3) * 2.2, SPACE[2] + ((v[0] + v[6]) - v[4]) * 1.0];
const PTS = VECS.map(proj);
const QP = proj(QV);

/* timeline (seconds) */
export const T = { load: [0, 1.6], chunk: [1.6, 3.6], embed: [3.6, 6.4], query: [6.4, 8.4], search: [8.4, 11], prompt: [11, 13.4], answer: [13.4, 16] } as const;
export const DURATION = 16.5;
const DOC: Vec3 = [-4.3, 0.2, 0];
const cardHome = (i: number): Vec3 => [-2.55, 1.35 - i * 0.92, 0];
const PROMPT: Vec3 = [3.1, 0.35, 0];
const LLM: Vec3 = [4.35, -1.55, 0];
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function Doc() {
  const t = useSceneTime();
  const show = ease(seg(t, 0, 0.8));
  const fade = 1 - seg(t, T.chunk[0], T.chunk[0] + 1.2) * 0.65;
  return (
    <group position={DOC} scale={show}>
      <RoundedBox args={[1.5, 2.2, 0.06]} radius={0.06}><meshStandardMaterial color="#ffffff" transparent opacity={fade} /></RoundedBox>
      {COLORS.map((c, i) => <mesh key={i} position={[0, 0.72 - i * 0.48, 0.04]}><boxGeometry args={[1.18, 0.34, 0.01]} /><meshStandardMaterial color={c} transparent opacity={0.28 * fade} /></mesh>)}
      <Label position={[0, 1.38, 0]} size={0.17} color="#1f2937">Leave Policy.md</Label>
    </group>
  );
}

function ChunkCard({ i }: { i: number }) {
  const t = useSceneTime();
  const u = ease(seg(t, T.chunk[0] + i * 0.25, T.chunk[0] + 0.9 + i * 0.25));
  const from: Vec3 = [DOC[0], DOC[1] + 0.72 - i * 0.48, 0.05];
  const isTop = TOP.includes(i);
  const fly = isTop ? ease(seg(t, T.prompt[0] + TOP.indexOf(i) * 0.35, T.prompt[0] + 1.2 + TOP.indexOf(i) * 0.35)) : 0;
  const slot: Vec3 = [PROMPT[0], PROMPT[1] + 0.05 - TOP.indexOf(i) * 0.62, 0.12];
  const pos = mix(mix(from, cardHome(i), u), slot, fly);
  const dim = t > T.search[0] + 1.6 && !isTop ? 0.35 : 1;
  if (u <= 0) return null;
  return (
    <group position={pos} scale={lerp(0.6, 1, u) * (1 - fly * 0.18)}>
      <RoundedBox args={[1.5, 0.72, 0.08]} radius={0.06}><meshStandardMaterial color={COLORS[i]} transparent opacity={0.22 * dim + 0.08} /></RoundedBox>
      <mesh position={[-0.72, 0, 0.05]}><boxGeometry args={[0.06, 0.66, 0.02]} /><meshStandardMaterial color={COLORS[i]} transparent opacity={dim} /></mesh>
      <Label position={[0, 0.13, 0.08]} size={0.15} color="#111827">{`chunk ${i + 1}`}</Label>
      <Label position={[0, -0.13, 0.08]} size={0.12} color="#374151">{sectionOf(CHUNKS[i].start)}</Label>
    </group>
  );
}

function Space() {
  const t = useSceneTime();
  const show = ease(seg(t, T.embed[0], T.embed[0] + 0.8));
  const S = 1.45;
  const c = SPACE;
  const corners: Vec3[] = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => [c[0] + x * S, c[1] + y * S, c[2] + z * S * 0.7]);
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  if (show <= 0) return null;
  return (
    <group>
      {edges.map(([a, b], k) => <Line key={k} points={[corners[a], corners[b]]} color="#94a3b8" lineWidth={1} transparent opacity={0.55 * show} />)}
      <Label position={[c[0], c[1] + S + 0.32, 0]} size={0.16} color="#475569">vector index (meaning space)</Label>
    </group>
  );
}

function ChunkPoint({ i }: { i: number }) {
  const t = useSceneTime();
  const u = ease(seg(t, T.embed[0] + 0.6 + i * 0.4, T.embed[0] + 1.6 + i * 0.4));
  if (u <= 0) return null;
  const pos = mix([cardHome(i)[0] + 0.75, cardHome(i)[1], 0], PTS[i], u);
  const lit = TOP.includes(i) ? seg(t, T.search[0] + 1.2, T.search[0] + 2) : 0;
  const dim = t > T.search[0] + 1.6 && !TOP.includes(i) ? 0.35 : 1;
  return (
    <group position={pos}>
      <mesh><sphereGeometry args={[0.13 + lit * 0.05, 24, 24]} /><meshStandardMaterial color={COLORS[i]} transparent opacity={dim} emissive={COLORS[i]} emissiveIntensity={lit * 0.6} /></mesh>
      {lit > 0 && <Halo position={[0, 0, -0.05]} size={0.9} color={COLORS[i]} strength={lit} />}
      {u >= 1 && <Label position={[0, 0.3, 0]} size={0.12} color={COLORS[i]}>{`${i + 1}`}</Label>}
    </group>
  );
}

function Query() {
  const t = useSceneTime();
  const appear = ease(seg(t, T.query[0], T.query[0] + 0.6));
  const fly = ease(seg(t, T.query[0] + 0.8, T.query[1]));
  if (appear <= 0) return null;
  const start: Vec3 = [-0.4, 2.35, 0];
  const pos = mix(start, QP, fly);
  return (
    <group>
      <group position={[-0.4, 2.35, 0]} scale={appear * (1 - fly * 0.0)}>
        <RoundedBox args={[3.9, 0.5, 0.06]} radius={0.12}><meshStandardMaterial color="#fff7ed" transparent opacity={0.95 - fly * 0.4} /></RoundedBox>
        <Label position={[0, 0, 0.06]} size={0.14} color="#9a3412">{`Q: ${QUESTION}`}</Label>
      </group>
      <group position={pos}>
        <mesh><octahedronGeometry args={[0.17, 0]} /><meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={0.4} /></mesh>
        <PulseRing position={[0, 0, 0]} color="#dc2626" radius={0.32} active={t > T.query[1] - 0.2 && t < T.search[1]} />
        {fly >= 1 && <Label position={[0.1, 0.34, 0]} size={0.12} color="#b91c1c">question</Label>}
      </group>
    </group>
  );
}

function SearchLines() {
  const t = useSceneTime();
  const u = seg(t, T.search[0], T.search[0] + 1.2);
  if (u <= 0) return null;
  return (
    <group>
      {PTS.map((p, i) => {
        const top = TOP.includes(i);
        const end = mix(QP, p, ease(u));
        const fadeOthers = t > T.search[0] + 1.6 && !top ? 0.15 : 1;
        const tag: Vec3 = [p[0] + 0.34, p[1] - 0.24, p[2]];
        return (
          <group key={i}>
            <Line points={[QP, end]} color={top ? '#16a34a' : '#94a3b8'} lineWidth={top ? 3 : 1.5} dashed={!top} dashSize={0.08} gapSize={0.06} transparent opacity={fadeOthers} />
            {u >= 1 && <Label position={tag} size={0.12} color={top ? '#15803d' : '#64748b'}>{`cos ${SCORES[i].toFixed(2)}`}</Label>}
          </group>
        );
      })}
    </group>
  );
}

function PromptAndLlm() {
  const t = useSceneTime();
  const show = ease(seg(t, T.prompt[0] - 0.4, T.prompt[0] + 0.4));
  const gen = seg(t, T.answer[0], T.answer[0] + 1.2);
  const ans = ease(seg(t, T.answer[0] + 1.2, T.answer[0] + 2));
  const cited = TOP.findIndex((i) => holdsAnswer(CHUNKS[i])) + 1;
  if (show <= 0) return null;
  return (
    <group>
      <group position={PROMPT} scale={show}>
        <RoundedBox args={[1.9, 2.1, 0.05]} radius={0.08} position={[0, -0.25, -0.02]}><meshStandardMaterial color="#fffbeb" /></RoundedBox>
        <Label position={[0, 0.62, 0.05]} size={0.15} color="#92400e">prompt</Label>
        <Label position={[0, -1.12, 0.05]} size={0.12} color="#78350f">instruction + chunks + question</Label>
      </group>
      <FlowArrow start={[PROMPT[0] + 0.4, PROMPT[1] - 1.4, 0]} end={[LLM[0] - 0.2, LLM[1] + 0.45, 0]} color="#d97706" glow="#f59e0b" progress={gen} active={gen > 0 && gen < 1} />
      <group position={LLM} scale={ease(seg(t, T.prompt[1] - 0.4, T.prompt[1] + 0.2))}>
        <RoundedBox args={[1.1, 0.8, 0.3]} radius={0.14}><meshStandardMaterial color="#1f2937" emissive="#4f46e5" emissiveIntensity={gen > 0 && ans < 1 ? 0.5 : 0.1} /></RoundedBox>
        <Label position={[0, 0, 0.2]} size={0.18} color="#ffffff">LLM</Label>
        {gen > 0 && ans < 1 && <Halo position={[0, 0, -0.2]} size={1.6} color="#6366f1" strength={0.8} />}
      </group>
      {ans > 0 && (
        <group position={[LLM[0] - 1.9, LLM[1] - 1.05, 0]} scale={ans}>
          <RoundedBox args={[3.7, 0.58, 0.05]} radius={0.12}><meshStandardMaterial color="#ecfdf5" /></RoundedBox>
          <Label position={[0, 0, 0.05]} size={0.15} color="#065f46">{`"A manager must approve within 2 days [${cited}]."`}</Label>
        </group>
      )}
    </group>
  );
}

function Scene() {
  return (
    <group>
      <Doc />
      {CHUNKS.map((_, i) => <ChunkCard key={i} i={i} />)}
      <Space />
      {CHUNKS.map((_, i) => <ChunkPoint key={i} i={i} />)}
      <Query />
      <SearchLines />
      <PromptAndLlm />
    </group>
  );
}

const CAPTIONS: [number, string][] = [
  [T.load[0], '1 · Load: the leave policy is read as text'],
  [T.chunk[0], '2 · Chunk: the document is split into 4 chunks'],
  [T.embed[0], '3–4 · Embed + store: each chunk becomes a point in the vector index'],
  [T.query[0], '5 · The question is embedded into the same space'],
  [T.search[0], `6 · Search: cosine to every chunk, keep the top ${K}`],
  [T.prompt[0], '7 · Augment: the top chunks are pasted into the prompt'],
  [T.answer[0], '8 · Generate: the LLM answers from the chunks and cites them'],
];

/** upTo limits the movie to the first stages (e.g. 'chunk' for the chunking lesson). */
export default function RagPipeline3D({ upTo = 'all' }: { upTo?: 'chunk' | 'embed' | 'search' | 'all' }) {
  const end = upTo === 'chunk' ? T.chunk[1] - 0.05 : upTo === 'embed' ? T.embed[1] + 0.4 : upTo === 'search' ? T.search[1] + 0.4 : DURATION;
  const caption = useMemo(() => (t: number) => [...CAPTIONS].reverse().find(([s]) => t >= s)?.[1] ?? '', []);
  return (
    <Movie3D duration={end} camera={[0, 0.3, 10.2]} caption={caption} fit={upTo === 'chunk' ? 3.2 : 5.6}>
      <group position={[upTo === 'chunk' ? 3.4 : 0, 0, 0]}><Scene /></group>
    </Movie3D>
  );
}
