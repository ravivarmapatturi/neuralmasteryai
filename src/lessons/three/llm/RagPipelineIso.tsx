/**
 * The RAG pipeline as an isometric diorama, on the module's running example (real chunks, real cosine scores).
 * Back lane = indexing (document → chunker → embedding model → vector index); front lane = querying
 * (user → retriever → vector index → LLM). Chips travel along the floor paths; data cards show real values.
 */
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import type { Vec3 } from '../parts';
import { DataCard, FloorPath, IsoBox, IsoChip, IsoDb, IsoDoc, IsoFloor, IsoPerson, ISO_CAMERA } from '../iso';
import { cosine, embed } from './ChunkingScenes';
import { holdsAnswer, QUESTION, recursiveSplit, SECTIONS_MD } from '../../rag/ragWorld';

const CHUNKS = recursiveSplit(200, 20);
const sectionOf = (start: number) => SECTIONS_MD.find((s) => start >= s.start - 20 && start < s.end)?.heading ?? SECTIONS_MD[0].heading;
const SCORES = CHUNKS.map((c) => cosine(embed(QUESTION), embed(c.text)));
const ORDER = [...SCORES.keys()].sort((a, b) => SCORES[b] - SCORES[a]);
const K = 2;
const TOP = ORDER.slice(0, K);
const CITED = TOP.findIndex((i) => holdsAnswer(CHUNKS[i])) + 1;

/* floor layout (x, z): back lane z = -1.2, front lane z = 1.9 */
const P = {
  doc: [-6.4, -1.9] as [number, number], chunker: [-3.4, -1.9] as [number, number], embed: [0.0, -1.9] as [number, number], index: [3.6, -1.9] as [number, number],
  user: [-5.2, 2.0] as [number, number], retriever: [-0.4, 2.0] as [number, number], llm: [3.9, 2.0] as [number, number],
};
const v3 = ([x, z]: [number, number], y = 0.35): Vec3 => [x, y, z];
const along = (a: [number, number], b: [number, number], u: number, y = 0.9): Vec3 => [lerp(a[0], b[0], u), y, lerp(a[1], b[1], u)];
export const ISO_T = { index: [0, 6.2], ask: [6.2, 8], search: [8, 10.6], answer: [10.6, 13.6] } as const;
const DURATION = 14.2;

function Scene() {
  const t = useSceneTime();
  const chunkFly = (i: number) => seg(t, 0.8 + i * 0.55, 1.6 + i * 0.55);
  const vecFly = (i: number) => seg(t, 3.0 + i * 0.5, 3.9 + i * 0.5);
  const indexed = seg(t, 3.0, 5.6);
  const ask = ease(seg(t, ISO_T.ask[0] + 0.2, ISO_T.ask[1]));
  const probe = seg(t, ISO_T.search[0], ISO_T.search[0] + 1.1);
  const results = seg(t, ISO_T.search[0] + 1.1, ISO_T.search[0] + 1.6);
  const toLlm = ease(seg(t, ISO_T.answer[0], ISO_T.answer[0] + 1.2));
  const answered = seg(t, ISO_T.answer[0] + 1.4, ISO_T.answer[0] + 1.9);
  return (
    <group position={[0, -0.6, -0.2]}>
      <IsoFloor w={15.5} d={7.5} />
      {/* paths */}
      <FloorPath pts={[P.doc, P.chunker, P.embed, P.index]} color="#94a3b8" />
      <FloorPath pts={[P.user, P.retriever, P.llm]} color="#94a3b8" />
      <FloorPath pts={[P.retriever, [P.retriever[0], 0.3], [P.index[0], 0.3], P.index]} color={probe > 0 ? '#0f766e' : '#cbd5e1'} />

      {/* indexing lane */}
      <IsoDoc position={v3(P.doc, 0.65)} name="Leave Policy.md" />
      <IsoBox position={v3(P.chunker)} tone="sand" glyph="doc" name="Chunker" sub={`${CHUNKS.length} chunks · 200 chars`} glow={t > 0.8 && t < 3.2 ? 1 : 0} />
      <IsoBox position={v3(P.embed)} tone="violet" glyph="arrows" name="Embedding model" sub="text → vector" glow={(t > 3 && t < 5.6) || (t > ISO_T.ask[0] + 1.2 && t < ISO_T.search[0]) ? 1 : 0} />
      <IsoDb position={[P.index[0], 0.12, P.index[1]]} tone="blue" name="Vector index" sub={`${Math.round(indexed * CHUNKS.length)} / ${CHUNKS.length} vectors`} glow={probe > 0 && probe < 1 ? 1 : indexed > 0 && indexed < 1 ? 0.6 : 0} />
      {CHUNKS.map((c, i) => chunkFly(i) > 0 && chunkFly(i) < 1 && <IsoChip key={`c${i}`} position={along(P.chunker, P.embed, ease(chunkFly(i)))} text={`chunk ${i + 1} · ${sectionOf(c.start)}`} color="#8a6a32" />)}
      {CHUNKS.map((_, i) => vecFly(i) > 0 && vecFly(i) < 1 && <IsoChip key={`v${i}`} position={along(P.embed, P.index, ease(vecFly(i)))} text={`vector ${i + 1}`} color="#5b3fc4" />)}

      {/* query lane */}
      <IsoPerson position={v3(P.user, 0)} name="Employee" />
      <IsoBox position={v3(P.retriever)} tone="teal" glyph="search" name="Retriever" sub={`top-k = ${K}`} glow={probe > 0 && probe < 1 ? 1 : 0} />
      <IsoBox position={v3(P.llm)} tone="rose" glyph="spark" name="LLM" sub="answers from context" glow={toLlm > 0 && answered < 1 ? 1 : 0} />
      {t >= ISO_T.ask[0] && ask < 1 && <IsoChip position={along(P.user, P.retriever, ask)} text={`"${QUESTION}"`} color="#c2410c" />}
      {probe > 0 && probe < 1 && <IsoChip position={[lerp(P.retriever[0], P.index[0], probe), 0.9, 0.3]} text="query vector" color="#0f766e" />}
      {results > 0 && answered <= 0 && (
        <DataCard position={[P.index[0] + 3.4, 0.6, P.index[1] + 2.4]} title={`top-${K} results (cosine)`} tone="teal"
          rows={ORDER.map((i, r) => <span key={i} style={{ opacity: r < K ? 1 : 0.45, fontWeight: r < K ? 700 : 400 }}>{`${SCORES[i].toFixed(2)}  chunk ${i + 1} · ${sectionOf(CHUNKS[i].start)}${holdsAnswer(CHUNKS[i]) ? ' ✓' : ''}`}</span>)} />
      )}
      {toLlm > 0 && toLlm < 1 && <IsoChip position={along(P.retriever, P.llm, toLlm)} text={`prompt = question + ${K} chunks`} color="#b4234d" />}
      {answered > 0 && (
        <DataCard position={[P.llm[0] + 1.2, 1.9, P.llm[1]]} title="answer" tone="green" rows={[`"A manager must approve`, ` within 2 days [${CITED}]."`]} />
      )}
    </group>
  );
}

const CAPTIONS: [number, string][] = [
  [0, 'Indexing: the chunker splits the policy into chunks'],
  [3, 'The embedding model turns each chunk into a vector, stored in the vector index'],
  [ISO_T.ask[0], 'Querying: an employee asks a question'],
  [ISO_T.search[0], 'The retriever embeds the question and finds the nearest chunks'],
  [ISO_T.answer[0], 'The top chunks and the question go to the LLM, which answers with a citation'],
];

export default function RagPipelineIso() {
  const caption = useMemo(() => (t: number) => [...CAPTIONS].reverse().find(([s]) => t >= s)?.[1] ?? '', []);
  return (
    <Movie3D duration={DURATION} camera={ISO_CAMERA} caption={caption} fit={5.6}>
      <Scene />
    </Movie3D>
  );
}
