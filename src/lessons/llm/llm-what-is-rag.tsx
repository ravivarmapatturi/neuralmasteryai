import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import RagStory from '../rag/RagStory';
import RagPipeline3D from '../three/llm/RagPipeline3D';
import { QUESTION } from '../rag/ragWorld';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['Definition', 'Memory only', 'Open book', 'R-A-G', 'Sources', 'vs fine-tune', 'Two halves', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="what is rag flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'RAG: definition',
    body: (
      <>
        <p className="lsn-definition"><b>Retrieval-augmented generation (RAG)</b> is a technique that improves a language model's answers by retrieving relevant information from external sources, such as documents, knowledge bases, databases or APIs, at the moment a question is asked. It adds that information to the prompt, so the model generates an answer grounded in it.</p>
        <p><b>In plain words:</b> a language model only knows what it saw during training. RAG gives it the right pages to read before it answers, like letting a student take an open-book exam instead of answering from memory.</p>
        <p>The animation runs the whole idea once:</p>
        <ol>
          <li>a policy document is split into chunks;</li>
          <li>the chunks become points in a vector index;</li>
          <li>the question finds its two closest chunks;</li>
          <li>those chunks go into the prompt;</li>
          <li>the model answers and cites them.</li>
        </ol>
        <p>The rest of this lesson unpacks why each part exists.</p>
      </>
    ),
    stage: at(0, <RagPipeline3D />),
    takeaway: 'RAG = retrieve relevant external information at question time, add it to the prompt, generate a grounded answer.',
  },
  {
    title: 'A language model answers from memory',
    body: (
      <>
        <p>A large language model (LLM) learns from a huge amount of text, up to a <b>training cutoff</b> date. After training, what it "knows" is frozen in its weights, much like a student who studied until the night before an exam.</p>
        <p>Ask it about your company and it has a problem. Your leave policy was never in its training data. It still answers, because it is trained to produce fluent text, and it fills the gap with what policies <i>usually</i> say.</p>
        <p>{`Our question for the whole module: "${QUESTION}" Asked closed-book, the model guesses "5 business days". It sounds plausible, it is wrong, and there is no source to check. A confident wrong answer like this is called a `}<b>hallucination</b>.</p>
      </>
    ),
    stage: at(1, <RagStory scene="closed" />),
    inMovie: false,
    takeaway: 'An LLM alone only knows its training data: private, new or niche facts are missing, and it may guess.',
  },
  {
    title: 'Give it the book: the open-book exam',
    body: (
      <>
        <p>Now run the same exam open-book. Before the model answers, someone finds the right page of the leave policy, the Requests section, and puts it in front of the model.</p>
        <p>The model reads the sentence "A manager approves the request within 2 days." and answers <b>within 2 days</b>, with the source attached so a person can check it.</p>
        <p>That is the whole idea of <b>RAG</b>. We do not make the model smarter or retrain it. At question time we look up the facts and hand them to the model.</p>
      </>
    ),
    stage: at(2, <RagStory scene="open" />),
    inMovie: false,
    takeaway: 'RAG turns a closed-book guess into an open-book answer with a source.',
  },
  {
    title: 'R, A, G: what the three words mean',
    body: (
      <>
        <p><b>RAG</b> stands for <b>Retrieval-Augmented Generation</b>. Each word is one step:</p>
        <ul className="lsn-defs">
          <li style={def('#0072b2')}><b>Retrieval</b>Search external knowledge (documents, databases, APIs) for the passages most relevant to the question.</li>
          <li style={def('#e69f00')}><b>Augmented</b>Add those passages to the prompt next to the question, with an instruction such as "answer only from the context and cite it".</li>
          <li style={def('#009e73')}><b>Generation</b>The LLM generates the answer, now grounded in the retrieved facts instead of only its memory.</li>
        </ul>
        <p>The model's weights never change. Updating what it knows means updating the documents, which takes minutes and no GPUs.</p>
      </>
    ),
    stage: at(3, <RagStory scene="rag" />),
    inMovie: false,
    takeaway: 'Retrieve relevant facts, augment the prompt with them, generate a grounded answer.',
  },
  {
    title: 'Where the facts come from',
    body: (
      <>
        <p>The "book" can be any external knowledge source.</p>
        <ul>
          <li><b>Documents</b> such as PDFs, wikis and tickets.</li>
          <li><b>Databases</b> such as product tables and CRMs.</li>
          <li><b>Live APIs</b> such as order status or stock levels.</li>
          <li><b>The web</b>.</li>
        </ul>
        <p>Unstructured text is the most common case, and the rest of this module is about it. Text is cut into chunks, each chunk becomes a vector (an embedding), and questions are matched to chunks by meaning. Structured sources are usually queried directly, and their results are pasted into the prompt the same way.</p>
      </>
    ),
    stage: at(4, <RagStory scene="sources" />),
    inMovie: false,
    takeaway: 'Any source can be the open book; unstructured text goes through chunking, embedding and vector search.',
  },
  {
    title: 'Why not just fine-tune the model?',
    body: (
      <>
        <p>Fine-tuning, which means training the model further on your data, is the other way to add knowledge. For facts, RAG usually wins:</p>
        <ul>
          <li>Facts change daily.</li>
          <li>Different users may see different documents.</li>
          <li>Answers should cite a source.</li>
          <li>Retraining for every policy change is slow and expensive.</li>
        </ul>
        <p>Fine-tuning shines for behaviour: a tone, a format, a task the model does badly. Mature systems often do both, fine-tuning for behaviour and retrieving for facts. The Training &amp; Fine-tuning section covers when to fine-tune.</p>
      </>
    ),
    stage: at(5, <RagStory scene="compare" />),
    inMovie: false,
    takeaway: 'Use RAG for knowledge that changes or is private; fine-tune for behaviour and format.',
  },
  {
    title: 'The two halves of a RAG system',
    body: (
      <>
        <p>Every RAG system has two phases.</p>
        <p><b>1. Indexing</b> happens ahead of time:</p>
        <ul>
          <li>load the documents</li>
          <li>cut them into chunks</li>
          <li>turn each chunk into an embedding vector</li>
          <li>store the vectors in a vector index</li>
        </ul>
        <p><b>2. Querying</b> happens on every question:</p>
        <ul>
          <li>embed the question</li>
          <li>search the index for the top-k closest chunks</li>
          <li>build the prompt from them</li>
          <li>let the LLM answer</li>
        </ul>
        <p>The next lessons take these boxes one at a time, always with the same policy and the same question: Chunking, then Vector indexes, then Retrieval and re-ranking. The end-to-end lesson then runs the whole pipeline with real intermediate data at every box.</p>
      </>
    ),
    stage: at(6, <RagStory scene="map" />),
    inMovie: false,
    takeaway: 'Indexing (chunk → embed → store) runs ahead of time; querying (embed → search → prompt → answer) runs per question.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is RAG, in one sentence?</dt><dd>Retrieval-augmented generation: at question time, retrieve relevant passages from external knowledge, add them to the prompt, and have the LLM generate an answer grounded in them.</dd></dl>
        <dl className="lsn-qa"><dt>What problem does it solve?</dt><dd>LLMs only know their training data up to a cutoff: they lack private and recent facts, and they hallucinate to fill gaps. RAG supplies the facts at inference time and lets answers cite sources.</dd></dl>
        <dl className="lsn-qa"><dt>RAG or fine-tuning?</dt><dd>RAG for knowledge that changes, is private or needs citations; fine-tuning for behaviour, style, format or a skill. They combine well.</dd></dl>
        <dl className="lsn-qa"><dt>What are the two phases?</dt><dd>Offline indexing (load, chunk, embed, store) and online querying (embed the question, retrieve top-k, build the prompt, generate).</dd></dl>
      </>
    ),
    stage: at(7, <RagStory scene="map" />),
    inMovie: false,
    takeaway: 'Define it, say what it fixes, compare it to fine-tuning, name its two phases.',
  },
];

export default function WhatIsRag({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
