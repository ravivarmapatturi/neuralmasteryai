import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscGreedy, miscNerScore, miscViterbi, MISC_NER_PRED, MISC_TAGS } from '../three/learn/MiscNlpMath';
import { MiscNerMovie, MiscViterbiMovie } from '../three/learn/MiscNlpScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const V = miscViterbi(), G = miscGreedy(), V2 = miscViterbi(0.05);
const NER = miscNerScore(MISC_NER_PRED);
const e3 = (v: number) => v.toFixed(5);

const FLOW = ['Structure', 'HMM tagging', 'Viterbi', 'NER (BIO)', 'Parsing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="classical nlp flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Structure before meaning',
    body: (
      <>
        <p className="lsn-definition"><b>Classical NLP</b> is language processing before neural networks: tokenization, stemming and lemmatization, n-grams, bag-of-words and TF-IDF features, part-of-speech tagging and statistical models such as naive Bayes and HMMs.</p>
        <p><b>In plain words:</b> before neural networks, NLP labelled each word with its role (noun, verb, person, place) using counts and probabilities, choosing the most likely labels for the whole sentence at once.</p>
        <p>Classical NLP answers questions about structure: where units begin and end, which grammatical role each word plays, which spans name things, and which word depends on which. None of it needs the meaning of the sentence.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Tokenization</b>Splitting into words and sentences; "Dr." and "don't" make it harder than splitting on spaces.</li>
          <li style={def('#ea580c')}><b>Stemming</b>Rule-based suffix stripping: "running" to "run", but also "university" to "univers".</li>
          <li style={def('#16a34a')}><b>Lemmatization</b>Dictionary base form, usually needs the part of speech: "better" to "good".</li>
        </ul>
        <p>The rest of this lesson is the one algorithm worth knowing by heart, Viterbi, and the one metric people get wrong, span F1.</p>
      </>
    ),
    stage: at(0, <MiscViterbiMovie start="greedy" />),
    takeaway: 'Tokenize, normalise, then label structure; no meaning required.',
  },
  {
    title: 'POS tagging as an HMM',
    body: (
      <>
        <p>Part-of-speech tagging is sequence labelling: "can" is a MODAL in "they can fish" and a NOUN in "a can of fish". A hidden Markov model scores a tag sequence with two tables, transitions between tags and emissions of words from tags:</p>
        <Tex block>{String.raw`P(w_{1:n}, t_{1:n}) = \pi(t_1)\,e(w_1\mid t_1)\prod_{i=2}^{n} a(t_i\mid t_{i-1})\,e(w_i\mid t_i)`}</Tex>
        <p>{`"They" starts as PRON with 0.6 × 0.3 = ${V.p[0][0].toFixed(2)}. At "can", the VERB reading scores ${e3(V.p[1][2])} and the MODAL reading ${e3(V.p[1][1])}. A greedy tagger takes VERB and is then forced into NOUN "fish": ${e3(G.prob)}.`}</p>
      </>
    ),
    stage: at(1, <MiscViterbiMovie start="greedy" />),
    takeaway: 'Transitions × emissions; greedy commits to VERB at "can" and pays later.',
  },
  {
    title: 'Viterbi keeps every option alive',
    body: (
      <>
        <p>Viterbi stores, for each word and each tag, the best path ending there, plus a back-pointer. The stage fills the real 3 × 4 table; sphere size is the log of the cell's probability.</p>
        <Tex block>{String.raw`\delta_i(t) = \max_{q}\, \delta_{i-1}(q)\, a(t\mid q)\; e(w_i\mid t)`}</Tex>
        <p>{`The MODAL path continues to VERB "fish" with ${e3(V.prob)}, which beats the greedy ${e3(G.prob)}: PRON MODAL VERB. Cost is O(nT²): 3 words × 16 transitions, not 4³ sequences. Drop P(fish | VERB) to 0.05 and Viterbi agrees with greedy (${V2.path.map((p) => MISC_TAGS[p]).join(' ')}).`}</p>
        <p>Real code adds log probabilities: products of many 0.1s underflow to exactly zero on long sentences.</p>
      </>
    ),
    stage: at(2, <MiscViterbiMovie start="viterbi" />),
    takeaway: 'Best path per tag per word; O(nT²) instead of Tⁿ; sum logs.',
  },
  {
    title: 'NER with BIO tags',
    body: (
      <>
        <p>Named entity recognition is the same sequence labelling with the BIO scheme: B- begins an entity, I- continues it, O is outside. Decoding turns the tags back into spans (start, end, label).</p>
        <p>{`The model tags "Babbage" as O. Token accuracy is still ${NER.acc.toFixed(3)}. But the predicted span "Charles" does not equal the gold "Charles Babbage": one false positive and one false negative, so span F1 is ${NER.f1.toFixed(2)}. Flip it to I-PER and F1 becomes 1.0.`}</p>
        <p>CRFs and BiLSTM-CRF or transformer-CRF taggers decode with the same Viterbi recursion over richer features.</p>
      </>
    ),
    stage: at(3, <MiscNerMovie />),
    takeaway: 'Score NER by exact spans; token accuracy hides broken entities.',
  },
  {
    title: 'Parsing, and when to skip all this',
    body: (
      <>
        <p><b>Constituency parsing</b> nests phrases (NP, VP); <b>dependency parsing</b> links each word to one head, a tree rooted at the main verb, which exposes who did what to whom directly.</p>
        <p>Keep a small NER model when you extract names, IDs and dates from millions of messages: it is cheaper and more consistent than an LLM call. Do not pre-stem text you feed to a transformer, and use dense embeddings for semantic search.</p>
      </>
    ),
    stage: at(4, <MiscNerMovie />),
    takeaway: 'Dependency trees for extraction; small taggers for volume; LLMs for open schemas.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does greedy tagging fail on "they can fish"?</dt><dd>It commits to VERB for "can" from local scores; the better MODAL path only wins after "fish" is seen.</dd></dl>
        <dl className="lsn-qa"><dt>What is Viterbi's complexity?</dt><dd>O(nT²) time, O(nT) memory, versus Tⁿ for brute force.</dd></dl>
        <dl className="lsn-qa"><dt>Why log probabilities?</dt><dd>Products underflow to zero on long sequences; log turns them into sums and keeps the argmax.</dd></dl>
        <dl className="lsn-qa"><dt>Why is NER scored by span F1?</dt><dd>A partially tagged entity is unusable; span matching counts it as both a false positive and a false negative.</dd></dl>
        <dl className="lsn-qa"><dt>Stemming vs lemmatization?</dt><dd>Rule-based suffix stripping versus dictionary base form that usually needs the POS tag.</dd></dl>
      </>
    ),
    stage: at(5, <MiscViterbiMovie start="viterbi" />),
    takeaway: 'HMM, Viterbi, BIO, span F1, dependency trees.',
  },
];

export default function LcClassicalNlp({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
