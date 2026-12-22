import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AlphaBetaMovie, ChooseKMovie, GenMovie, ModernMovie, NmfMovie, TopicStoryMovie } from '../three/learn/TopicStory';
import {
  ALPHA, BETA, CELLS, CHANGED, CLUSTER_MATCH, CLUSTER_SIZE, CTFIDF_TOP, DETAIL, DOCS, DOC_MATCH, FOCUS_DOC, FOCUS_TOK, FOCUS_WORD, GEN_DOCS, INIT_SIZE, K, K_BEST_COH,
  K_BEST_PERP, LL, LOW_IDF, LSA_ACC, LSA_NEG_DOCS, LSA_TOP, LSA_VAR2, MIXED, MIXED_LDA_RIGHT, MIXED_WRONG, N_DOC, N_TOK, NMF, NMF_TOP, NNZ, PERP, PLATEAU, RAW_TOK,
  SIGMA, STABLE, STOP_TOK, SWEEPS, TEST_N, THEMES, THETA_GAP, TOK_DOC, TOK_MATCH, TOPIC_SIZE, TOPIC_TOP, TOP_IDF, TRAIN_N, V, VOCAB, WORD_RECOVERY, abOf, kOf, INIT_MATCH,
  ALPHAS, BETAS, LAST_CHANGED, TRUE_SIZE, IDF,
} from '../three/learn/topicStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Cleaning', 'Matrix', 'TF-IDF', 'LSA', 'NMF', 'Generative story', 'Gibbs', 'Sweeps', 'Result', 'α and β', 'Choosing K', 'Beyond LDA'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Topic modelling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const TN = ['blue', 'orange', 'green'];
const fd = DOCS[FOCUS_DOC];
const words = (k: number, n = 4) => TOPIC_TOP[k].slice(0, n).map((t) => VOCAB[t.w]).join(', ');
const nmfWords = (k: number, n = 4) => NMF_TOP[k].slice(0, n).map((t) => VOCAB[t.w]).join(', ');
const d1 = DETAIL[0];
const fw = VOCAB[FOCUS_WORD];
const fdoc = TOK_DOC[FOCUS_TOK] + 1;
const cell = (i: number) => CELLS[i];
const ab = (a: number, b: number) => abOf(a, b);
const lo = ab(ALPHAS[0], BETAS[1]), hi = ab(ALPHAS[2], BETAS[1]), blo = ab(ALPHAS[1], BETAS[0]), bhi = ab(ALPHAS[1], BETAS[2]);
const idfWords = (ix: number[]) => ix.map((w) => `${VOCAB[w]} (${f2(IDF[w])})`).join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'Finding themes in a pile of documents',
    body: (
      <>
        <p className="lsn-definition"><b>Topic modelling</b> discovers the themes in a collection of documents without any labels. Each document is treated as a <b>mix of topics</b>, and each topic as a <b>distribution over words</b>: a list of words with a probability for each.</p>
        <p><b>In plain words:</b> hand the computer a pile of documents and no instructions. It notices which words keep turning up together (oven, flour, bake) and calls that cluster of words a topic. Then it tells you how much of each document comes from each topic.</p>
        <p>{`Our running data: ${N_DOC} tiny documents, each about 14 to 18 meaningful words long. They were written by a seeded generator from three hidden themes (${THEMES.join(', ')}) plus a few everyday words such as "day" and "people" that belong to every theme. A few documents mix themes: ${MIXED.length} of the ${N_DOC} have no theme above 70%. The algorithms never see the theme names or the mixes; we keep them only to score the answers.`}</p>
        <p>The next steps follow one path: clean the words, count them into a matrix, weight the counts (TF-IDF), find topics by linear algebra (LSA, NMF), then the probabilistic method (LDA) with its generative story, its sampler, and its two knobs. We finish with how to choose the number of topics and the modern alternatives.</p>
      </>
    ),
    stage: at(0, <TopicStoryMovie phase={0} />),
    takeaway: 'No labels: each document is a mix of topics, each topic a distribution over words.',
  },
  {
    title: 'Cleaning the text: tokens and stop words',
    body: (
      <>
        <p>{`A computer cannot read a sentence; it needs tokens. We lower-case the text and split it on spaces. Document ${FOCUS_DOC + 1} starts with ${fd.raw.length} tokens. Many are stop words (the, a, and, of, to, is, in, it, was, for, on, with): they appear in every document, so they say nothing about the topic. Watch them grey out and fall away, leaving ${fd.w.length} content tokens.`}</p>
        <p>{`Over all ${N_DOC} documents the same cleaning turns ${RAW_TOK} tokens into ${N_TOK}: ${STOP_TOK} stop words are dropped, and ${V} different words remain, our vocabulary. Real pipelines also stem or lemmatise (rains, raining, rained become rain), remove very rare words, and sometimes join frequent pairs into phrases. The order of the words is thrown away from here on: this is called a bag of words.`}</p>
      </>
    ),
    stage: at(1, <TopicStoryMovie phase={1} />),
    takeaway: 'Tokenise, drop stop words: documents become bags of content words.',
  },
  {
    title: 'The document-term matrix',
    body: (
      <>
        <p>{`Now count. Build a table with one row per document and one column per vocabulary word; each cell holds how many times that word appears in that document. That is the document-term matrix: ${N_DOC} rows by ${V} columns. Every topic method in this lesson starts from it.`}</p>
        <p>{`Only ${NNZ} of the ${N_DOC * V} cells are not zero (${pct(1 - NNZ / (N_DOC * V))} are empty), which is typical: a document uses only a sliver of the vocabulary. This is why real matrices are stored as sparse lists. Look at the stage: at first the documents come in a random order and the words in alphabetical order, so the matrix looks like noise. Then we sort rows and columns by the hidden themes, and three blocks light up along a diagonal. Words that belong to every theme (the generic ones) show up across all rows. Finding the blocks without being told the themes is exactly the job of topic modelling.`}</p>
      </>
    ),
    stage: at(2, <TopicStoryMovie phase={2} />),
    takeaway: 'A sparse table of word counts; topics are the hidden blocks inside it.',
  },
  {
    title: 'TF-IDF: weigh words by how special they are',
    body: (
      <>
        <p>A raw count rewards words that are simply common. TF-IDF fixes that with two factors: <b>term frequency</b> (tf), the share of the document's words that this word makes up, and <b>inverse document frequency</b> (idf), which shrinks the weight of words found in many documents.</p>
        <Tex block>{String.raw`\mathrm{tfidf}(d,w)=\underbrace{\frac{\text{count}(d,w)}{\text{length}(d)}}_{\text{tf}}\times\underbrace{\ln\frac{N}{\text{df}(w)}}_{\text{idf}}`}</Tex>
        <p>{`Three worked cells (the stage steps through them). "${cell(0).word}" in document ${cell(0).d + 1}: ${cell(0).count} of ${cell(0).len} words, so tf = ${f3(cell(0).tf)}; ${cell(0).df} of ${N_DOC} documents contain it, so idf = ln(${N_DOC}/${cell(0).df}) = ${f3(cell(0).idf)}; the weight is ${f3(cell(0).val)}. "${cell(1).word}" in the same document: ${cell(1).count} of ${cell(1).len} words, ${cell(1).df} documents, idf ${f3(cell(1).idf)}, weight ${f3(cell(1).val)}. "${cell(2).word}" in document ${cell(2).d + 1}: ${cell(2).count} of ${cell(2).len}, in ${cell(2).df} documents (it belongs to two themes), idf ${f3(cell(2).idf)}, weight ${f3(cell(2).val)}.`}</p>
        <p>{`The idf bars under the grid show the effect: the lowest idf values belong to ${idfWords(LOW_IDF)}, words found almost everywhere, and the highest to ${idfWords(TOP_IDF)}, which only a few documents use. After weighting, the theme words stand out and the filler fades.`}</p>
      </>
    ),
    stage: at(3, <TopicStoryMovie phase={3} />),
    takeaway: 'TF-IDF = frequent here × rare elsewhere; common filler words fade out.',
  },
  {
    title: 'LSA: find directions with a truncated SVD',
    body: (
      <>
        <p>Latent semantic analysis (LSA) treats topics as directions in the matrix. The singular value decomposition (SVD) splits the TF-IDF matrix X into three parts, and keeping only the largest few gives the best low-rank approximation:</p>
        <Tex block>{String.raw`X \approx U_k\,\Sigma_k\,V_k^{\top}`}</Tex>
        <p>{`Rows of UΣ place the ${N_DOC} documents in a k-dimensional topic space; rows of VΣ place the ${V} words in the same space, so a word sits near the documents that use it. We computed it for real: the first six singular values are ${SIGMA.map(f2).join(', ')}. Keeping just the first two directions holds ${pct(LSA_VAR2)} of the matrix's energy, and the 2-D picture already pulls the three themes apart: assigning each document to the nearest theme centre in the plane is right for ${pct(LSA_ACC)} of documents.`}</p>
        <p>{`The words with the biggest pull on direction 1 are ${LSA_TOP[0].join(', ')}, and on direction 2 ${LSA_TOP[1].join(', ')}. The catch: the directions are mixes of positive and negative numbers (${LSA_NEG_DOCS} of ${N_DOC} documents sit below zero on direction 2). A negative amount of a topic has no meaning, so the directions are hard to read as topics. Still, LSA is fast and gives vectors for search and clustering.`}</p>
      </>
    ),
    stage: at(4, <TopicStoryMovie phase={4} />),
    takeaway: 'Truncated SVD: the few biggest directions place documents and words in one plane.',
  },
  {
    title: 'NMF: topics as parts that only add',
    body: (
      <>
        <p>Non-negative matrix factorisation (NMF) asks for the same kind of split, X ≈ W H, but forces every number in W and H to be zero or more. A document is then a sum of parts with positive weights, and each part is a list of word weights: much closer to what we mean by a topic.</p>
        <Tex block>{String.raw`X\approx WH,\qquad W\ge 0,\;H\ge 0`}</Tex>
        <p>{`We fit three parts with multiplicative updates (a small rule that keeps every entry non-negative). The heaviest words of the three parts are: ${nmfWords(0, 5)}; then ${nmfWords(1, 5)}; then ${nmfWords(2, 5)}. They line up with cooking, cricket and weather, found without labels. The rebuilt matrix is off by ${pct(NMF.err)} of the original's size, and the part a document uses most is its hidden theme for ${pct(NMF.match)} of documents. Switch parts on the stage to see the words and which documents use each.`}</p>
        <p>NMF is quick and deterministic once started, but it has no probabilities: it cannot say how sure it is, and the weights are not a distribution. LDA adds exactly that.</p>
      </>
    ),
    stage: at(5, <NmfMovie />),
    takeaway: 'NMF: non-negative parts that add up, so each part reads like a topic.',
  },
  {
    title: 'LDA: the generative story',
    body: (
      <>
        <p>Latent Dirichlet allocation (LDA) goes the other way: it imagines how documents get written, then runs that story backwards. The story has two layers.</p>
        <ol className="lsn-steps">
          <li>Every topic k is a distribution over the vocabulary, φ<sub>k</sub> ~ Dirichlet(β).</li>
          <li>Every document draws its own topic mix θ<sub>d</sub> ~ Dirichlet(α).</li>
          <li>For every word position: pick a topic z from θ<sub>d</sub>, then pick the word w from φ<sub>z</sub>.</li>
        </ol>
        <Tex block>{String.raw`p(w\mid d)=\sum_{k}\theta_{dk}\,\varphi_{kw}`}</Tex>
        <p>{`Press through the three documents on the stage. Document ${GEN_DOCS[0] + 1} draws a mix of ${pct(DOCS[GEN_DOCS[0]].theta[0])} cooking, so nearly every word comes from the cooking topic; document ${GEN_DOCS[1] + 1} draws a real blend (${DOCS[GEN_DOCS[1]].theta.map((p, k) => `${pct(p)} ${THEMES[k]}`).join(', ')}) and its words come from all three. Each dot's colour is the topic that wrote the word. We never observe the colours or the mix: only the words. Inference means guessing them back.`}</p>
      </>
    ),
    stage: at(6, <GenMovie />),
    takeaway: 'Pick a topic mix, then for each word a topic, then a word from that topic.',
  },
  {
    title: 'Gibbs sampling: start random, then re-sample one token',
    body: (
      <>
        <p>{`We see words and want the topic of every token. Collapsed Gibbs sampling starts by giving every one of the ${N_TOK} tokens a random topic (K = ${K}; the colours are just names, we call them blue, orange and green until the end). That start is poor: only ${pct(INIT_MATCH)} of tokens sit in the topic of their hidden theme, and the sizes (${INIT_SIZE.join(', ')}) are near equal. Then, one token at a time, we pull it out of the counts and re-draw its topic from this rule:`}</p>
        <Tex block>{String.raw`p(z_i=k\mid \mathbf z_{-i},\mathbf w)\;\propto\;\big(n_{dk}^{-i}+\alpha\big)\;\frac{n_{kw}^{-i}+\beta}{n_k^{-i}+V\beta}`}</Tex>
        <p>{`The first factor says how much document d already likes topic k; the second says how much topic k already likes this word. Worked example on the stage: the token "${fw}" in document ${fdoc}. Without it, that document has ${d1.ndkEx.join(', ')} tokens in the three topics; the word "${fw}" itself sits ${d1.nkwEx.join(', ')} times in them; the topics hold ${d1.nkEx.join(', ')} tokens in all. With α = ${ALPHA}, β = ${BETA} and V = ${V}, the scores are ${d1.w.map(f3).join(', ')}, which normalise to ${d1.p.map(pct).join(', ')}. We draw a random number u = ${f2(d1.u)} along the stacked bar, land in the ${TN[d1.z]} slice, and the token's topic becomes ${TN[d1.z]}${d1.z === d1.old ? ' (unchanged this time)' : ` (it was ${TN[d1.old]})`}.`}</p>
        <p>Because a word's topic depends on the topics of the other words in its document and of the same word elsewhere, every re-draw nudges the next. Repeated, the tokens organise themselves.</p>
      </>
    ),
    stage: at(7, <TopicStoryMovie phase={5} />),
    takeaway: 'Re-draw one token at a time: (doc likes topic) × (topic likes word).',
  },
  {
    title: 'Sweeps: repeat until the likelihood stops climbing',
    body: (
      <>
        <p>{`One pass over all ${N_TOK} tokens is a sweep. In sweep 1 ${CHANGED[1]} tokens changed topic, in sweep 2 ${CHANGED[2]}, in sweep 3 ${CHANGED[3]}, and by the last five sweeps about ${Math.round(LAST_CHANGED.reduce((a, b) => a + b, 0) / LAST_CHANGED.length)} per sweep. The log-likelihood of the whole corpus (how well the current topics explain the words) climbs from ${LL[0].toFixed(0)} to ${LL[SWEEPS].toFixed(0)}, and the training perplexity (the model's average number of equally likely words per position, lower is better) falls from ${PERP[0].toFixed(1)} to ${PERP[SWEEPS].toFixed(1)}.`}</p>
        <p>{`It does not settle to one fixed value: a sampler draws, it does not climb. From about sweep ${STABLE} it bounces around a flat plateau near ${PLATEAU.toFixed(0)}, and a small share of tokens (${LAST_CHANGED.join(', ')} in the last five sweeps) keep switching. By the end ${pct(TOK_MATCH)} of tokens sit in the topic of the theme that really wrote them. In practice you drop the first stretch (burn-in), then average the counts over several late sweeps.`}</p>
      </>
    ),
    stage: at(8, <TopicStoryMovie phase={6} />),
    takeaway: 'Sweep after sweep the likelihood climbs, then bounces around a plateau.',
  },
  {
    title: 'Reading the result: topics and mixes',
    body: (
      <>
        <p>From the final counts we read both unknowns. The topic-word distribution φ<sub>kw</sub> = (n<sub>kw</sub> + β)/(n<sub>k</sub> + Vβ) gives each topic's top words, and the document-topic mix θ<sub>dk</sub> = (n<sub>dk</sub> + α)/(n<sub>d</sub> + Kα) gives each document's blend.</p>
        <p>{`The top words of the three topics are ${words(0, 5)}; then ${words(1, 5)}; then ${words(2, 5)}. Named after their words they are cooking, cricket and weather, and each topic recovers ${WORD_RECOVERY.join(', ')} of the hidden theme's four strongest words. The topics hold ${TOPIC_SIZE.join(', ')} tokens against ${TRUE_SIZE.join(', ')} that the generator really wrote from each theme. Colour naming only happens here: we matched each fitted topic to the hidden theme it agrees with most, a step you do by reading the top words in real work.`}</p>
        <p>{`The right side of the stage shows the mix of every document, sorted by hidden theme. The largest topic equals the hidden main theme for ${DOC_MATCH} of ${N_DOC} documents, and the fitted mixes are off from the hidden ones by ${f3(THETA_GAP)} per topic on average. Mixed documents show mixed bars: that is the point of LDA, a document can be about two things.`}</p>
      </>
    ),
    stage: at(9, <TopicStoryMovie phase={7} />),
    takeaway: 'Top words name the topics; every document gets a mix.',
  },
  {
    title: 'The two knobs: α and β',
    body: (
      <>
        <p>{`Both are Dirichlet priors, gentle pushes on what the sampler prefers. α controls the document mixes: a small α says "each document should use few topics", a big α says "every document is an even blend". β does the same for words: a small β says "each topic should use few words". Switch the pills on the stage; each combination is a real 40-sweep run on the same data.`}</p>
        <ul>
          <li><b>{`α = ${ALPHAS[0]}:`}</b>{` the biggest topic takes ${pct(lo.maxTheta)} of a document on average, peaky mixes.`}</li>
          <li><b>{`α = ${ALPHAS[1]}:`}</b>{` ${pct(ab(ALPHAS[1], BETAS[1]).maxTheta)}, our setting.`}</li>
          <li><b>{`α = ${ALPHAS[2]}:`}</b>{` ${pct(hi.maxTheta)}, close to an even three-way blend (a flat mix would be 33%), and the topics blur: ${pct(hi.tokMatch)} of tokens land in their hidden theme's topic, against ${pct(ab(ALPHAS[1], BETAS[1]).tokMatch)} at α = ${ALPHAS[1]}.`}</li>
          <li><b>{`β = ${BETAS[0]} to ${BETAS[2]}:`}</b>{` a topic spreads over about ${blo.effWords.toFixed(0)} words at β = ${BETAS[0]}, ${ab(ALPHAS[1], BETAS[1]).effWords.toFixed(0)} at β = ${BETAS[1]}, and ${bhi.effWords.toFixed(0)} of the ${V} words at β = ${BETAS[2]}, where the topic's word list turns to mush.`}</li>
        </ul>
        <p>A good start is α about 50/K or smaller for short documents with a few topics each, β about 0.01 to 0.1 for large vocabularies; then look at the topics. Most libraries can also learn α from the data.</p>
      </>
    ),
    stage: at(10, <AlphaBetaMovie />),
    takeaway: 'Small α: few topics per document. Small β: few words per topic.',
  },
  {
    title: 'How many topics? K',
    body: (
      <>
        <p>{`LDA needs K up front. Two checks, both computed here and averaged over 5 sampler seeds. Held-out perplexity: fit on ${TRAIN_N} documents, then for each of ${TEST_N} unseen documents estimate its mix from half its words and score the other half. Coherence: do a topic's top words actually appear together in documents (the UMass score, higher is better)?`}</p>
        <p>{`Held-out perplexity is ${K_RES_P()}. It is lowest at K = ${K_BEST_PERP}, but the gap between K = 3 and K = 6 is only ${(kOf(3).perp - kOf(6).perp).toFixed(1)}: extra topics rarely hurt a model that is only asked to predict words. Coherence is best at K = ${K_BEST_COH}${K_BEST_COH === K ? ', the three themes' : ''} (${K_RES_C()}). Click through the stage: at K = 2 one topic merges two themes (${kOf(2).top.map((w) => `{${w.join(' ')}}`).join(' and ')}); at larger K the extra topics split a theme in two or pick up generic words.`}</p>
        <p>The honest rule: use perplexity to see where gains stop, use coherence and your own reading of the top words to choose, and keep K small enough for a human to name every topic.</p>
      </>
    ),
    stage: at(11, <ChooseKMovie />),
    takeaway: 'Perplexity keeps falling slowly; coherence and reading the words pick K.',
  },
  {
    title: 'Modern alternatives, and interview questions',
    body: (
      <>
        <p>{`Today many teams skip bag-of-words. The embedding-and-clustering recipe (the idea behind BERTopic): turn each document into a vector with a sentence-embedding model, shrink the vectors (UMAP), cluster them (HDBSCAN), then describe each cluster with class-based TF-IDF, the TF-IDF idea applied to all documents of a cluster glued together. It understands synonyms and word order, and works well on short texts. We cannot run a sentence model here, so the stage uses our LSA vectors as a stand-in and k-means as the clusterer. It puts ${CLUSTER_MATCH} of ${N_DOC} documents in their theme's cluster (sizes ${CLUSTER_SIZE.join(', ')}) and class-based TF-IDF names them ${CTFIDF_TOP.map((w) => `{${w.join(', ')}}`).join(', ')}.`}</p>
        <p>{`The trade-off is the mix. Clustering gives each document one label. Our ${MIXED.length} mixed documents are forced into a single cluster (${MIXED_WRONG} of them into the wrong one), while LDA's biggest topic matches the hidden main theme for ${MIXED_LDA_RIGHT} of those ${MIXED.length} and keeps the whole blend. Prefer LDA when documents really span themes and you want probabilities; prefer embeddings for short or noisy text and meaning-based grouping.`}</p>
        <dl className="lsn-qa"><dt>State LDA's generative process.</dt><dd>Draw φ<sub>k</sub> ~ Dir(β) for each topic and θ<sub>d</sub> ~ Dir(α) for each document; for each word position draw z ~ θ<sub>d</sub> then w ~ φ<sub>z</sub>.</dd></dl>
        <dl className="lsn-qa"><dt>What does a small α mean?</dt><dd>Each document uses only a few topics; a large α makes every document an even blend.</dd></dl>
        <dl className="lsn-qa"><dt>Write the collapsed Gibbs update.</dt><dd>p(z=k) ∝ (n<sub>dk</sub> + α)(n<sub>kw</sub> + β)/(n<sub>k</sub> + Vβ), with counts that exclude the token being re-drawn.</dd></dl>
        <dl className="lsn-qa"><dt>LSA vs NMF vs LDA?</dt><dd>LSA is an SVD with signed, hard-to-read directions. NMF keeps parts non-negative. LDA is a probabilistic model with mixes you can interpret, learned by sampling or variational inference.</dd></dl>
        <dl className="lsn-qa"><dt>Why TF-IDF?</dt><dd>It down-weights words found in many documents, so frequent filler does not dominate.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose K?</dt><dd>Held-out perplexity shows where gains stop, but coherence and reading the top words decide; more topics usually keep lowering perplexity.</dd></dl>
        <dl className="lsn-qa"><dt>LDA vs BERTopic?</dt><dd>LDA is a bag-of-words mixture with mixed membership. BERTopic clusters contextual embeddings, handles meaning and short texts, but gives one topic per document plus an outlier group.</dd></dl>
      </>
    ),
    stage: at(12, <ModernMovie />),
    takeaway: 'LDA keeps mixes; embeddings plus clustering understand meaning but give one label.',
  },
];

function K_RES_P() { return [2, 3, 4, 5, 6].map((k) => `${kOf(k).perp.toFixed(1)} at K = ${k}`).join(', '); }
function K_RES_C() { return [2, 3, 4, 5, 6].map((k) => `${f3(kOf(k).coh)} at K = ${k}`).join(', '); }

export default function LcTopicModeling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
