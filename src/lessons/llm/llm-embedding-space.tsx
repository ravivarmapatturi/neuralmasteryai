import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import {
  AnisotropyTrapMovie,
  BagOfWordsFailMovie,
  ClusterSpaceMovie,
  CosineAndNormalizeMovie,
  DimensionsAndMismatchMovie,
  EmbeddingRecapMovie,
  InterviewCheckMovie,
  LengthVsDirectionMovie,
  LookupAndPoolMovie,
  QUERIES,
  QueryNeighborsMovie,
  SENTENCES,
  SENT_RAW,
  SENT_UNIT,
  WORD_VECS,
  angleDeg,
  anisotropicVec,
  clusterStats,
  cosine,
  dot,
  embedSentence,
  l2,
  norm,
  normalize,
  oneNnAccuracy,
  rankByCosine,
  scaleVec,
  tokenize,
} from '../three/llm/EmbeddingSpaceScenes';

const P1 = SENT_RAW[0];
const P2 = SENT_RAW[1];
const P4 = SENT_RAW[3];
const F4 = SENT_RAW[7];
const STATS = clusterStats(SENT_RAW);

const P2_STRETCHED = scaleVec(P2, 2.4);
const L2_P1_P2_STRETCH = l2(P1, P2_STRETCHED);
const L2_P1_F4 = l2(P1, F4);

const Q1_RANKED = rankByCosine(normalize(embedSentence(QUERIES[0].text)), SENT_UNIT);
const Q4_RANKED = rankByCosine(normalize(embedSentence(QUERIES[3].text)), SENT_UNIT);

const RAW_CONE = SENT_UNIT.map((u) => anisotropicVec(u, 0.85));
const CONE_STATS = clusterStats(RAW_CONE);

const P1_TOKS = tokenize(SENTENCES[0].text);

const FLOW = ['Word counts', 'Lookup + pool', 'Clusters', 'Distance', 'Cosine', 'Neighbours', 'Anisotropy', 'Dimensions', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="embedding space flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Counting words misses meaning',
    body: (
      <>
        <p className="lsn-definition">An <b>embedding space</b> is the vector space a model maps inputs into, arranged so that semantic similarity becomes geometric closeness: texts with similar meaning get vectors with high cosine similarity.</p>
        <p><b>In plain words:</b> we turn each sentence into a point so that sentences with similar meaning land near each other.</p>
        <p>
          Suppose you search 12 short sentences about pets, finance, and sport for{' '}
          <code>"{QUERIES[0].text}"</code>. The simplest approach is a <strong>bag-of-words vector</strong>: put a{' '}
          <code>1</code> in each word slot that appears and <code>0</code> everywhere else.
        </p>
        <p>
          Look at the grid on screen. <code>"{SENTENCES[0].text}"</code> lights up{' '}
          <code>feed</code> and <code>puppy</code>. <code>"{QUERIES[0].text}"</code> lights up{' '}
          <code>care</code>, <code>hungry</code>, and <code>hound</code>. They share <strong>0</strong> slots, so
          their angle is 90° and their similarity is <code>0.00</code> — the exact same score as{' '}
          <code>"{SENTENCES[6].text}"</code>.
        </p>
      </>
    ),
    stage: at(0, <BagOfWordsFailMovie />),
    takeaway: 'Exact-word vectors sit at 90° whenever two sentences say the same thing with different words.',
  },
  {
    title: 'Look up token vectors, then pool into one point',
    body: (
      <>
        <p>
          To capture meaning, an embedding model stores a dense learned vector for every token in an{' '}
          <strong>embedding matrix E</strong>. Here each word gets 3 coordinates:{' '}
          <code>[pets, finance, sport]</code> (real models use 384 to 3,072 coordinates).
        </p>
        <p>
          For <code>"{SENTENCES[0].text}"</code>, look up rows{' '}
          {P1_TOKS.map((w, i) => (
            <span key={w}>
              <code>{w}</code> ({WORD_VECS[w].map((x) => x.toFixed(2)).join(', ')})
              {i < P1_TOKS.length - 1 ? ', ' : ''}
            </span>
          ))}{' '}
          and average them element-wise (<strong>mean pooling</strong>) to get{' '}
          <code>[{P1.map((x) => x.toFixed(2)).join(', ')}]</code>. Switch sentences below to watch other rows pool into
          3D space.
        </p>
      </>
    ),
    stage: at(1, <LookupAndPoolMovie />),
    takeaway: 'Averaging (mean pooling) token vectors collapses a variable-length sentence into one fixed vector.',
  },
  {
    title: 'Twelve sentences fly into 3D space and cluster',
    body: (
      <>
        <p>
          Run all 12 sentences through the exact same lookup and mean pooling. Each sentence becomes a 3D coordinate in{' '}
          <strong>embedding space</strong>: 4 pets sentences, 4 finance sentences, and 4 sport sentences.
        </p>
        <p>
          Notice <code>"{SENTENCES[3].text}"</code> shares zero content words with <code>"{SENTENCES[0].text}"</code>,
          yet both point along the pets axis and land right beside each other. Across all 12 sentences, average
          within-topic cosine similarity is <code>{STATS.within.toFixed(2)}</code> while cross-topic is{' '}
          <code>{STATS.between.toFixed(2)}</code>.
        </p>
      </>
    ),
    stage: at(2, <ClusterSpaceMovie />),
    takeaway: 'In embedding space, geometry encodes meaning: related sentences point in nearby directions.',
  },
  {
    title: 'Why Euclidean distance fails: length vs direction',
    body: (
      <>
        <p>
          You might expect straight-line <strong>Euclidean (L2) distance</strong> between two tips to tell us which
          sentences match. Watch what happens when we scale <code>"{SENTENCES[1].text}"</code> by <code>2.4×</code>{' '}
          (as happens with longer text or unnormalized sum pooling).
        </p>
        <p>
          At <code>2.4×</code> length, its L2 distance to <code>"{SENTENCES[0].text}"</code> stretches to{' '}
          <code>{L2_P1_P2_STRETCH.toFixed(2)}</code>, which is worse than the distance to finance sentence{' '}
          <code>"{SENTENCES[7].text}"</code> (<code>{L2_P1_F4.toFixed(2)}</code>)! Drag the length slider, then switch to{' '}
          <strong>Cosine similarity</strong>: the angle stays locked at{' '}
          <code>{Math.round(angleDeg(P1, P2))}°</code> no matter how far the arrow stretches.
        </p>
      </>
    ),
    stage: at(3, <LengthVsDirectionMovie />),
    takeaway: 'Vector length often reflects text length or emphasis; meaning lives in direction, not magnitude.',
  },
  {
    title: 'Cosine similarity and the unit sphere',
    body: (
      <>
        <p>
          <strong>Cosine similarity</strong> divides the dot product by both vector lengths:{' '}
          <code>cos(a, b) = (a · b) / (|a| · |b|)</code>, giving a pure angle score from <code>−1</code> (opposite) to{' '}
          <code>+1</code> (same direction). For <code>"{SENTENCES[0].text}"</code> and{' '}
          <code>"{SENTENCES[3].text}"</code>, <code>a·b = {dot(P1, P4).toFixed(2)}</code>,{' '}
          <code>|a| = {norm(P1).toFixed(2)}</code>, <code>|b| = {norm(P4).toFixed(2)}</code>, and{' '}
          <code>cos = {cosine(P1, P4).toFixed(2)}</code>.
        </p>
        <p>
          Now press <strong>L2-normalize</strong>: divide every vector by its own length <code>v / |v|</code> so all 12
          tips sit on the radius-1 sphere. When <code>|a| = |b| = 1</code>, dot product equals cosine similarity
          exactly, and <code>L2² = 2 − 2·cos</code> gives the same ranking with zero square roots at query time.
        </p>
      </>
    ),
    stage: at(4, <CosineAndNormalizeMovie />),
    takeaway: 'L2-normalizing onto the unit sphere makes fast dot product identical to cosine similarity.',
  },
  {
    title: 'Querying the space: nearest neighbours',
    body: (
      <>
        <p>
          To search, embed the user's question with the same model and rank every stored sentence by cosine similarity.
          For <code>"{QUERIES[0].text}"</code> (0 shared words with our pets sentences), the top matches are{' '}
          <code>{Q1_RANKED[0].spec.text}</code> (<code>{Q1_RANKED[0].score.toFixed(2)}</code>),{' '}
          <code>{Q1_RANKED[1].spec.text}</code> (<code>{Q1_RANKED[1].score.toFixed(2)}</code>), and{' '}
          <code>{Q1_RANKED[2].spec.text}</code> (<code>{Q1_RANKED[2].score.toFixed(2)}</code>).
        </p>
        <p>
          Now select <code>"{QUERIES[3].text}"</code>. Because mean pooling collapses the entire sentence into one
          vector, mixing <code>save</code> (finance) and <code>puppy</code> (pets) pulls the query into the middle
          valley between both clusters (top hits{' '}
          <code>{Q4_RANKED[0].spec.id}</code> at <code>{Q4_RANKED[0].score.toFixed(2)}</code> and{' '}
          <code>{Q4_RANKED[1].spec.id}</code> at <code>{Q4_RANKED[1].score.toFixed(2)}</code>).
        </p>
      </>
    ),
    stage: at(5, <QueryNeighborsMovie />),
    takeaway: 'Semantic search ranks unit vectors by angle, though a single vector blurs multi-topic queries.',
  },
  {
    title: 'The anisotropy trap: why raw LLM vectors fail',
    body: (
      <>
        <p>
          You might expect you can average the hidden states of a pretrained BERT or LLM and search right away. Drag the
          cone drift slider up (or click <strong>Raw pretrained encoder</strong>) to see what goes wrong: pretrained
          transformers pack vectors into a narrow cone (<strong>anisotropy</strong>).
        </p>
        <p>
          Inside that cone, same-topic pairs average <code>{CONE_STATS.within.toFixed(2)}</code>, but completely
          unrelated pairs still average <code>{CONE_STATS.between.toFixed(2)}</code> — a separation gap of only{' '}
          <code>{CONE_STATS.gap.toFixed(2)}</code>! Contrastive training (like Sentence-BERT) pulls matching pairs
          together and pushes non-matches apart so vectors spread across the sphere.
        </p>
      </>
    ),
    stage: at(6, <AnisotropyTrapMovie />),
    takeaway: 'Raw pretrained encoders cluster in a narrow cone; contrastive training makes cosine distance meaningful.',
  },
  {
    title: 'Dimensions, truncation and mixed spaces',
    body: (
      <>
        <p>
          Why do production models use 384 to 3,072 dimensions instead of 3? Every independent concept needs its own
          orthogonal direction. Click <strong>2D (drop sport)</strong>: all 4 sport vectors collapse onto the
          pets–finance plane, and 1-NN topic accuracy drops from <code>{oneNnAccuracy(3)}/12</code> to{' '}
          <code>{oneNnAccuracy(2)}/12</code> (then <code>{oneNnAccuracy(1)}/12</code> at 1D).{' '}
          <strong>Matryoshka embeddings</strong> train coarse concepts into the earliest dimensions so prefix slices
          still retain high accuracy.
        </p>
        <p>
          Finally, toggle <strong>Mixed model query</strong>. Two models trained separately learn arbitrarily rotated
          coordinate axes, so comparing a query from Model B against Model A's index misses every pets match (
          <code>0/3</code> hits). Always re-embed the whole index when changing models.
        </p>
      </>
    ),
    stage: at(7, <DimensionsAndMismatchMovie />),
    takeaway: 'More dimensions separate more concepts; never mix vectors from two different embedding models.',
  },
  {
    title: 'Interview check',
    inMovie: false,
    body: (
      <>
        <p>Click each question button under the 3D plot to inspect its live geometric proof.</p>

        <h3 style={{ margin: '0.85rem 0 0.25rem', fontSize: '1.05rem' }}>
          1. Why use cosine similarity instead of Euclidean (L2) distance for text embeddings?
        </h3>
        <p>
          L2 measures tip-to-tip distance, so it mixes angle with vector magnitude (often caused by document length or
          word repetition). As we saw when stretching <code>"Walk the dog"</code> by 2.4×, L2 falsely ranked a finance
          sentence (<code>{L2_P1_F4.toFixed(2)}</code>) closer to <code>"Feed the puppy"</code> than the stretched pets
          sentence (<code>{L2_P1_P2_STRETCH.toFixed(2)}</code>), while cosine held the angle constant.
        </p>

        <h3 style={{ margin: '0.85rem 0 0.25rem', fontSize: '1.05rem' }}>
          2. When do dot product, cosine similarity, and L2 distance give the same ranking?
        </h3>
        <p>
          Whenever every vector is L2-normalized to length <code>1.00</code> on the unit sphere. Then{' '}
          <code>a · b = cos(θ)</code> and <code>L2(a, b)² = 2 − 2·cos(θ)</code>. Vector databases pre-normalize
          stored vectors once at index time so query scoring only runs fast dot products without square roots or
          divisions.
        </p>

        <h3 style={{ margin: '0.85rem 0 0.25rem', fontSize: '1.05rem' }}>
          3. Why can't you just mean-pool raw BERT or GPT hidden states for semantic search?
        </h3>
        <p>
          Masked and next-token pretraining produce an <strong>anisotropic cone</strong> where almost all vectors point
          in a similar direction. In our cone test, same-topic pairs scored <code>{CONE_STATS.within.toFixed(2)}</code>{' '}
          and unrelated pairs still scored <code>{CONE_STATS.between.toFixed(2)}</code> (gap{' '}
          <code>{CONE_STATS.gap.toFixed(2)}</code>). Contrastive fine-tuning (such as SBERT) spreads embeddings
          isotropically so cosine separates meaning cleanly.
        </p>

        <h3 style={{ margin: '0.85rem 0 0.25rem', fontSize: '1.05rem' }}>
          4. How do token vectors become a sentence vector, and what limitation remains?
        </h3>
        <p>
          An encoder outputs one vector per token; sentence models apply <strong>mean pooling</strong> across real
          tokens (or read <code>[CLS]</code>) to produce one fixed vector. That single pooled vector blurs multi-topic
          inputs — as <code>"Save for a puppy"</code> showed by landing in the valley between pets and finance — which
          motivates late-interaction token matching (ColBERT) and cross-encoder rerankers.
        </p>

        <h3 style={{ margin: '0.85rem 0 0.25rem', fontSize: '1.05rem' }}>
          5. Why do Matryoshka embeddings survive truncation, and why can't two models share one index?
        </h3>
        <p>
          Dropping unranked dimensions collapses topics that lived on the cut axes (<code>{oneNnAccuracy(3)}/12</code> →{' '}
          <code>{oneNnAccuracy(2)}/12</code> when cutting sport). Matryoshka training packs coarse information into the
          first coordinates so short prefixes remain searchable. Mixing two models fails (<code>0/3</code> hits) because
          each model's axes are rotated independently, so coordinates mean completely different things.
        </p>
      </>
    ),
    stage: at(8, <InterviewCheckMovie />),
    takeaway: 'Every retrieval bug traces back to length distortion, anisotropy, pooling loss, or mismatched axes.',
  },
  {
    title: 'Recap: meaning as geometry',
    body: (
      <>
        <p>
          Every step operated on the exact same 12 sentences: lookup dense token vectors in matrix <code>E</code>,
          mean-pool into one sentence point, L2-normalize onto the unit sphere (<code>|v| = 1</code>), and embed queries
          with the same contrastively trained model so nearest angles retrieve matching meaning even with zero shared
          words.
        </p>
        <p>
          Next in this module, we pit dense embedding retrieval against keyword search (BM25) on real FAQ queries — and
          see the exact codes and names where dense vectors still need help.
        </p>
      </>
    ),
    stage: at(9, <EmbeddingRecapMovie />),
    takeaway: 'Sentence embedding = token lookup + pooling + contrastive spread + unit-sphere cosine search.',
  },
];

export default function LlmEmbeddingSpace({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
