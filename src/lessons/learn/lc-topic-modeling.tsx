import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GenMovie, GibbsMovie } from '../three/learn/TopicScenes';
import { GIBBS, PURITY, TOKENS, TOPIC_WORDS } from '../three/learn/topicMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pure = PURITY.filter((p) => p === 1).length;

const FLOW = ['The story', 'α and β', 'Gibbs sampling', 'Reading topics', 'Choosing K', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Topic modelling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The generative story',
    body: (
      <>
        <p className="lsn-definition"><b>Topic modeling</b> discovers the themes in a collection of documents without labels. <b>LDA</b> models each document as a mixture of topics and each topic as a distribution over words; <b>BERTopic</b> clusters document embeddings and describes each cluster with its most distinctive words.</p>
        <p><b>In plain words:</b> give the computer a pile of documents and no labels, and it finds groups of words that tend to appear together, such as goal, match, team (sport) and vote, party, election (politics). Each document is then described as a mix of those themes.</p>
        <p>Latent Dirichlet Allocation imagines each document being written like this:</p>
        <ol className="lsn-steps">
          <li>Each topic k is a distribution over words, φ<sub>k</sub> ~ Dirichlet(β).</li>
          <li>Each document draws its topic mix θ<sub>d</sub> ~ Dirichlet(α).</li>
          <li>For each word position: pick a topic z ~ θ<sub>d</sub>, then a word w ~ φ<sub>z</sub>.</li>
        </ol>
        <Tex block>{String.raw`p(w \mid d) = \sum_{k} \theta_{dk}\, \varphi_{k w}`}</Tex>
        <p>A topic is just a word distribution; we name it afterwards by its top words.</p>
      </>
    ),
    stage: at(0, <GenMovie />),
    takeaway: 'Documents mix topics; topics are word distributions.',
  },
  {
    title: 'What α and β control',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>α small (0.1)</b>Documents concentrate on one topic: θ near 0 or 1.</li>
          <li style={def('#ea580c')}><b>α large (10)</b>Every document is an even blend.</li>
          <li style={def('#16a34a')}><b>β</b>The same for topics: small β gives topics with few dominant words.</li>
        </ul>
        <p>Switch α on the stage: the six documents are real draws from the Dirichlet.</p>
      </>
    ),
    stage: at(1, <GenMovie />),
    takeaway: 'Small α: few topics per document; small β: few words per topic.',
  },
  {
    title: 'Inference by collapsed Gibbs sampling',
    body: (
      <>
        <p>We only see words; we want z, θ and φ. Collapsed Gibbs integrates θ and φ out and resamples each token's topic from counts that exclude that token:</p>
        <Tex block>{String.raw`p(z_i = k \mid \mathbf{z}_{-i}, \mathbf{w}) \propto \big(n_{dk}^{-i} + \alpha\big)\, \frac{n_{kw}^{-i} + \beta}{n_k^{-i} + V\beta}`}</Tex>
        <p>{`The first factor: topics already common in this document. The second: topics that already like this word. On ${TOKENS} tokens from random starts, the log-likelihood rises from ${GIBBS[0].ll.toFixed(1)} to about ${GIBBS.at(-1)!.ll.toFixed(1)} within a few sweeps, then fluctuates, as a sampler should.`}</p>
      </>
    ),
    stage: at(2, <GibbsMovie />),
    takeaway: 'Resample each token: (doc likes topic) × (topic likes word).',
  },
  {
    title: 'Reading the result',
    body: (
      <>
        <p>{`After 40 sweeps the topics' top words are {${TOPIC_WORDS[0].join(', ')}} and {${TOPIC_WORDS[1].join(', ')}}: sports and politics, found without labels. ${pure} of 8 word types have all their tokens in one topic; "team" and "score" are split because mixed documents use them.`}</p>
        <p>θ<sub>d</sub> = (n<sub>dk</sub> + α)/(n<sub>d</sub> + Kα) and φ estimate from the final counts. Variational inference (scikit-learn, gensim) is the faster deterministic alternative.</p>
      </>
    ),
    stage: at(3, <GibbsMovie />),
    takeaway: 'Top words name the topics; θ and φ come from the counts.',
  },
  {
    title: 'Choosing K, and BERTopic',
    body: (
      <>
        <p>Held-out perplexity often keeps improving with more topics that humans find meaningless, so judge K with topic coherence (do top words co-occur, e.g. C<sub>v</sub> or NPMI) and by reading topics.</p>
        <p><b>BERTopic</b> drops bag-of-words generation: embed documents with a sentence transformer, reduce with UMAP, cluster with HDBSCAN, then describe each cluster by class-based TF-IDF. It understands synonyms and context and suits short texts, but gives one topic per document and an outlier cluster.</p>
      </>
    ),
    stage: at(4, <GenMovie />),
    takeaway: 'Pick K by coherence; BERTopic = embed → UMAP → HDBSCAN → c-TF-IDF.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>State LDA's generative process.</dt><dd>θ<sub>d</sub> ~ Dir(α) per document, φ<sub>k</sub> ~ Dir(β) per topic, and for each word z ~ θ<sub>d</sub>, w ~ φ<sub>z</sub>.</dd></dl>
        <dl className="lsn-qa"><dt>What does a small α mean?</dt><dd>Each document uses only a few topics.</dd></dl>
        <dl className="lsn-qa"><dt>Write the collapsed Gibbs update.</dt><dd>p(z=k) ∝ (n<sub>dk</sub> + α)(n<sub>kw</sub> + β)/(n<sub>k</sub> + Vβ), counts excluding the current token.</dd></dl>
        <dl className="lsn-qa"><dt>Why not choose K by perplexity?</dt><dd>It favours more topics that are not interpretable; coherence correlates better with human judgement.</dd></dl>
        <dl className="lsn-qa"><dt>LDA vs BERTopic?</dt><dd>LDA is a bag-of-words mixture model with mixed memberships; BERTopic clusters contextual embeddings, handles semantics and short texts, one topic per document.</dd></dl>
      </>
    ),
    stage: at(5, <GibbsMovie />),
    takeaway: 'Story, α/β, Gibbs, coherence, BERTopic.',
  },
];

export default function LcTopicModeling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
