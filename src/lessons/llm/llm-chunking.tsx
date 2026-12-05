import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { f2, fixedChunks, QUESTIONS, retrieveChunks, RetrieveMovie, SizeMovie, SplitMovie, STRATS, sweep, WORDS } from '../three/llm/ChunkingScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const R = STRATS.map((s) => { const c = s.make(); return { c, r: retrieveChunks(c), words: c.reduce((a, x) => a + x.to - x.from, 0) }; });
const [fx, ov, se, sc] = R;
const sw = sweep();
const okSizes = sw.filter((x) => x.ok).map((x) => x.size).join(' and ');
const badSizes = sw.filter((x) => !x.ok).map((x) => x.size).join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'Why documents are cut into chunks',
    body: (
      <>
        <p>A RAG system answers a question by first finding a few relevant passages and pasting them into the prompt. It cannot paste a whole company wiki, so every document is cut into <b>chunks</b> ahead of time, and each chunk gets its own embedding and its own entry in the index.</p>
        <ul className="lsn-defs">
          <li style={def('#1d4ed8')}><b>Chunk</b>One stored piece of a document: the unit that is embedded, searched and sent to the model.</li>
          <li style={def('#b45309')}><b>Boundary</b>Where one chunk ends and the next begins. Everything in this lesson is about where boundaries fall.</li>
          <li style={def('#15803d')}><b>Token count</b>Here a "token" is one word, to keep arithmetic readable. Real systems count with the embedding model's tokenizer.</li>
        </ul>
        <p>{`Our world for the whole RAG module: a leave policy with three sections (Leave, Requests, Carryover), 10 sentences, ${WORDS.length} words. The question we follow: "${QUESTIONS[0].q}" The answer is one sentence: "A manager approves the request within 2 days."`}</p>
      </>
    ),
    stage: <SplitMovie />,
    takeaway: 'Chunks are the unit of retrieval; the boundaries decide what the model can see.',
  },
  {
    title: 'Fixed-size splitting cuts by a ruler',
    body: (
      <>
        <p>The simplest chunker counts words and cuts every N, ignoring meaning. With N = 24 the policy becomes {fx.c.length} chunks, and the cut at word 48 lands inside the answer sentence: "A manager approves the" ends chunk 2, "request within 2 days." starts chunk 3.</p>
        <p>The red outline on the stage marks chunks that hold only part of that sentence. Fixed-size chunking is predictable and cheap, which is why it is the default in many libraries, but the ruler has no idea where ideas begin and end.</p>
      </>
    ),
    stage: <SplitMovie />,
    takeaway: 'A fixed-size cut is blind to sentences, so it splits answers.',
  },
  {
    title: 'The answer gets cut in half',
    body: (
      <>
        <p>Retrieval embeds the question and every chunk and ranks chunks by cosine similarity. We use a transparent toy embedding with 8 readable concept axes (leave, request, approval, timing, carryover, sickness, amount, absence), so you can see why scores move.</p>
        <p>{`With fixed 24-word chunks the top chunk is chunk ${fx.r.top + 1} (cos ${f2(fx.r.s[fx.r.top])}). It contains "request within 2 days" but not "A manager approves", so the model gets the time limit without knowing who must act. Switch the pill to compare: with overlap, sentences or sections, the top chunk holds the whole answer sentence.`}</p>
      </>
    ),
    stage: <RetrieveMovie />,
    takeaway: 'A boundary failure: the document has the answer, but no single chunk does.',
  },
  {
    title: 'Overlap, sentences and sections',
    body: (
      <>
        <p>Three standard fixes, all computed on the stage:</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Overlap</b>{`Each chunk repeats the last 6 words of the previous one (stride 18). Now ${ov.c.length} chunks and ${ov.words} stored words for ${WORDS.length} real ones: the cut sentence appears whole once, at the cost of duplicates in the index.`}</li>
          <li style={def('#b45309')}><b>Sentence packing</b>{`Cut only between sentences, add sentences until the next would pass 24 words, never cross a heading. ${se.c.length} chunks, no word stored twice.`}</li>
          <li style={def('#15803d')}><b>Structure (sections)</b>{`One chunk per heading: ${sc.c.length} chunks, each a complete topic, but larger and less focused.`}</li>
        </ul>
        <p><b>Semantic chunking</b> goes one step further: embed each sentence and cut where the similarity between neighbouring sentences drops, i.e. where the topic changes.</p>
      </>
    ),
    stage: <RetrieveMovie />,
    takeaway: 'Respect structure first (headings, sentences); add overlap when you must cut by size.',
  },
  {
    title: 'Choosing a chunk size',
    body: (
      <>
        <p>Chunk size is a trade-off. Small chunks give sharp embeddings but cut ideas apart; large chunks keep ideas together but mix in unrelated text, which dilutes the embedding and spends prompt tokens.</p>
        <Tex block>{String.raw`\text{prompt tokens} \approx k \times \text{chunk size}`}</Tex>
        <p>{`The stage sweeps fixed sizes on the same question. Only sizes ${okSizes} put the whole answer sentence in the top chunk; sizes ${badSizes} cut or miss it. Size 48 shows that "bigger" is not monotone: its boundary happens to fall inside the answer again. The best similarity, ${f2(Math.max(...sw.map((x) => x.sim)))}, is not the best signal either: size 8 scores ${f2(sw[0].sim)} on a fragment that is useless alone.`}</p>
        <p>Common practice is 200 to 800 tokens with 10 to 20% overlap, tuned on your own questions with the evaluation methods from the last lesson of this module.</p>
      </>
    ),
    stage: <SizeMovie />,
    takeaway: 'No universal size: measure on real questions, and prefer boundaries that follow the text.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why chunk documents at all?</dt><dd>The prompt cannot hold a whole corpus, and one embedding per long document blurs many topics together. Chunks give focused vectors and small, relevant context.</dd></dl>
        <dl className="lsn-qa"><dt>What is a boundary failure?</dt><dd>{`A split that separates facts which only answer together. Here fixed 24-word chunks (${fixedChunks(24).length} of them) separated "A manager approves" from "within 2 days".`}</dd></dl>
        <dl className="lsn-qa"><dt>What does overlap cost?</dt><dd>{`Duplicate text in the index (${ov.words} vs ${WORDS.length} words here), more storage and embedding cost, and near-duplicate chunks competing for the top-k slots.`}</dd></dl>
        <dl className="lsn-qa"><dt>How would you pick a chunk size?</dt><dd>Start from structure (headings, paragraphs), keep chunks within the embedding model's limit, then sweep size and overlap and measure recall@k on labelled questions.</dd></dl>
        <dl className="lsn-qa"><dt>What is semantic chunking?</dt><dd>Embed consecutive sentences and start a new chunk where neighbouring similarity drops, so boundaries follow topic changes.</dd></dl>
      </>
    ),
    stage: <SizeMovie />,
    takeaway: 'Structure-aware boundaries, measured size, overlap only where needed.',
  },
];

export default function Chunking({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
