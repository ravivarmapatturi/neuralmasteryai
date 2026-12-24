import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { TokMovie, EmbTableMovie, PosMovie, NormMovie } from '../three/learn/FmiMoviesA';
import { AttnVarMovie, SwigluMovie, MoeMovie, ParamMovie } from '../three/learn/FmiMoviesB';
import { FlopMovie, ObjMovie, ScaleMovie, SheetMovie } from '../three/learn/FmiMoviesC';
import {
  ALI_P0, ALI_P1, BIG_ATTN, BIG_FLOPS_TOK, BIG_KV, BIG_LAYER, BIG_TOTAL, BIG_TRAIN_F, BIG_TRAIN_S, BIG_TRAIN_S_CLUSTER, CHIP, COS_PAIRS, CURVE_ROWS, DOUBLE_CUT, EMERGE, KV_VARIANTS, MLP_COUNT, MOE_PARAMS, MOE_W, MOE_LOAD, PRE_BITS,
  PRE_MEAN, PRE_PPL, PRE_SUM, PRE_UNIFORM, ROPE_HAND, ROPE_SAME, RMS_X, SCALE_D, SCALE_N, SM, SM_ATTN, SM_FLOPS_TOK, SM_LAYER, SM_MATMUL, SM_TOTAL, SM_TRAIN_F, SM_TRAIN_S, STREAM_PRE, TOK_OPTS, WIN_BIG, WIN_HAND, c, nz, pc, sci2,
} from '../three/learn/fmiStoryData';

const FLOW = ['Tokeniser', 'Embeddings', 'Positions', 'Norms', 'Attention', 'Gated MLP', 'Experts', 'Weights', 'FLOPs', 'Objective', 'Scaling', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Foundation model internals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const [CH, SW, WD] = TOK_OPTS;

const STEPS: LessonStep[] = [
  {
    title: 'Cutting text into tokens: short sequences or a small table',
    body: (
      <>
        <p className="lsn-definition">A <b>foundation model</b> is one large network trained to predict the next piece of text, then reused for many jobs. Its pieces are tokens from a fixed vocabulary, and the choice of vocabulary decides two costs at once: how long every sequence is, and how big the first table is.</p>
        <p>{`Take the sentence "the unhappiest cats", ${CH.toks} characters with the spaces. Cut into single characters it is ${CH.toks} tokens from a vocabulary of about ${CH.V}. Cut into the subwords the, ·un, happi, est, ·cat, s it is ${SW.toks} tokens from a vocabulary of ${c(SW.V)} (the split and the size are assumed). Cut into whole words it is ${WD.toks} tokens, but the vocabulary would need about ${c(WD.V)} entries. The first table holds one row of 64 numbers per entry, so it costs ${c(CH.embed)}, ${c(SW.embed)} or ${c(WD.embed)} numbers.`}</p>
        <p>{`Now the length bill. Attention scores every pair of tokens, so a text that is ${c(CH.n)} tokens long costs ${c(CH.pairs)} pairs a layer, while the same 1,000 characters as subwords is ${c(SW.n)} tokens and ${c(SW.pairs)} pairs, ${nz(CH.pairs / SW.pairs, 1)} times fewer. Whole words are shorter still but cannot spell a word they have never seen. That is why subwords are the middle path; how the merges are learned is in `}<L to="nlp/classical-nlp">classical NLP</L>{'. The practical lesson: a text in a language the vocabulary splits badly costs more tokens for the same meaning, so always count with the real tokenizer.'}</p>
      </>
    ),
    stage: at(0, <TokMovie />),
    takeaway: `Same 1,000 characters: ${c(CH.n)} tokens, ${c(SW.n)} or ${c(WD.n)}; table ${c(CH.embed)}, ${c(SW.embed)} or ${c(WD.embed)} numbers.`,
  },
  {
    title: 'The embedding table: a lookup, and a table read twice',
    body: (
      <>
        <p>{`The first layer turns a token id into a row of numbers. Say the table has six words and four numbers each (assumed), and the id of "cat" is 1. Multiply a one-hot vector, a 1 in place 1 and zeros elsewhere, by the table: every other row is multiplied by zero and drops out, so the answer is row 1, (0.8, 0.6, −0.2, 0.1). Real code skips the multiplication and just indexes the array; the one-hot picture is why the lookup can be trained like any other layer.`}</p>
        <p>{`Training pulls words used alike toward the same direction. Cosine similarity measures that: for cat and dog the dot product is 0.8×0.7 + 0.6×0.7 + (−0.2)(−0.1) + 0.1×0.2 = 1.02, and the two lengths multiply to 1.04, so the cosine is ${nz(COS_PAIRS[0].v, 3)}. Cat and sat point apart: ${nz(COS_PAIRS[1].v, 3)}.`}</p>
        <p>{`The same table can be read backwards. Take the last hidden state h = (0.7, 0.5, −0.1, 0.1) and dot it with every row: cat scores 0.89, dog 0.87, the −0.15. Those scores are the logits that the softmax in `}<L to="llms-genai/evaluation-and-serving">evaluation and serving</L>{` turns into chances. Reusing the input table for this (tying) saves a second table of the same size; at 4,000 × 64 that is ${c(4000 * 64)} weights. Whether to tie is a design choice, not a law.`}</p>
      </>
    ),
    stage: at(1, <EmbTableMovie />),
    takeaway: `Lookup = one-hot × table; cat·dog cosine ${nz(COS_PAIRS[0].v, 2)}; the same rows give the output scores.`,
  },
  {
    title: 'Positions: turn a pair, or subtract a distance',
    body: (
      <>
        <p>{`Attention on its own has no sense of order; the attention lesson shows the original fix of adding position waves to the embedding. Most current models instead rotate the query and key. Take one pair of numbers in a query, q = (0.8, 0.6), at position 3, and in a key, k = (0.6, 0.8), at position 1. Each position turns its pair by 30° (a made-up angle for the example): position 3 is 90°, so q becomes (−0.6, 0.8); position 1 is 30°, so k becomes (0.1196, 0.9928). The score is −0.6×0.1196 + 0.8×0.9928 = ${nz(ROPE_HAND.s, 4)}.`}</p>
        <p>{`The point of turning is that the score then depends only on the gap. Put the same query and key at positions (3, 1), (7, 5) and (12, 10): all three scores are ${nz(ROPE_SAME[0].s, 4)}. A whole head uses 32 such pairs turning at different speeds, a fast one that tells neighbours apart and a slow one that separates far positions.`}</p>
        <p>{`The other idea adds no rotation. ALiBi subtracts a penalty of slope × distance from each score before the softmax. With slope 0.5 and a query at position 4 the oldest key loses 2.0 and the newest nothing, so the softmax weight of key 0 falls from ${nz(ALI_P0[0], 3)} to ${nz(ALI_P1[0], 3)} and key 4 rises from ${nz(ALI_P0[4], 3)} to ${nz(ALI_P1[4], 3)}. Both are ways to make "how far apart" visible to attention; the rest of the attention arithmetic is in `}<L to="deep-learning/attention-transformers">attention and transformers</L>.</p>
      </>
    ),
    stage: at(2, <PosMovie />),
    takeaway: `Rotate q and k by position: score ${nz(ROPE_HAND.s, 4)} at gap 2 wherever they sit. ALiBi: subtract 0.5 × distance.`,
  },
  {
    title: 'Normalising, and where the norm sits',
    body: (
      <>
        <p>{`Layer after layer, numbers drift in size, and a norm rescales them. The common one is RMS norm: take x = (3, −1, 2, 0), square and average, 14 / 4 = 3.5, and divide by the root, ${nz(RMS_X, 4)}. The result is (1.604, −0.535, 1.069, 0), then multiplied by a learned gain. Classic layer norm first subtracts the mean (here 1) and divides by the standard deviation (1.581), giving (1.265, −1.265, 0.632, −0.632); it needs a shift as well as a gain, 128 numbers against 64 at width 64.`}</p>
        <p>{`Where the norm sits matters. Post-norm adds a sub-layer's output to the stream and then normalises the sum. Pre-norm normalises only the input of the branch and adds the output untouched. With four sub-layer outputs (assumed) the stream's rms under pre-norm grows ${nz(STREAM_PRE[0], 2)}, ${nz(STREAM_PRE[1], 2)}, ${nz(STREAM_PRE[2], 2)}, ${nz(STREAM_PRE[3], 2)}, ${nz(STREAM_PRE[4], 2)}; under post-norm it is reset to 1 each time.`}</p>
        <p>{`The reset has a price for learning. In a crude picture, a signal travelling back along the direct path is divided by the rms in every post-norm layer: ${nz(1 / RMS_X, 3)} per layer, about ${sci2(RMS_X ** -12)} after twelve. Pre-norm leaves a plain add path with factor 1. This is a deliberate simplification of the real Jacobian, but it shows why deep stacks usually use pre-norm and a final norm before the output layer.`}</p>
      </>
    ),
    stage: at(3, <NormMovie />),
    takeaway: `rms ${nz(RMS_X, 3)} turns (3, −1, 2, 0) into (1.60, −0.53, 1.07, 0); pre-norm keeps a clean add path.`,
  },
  {
    title: 'Sharing keys and values, and a window of keys',
    body: (
      <>
        <p>{`Attention has four query heads of 16 numbers at width 64. In multi-head attention (MHA) each has its own key and value matrix, 64 × 64 each, ${c(KV_VARIANTS[0].wk)} numbers. In grouped-query attention (GQA) pairs of heads share one set: Wk shrinks to 64 × 32 = ${c(KV_VARIANTS[1].wk)}, and the whole attention block from ${c(KV_VARIANTS[0].params)} to ${c(KV_VARIANTS[1].params)} weights. In multi-query attention (MQA) all four share one: ${c(KV_VARIANTS[2].params)}. The query and output matrices keep their size.`}</p>
        <p>{`The saving that matters is the cache. For an 8-billion-class shape (assumed: 32 layers, 128 numbers a head, 2-byte values) one token's keys and values take ${c(BIG_KV[0].bytes)} bytes with 32 key/value heads, ${c(BIG_KV[1].bytes)} with 8, and ${c(BIG_KV[2].bytes)} with 1. At 32,768 tokens that is 16, 4 and 0.5 GiB for one conversation. Multi-head latent attention instead stores one compressed vector a layer; with an assumed 512 numbers that is ${c(BIG_KV[3].bytes)} bytes. How the cache is used while generating is in the attention lesson; here we count what the design choice does to it.`}</p>
        <p>{`A different cut limits which keys a token may read. With a sliding window of 3 and 8 tokens, full causal attention scores 1 + 2 + ... + 8 = ${WIN_HAND.full} pairs and the window ${WIN_HAND.win}. At 8,192 tokens and a window of 1,024 it is ${c(WIN_BIG.full)} against ${c(WIN_BIG.win)}, and the cache stops growing at 1,024 tokens. Information still travels: through 32 layers it can hop as far as ${c(WIN_BIG.reach)} tokens, though not in a single read.`}</p>
      </>
    ),
    stage: at(4, <AttnVarMovie />),
    takeaway: `Key/value heads 32 → 8 → 1: ${c(BIG_KV[0].bytes)} → ${c(BIG_KV[1].bytes)} → ${c(BIG_KV[2].bytes)} bytes a token.`,
  },
  {
    title: 'The gated MLP: swish a, multiply by a gate',
    body: (
      <>
        <p>{`After attention each token goes through a small network of its own. The older form is two matrices with a ReLU between. The gated form used by most current models has three: W1 and W3 both map up, the first through a swish (a × σ(a)), the second as a gate, and their product goes down through W2.`}</p>
        <Tex block>{String.raw`\text{out} = \big(\text{swish}(xW_1) \odot xW_3\big)\,W_2`}</Tex>
        <p>{`One token, with weights assumed: x = (1, −1, 2), width 2 in the middle. xW1 = (0.5, 0.5), and swish(0.5) = 0.5 × 0.6225 = 0.3112 in both units. xW3, the gate, is (1.7, 0.1). Multiply: unit 1 passes 0.3112 × 1.7 = 0.529, unit 2 only 0.3112 × 0.1 = 0.031. W2 maps these two numbers back to three: (${nz(0.3734756, 3)}, −0.196, 0.134). A plain ReLU block on the same input would give (0.4, 0.05, 0.55) with no say over which unit counts.`}</p>
        <p>{`Counting weights explains the odd widths. A ReLU block at width 64 with hidden 256 holds 2 × 64 × 256 = ${c(MLP_COUNT.relu)}. Three matrices at the same budget need h = 8 × 64 / 3 = ${nz(MLP_COUNT.exact, 2)}; rounding to a multiple of 16 gives h = ${SM.h} and 3 × 64 × ${SM.h} = ${c(MLP_COUNT.swiglu)} weights.`}</p>
      </>
    ),
    stage: at(5, <SwigluMovie />),
    takeaway: `swish(0.5)=0.311 × gate 1.7 = 0.529 but × 0.1 = 0.031; gated width 176 = ${c(MLP_COUNT.swiglu)} weights.`,
  },
  {
    title: 'Experts: send each token to two of four',
    body: (
      <>
        <p>{`A mixture-of-experts layer replaces the one MLP with several, plus a router. Take a token x = (1.0, 0.5) and four experts. The router multiplies x by a small matrix (assumed) and gets scores (1.2, 0.3, 0.9, −0.4). Softmax: e to each is 3.320, 1.350, 2.460, 0.670, summing to 7.800, so the chances are 0.426, 0.173, 0.315, 0.086. Keep the top two, experts 0 and 2, and renormalise: 0.426 / 0.741 = ${nz(MOE_W[0], 3)} and 0.315 / 0.741 = ${nz(MOE_W[1], 3)}. With expert outputs (0.5, −0.2) and (0.1, 0.6) the layer returns ${nz(MOE_W[0], 3)} × (0.5, −0.2) + ${nz(MOE_W[1], 3)} × (0.1, 0.6) = (0.330, 0.140). The other two experts did no work for this token.`}</p>
        <p>{`Routing can go lopsided. If eight tokens pick first choices 0, 0, 0, 0, 2, 0, 2, 1 (assumed), expert 0 gets ${MOE_LOAD[0]} against a fair share of 2 and expert 3 gets none, so the busy one is the slowest and the idle one learns nothing. Training adds a balance term to push the router toward even load.`}</p>
        <p>{`Counting weights shows the bargain. Swapping the small model's MLP for four experts raises its total from ${c(MOE_PARAMS.dense)} to ${c(MOE_PARAMS.total)}, but a token uses ${c(MOE_PARAMS.active)} of them: ${nz(MOE_PARAMS.total / MOE_PARAMS.dense, 2)} times the knowledge for ${nz(MOE_PARAMS.active / MOE_PARAMS.dense, 2)} times the work per token. All experts still have to sit in memory.`}</p>
      </>
    ),
    stage: at(6, <MoeMovie />),
    takeaway: `Top-2 of 4: weights ${nz(MOE_W[0], 2)} and ${nz(MOE_W[1], 2)}; ${c(MOE_PARAMS.total)} stored, ${c(MOE_PARAMS.active)} used a token.`,
  },
  {
    title: 'Counting every weight of a small model',
    body: (
      <>
        <p>{`Now put the parts together. Our small model has width 64, 4 layers, 4 query heads with 2 key/value heads, gated MLP width 176 and a 4,000-word vocabulary (all assumed). One layer holds Wq 64×64 = ${c(SM_LAYER.wq)}, Wk and Wv 64×32 = ${c(SM_LAYER.wk)} each, Wo 64×64 = ${c(SM_LAYER.wo)}, three MLP matrices 3 × 64 × 176 = ${c(SM_LAYER.mlp)}, and two norm gains 2 × 64 = ${c(SM_LAYER.norms)}: ${c(SM_LAYER.total)} in all.`}</p>
        <p>{`Four layers give ${c(SM_TOTAL.layers)}. Add the input table, 4,000 × 64 = ${c(SM_TOTAL.embed)}, and a final norm of 64: ${c(SM_TOTAL.tied)} with the output layer tied to the table, ${c(SM_TOTAL.untied)} if it has its own. At this size the vocabulary table alone is more than half of the tied model.`}</p>
        <p>{`The same sum for an 8-billion-class shape (assumed: width 4096, 32 layers, 32 query heads, 8 key/value heads, MLP width 14,336, vocabulary 128,000) gives ${c(BIG_LAYER.total)} a layer, ${c(BIG_TOTAL.layers)} for 32 layers and ${c(BIG_TOTAL.untied)} in all, about ${nz(BIG_TOTAL.untied / 1e9, 2)} billion. The tables are now ${pc(2 * BIG_TOTAL.embed / BIG_TOTAL.untied, 1)} of it: width and depth carry the size.`}</p>
      </>
    ),
    stage: at(7, <ParamMovie />),
    takeaway: `Layer ${c(SM_LAYER.total)}; small model ${c(SM_TOTAL.tied)} tied; the 8B-class shape sums to ${c(BIG_TOTAL.untied)}.`,
  },
  {
    title: 'Where the FLOPs go: two a weight, six to train',
    body: (
      <>
        <p>{`A matrix multiply costs one multiply and one add per weight. A 1×64 vector times Wq (64×64) is 2 × 64 × 64 = ${c(2 * 64 * 64)} FLOPs. Add up every matrix a new token meets: attention ${c(2 * SM.L * SM_LAYER.attn)}, gated MLP ${c(2 * SM.L * SM_LAYER.mlp)}, output layer ${c(2 * SM.V * SM.d)}. Total ${c(SM_FLOPS_TOK)}, which is 2 × the ${c(SM_MATMUL)} weights it multiplied by. The input table adds nothing, it is an index. That is the rule of thumb of about 2 FLOPs per parameter per token.`}</p>
        <p>{`It leaves out the attention scores, which grow with context: 4 × context × width × layers. For the small model at 1,024 tokens that is ${c(SM_ATTN)} FLOPs, more than the weights' ${c(SM_FLOPS_TOK)}. For the 8B-class shape at 4,096 tokens it is ${c(BIG_ATTN)} against ${c(BIG_FLOPS_TOK)}, ${pc(BIG_ATTN / BIG_FLOPS_TOK, 1)}. So 2N holds for wide models at moderate context and fails for narrow ones at long context.`}</p>
        <p>{`Training adds the backward pass, about twice the forward one, so about 6 × N × D FLOPs for N weights and D tokens (a published rule of thumb). Small model, 10⁹ tokens (assumed): 6 × ${c(440896)} × 10⁹ = ${sci2(SM_TRAIN_F)}, on a chip doing ${sci2(CHIP.flops)} FLOP/s at 40% use (assumed) that is ${nz(SM_TRAIN_S, 1)} seconds. The 8B-class model on 10¹² tokens needs ${sci2(BIG_TRAIN_F)}: ${nz(BIG_TRAIN_S / (365 * 86400), 1)} years on one chip, ${nz(BIG_TRAIN_S_CLUSTER / 86400, 1)} days on 1,024 chips if scaling were perfect. Reading weights per token, the other cost, is in `}<L to="llms-genai/evaluation-and-serving">evaluation and serving</L>.</p>
      </>
    ),
    stage: at(8, <FlopMovie />),
    takeaway: `${c(SM_FLOPS_TOK)} FLOPs a token = 2 × ${c(SM_MATMUL)}; training ≈ 6ND.`,
  },
  {
    title: 'The pretraining objective on one sentence',
    body: (
      <>
        <p>{`Pretraining is next-token prediction. Take the sentence the cat sat on the mat followed by an end marker. After "the" the true next token is "cat", after "the cat" it is "sat", and so on: six predictions. Say the model's chances for the true tokens are 0.04, 0.25, 0.30, 0.60, 0.12 and 0.50 (assumed). The loss at each is −ln p: 3.219, 1.386, 1.204, 0.511, 2.120, 0.693. Their sum is ${nz(PRE_SUM, 3)}, the mean ${nz(PRE_MEAN, 3)}, the perplexity e^${nz(PRE_MEAN, 3)} = ${nz(PRE_PPL, 2)} and ${nz(PRE_BITS, 2)} bits a token. The product of the six chances, ${sci2(Math.exp(-PRE_SUM))}, is the chance of the whole sentence.`}</p>
        <p>{`The causal mask hides later words, so one pass over the sentence scores all six positions at once; a batch of 8 sequences of 1,024 tokens is ${c(8 * 1024)} predictions per step. A model that knew nothing would give each of the 4,000 words 1/4000 and start at a loss of ln 4000 = ${nz(PRE_UNIFORM, 3)}. Training pushes the average down; picking a word from the finished chances is the sampling step, covered with temperature and top-p in `}<L to="llms-genai/evaluation-and-serving">evaluation and serving</L>.</p>
      </>
    ),
    stage: at(9, <ObjMovie />),
    takeaway: `Sum of −ln p = ${nz(PRE_SUM, 2)} over 6 tokens: mean ${nz(PRE_MEAN, 2)}, perplexity ${nz(PRE_PPL, 2)}; start at ${nz(PRE_UNIFORM, 2)}.`,
  },
  {
    title: 'Scaling, and why an ability can look sudden',
    body: (
      <>
        <p>{`Given a fixed compute budget, how big should the model be, and how much text should it see? A widely quoted rule of thumb (approximate, published, and sensitive to data quality) is about 20 training tokens per parameter. With C = 6ND and D = 20N, C = 120 N². For a budget of 10²¹ FLOPs (assumed), N = sqrt(10²¹ / 120) = ${sci2(SCALE_N)} and D = ${sci2(SCALE_D)}. Models meant for heavy use are often trained on far more text on purpose, since a smaller model is cheaper to serve.`}</p>
        <p>{`The shape of the gain is a power law. Suppose loss = 1.7 + (N / 10⁸)^−0.3 (the form and constants are assumed, to show the shape). Each doubling multiplies the gap by 2^−0.3 = ${nz(DOUBLE_CUT, 4)}: loss 2.700, ${nz(CURVE_ROWS[1].loss, 3)}, ${nz(CURVE_ROWS[2].loss, 3)}, ${nz(CURVE_ROWS[3].loss, 3)}. Smooth, with each doubling worth a little less. Real exponents are measured on your own setup, not borrowed.`}</p>
        <p>{`Be careful with "emergent" abilities. If an answer is five tokens that must all be right and the per-token chance rises smoothly 0.80, 0.90, 0.95, 0.98, 0.99 (assumed), the chance of an exact match is p⁵: ${EMERGE.map((e) => nz(e.em, 3)).join(', ')}. Per-token progress was steady; the all-or-nothing score looks like a jump. Before calling something sudden, plot a smooth metric as well.`}</p>
      </>
    ),
    stage: at(10, <ScaleMovie />),
    takeaway: `120 N² = 10²¹ gives N ${sci2(SCALE_N)}; each doubling keeps 81%; 0.8⁵ = 0.33 but 0.99⁵ = 0.95.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why subwords instead of characters or words?</dt><dd>Characters make sequences long (attention pairs grow as n²: {c(CH.pairs)} against {c(SW.pairs)} for the same text), whole words make a huge table and cannot spell new words. Subwords are the middle.</dd></dl>
        <dl className="lsn-qa"><dt>How many weights are in one layer?</dt><dd>Attention 2 × d² plus 2 × d × (KV heads × head size), a gated MLP of 3 × d × h, and two norm gains. Ours: {c(SM_LAYER.total)}; the 8B-class shape: {c(BIG_LAYER.total)}.</dd></dl>
        <dl className="lsn-qa"><dt>FLOPs for one token, and for training?</dt><dd>About 2 × weights multiplied, plus 4 × context × width × layers for attention; training about 6 × N × D. For N = {c(BIG_TOTAL.untied)} and D = 10¹², {sci2(BIG_TRAIN_F)} FLOPs.</dd></dl>
        <dl className="lsn-qa"><dt>What does grouped-query attention save?</dt><dd>Key and value weights and, above all, cache: {c(BIG_KV[0].bytes)} bytes a token with 32 KV heads, {c(BIG_KV[1].bytes)} with 8.</dd></dl>
        <dl className="lsn-qa"><dt>Pre-norm or post-norm?</dt><dd>Pre-norm keeps a plain add path and lets the stream grow ({nz(STREAM_PRE[0], 2)} to {nz(STREAM_PRE[4], 2)} over four sub-layers in our example); post-norm resets it every layer and is harder to train deep.</dd></dl>
        <dl className="lsn-qa"><dt>What is the pretraining loss?</dt><dd>The mean of −ln p of the true next token over every position. Untrained it is ln of the vocabulary ({nz(PRE_UNIFORM, 2)} for 4,000); our sentence sat at {nz(PRE_MEAN, 2)}.</dd></dl>
        <dl className="lsn-qa"><dt>What does mixture-of-experts buy you?</dt><dd>More stored knowledge for the same work per token: {c(MOE_PARAMS.total)} weights held, {c(MOE_PARAMS.active)} used by a token, if the load stays balanced. Related: <L to="deep-learning/attention-transformers">attention and transformers</L>, <L to="llms-genai/evaluation-and-serving">evaluation and serving</L>.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Tokens, table, position, norm, heads, gate, experts, weights, FLOPs, loss, scale.',
  },
];

export default function LcFoundationModelInternals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
