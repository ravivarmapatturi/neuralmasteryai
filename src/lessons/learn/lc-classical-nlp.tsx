import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BowMovie, NgramMovie, TfIdfMovie, TokensMovie } from '../three/learn/CnlpMoviesA';
import { EmbedMovie, NbMovie, SkipMovie, SmoothMovie } from '../three/learn/CnlpMoviesB';
import { BoardMovie, BpeMovie, EvalMovie, HmmMovie } from '../three/learn/CnlpMoviesC';
import {
  ALL_PATHS, BOW, BPE, BPE_NEW, BPE_SEG, BPE_SEG2, CONF, CTOT, DF, DOCS, GREEDY, HELD, HELD_PRED, IDF, LM_A, LM_C, N, NB_H, NB_POST, NER, N_PATHS, PA, PC, PPL_C, PPL_D, PPL_UNIFORM, SG, SIMS,
  SP_GOLD, SP_PRED, STEM_DEMO, TFIDF_COS, TF_EX, TOKENS, TOK_STEP, TAGS, V, VIT, VLM, cB, cU, n2, n3, n4, sim, vi, WCOUNT, COOC_ROW, TFIDF, norm, pw, sci,
} from '../three/learn/cnlpStoryData';

const FLOW = ['Tokens', 'Bag of words', 'TF-IDF', 'Bigram model', 'Smoothing', 'Naive Bayes', 'Co-occurrence', 'Skip-gram', 'Subwords', 'HMM tagging', 'Evaluation', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Classical NLP flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const G = TF_EX[2], PL = TF_EX[1], TH = TF_EX[0];
const dotAB = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const sh13 = dotAB(TFIDF[0], TFIDF[2]);
const [pPos, pNeg] = [NB_H.pos, NB_H.neg];
const va = COOC_ROW('great'), vb = COOC_ROW('loved');
const sgf = (v: number[]) => `(${v.map((x) => n2(x)).join(', ')})`;
const last = BPE.steps[BPE.steps.length - 1];
const miss = SP_GOLD.length - NER.tp;
const wrongHeld = HELD.map((h, i) => ({ h, p: HELD_PRED[i] })).filter((x) => x.h.y !== x.p)[0];

const STEPS: LessonStep[] = [
  {
    title: 'Tokens: cutting text into pieces a program can count',
    body: (
      <>
        <p className="lsn-definition"><b>Classical NLP</b> is language processing built from counts and probabilities, before neural networks. Its first job is always the same: turn a string into a list of <b>tokens</b>, the units everything later counts.</p>
        <p>{`Take one awkward sentence: ${TOK_STEP.s} First lowercase it, so “Who” and “who” are the same word. Then split on spaces. That gives ${TOK_STEP.naive.length} pieces, but three of them still carry punctuation: “dr.”, “who",” and “pm!”. A better rule splits punctuation off while keeping a contraction like “don’t” in one piece, and the result is ${TOK_STEP.tokens.length} tokens. Real tokenisers are just a longer list of such rules.`}</p>
        <p>{`Normalisation goes one step further. Stemming cuts a suffix by rule: “${STEM_DEMO[0].w}” becomes “${STEM_DEMO[0].stem}”, which is not a word, and “${STEM_DEMO[3].w}” stays “${STEM_DEMO[3].stem}” because no suffix matches. Lemmatising looks the word up instead and returns “${STEM_DEMO[0].lemma}” and “${STEM_DEMO[3].lemma}”. Stems are cheap and good enough for search; lemmas need a dictionary.`}</p>
        <p>{`From here on the whole lesson uses one corpus of ${N} made-up movie-review sentences, three positive and three negative. After lowercasing and keeping letters only they hold ${TOKENS} tokens made of ${V} different words, the vocabulary.`}</p>
      </>
    ),
    stage: at(0, <TokensMovie />),
    takeaway: 'Lowercase, split off punctuation, then optionally stem or lemmatise: the corpus is 26 tokens of 12 words.',
  },
  {
    title: 'Bag of words: a sentence as a row of counts',
    body: (
      <>
        <p>{`Pick sentence 2, “${DOCS[1].join(' ')}”. Walk down the vocabulary in alphabetical order and count each word: “the”, “plot”, “was” and “great” appear once, the other ${V - 4} words not at all. Written as a vector that is [${BOW[1].join(', ')}]. This is the <b>bag of words</b>: a sentence turned into ${V} numbers, one per vocabulary word.`}</p>
        <p>{`Do the same for all ${N} sentences and you get a ${N} × ${V} matrix. Most entries are 0, which is why such matrices are stored sparsely. “the” appears in ${DF[vi('the')]} of the ${N} sentences, “great” in ${DF[vi('great')]}; these document frequencies come back in the next step.`}</p>
        <p>The price is that order disappears. “plot was great” and “great was plot” give exactly the same row. Models that read a sentence in order are covered in <a href="/lessons/lc-sequence-models">sequence models</a>, and the model that replaced counting altogether is in <a href="/lessons/lc-attention-transformers">attention and transformers</a>.</p>
      </>
    ),
    stage: at(1, <BowMovie />),
    takeaway: 'A sentence becomes one count per vocabulary word; order is thrown away.',
  },
  {
    title: 'TF-IDF: counts weighted by how telling a word is',
    body: (
      <>
        <p>{`Plain counts treat “the” and “plot” alike. TF-IDF multiplies two things: how often the word is in this sentence, and how rare it is across sentences. For “great” in sentence 2 the term frequency is ${G.c}/${G.len} = ${n2(G.tf)}. It appears in ${G.df} of ${N} sentences, so the inverse document frequency is ln(${N}/${G.df}) = ${n3(G.idf)}. Their product is ${n3(G.tfidf)}.`}</p>
        <Tex block>{String.raw`\mathrm{tfidf}(w,d)=\frac{\text{count of }w\text{ in }d}{\text{length of }d}\times\ln\frac{N}{\mathrm{df}(w)}`}</Tex>
        <p>{`In the same sentence “the” scores only ${n3(TH.tfidf)} because ${TH.df} sentences contain it, and “plot” scores ${n3(PL.tfidf)} because only ${PL.df} do. The rarer a word, the more it says about the sentence it is in. To compare two sentences, take the cosine of their rows: for sentences 1 and 3 the shared words give a dot product of ${n3(sh13)}, the two lengths are ${n3(norm(TFIDF[0]))} and ${n3(norm(TFIDF[2]))}, and the cosine is ${n2(TFIDF_COS.v)}.`}</p>
        <p>{`Be careful reading that number: sentence 1 against the negative sentence 4 gives ${n2(TFIDF_COS.v2)}, almost the same. With six sentences the weights are mostly noise. This is the plain textbook form; smoothed idf variants and the BM25 scoring used in search are in the <a href="/lessons/lc-tf-idf">TF-IDF lesson</a>.`}</p>
      </>
    ),
    stage: at(2, <TfIdfMovie />),
    takeaway: 'tf-idf = (count ÷ length) × ln(N ÷ df): rare words weigh more.',
  },
  {
    title: 'A bigram language model: what word comes next?',
    body: (
      <>
        <p>{`A language model gives a sentence a probability. The simplest one remembers a single previous word. Pad each sentence with a start marker <s> and an end marker </s>, then count. The word “the” appears ${cU('the')} times and is followed by “plot” twice, so the chance of “plot” after “the” is ${cB('the', 'plot')}/${cU('the')} = ${n2(cB('the', 'plot') / cU('the'))}.`}</p>
        <Tex block>{String.raw`P(w_1\dots w_n)=\prod_{i} P(w_i\mid w_{i-1}),\qquad P(w_i\mid w_{i-1})=\frac{\mathrm{count}(w_{i-1}w_i)}{\mathrm{count}(w_{i-1})}`}</Tex>
        <p>{`For “the plot was great” the five factors are ${LM_A.map((r) => `${r.c}/${r.ca}`).join(' × ')}, which multiply to 1/36 = ${n4(PA)}. An <b>n-gram</b> model is this idea with n − 1 words of memory: bigrams use one, trigrams two.`}</p>
        <p>{`Now try “the film was great”. “film” never followed “the” in our six sentences, so P(film | the) = 0/${cU('the')} = 0 and the whole product is 0. A perfectly good sentence is declared impossible, and the next step fixes that.`}</p>
      </>
    ),
    stage: at(3, <NgramMovie />),
    takeaway: 'P(next | previous) = count of the pair ÷ count of the previous word; multiply along the sentence.',
  },
  {
    title: 'Smoothing and perplexity',
    body: (
      <>
        <p>{`The simplest repair is add-one smoothing: pretend every possible pair was seen once more. The model's vocabulary is the ${V} words plus </s>, ${VLM} in all, so P(film | the) becomes (0 + 1)/(${cU('the')} + ${VLM}) = ${n3(LM_C[1].p)}. Do the same for all five factors of “the film was great” and the product is ${sci(PC)}: small, but no longer zero.`}</p>
        <Tex block>{String.raw`P_{\text{add-1}}(w\mid v)=\frac{\mathrm{count}(vw)+1}{\mathrm{count}(v)+|V|}\qquad \mathrm{perplexity}=P(\text{text})^{-1/n}`}</Tex>
        <p>{`To score how well a model fits a sentence, use <b>perplexity</b>: the inverse probability, averaged per token. That sentence has ${LM_C.length} tokens, so its perplexity is (${sci(PC)})^(−1/${LM_C.length}) = ${n2(PPL_C)}. Read it as “about ${Math.round(PPL_C)} equally likely choices at each step”. The sentence the model saw scores ${n2(PPL_D)}, and a model that guesses blindly among ${VLM} words scores ${PPL_UNIFORM}. Lower is better. Smoothing helps, but it takes probability from words that really follow; backing off to shorter contexts, or learning the next word with a network, does better.`}</p>
      </>
    ),
    stage: at(4, <SmoothMovie />),
    takeaway: 'Add one to every count so unseen pairs are not impossible; perplexity = P^(−1/n), lower is better.',
  },
  {
    title: 'Naive Bayes: classify text by counting words per class',
    body: (
      <>
        <p>{`Now use the labels. Count how often each word occurs in positive and in negative sentences. The positive sentences hold ${CTOT.pos} tokens and “great” appears ${WCOUNT.pos[vi('great')]} times in them, so with add-one smoothing P(great | pos) = (${WCOUNT.pos[vi('great')]} + 1)/(${CTOT.pos} + ${V}) = ${n2(pw('great', 'pos'))}. In the negative sentences it never appears: P(great | neg) = (0 + 1)/(${CTOT.neg} + ${V}) = ${n2(pw('great', 'neg'))}.`}</p>
        <p>{`Classify “great plot but slow”. The word “but” is not in the vocabulary, so skip it. Each class starts from its prior, ln(½) = ${n2(pPos.lp)}, and adds the log probability of every word. Positive: ${n2(pPos.lp)} ${pPos.terms.map((t) => `${t.lg < 0 ? '−' : '+'} ${n2(Math.abs(t.lg))}`).join(' ')} = ${n2(pPos.total)}. Negative: ${n2(pNeg.lp)} ${pNeg.terms.map((t) => `${t.lg < 0 ? '−' : '+'} ${n2(Math.abs(t.lg))}`).join(' ')} = ${n2(pNeg.total)}. The higher score wins, so the verdict is positive, with probability ${n2(NB_POST.pos)} against ${n2(NB_POST.neg)} for negative: one strong word each way, and a narrow call.`}</p>
        <Tex block>{String.raw`\hat c=\arg\max_c\Big[\ln P(c)+\sum_{i}\ln P(w_i\mid c)\Big]`}</Tex>
        <p>It is “naive” because it treats words as independent given the class, and it adds logs because multiplying many small numbers underflows. The full treatment, with the Gaussian and discriminant cousins, is in the <a href="/lessons/lc-naive-bayes-lda-qda">naive Bayes, LDA and QDA lesson</a>.</p>
      </>
    ),
    stage: at(5, <NbMovie />),
    takeaway: 'Score = ln prior + Σ ln P(word | class); pick the bigger one.',
  },
  {
    title: 'Co-occurrence: a word is the company it keeps',
    body: (
      <>
        <p>{`So far a word is just a column. To say that two words are alike, describe each by its neighbours. Count, for every word, which words stand directly beside it. “great” sits next to film, was, the and ending, once each; “loved” sits next to film once and “the” twice. As rows over the ${V} vocabulary words these are two vectors.`}</p>
        <p>{`Compare them with cosine similarity. The only places where both are non-zero are “film” (1 × 1) and “the” (1 × 2), so the dot product is ${dotAB(va, vb)}. The lengths are √${dotAB(va, va)} = ${n2(norm(va))} and √${dotAB(vb, vb)} = ${n2(norm(vb))}, which gives ${dotAB(va, vb)} / (${n2(norm(va))} × ${n2(norm(vb))}) = ${n2(sim('great', 'loved'))}.`}</p>
        <Tex block>{String.raw`\cos(\mathbf a,\mathbf b)=\frac{\mathbf a\cdot\mathbf b}{\lVert\mathbf a\rVert\,\lVert\mathbf b\rVert}`}</Tex>
        <p>{`Ranking every pair, the top two are “${SIMS[0].a}” and “${SIMS[0].b}” at ${n2(SIMS[0].s)} and “${SIMS[1].a}” and “${SIMS[1].b}” at ${n2(SIMS[1].s)}. Six sentences are far too few to learn meaning (${n2(sim('boring', 'great'))} for the opposite words “boring” and “great” is high), so treat these as the mechanism, not the result: real embeddings use millions of sentences. Each row here has ${V} numbers; shrinking it to a few dozen is what the next step learns directly.`}</p>
      </>
    ),
    stage: at(6, <EmbedMovie />),
    takeaway: 'Describe a word by its neighbours; cosine of two such vectors measures how alike they are.',
  },
  {
    title: 'Skip-gram: learn the vectors by predicting neighbours',
    body: (
      <>
        <p>{`Skip-gram turns the same idea into training. For “the plot was great” with a window of one, every word is paired with each neighbour: (the, plot), (plot, the), (plot, was), (was, plot), (was, great), (great, was). The task: given the centre word, give high probability to the word beside it. Each word has two small vectors, one for when it is the centre (u) and one for when it is a neighbour (v). Ours are set by hand to two numbers each; a real model starts random.`}</p>
        <p>{`Take the fifth pair, (was, great). The centre vector is u = ${sgf(SG.u)}. Its dot product with each neighbour vector gives a score (${SG.z.map((z) => n2(z)).join(', ')} for the six words), and the softmax of those scores is the probability of each word being the neighbour: P(great | was) = ${n2(SG.e[SG.jt])} / ${n2(SG.sumE)} = ${n3(SG.p[SG.jt])}, hardly better than chance (1/6 = 0.167).`}</p>
        <Tex block>{String.raw`P(o\mid c)=\frac{e^{\,\mathbf v_o\cdot\mathbf u_c}}{\sum_{w}e^{\,\mathbf v_w\cdot\mathbf u_c}}`}</Tex>
        <p>{`The error for each word is its probability minus the target (1 for “great”, 0 for the rest), so for “great” it is ${n3(SG.err[SG.jt])}. Adding up error × v gives the gradient ${sgf(SG.gu)}, and one step with learning rate 0.5 moves u to ${sgf(SG.u2)}; each neighbour vector v is nudged the same way, by error × u. The probability of “great” after “was” rises from ${n3(SG.p[SG.jt])} to ${n3(SG.p2[SG.jt])}. Repeat over millions of pairs and words with similar neighbours end up with similar vectors. Real implementations avoid summing over the whole vocabulary by contrasting the true neighbour with a few random words (negative sampling). Where this leads, vectors that depend on the whole sentence, is in <a href="/lessons/lc-attention-transformers">attention and transformers</a>.`}</p>
      </>
    ),
    stage: at(7, <SkipMovie />),
    takeaway: 'Predict the neighbour with a softmax over dot products; the gradient step pulls the vectors together.',
  },
  {
    title: 'Subwords: byte-pair merges',
    body: (
      <>
        <p>{`Whole words fail on new ones, and letters make sequences long. Byte-pair encoding finds a middle path by counting. Start with a small made-up word list, low ×5, lower ×2, newest ×6, widest ×3, each split into letters plus an end mark “_”. Count every pair of neighbouring symbols, weighted by word frequency: e+s occurs in newest and widest, 6 + 3 = ${BPE.steps[0].count}; l+o occurs in low and lower, 5 + 2 = 7. The top pair, e+s, becomes one symbol “es”.`}</p>
        <p>{`Repeat. Each round the best pair is merged: ${BPE.steps.map((s) => `${s.pair[0]}+${s.pair[1]}`).join(', ')}. (Ties are broken A to Z.) After ${BPE.steps.length} merges the common endings and stems are single symbols: ${last.segs.map((s) => s.sym.join(' ')).join(' | ')}.`}</p>
        <p>{`The list of merges is the whole model. To split a word never seen, “${BPE_NEW}”, start from its letters and apply the merges in order: it becomes ${BPE_SEG.final.join(' + ')}. “newer”, which needs a merge we did not learn, falls back to ${BPE_SEG2.final.join(' ')}. Nothing is ever unknown, and frequent strings stay short. This is the idea behind the tokenisers of modern language models.`}</p>
      </>
    ),
    stage: at(8, <BpeMovie />),
    takeaway: 'Merge the most frequent neighbouring pair again and again; new words split into known pieces.',
  },
  {
    title: 'Tagging a sentence: HMMs and Viterbi',
    body: (
      <>
        <p>{`Part-of-speech tagging labels each word with its role. “can” is a modal in “they can fish” and a noun in “a can of fish”, so each word's tag depends on its neighbours. A hidden Markov model scores a tag sequence with two tables: how likely a tag starts or follows another tag, and how likely a tag is to produce a word. We use ${TAGS.length} tags and a three-word sentence; the probabilities are set by hand.`}</p>
        <p>{`Fill a table with one column per word and one row per tag. Column 1: PRON × “they” is ${n2(VIT.p[0][0])}. At “can”, the MODAL cell is ${n2(VIT.p[0][0])} × ${n2(0.4)} × ${n2(0.2)} = ${n4(VIT.p[1][1])}, and the VERB cell is ${n2(VIT.p[0][0])} × ${n2(0.49)} × ${n2(0.3)} = ${n4(VIT.p[1][2])}. At “fish” the best path ends in VERB via MODAL, ${n4(VIT.p[2][2])}, beating NOUN via VERB, ${n4(VIT.p[2][3])}. That is the <b>Viterbi</b> algorithm: keep only the best path into each cell, plus a pointer back.`}</p>
        <Tex block>{String.raw`\delta_i(t)=\max_{q}\,\delta_{i-1}(q)\,a(t\mid q)\,e(w_i\mid t)`}</Tex>
        <p>{`Following the pointers back gives ${VIT.path.map((t, i) => `${['they', 'can', 'fish'][i]}/${TAGS[t]}`).join(' ')}. Picking the best tag word by word fails: at “can” it takes VERB (${n4(VIT.p[1][2])} against ${n4(VIT.p[1][1])}), is forced into NOUN for “fish”, and ends at ${n4(GREEDY.prob)}, less than ${n4(VIT.prob)}. The table needs ${3} × ${TAGS.length}² steps, not all ${N_PATHS} paths (${ALL_PATHS.length} with non-zero probability). Real code adds logs instead of multiplying. Named-entity tagging uses the same machinery with begin/inside/outside labels; the neural sequence taggers that replaced hand-set tables are in <a href="/lessons/lc-sequence-models">sequence models</a>.`}</p>
      </>
    ),
    stage: at(9, <HmmMovie />),
    takeaway: 'Keep the best path into each (word, tag) cell and a back-pointer; greedy per-word choices can lose.',
  },
  {
    title: 'Evaluation: precision, recall and F1',
    body: (
      <>
        <p>{`Accuracy hides the kinds of mistake. For entities the unit is the whole span. Gold has ${SP_GOLD.length} spans (two people, a place, a date); the model gets “Charles Babbage” as just “Charles”. That span does not match exactly, so it counts once as a wrong prediction and once as a miss: ${NER.tp} exact matches out of ${SP_PRED.length} predicted gives precision ${n2(NER.prec)}, out of ${SP_GOLD.length} gold gives recall ${n2(NER.rec)}, and F1 = 2PR/(P + R) = ${n2(NER.f1)}. Token accuracy is ${NER.nRight}/${NER.nTok} = ${n2(NER.acc)}, which looks better and hides the broken entity.`}</p>
        <Tex block>{String.raw`P=\frac{TP}{TP+FP}\qquad R=\frac{TP}{TP+FN}\qquad F_1=\frac{2PR}{P+R}`}</Tex>
        <p>{`The same numbers for the text classifier, on ${HELD.length} sentences it never saw: it called ${CONF.tp + CONF.fp} positive and ${CONF.tp} of those were right, so precision is ${CONF.tp}/${CONF.tp + CONF.fp} = ${n2(CONF.prec)}; it found all ${CONF.tp + CONF.fn} real positives, so recall is ${n2(CONF.rec)}; F1 is ${n2(CONF.f1)}. Its one error, “${wrongHeld.h.text}”, is truly ${wrongHeld.h.y} but “great” outvoted “terrible”. Always score on held-out text, and with six test sentences read every number as a rough guide.`}</p>
      </>
    ),
    stage: at(10, <EvalMovie />),
    takeaway: 'Precision = right ÷ predicted, recall = right ÷ real; score entities by exact span.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What are tokenisation, stemming and lemmatisation?</dt><dd>{`Tokenisation cuts text into units (${TOK_STEP.s} gives ${TOK_STEP.tokens.length}). Stemming strips suffixes by rule (“${STEM_DEMO[0].w}” to “${STEM_DEMO[0].stem}”); lemmatising uses a dictionary (“${STEM_DEMO[3].w}” to “${STEM_DEMO[3].lemma}”).`}</dd></dl>
        <dl className="lsn-qa"><dt>What does a bag of words lose?</dt><dd>{`Order. “plot was great” and “great was plot” give the same ${V}-number row.`}</dd></dl>
        <dl className="lsn-qa"><dt>Compute a tf-idf weight.</dt><dd>{`(count ÷ length) × ln(N ÷ df). “great” in sentence 2: ${n2(G.tf)} × ln(${N}/${G.df}) = ${n3(G.tfidf)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why smooth an n-gram model?</dt><dd>{`An unseen pair gives probability 0 and zeroes the whole sentence. Add-one made P(film | the) ${n3(LM_C[1].p)} and the sentence ${sci(PC)}, perplexity ${n2(PPL_C)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why naive Bayes adds logs.</dt><dd>{`Products of many small probabilities underflow. Scores ${n2(pPos.total)} against ${n2(pNeg.total)} pick positive with probability ${n2(NB_POST.pos)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do embeddings come from counting or predicting?</dt><dd>{`Count neighbours and compare rows by cosine (great and loved: ${n2(sim('great', 'loved'))}), or train vectors to predict neighbours: one step moved P(great | was) from ${n3(SG.p[SG.jt])} to ${n3(SG.p2[SG.jt])}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does byte-pair encoding do?</dt><dd>{`Repeatedly merges the most frequent neighbouring pair. After ${BPE.steps.length} merges “${BPE_NEW}” splits as ${BPE_SEG.final.join(' + ')}; an unseen word falls back to smaller pieces.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why Viterbi instead of greedy tagging?</dt><dd>{`Greedy committed to VERB at “can” and ended at ${n4(GREEDY.prob)}; Viterbi's best path scores ${n4(VIT.prob)}. It costs n × T² rather than Tⁿ.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why score NER by span, and what is F1?</dt><dd>{`One wrong tag broke an entity: token accuracy ${n2(NER.acc)} but span F1 ${n2(NER.f1)}. F1 is the harmonic mean of precision and recall; our classifier got ${n2(CONF.f1)}.`}</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: 'Count, weight, smooth, classify, embed, split into subwords, tag, and score every step on text the model has not seen.',
  },
];

void IDF; void miss; void pw;
export default function LcClassicalNlp({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
