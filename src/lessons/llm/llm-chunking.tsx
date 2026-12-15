import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import ChunkPlayground from '../rag/ChunkPlayground';
import ChunkCompare from '../rag/ChunkCompare';
import RagPipeline3D from '../three/llm/RagPipeline3D';
import { STRATEGIES } from '../rag/ragWorld';
import { characterSplit, DOC, QUESTION, ANSWER_SENTENCE, recursiveSplit, sentenceSplit, stats, structureSplit, tokenSplit, TOKENS, SENT_SIMS } from '../rag/ragWorld';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const c100 = characterSplit(100, 0), c100o = characterSplit(100, 25);
const s100o = stats(c100o);
const rec = recursiveSplit(200, 20);
const tok = tokenSplit(26, 0);
const sen = sentenceSplit(24, 0);
const sec = structureSplit(400);
const minSim = Math.min(...SENT_SIMS).toFixed(2), maxSim = Math.max(...SENT_SIMS).toFixed(2);

const FLOW = ['Definition', 'Why chunk', 'Example', 'Strategies', 'Fixed size', 'Overlap', 'Recursive', 'Token', 'Sentence', 'Structure', 'Semantic', 'Parent-child', 'Choosing', 'Playground', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="chunking flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Chunking: definition',
    body: (
      <>
        <p className="lsn-definition"><b>Chunking</b> is the process of splitting documents into smaller, self-contained pieces, called <b>chunks</b>, before they are indexed. Each chunk can then be embedded, searched and passed to a language model on its own.</p>
        <p><b>In plain words:</b> a search system cannot hand a whole 40-page handbook to the model, and one vector for 40 pages would blur every topic together. So we cut the handbook into paragraph-sized pieces and search those. Where the cuts fall decides whether an answer stays in one piece or gets split in half.</p>
        <p>The animation shows our leave policy being split into the 4 chunks that the rest of the RAG module uses.</p>
      </>
    ),
    stage: at(0, <RagPipeline3D upTo="chunk" />),
    takeaway: 'Chunking = splitting documents into self-contained pieces that are embedded, searched and retrieved individually.',
  },
  {
    title: 'What chunking is, and why RAG needs it',
    body: (
      <>
        <p><b>Quick recap.</b> RAG (retrieval-augmented generation) is an open-book exam for a language model. Before answering, the system looks up the right pages in your documents and puts them in the prompt, so the model answers from facts instead of from memory.</p>
        <p><b>Chunking</b> is the step that prepares those pages. Every document is cut into smaller pieces called <b>chunks</b>, before any question arrives. Each chunk is embedded, stored in the index and searched on its own. Three reasons make chunking necessary:</p>
        <ul className="lsn-defs">
          <li style={def('#0072b2')}><b>The prompt has a size limit</b>You cannot paste a whole handbook into every prompt. You paste only the few chunks that match the question.</li>
          <li style={def('#d55e00')}><b>One vector per chunk</b>An embedding squeezes a whole text into one vector. A 40-page document becomes a blurry average of every topic in it, while a short chunk about one idea gets a sharp vector that matches the right questions.</li>
          <li style={def('#009e73')}><b>Precision and cost</b>Smaller, relevant context means fewer tokens to pay for and less noise to distract the model.</li>
        </ul>
        <p>The picture shows our running example, a company leave policy, already cut into one chunk per section. Every colour is one chunk.</p>
      </>
    ),
    stage: at(1, <ChunkPlayground strategy="structure" lock still />),
    inMovie: false,
    takeaway: 'Chunks are the unit you embed, store and retrieve, so their boundaries decide what the model can see.',
  },
  {
    title: 'The example: one document, one question',
    body: (
      <>
        <p>{`We use one example for the whole RAG module, so every result can be compared. The document has 3 sections, ${DOC.length} characters and ${TOKENS.length} words.`}</p>
        <p>The question: <b>"{QUESTION}"</b></p>
        <p>The answer is one sentence, underlined on the page: <b>"{ANSWER_SENTENCE}"</b> Chunking succeeds when one chunk holds that whole sentence, and when that chunk is the one retrieval ranks first.</p>
        <p>Every following step changes one thing, the chunking strategy or its settings, and the panel on the right recomputes the chunks, checks the answer sentence and reruns retrieval.</p>
      </>
    ),
    stage: at(2, <ChunkPlayground strategy="sentence" lock still />),
    inMovie: false,
    takeaway: 'Success = the answer sentence sits whole in one chunk, and retrieval ranks that chunk first.',
  },
  {
    title: 'The chunking strategies, defined',
    body: (
      <>
        <p>There are seven mainstream ways to decide where the cuts fall. Each one is defined on the right in one sentence, with the situation it fits.</p>
        <p>The next steps show each strategy on our document, one at a time, with its real parameters. The last step is a playground where you can switch between all of them.</p>
      </>
    ),
    stage: at(3, (
      <div className="rag-stage">
        <div className="rag-head"><h3>Chunking strategies</h3></div>
        <div className="rag-defs">
          {STRATEGIES.map((x, i) => (
            <div key={x.id} className="rag-def" style={{ '--c': `var(--rag-c${(i % 6) + 1})` } as CSSProperties}>
              <b>{x.name}</b><code>{x.lib}</code><p>{x.oneLine}</p>
            </div>
          ))}
        </div>
      </div>
    )),
    inMovie: false,
    takeaway: 'Seven strategies: fixed-size, recursive, token, sentence, structure/layout, semantic, parent–child.',
  },
  {
    title: 'Fixed-size character splitting',
    body: (
      <>
        <p>The simplest strategy counts characters and cuts every <code>chunk_size</code> characters, wherever that falls. Words, sentences and headings are ignored.</p>
        <p>{`At chunk_size = 100 the policy becomes ${c100.length} chunks. One cut lands in the middle of the answer sentence, so it is split across two chunks and no chunk can answer the question alone (the red mark on the right).`}</p>
        <p>Drag <code>chunk_size</code>: some sizes happen to dodge the sentence and some cut it. Whether the answer survives is luck, which is the problem with this strategy.</p>
      </>
    ),
    stage: at(4, <ChunkPlayground strategy="character" lock size={100} overlap={0} />),
    inMovie: false,
    takeaway: 'Fixed-size splitting is cheap and predictable, but blind to meaning: it cuts sentences in half.',
  },
  {
    title: 'chunk_overlap: repeat the edge of each chunk',
    body: (
      <>
        <p><b>Overlap</b> makes each chunk start a little before the previous one ended. With <code>chunk_overlap</code> = 25, the last 25 characters of every chunk are repeated at the start of the next one (the striped text on the page).</p>
        <p>{`A sentence cut at one boundary now appears whole in the next chunk: the answer survives. The price is ${s100o.dupPct}% of the text stored twice, which means more embeddings to compute, a bigger index, and near-duplicate chunks competing for the top results.`}</p>
        <p>Typical overlap is 10–20% of the chunk size. Push the slider to zero and back to watch the answer break and recover.</p>
      </>
    ),
    stage: at(5, <ChunkPlayground strategy="character" lock size={100} overlap={25} />),
    inMovie: false,
    takeaway: 'Overlap is insurance against bad cuts. It costs duplicate storage, so keep it around 10–20%.',
  },
  {
    title: 'Recursive character splitting',
    body: (
      <>
        <p>The most widely used default, <code>RecursiveCharacterTextSplitter</code> in LangChain, still aims for <code>chunk_size</code>, but it cuts at natural boundaries first. It tries a list of separators in order:</p>
        <ol>
          <li>a blank line (a paragraph break)</li>
          <li>a single line break</li>
          <li>a sentence end</li>
          <li>a space between words</li>
          <li>and only as a last resort, any character</li>
        </ol>
        <p>A piece that is still too long gets split again with the next separator, which is why it is called recursive.</p>
        <p>{`At chunk_size = 200 with 20 characters of overlap, the policy becomes ${rec.length} chunks. Each one ends at a paragraph or sentence boundary, and the answer sentence stays whole.`}</p>
      </>
    ),
    stage: at(6, <ChunkPlayground strategy="recursive" lock />),
    inMovie: false,
    takeaway: 'Recursive splitting respects paragraphs and sentences while still controlling size. It is the sensible default.',
  },
  {
    title: 'Token-based splitting',
    body: (
      <>
        <p>Models measure everything in <b>tokens</b>, not characters. The context window, the embedding model's input limit (often 512 or 8,192 tokens) and the price per call are all counted in tokens. Token splitting counts tokens so a chunk never overflows the embedding model.</p>
        <p>{`Here a token is one word, to keep the arithmetic readable; real systems count with the embedding model's own tokenizer, where an English word is about 1.3 tokens. At 26 tokens per chunk the policy becomes ${tok.length} chunks, and like fixed-size splitting it can still cut the answer. Counting tokens fixes the limit problem, not the boundary problem.`}</p>
      </>
    ),
    stage: at(7, <ChunkPlayground strategy="token" lock />),
    inMovie: false,
    takeaway: 'Count in tokens to respect model limits; combine with sentence or recursive boundaries to avoid bad cuts.',
  },
  {
    title: 'Sentence-based splitting',
    body: (
      <>
        <p>A sentence splitter (NLTK, spaCy, or a simple rule on "." "?" "!") first finds every sentence, then packs whole sentences into a chunk until the next one would exceed the token budget. A cut can only fall <i>between</i> sentences.</p>
        <p>{`With a budget of 24 tokens the policy becomes ${sen.length} chunks and no sentence is ever cut. The trade-off: chunk sizes vary, and a single very long sentence can still exceed the budget.`}</p>
        <p>The optional overlap here is measured in whole sentences: each chunk can repeat the last sentence of the one before.</p>
      </>
    ),
    stage: at(8, <ChunkPlayground strategy="sentence" lock />),
    inMovie: false,
    takeaway: 'Sentence packing guarantees no sentence is cut. Good for short factual text such as FAQs and policies.',
  },
  {
    title: 'Structure-aware splitting: headings and layout',
    body: (
      <>
        <p>Most real documents already say where topics begin: headings in Markdown and HTML, sections and tables in PDFs. Structure-aware splitting uses that structure. <code>MarkdownHeaderTextSplitter</code> starts a chunk at each heading and keeps the heading as metadata (for example <i>section: Requests</i>), which can be shown to the model or used to filter results.</p>
        <p>{`Here that gives ${sec.length} chunks, one per section, each a complete topic. A section larger than the limit is split again recursively inside the section, never across two sections.`}</p>
        <p>For PDFs and scans, <b>layout-aware</b> parsers (Unstructured, Docling, Azure Document Intelligence) first detect titles, paragraphs, tables, columns, headers and footers. Chunking then follows those blocks, so a table stays one chunk and a page footer is not glued into the middle of a paragraph.</p>
      </>
    ),
    stage: at(9, <ChunkPlayground strategy="structure" lock />),
    inMovie: false,
    takeaway: 'When a document has structure, follow it: chunk by section and keep the heading as metadata.',
  },
  {
    title: 'Semantic chunking: cut where the topic changes',
    body: (
      <>
        <p>Semantic chunking ignores size and asks what each sentence means. It embeds every sentence and measures how similar each one is to the next. Where the similarity drops below a threshold, the topic has changed, so a new chunk starts.</p>
        <p>{`The chart under the page shows the similarity of each sentence to the next (from ${minSim} to ${maxSim} with our 8-concept toy embedding). Raise the threshold and more drops count as topic changes, giving more and smaller chunks. Lower it and neighbouring topics merge.`}</p>
        <p>It suits long text with no headings, such as transcripts and essays. It costs one embedding per sentence at indexing time, and the threshold has to be tuned on your own data.</p>
      </>
    ),
    stage: at(10, <ChunkPlayground strategy="semantic" lock />),
    inMovie: false,
    takeaway: 'Semantic chunking follows meaning, not size. Tune the threshold, and pay for embedding every sentence.',
  },
  {
    title: 'Parent–child chunks (small-to-big retrieval)',
    body: (
      <>
        <p>Small chunks give precise matches but too little context; big chunks give context but blurry matches. Parent–child chunking keeps both. The index stores small <b>child</b> chunks (here, single sentences) for searching, and each child remembers its <b>parent</b> (its whole section).</p>
        <p>When a child matches, the model receives the whole parent section. Our question matches the single answer sentence, and the model reads the entire Requests section, including the rule that HR approves when the manager is away.</p>
        <p>In LangChain this is the <code>ParentDocumentRetriever</code>; LlamaIndex calls the idea "small-to-big" or sentence-window retrieval.</p>
      </>
    ),
    stage: at(11, <ChunkPlayground strategy="parent-child" lock />),
    inMovie: false,
    takeaway: 'Search small, read big: match on sentences, answer from their whole section.',
  },
  {
    title: 'Choosing chunk size and overlap',
    body: (
      <>
        <p>There is no universal best size, because it depends on how long your answers are. Use these as starting points, then measure:</p>
        <ul className="lsn-defs">
          <li style={def('#0072b2')}><b>Short facts (FAQs, policies, support)</b>About 100–300 tokens, sentence or recursive splitting, 0–15% overlap.</li>
          <li style={def('#d55e00')}><b>Long-form docs (manuals, reports, contracts)</b>About 300–800 tokens, chunked by section, 10–20% overlap, often with parent–child retrieval.</li>
          <li style={def('#009e73')}><b>Code</b>Split by function or class with a language-aware splitter, not by size.</li>
          <li style={def('#cc79a7')}><b>Tables</b>Keep each table, or each row with its header, in one chunk.</li>
        </ul>
        <p><b>How to decide:</b> build 50–100 real questions with known answers, try 3–4 strategy and size combinations, and pick the one with the best recall@k (how often the right chunk is in the top k results). The evaluation lesson at the end of this module shows how.</p>
        <p>The table compares all seven strategies on our document.</p>
      </>
    ),
    stage: at(12, <ChunkCompare />),
    inMovie: false,
    takeaway: 'Start from your content type, then pick size and overlap by measuring recall@k on real questions.',
  },
  {
    title: 'Playground: try every strategy',
    body: (
      <>
        <p>All seven strategies, with their real parameters. Things to try:</p>
        <ol>
          <li>Fixed-size: find a <code>chunk_size</code> that cuts the answer, then add overlap until it survives.</li>
          <li>Recursive: shrink <code>chunk_size</code> to 80 and see where it starts cutting inside paragraphs.</li>
          <li>Semantic: move the threshold and watch the chunk count change.</li>
          <li>Parent–child: note that the best match is one sentence, while the model receives a whole section.</li>
        </ol>
      </>
    ),
    stage: at(13, <ChunkPlayground strategy="recursive" />),
    inMovie: false,
    takeaway: 'Boundaries first, size second, overlap as insurance, and measure on your own questions.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why do we chunk documents for RAG?</dt><dd>The prompt cannot hold the whole corpus, and one embedding per long document averages many topics into a blurry vector. Chunks give focused vectors, precise retrieval and small, cheap context.</dd></dl>
        <dl className="lsn-qa"><dt>Name the main chunking strategies.</dt><dd>Fixed-size (characters or tokens), recursive character splitting, sentence-based, structure-aware (Markdown/HTML headings, layout-aware PDF parsing), semantic (cut where sentence similarity drops), and parent–child / small-to-big retrieval.</dd></dl>
        <dl className="lsn-qa"><dt>What do chunk_size and chunk_overlap control?</dt><dd>chunk_size is the target length of each chunk (characters or tokens). chunk_overlap is how much of the end of one chunk is repeated at the start of the next, so a fact cut at a boundary still appears whole once. It costs duplicate storage; 10–20% is typical.</dd></dl>
        <dl className="lsn-qa"><dt>Too small vs too large chunks?</dt><dd>Too small: facts that only make sense together are separated and the model lacks context. Too large: the embedding mixes topics and matches worse, and each retrieved chunk costs more prompt tokens.</dd></dl>
        <dl className="lsn-qa"><dt>How would you choose a chunking strategy for a new corpus?</dt><dd>Look at the documents first: use structure when they have headings, sentences for short facts, language-aware splitting for code. Then compare 3–4 configurations on a labelled question set by recall@k and answer quality.</dd></dl>
      </>
    ),
    stage: at(14, <ChunkCompare />),
    inMovie: false,
    takeaway: 'Know the seven strategies, what size and overlap trade off, and how to pick by measuring.',
  },
];

export default function Chunking({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
