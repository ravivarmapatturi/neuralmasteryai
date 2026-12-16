import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { RagMap } from '../rag/RagStory';
import Tex from '../Tex';
import { f2 } from '../three/llm/ChunkingScenes';
import { COUNT, CTX_K, DiagMovie, DIAG, EVAL, faithfulness, FaithMovie, MetricsMovie, retrievalMetrics } from '../three/llm/RagEvalScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [m1, m2, m3] = [1, 2, 3].map(retrievalMetrics);
const f3 = faithfulness(2), f10 = faithfulness(9), f9 = faithfulness(8);
const q7 = DIAG[6];

const FLOW = ['What it means', 'Report cards', 'Recall & MRR', 'Faithfulness', 'Not correct', 'Error sources', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rag evaluation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What evaluating RAG means',
    body: (
      <>
        <p className="lsn-definition"><b>RAG evaluation</b> measures a retrieval-augmented system in two parts: <b>retrieval quality</b>, whether the right passages were found and ranked high (recall@k, MRR), and <b>generation quality</b>, whether the answer is supported by those passages and answers the question (faithfulness, answer relevance).</p>
        <p><b>In plain words:</b> we grade the search part and the writing part separately, so we know which one to fix when an answer is wrong.</p>
        <p>A RAG answer can be wrong for two very different reasons:</p>
        <ul>
          <li><b>retrieval failed</b>: the right chunk never reached the prompt;</li>
          <li><b>generation failed</b>: the chunk was there, but the model ignored it, misread it or added facts that are not in it.</li>
        </ul>
        <p>Fixing them takes different work, so RAG is evaluated in two halves.</p>
        <p><b>1. Retrieval metrics</b> use a labelled set of questions with known answer chunks:</p>
        <ul>
          <li><b>recall@k</b>: is the right chunk in the top k?</li>
          <li><b>MRR</b>: how high is it ranked?</li>
        </ul>
        <p><b>2. Generation metrics</b> check the answer against the retrieved context and the question:</p>
        <ul>
          <li><b>faithfulness</b>: is every claim supported by the context?</li>
          <li><b>answer relevance</b>: does it answer what was asked?</li>
        </ul>
        <p>Together with an end-to-end correctness check, these tell you which box in the pipeline to fix.</p>
      </>
    ),
    stage: at(0, <MetricsMovie />),
    extra: { label: 'Pipeline map', node: <div className="rag-stage"><RagMap /></div> },
    takeaway: 'Evaluate retrieval (recall@k, MRR) and generation (faithfulness, relevance) separately, so you know what to fix.',
  },
  {
    title: 'Two systems, two report cards',
    body: (
      <>
        <p>A RAG answer can fail because the right chunk was never retrieved, or because the model misused a good chunk. A single "was the answer good?" score cannot tell those apart, so RAG is evaluated in two parts.</p>
        <ul className="lsn-defs">
          <li style={def('#1d4ed8')}><b>Retrieval metrics</b>Did the right chunks come back, and how high? Needs only a label per question: which chunk(s) answer it.</li>
          <li style={def('#be185d')}><b>Generation metrics</b>Given the retrieved context, is the answer supported by it (faithfulness) and does it address the question (answer relevance)?</li>
        </ul>
        <p>{`Our test set: ${EVAL.length} questions about the leave policy, each labelled with its gold sentence, run through the same toy dense retriever as the pipeline lesson.`}</p>
      </>
    ),
    stage: at(1, <MetricsMovie />),
    takeaway: 'Evaluate retrieval and generation separately, or you cannot tell what to fix.',
  },
  {
    title: 'Recall@k, precision@k and MRR',
    body: (
      <>
        <Tex block>{String.raw`\text{recall@}k = \frac{|\text{gold} \cap \text{top-}k|}{|\text{gold}|} \qquad \text{MRR} = \frac{1}{|Q|}\sum_{q} \frac{1}{\text{rank of first gold}_q}`}</Tex>
        <p>{`Computed on the stage: recall@1 = ${f2(m1.recall)}, recall@2 = ${f2(m2.recall)}, recall@3 = ${f2(m3.recall)}. Precision@k (the share of retrieved chunks that are gold, also called context precision) falls from ${f2(m1.precision)} to ${f2(m3.precision)}, because each question has only one gold chunk. MRR = ${f2(m1.mrr)} for every k: it reads the full ranking, rewarding gold at rank 1 most.`}</p>
        <p>Recall@k tells you whether the generator could possibly answer; MRR and precision tell you how much noise surrounds the answer.</p>
      </>
    ),
    stage: at(2, <MetricsMovie />),
    takeaway: 'Recall@k: is it there? MRR: how high? Precision@k: how much noise?',
  },
  {
    title: 'Faithfulness, claim by claim',
    body: (
      <>
        <p>Faithfulness (groundedness) asks whether every statement in the answer is backed by the retrieved context. The answer is split into atomic claims, each claim is checked against the context, and the score is the supported fraction.</p>
        <Tex block>{String.raw`\text{faithfulness} = \frac{\#\text{ claims supported by the context}}{\#\text{ claims}}`}</Tex>
        <p>{`Q3's answer has two claims: "after 3 days of sick leave" is in the context, "the note must arrive within 24 hours" is not. Faithfulness ${f2(f3.score)}. Q10 adds "unused carried-over days are paid out": also ${f2(f10.score)}. Our check is a transparent string match on key phrases; real tools (RAGAS, TruLens) use an NLI model or an LLM judge for each claim.`}</p>
      </>
    ),
    stage: at(3, <FaithMovie start={2} />),
    takeaway: 'Split the answer into claims; count how many the context supports.',
  },
  {
    title: 'Faithful is not the same as correct',
    body: (
      <>
        <p>{`Pick Q9 on the stage. The retriever returned S8 and S10, the answer "No: unused leave expires on December 31" is fully supported, faithfulness ${f2(f9.score)}, and it is wrong: the gold chunk S9 says a manager may approve carryover. A retrieval error, invisible to faithfulness alone.`}</p>
        <p>{`The reverse also happens. Q7's answer "A director signs off requests longer than 10 days" is correct, but its gold chunk was not in the top ${CTX_K}, so faithfulness is ${f2(q7.faith)}: the model answered from its own memory. In a real system that is a hallucination risk, even when it happens to be right.`}</p>
        <p>That is why you also need <b>answer correctness</b> (compare with a reference answer, often by LLM-as-judge) and <b>answer relevance</b> (does it address the question at all).</p>
      </>
    ),
    stage: at(4, <FaithMovie start={8} />),
    takeaway: 'Faithfulness checks grounding, not truth; pair it with correctness against references.',
  },
  {
    title: 'Where the errors come from',
    body: (
      <>
        <p>{`Classify every question: the gold chunk missed the top ${CTX_K} (retrieval miss), it arrived but the answer has unsupported claims (unfaithful answer), or both fine. Our 10: ${COUNT('correct')} correct, ${COUNT('retrieval miss')} retrieval misses, ${COUNT('unfaithful answer')} unfaithful answers.`}</p>
        <p>Each bucket has different fixes: retrieval misses go to chunking, hybrid search, re-ranking, query rewriting; unfaithful answers go to the prompt ("only from context"), citations and a verification pass. An <b>LLM-as-judge</b> scales the labelling, but calibrate it against a few dozen human labels first, and watch for its biases (favouring long answers, its own model family).</p>
      </>
    ),
    stage: at(5, <DiagMovie />),
    takeaway: 'Bucket failures by stage; fix the bigger bucket first.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you evaluate a RAG system?</dt><dd>A labelled question set; retrieval metrics (recall@k, MRR, context precision) and generation metrics (faithfulness, answer relevance, correctness), tracked separately and per release.</dd></dl>
        <dl className="lsn-qa"><dt>What is MRR?</dt><dd>Mean over questions of 1 / rank of the first relevant result. 1.0 means the gold chunk is always first.</dd></dl>
        <dl className="lsn-qa"><dt>How is faithfulness measured?</dt><dd>Split the answer into atomic claims, check each against the retrieved context with an NLI model or LLM judge, report the supported fraction.</dd></dl>
        <dl className="lsn-qa"><dt>Can an answer be faithful and wrong?</dt><dd>Yes: grounded in a wrong or outdated chunk. That is a retrieval error, caught by recall@k or correctness, not by faithfulness.</dd></dl>
        <dl className="lsn-qa"><dt>Where do you get evaluation data?</dt><dd>Real user questions labelled by experts, plus synthetic questions generated from chunks (each chunk is then its own gold label), reviewed by a human.</dd></dl>
      </>
    ),
    stage: at(6, <DiagMovie />),
    takeaway: 'Label questions, measure both stages, bucket the failures.',
  },
];

export default function RagEvaluation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
