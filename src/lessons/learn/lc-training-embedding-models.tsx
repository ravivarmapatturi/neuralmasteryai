import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { InfoMovie, NormMovie, PoolMovie, TauMovie } from '../three/learn/TembMovies1';
import { HardMovie, IbMovie, MatMovie, RunMovie } from '../three/learn/TembMovies2';
import { DomMovie, EvalMovie, StMovie } from '../three/learn/TembMovies3';
import {
  ARMS, B, C, D, DOMAIN, E_DCG, E_DISC, E_IDCG, E_MRR, E_NDCG, EX, H_BOTH, H_FALSE, H_HARD, H_RANDOM, I_E, I_LOSS, I_P, I_PUSH, M_K, N_QN, IB, INIT, MRL, N_ROWS, PLAIN, P_MEAN, QUANT, SEEDS, ST_FORMS, TAUS, TAU, f2, f3, f4, nt, pc, vec,
} from '../three/learn/tembStoryData';

const FLOW = ['Pooling', 'Cosine', 'InfoNCE', 'Temperature', 'In-batch', 'Hard negatives', 'Seeded runs', 'Matryoshka', 'Evaluation', 'Domain', 'Storage', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Training embedding models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const R = ARMS.random, N = ARMS.naive, M = ARMS.margin, O = ARMS.oracle;
const [NA, NB] = N_ROWS;

const STEPS_: LessonStep[] = [
  {
    title: 'Pooling: many token vectors become one',
    body: (
      <>
        <p className="lsn-definition"><b>Pooling</b> turns the per-token vectors an encoder produces into a single vector for the whole text. The three common choices are the mean of all positions, the vector at the first position ([CLS]) and the vector at the last position.</p>
        <p><b>In plain words:</b> the search needs one point per text, but the model gives one point per word, so something has to decide how to combine them.</p>
        <p>{`Five positions of "[CLS] reset my password [EOS]", each with 3 made-up numbers. The mean adds the five vectors, (2.3, 1.8, 2.0), and divides by 5: ${vec(P_MEAN)}. [CLS] pooling just takes the first row, (0.2, 0.8, 0.1); last-token pooling takes the last, (0.4, 0.5, 0.6). One sentence, three different vectors. Padding matters for the mean: if the batch pads this sentence with two empty slots, the sum is still divided by 5, because the mask says which positions are real; dividing by 7 would shrink the vector to (0.33, 0.26, 0.29) and change every cosine that uses it.`}</p>
        <p>{`Which one is right depends on how the model was trained. Encoder models built for embeddings usually use the mean or [CLS]; language models turned into embedders usually take the last token, since with causal attention only that position has read the whole text. Queries and documents must be pooled the same way, with the pooling the model was trained with. The cost of a bi-encoder against a cross-encoder is worked in `}<LL to="lc-search-learning-to-rank">search and learning to rank</LL>{`, and the reason raw encoder vectors need this training at all is on the `}<L to="deep-learning/bert">BERT page</L>.</p>
      </>
    ),
    stage: at(0, <PoolMovie />),
    takeaway: `One sentence, three vectors: mean ${vec(P_MEAN)}, [CLS] (0.2, 0.8, 0.1), last token (0.4, 0.5, 0.6); padding is masked, not counted.`,
  },
  {
    title: 'Normalisation and cosine',
    body: (
      <>
        <p>{`A query vector q = ${vec(P_MEAN)} has length √(0.2116 + 0.1296 + 0.16) = ${f4(N_QN)}. Two made-up documents: A = (0.5, 0.4, 0.3), short, and B = (1.6, 0.2, 1.4), long. The dot products are q·A = ${f3(NA.dot)} and q·B = ${f3(NB.dot)}, so a raw dot product ranks B first. Divide each by the two lengths and the cosines are ${f3(NA.cos)} for A and ${f3(NB.cos)} for B: A points almost exactly the way the query does, and B only scored high because it is long.`}</p>
        <Tex block>{String.raw`\cos(a,b)=\frac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert}=\hat a\cdot\hat b`}</Tex>
        <p>{`That is why embedding models normalise. After dividing every vector by its length they sit on the surface of a sphere, a plain dot product equals the cosine, and for unit vectors the squared distance between two of them is 2 − 2 cos, so nearest-by-distance, highest-dot and highest-cosine all return the same neighbours. A single index can then serve any of the three. Scaling document A by 1, 2 and 5 gives dots of 0.494, 0.988 and 2.47 but the same cosine each time, which is the point: length should not decide relevance.`}</p>
      </>
    ),
    stage: at(1, <NormMovie />),
    takeaway: `Raw dot ranks the long document first (${f3(NB.dot)} against ${f3(NA.dot)}); cosine ranks the better-aligned one first (${f3(NA.cos)} against ${f3(NB.cos)}).`,
  },
  {
    title: 'InfoNCE on one query, by hand',
    body: (
      <>
        <p className="lsn-definition"><b>InfoNCE</b> is a softmax over similarities: the query must pick its own document out of a list that also holds negatives. Its loss is minus the log of the probability it gave the right one.</p>
        <p>{`One query, one positive and three negatives, with made-up cosines 0.62, 0.55 (a hard negative), 0.20 and −0.10, and τ = 0.05. Dividing by τ gives logits 12.4, 11, 4 and −2. Shifted so the largest is 1, the exponentials are ${I_E.map((e) => nt(e, 4)).join(', ')}; they sum to ${f4(I_E.reduce((a, b) => a + b, 0))}, so the positive gets 1 / ${f4(I_E.reduce((a, b) => a + b, 0))} = ${f4(I_P[0])} and the loss is −ln ${f4(I_P[0])} = ${f4(I_LOSS)}. The push on each logit is its probability, minus 1 for the positive: ${f3(I_PUSH[0])} on the positive, +${f3(I_PUSH[1])} on the hard negative and ${f4(I_PUSH[2])} and ${f4(I_PUSH[3])} on the other two. The loss is spent almost entirely on the one negative that was close.`}</p>
        <Tex block>{String.raw`\mathcal{L}=-\ln\frac{e^{s_+/\tau}}{e^{s_+/\tau}+\sum_j e^{s_j/\tau}}`}</Tex>
        <p>{`With all four tied the loss is ln 4 = 1.3863, and it falls toward 0 as the positive pulls ahead. The same loss on one row of a similarity grid, and what batch size does to it, is worked in `}<LL to="lc-advanced-architectures">advanced architectures</LL>{`; this lesson goes on to how the negatives are chosen.`}</p>
      </>
    ),
    stage: at(2, <InfoMovie />),
    takeaway: `Cosines 0.62 / 0.55 / 0.20 / −0.10 at τ = 0.05: p(positive) ${f4(I_P[0])}, loss ${f4(I_LOSS)}; the hard negative takes the push.`,
  },
  {
    title: 'What the temperature does',
    body: (
      <>
        <p>{`Keep the same four cosines and change only τ. At τ = 1 the logits are the cosines themselves, the positive gets only ${f3(TAUS[0].p[0])} and the loss is ${f3(TAUS[0].loss)}: cosines live between −1 and 1, so the softmax cannot become confident. At τ = 0.2 it is ${f3(TAUS[2].p[0])}; at 0.05, ${f3(TAUS[4].p[0])}; at 0.02, ${f3(TAUS[5].p[0])}. A small τ stretches the gaps.`}</p>
        <p>{`The second effect is where the gradient goes. Of everything pushed onto the negatives, the hard one's share is ${f3(TAUS[0].hardShare)} at τ = 1, ${f3(TAUS[2].hardShare)} at 0.2 and ${f4(TAUS[4].hardShare)} at 0.05. Large τ treats all negatives alike; small τ listens only to the nearest one. That is a trade, not a free gain: a small τ also makes the loss obey a single mislabelled negative, which the next step is about. Typical embedding models use something between 0.02 and 0.1, or learn τ as one more number during training.`}</p>
      </>
    ),
    stage: at(3, <TauMovie />),
    takeaway: `Same cosines: p(positive) ${f2(TAUS[0].p[0], 2)} at τ 1 to ${f2(TAUS[5].p[0], 2)} at τ 0.02; the hard negative's share of the push goes from ${f2(TAUS[0].hardShare, 2)} to ${f3(TAUS[4].hardShare)}.`,
  },
  {
    title: 'In-batch negatives: counting them',
    body: (
      <>
        <p>{`Take a batch of 4 pairs. Encoding costs 4 queries plus 4 documents, 8 forward passes. One matrix product gives all 4 × 4 = 16 similarities. The 4 on the diagonal are positives; the other 4 × 3 = 12 are negatives, three for each query, for free: document 2 is a wrong answer for query 1 simply because it belongs to someone else. Row 1 is a 4-way choice, and if everything ties the loss is ln 4. Getting 7 explicit negatives per query instead would need 4 × (1 + 7) + 4 = 36 passes to produce 28 negatives, against 8 passes for 12.`}</p>
        <p>{`The count grows quickly: B = 32 gives 31 negatives per query and ${IB[1].off} off-diagonal cells; B = 4096 gives 4095 per query and ${IB[4].off.toLocaleString('en-US')} cells, a grid of only ${f2(IB[4].mb, 0)} MB in float32. The grid is cheap; what limits the batch is the memory for encoding all 8192 texts with gradients. One caution: if two pairs in a batch answer the same need, each is a false negative for the other. In the seeded runs below every batch holds ${B} different classes for that reason. The in-batch softmax for recommenders, with its popularity correction, is in `}<LL to="lc-deep-recommenders">deep recommenders</LL>.</p>
      </>
    ),
    stage: at(4, <IbMovie />),
    takeaway: `4 pairs: 8 passes, 16 cells, 4 positives, 12 negatives; B = 4096 gives 4095 negatives per query from a ${f2(IB[4].mb, 0)} MB grid.`,
  },
  {
    title: 'Hard negatives, and the false negative inside them',
    body: (
      <>
        <p className="lsn-definition"><b>A hard negative</b> is a wrong document the model currently scores close to the query. It teaches more than a random one, because random negatives soon become trivial.</p>
        <p>{`One query, "How do I reset my password?", whose positive scores 0.66; τ = 0.05, all scores made up. Against two easy negatives (0.30 and 0.05) the positive gets p = ${f3(H_RANDOM.p[0])} and the loss is ${f4(H_RANDOM.loss)}: almost nothing left to learn. Against a hard negative, "Forgot your username? Email support", at 0.58, p = ${f3(H_HARD.p[0])} and the loss is ${f4(H_HARD.loss)}. Now the trap: a candidate "Change your password under Settings" scores 0.71, above the positive, because it also answers the question. Treated as a negative it gives p(positive) = ${f3(H_FALSE.p[0])}, loss ${f4(H_FALSE.loss)}, and takes ${f3(H_FALSE.p[1])} of the push, which drives a correct answer away from the query.`}</p>
        <p>{`A simple guard needs no labels: skip any candidate that scores within 0.05 of the positive or above it. That keeps the 0.58 one and drops the 0.71 one, giving loss ${f4(H_HARD.loss)} instead of ${f4(H_BOTH.loss)} with both. Other guards are skipping the top few ranks, checking candidates with a stronger model, or filtering by labels where they exist. The cost of ignoring this is measured in the next step.`}</p>
      </>
    ),
    stage: at(5, <HardMovie />),
    takeaway: `Easy negatives: loss ${f3(H_RANDOM.loss)}. Hard: ${f3(H_HARD.loss)}. A right answer used as a negative: ${f3(H_FALSE.loss)} and a wrong push; a margin rule drops it.`,
  },
  {
    title: 'A tiny encoder trained both ways',
    body: (
      <>
        <p>{`The seeded world: 8 topics with 6 sub-topics each, so ${C} classes; a text is 10 tokens drawn from a 296-token vocabulary, some from its topic, some from its class, most shared noise. A query and its document are two independent texts of the same class. The encoder is a lookup table with ${D} numbers per token, mean-pooled and normalised, trained with InfoNCE (B = ${B}, τ = ${TAU}, 300 steps). One held-out query of class 15 as an example: before training its cosines with its own document, a same-topic document and another topic's are ${EX.before.map((v) => f2(v, 2)).join(', ')} and it ranks its own document number ${EX.rankBefore} of ${C}; after in-batch training they are ${EX.random.map((v) => f2(v, 2)).join(', ')} and rank ${EX.rankRandom}; with a mined negative, ${EX.margin.map((v) => f2(v, 2)).join(', ')} and rank ${EX.rankMargin}. The picture shows those three cosines before and after.`}</p>
        <p>{`Averaged over ${SEEDS} worlds and 960 held-out queries each, recall@1 against ${C} documents is ${pc(INIT.m, 1)} untrained (chance 2.1%), ${pc(R.r1.m, 1)} ± ${pc(R.r1.sd, 1)} with in-batch negatives only, ${pc(M.r1.m, 1)} ± ${pc(M.r1.sd, 1)} when each query also gets a mined negative that must score below its positive, and ${pc(O.r1.m, 1)} ± ${pc(O.r1.sd, 1)} when mining uses the class labels. Mining the nearest document with no guard did worse than not mining: ${pc(N.r1.m, 1)}, below the plain run in all ${SEEDS} worlds, because ${pc(N.fn.m)} of what it picked was a document of the query's own class. The textbook effect shows, but modestly: a few points at the top rank, none at the top five (${pc(R.r5.m)} for all arms). This is a lookup-table encoder on synthetic text, so the size of the gain should not be carried over to real models.`}</p>
      </>
    ),
    stage: at(6, <RunMovie />),
    takeaway: `Recall@1 over ${C} documents: untrained ${pc(INIT.m, 1)}, in-batch ${pc(R.r1.m, 1)}, nearest-mined ${pc(N.r1.m, 1)}, margin-mined ${pc(M.r1.m, 1)}, label-mined ${pc(O.r1.m, 1)}.`,
  },
  {
    title: 'Matryoshka: using only the first numbers',
    body: (
      <>
        <p>{`A query and a document with 8 made-up numbers each. Using all 8 the dot product is ${f3(M_K[2].dotRaw)}, the lengths ${f3(M_K[2].qn)} and ${f3(M_K[2].dn)}, so the cosine is ${f3(M_K[2].cos)}. Keep only the first 4 and divide by the new lengths (${f3(M_K[1].qn)} and ${f3(M_K[1].dn)}): the cosine becomes ${f3(M_K[1].cos)}. Keep 2: ${f3(M_K[0].cos)}. A cut vector is no longer unit length, so it is re-normalised, and the same pair can look more or less similar at each size. One pair proves little; what matters is whether the ranking survives, so the seeded runs ask that. A Matryoshka-trained model adds the same InfoNCE loss on the first 2, 4, 8 and all ${D} numbers, so each prefix is a usable embedding by itself.`}</p>
        <p>{`Recall@1 against the number of numbers kept, in ${SEEDS} worlds: with 2 numbers an ordinary model reaches ${pc(PLAIN[0].m, 1)} and the Matryoshka one ${pc(MRL[0].m, 1)}; with 4, ${pc(PLAIN[1].m, 1)} against ${pc(MRL[1].m, 1)}; with 8, ${pc(PLAIN[2].m, 1)} against ${pc(MRL[2].m, 1)}; with all ${D}, ${pc(PLAIN[3].m, 1)} against ${pc(MRL[3].m, 1)}, level. The Matryoshka model is better at every width short of the full one. The practical use is storage and speed: search with the first 256 numbers and keep the rest for a re-rank.`}</p>
      </>
    ),
    stage: at(7, <MatMovie />),
    takeaway: `Truncation keeps recall only if trained for it: 4 numbers ${pc(PLAIN[1].m)} ordinary against ${pc(MRL[1].m)} Matryoshka; at ${D} numbers level.`,
  },
  {
    title: 'Evaluation: recall@k, MRR and nDCG by hand',
    body: (
      <>
        <p>{`One query, ten ranked documents, relevant ones at ranks 2, 5 and 9 (made up). Recall@k is the share of the 3 relevant documents inside the top k: 0/3 at k = 1, 1/3 at 3, 2/3 at 5, 3/3 at 10. Precision@5 is 2/5 = 0.4. MRR looks only at the first hit, rank 2, so 1/2 = ${nt(E_MRR)}. nDCG discounts a hit at rank r by 1 / log2(r + 1): rank 2 gives ${f4(E_DISC(2))}, rank 5 gives ${f4(E_DISC(5))}, rank 9 gives ${f4(E_DISC(9))}; the sum is DCG = ${f4(E_DCG)}. The ideal order puts the three at ranks 1, 2 and 3 for 1 + ${f4(E_DISC(2))} + ${f4(E_DISC(3))} = ${f4(E_IDCG)}, so nDCG = ${f4(E_DCG)} / ${f4(E_IDCG)} = ${f3(E_NDCG)}.`}</p>
        <p>{`Pick the metric for the job: recall@k for a first-stage search whose results a reranker will read, MRR for questions with one right answer, nDCG when order and grades of relevance matter. In the seeded runs (in-batch training) recall@1 is ${pc(R.r1.m, 1)}, recall@5 ${pc(R.r5.m, 1)} and MRR ${f3(R.mrr.m)}. Always evaluate on queries and documents the model has not trained on, and on your own data: a benchmark average hides the domain where you will use it.`}</p>
      </>
    ),
    stage: at(8, <EvalMovie />),
    takeaway: `Relevant at ranks 2, 5, 9: recall@5 2/3, MRR ${nt(E_MRR)}, DCG ${f4(E_DCG)} over ideal ${f4(E_IDCG)} = nDCG ${f3(E_NDCG)}.`,
  },
  {
    title: 'Fine-tuning for a domain: the gain and the cost',
    body: (
      <>
        <p>{`The seeded domain test: a general model is trained on topics 0 to 5 only (36 classes) and never sees topics 6 and 7, 12 classes with 64 tokens of their own. A domain query therefore has several tokens whose rows are still random, and the card counts them for one example. Before any fine-tuning, domain queries find their document ${pc(DOMAIN.before.dom.m, 1)} of the time among all 48 (chance 2.1%). After 100 steps on domain pairs with a small learning rate, ${pc(DOMAIN.ftDomain.dom.m, 1)}. General queries went from ${pc(DOMAIN.before.gen.m, 1)} to ${pc(DOMAIN.ftDomain.gen.m, 1)}, a drop inside the spread of the worlds, so this toy shows no forgetting. Mixing general batches into every second step gave ${pc(DOMAIN.ftMixed.dom.m, 1)} on the domain and ${pc(DOMAIN.ftMixed.gen.m, 1)} on general queries: it protected a number that did not need protecting here and gave up some gain.`}</p>
        <p>{`The gain is large because the base had no signal on the new words; a real model knows many of them already, so expect less, and expect forgetting to be a real concern (not tested here). One cost is certain: new weights make new vectors, so every stored document must be embedded again before queries can be compared with it. Building the pairs, the choice between MNRL and CoSENT losses, forgetting guards and the re-indexing plan are the subject of the `}<L to="training-fine-tuning/fine-tuning-embedding-models">fine-tuning embedding models</L> page.</p>
      </>
    ),
    stage: at(9, <DomMovie />),
    takeaway: `Domain recall@1 ${pc(DOMAIN.before.dom.m)} to ${pc(DOMAIN.ftDomain.dom.m)}; general ${pc(DOMAIN.before.gen.m)} to ${pc(DOMAIN.ftDomain.gen.m)} (no forgetting seen here); new weights mean re-embedding everything.`,
  },
  {
    title: 'Storage: vectors, bytes and quantisation',
    body: (
      <>
        <p>{`The bill for 100 million documents of 1,024 numbers each (assumed sizes): float32 is 1,024 × 4 = 4,096 bytes per vector, ${f2(ST_FORMS[0].gb, 1)} GB in all. Float16 halves it to ${f2(ST_FORMS[1].gb, 1)} GB, int8 gives ${f2(ST_FORMS[2].gb, 1)} GB, and one bit per number is 128 bytes per vector, ${f2(ST_FORMS[3].gb, 1)} GB. Keeping only 256 numbers of a Matryoshka model in int8 is ${f2(ST_FORMS[4].gb, 1)} GB, and as bits ${f2(ST_FORMS[5].gb, 1)} GB. Ids, the index graph and the documents themselves come on top.`}</p>
        <p>{`Smaller codes cost recall. In the toy, ${D} numbers at float scored ${pc(QUANT.fp.m, 1)} recall@1, int8 with a cosine ${pc(QUANT.int8.m, 1)} and the sign of each number ${pc(QUANT.bin.m, 1)}; with only ${D} bits, binary has very little to work with, and real codes of hundreds of bits keep far more, so the toy shows the direction, not the size. A common practice is to search the compact codes and re-rank a short list with the full vectors. Below a few million vectors the full-precision index is only a few gigabytes and rarely worth the trouble.`}</p>
      </>
    ),
    stage: at(10, <StMovie />),
    takeaway: `100M × 1,024: float32 ${f2(ST_FORMS[0].gb, 0)} GB, int8 ${f2(ST_FORMS[2].gb, 0)} GB, bits ${f2(ST_FORMS[3].gb, 1)} GB; toy recall ${pc(QUANT.fp.m)} float, ${pc(QUANT.int8.m)} int8, ${pc(QUANT.bin.m)} binary.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you get one vector from token vectors?</dt><dd>Pool: mean over the real positions, the [CLS] vector, or the last token. Use the one the model was trained with for both queries and documents.</dd></dl>
        <dl className="lsn-qa"><dt>Why normalise and use cosine?</dt><dd>A raw dot rewards length: in the example B scored {f3(NB.dot)} against {f3(NA.dot)} for A, while by cosine A won, {f3(NA.cos)} to {f3(NB.cos)}. On unit vectors dot, cosine and distance agree.</dd></dl>
        <dl className="lsn-qa"><dt>Write InfoNCE and say what τ does.</dt><dd>Minus the log of a softmax over s/τ with the positive in the numerator. Small τ sharpens it and moves the push onto the hardest negative (share {f3(TAUS[0].hardShare)} at τ 1, {f4(TAUS[4].hardShare)} at 0.05); large τ treats negatives alike.</dd></dl>
        <dl className="lsn-qa"><dt>How many negatives does a batch give?</dt><dd>B − 1 per query and B(B − 1) in all: 12 for B = 4, 992 for B = 32. The grid is cheap; encoding is the memory cost.</dd></dl>
        <dl className="lsn-qa"><dt>What is the risk of hard negatives?</dt><dd>False negatives. In the runs, nearest-first mining picked a same-class document {pc(N.fn.m)} of the time and fell to {pc(N.r1.m, 1)} against {pc(R.r1.m, 1)} for none; a margin rule gave {pc(M.r1.m, 1)}.</dd></dl>
        <dl className="lsn-qa"><dt>What is Matryoshka training, and what do you save?</dt><dd>The loss is also applied to prefixes, so truncated vectors still work: 4 numbers kept {pc(MRL[1].m)} recall against {pc(PLAIN[1].m)} for an ordinary model. Storage drops with the width.</dd></dl>
        <dl className="lsn-qa"><dt>Which metrics, and what is the catch in fine-tuning?</dt><dd>Recall@k for first-stage search, MRR for one right answer, nDCG for graded order, on held-out queries. Fine-tuning changes every vector, so the whole index must be rebuilt.</dd></dl>
      </>
    ),
    stage: at(11, <InfoMovie />),
    takeaway: 'Pooling, cosine, InfoNCE and τ, in-batch counts, hard and false negatives, a seeded comparison, Matryoshka, metrics, domain fine-tuning, storage.',
  },
];

export default function LcTrainingEmbeddingModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
