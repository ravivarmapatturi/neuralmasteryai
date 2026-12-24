import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CleanMovie, PackMovie, BatchMovie, LrMovie } from '../three/learn/PtrMoviesA';
import { PrecMovie, MemMovie, ZeroMovie, ParMovie } from '../three/learn/PtrMoviesB';
import { RunMovie, SpikeMovie, CkptMovie, SheetMovie } from '../three/learn/PtrMoviesC';
import {
  ACC, ACC_TRUE, ACC_WRONG, ACCUM, ACCUM_N, AFTER_EXACT, AT320, BAD, BS, B_PER_PARAM, CFG, CK, CK_BYTES, CK_COST, CK_OPT, CLIP_NORM, COMM_DP, COMM_Z3, DOC_HASH, FUNNEL, G16, G16BACK, G16S, G16S_UNITS, GPUS,
  J_CAT, LR, MEM7, MICRO_TOK, OVER, PK_BIG, PK_DOCS, PK_PACK_UTIL, PK_PAD_ROWS, PK_PAD_UTIL, PK_PRED, PK_ROWS, PK_T, PK_TOTAL, PPL, PP_M, PP_P, Q_PASS, R, SEQS_PER_STEP, SHIFT, SPIKE_X, SPK_NORMAL, SPK_PEAK, STEPS_TOTAL,
  TINY_PARAMS, TOKENS_TOTAL, TOK_PER_STEP, TP_COL, TP_ROW, TP_Y, UNIFORM, WILD_MEAN, WILD_WINS, W_32, Z_7B, Z_TINY, bubble, c, ckOverhead, evalStepBelow, gb, lrAt, maxOf, minSub, nz, pc, wordSums, BF16, FP16,
  QDOCS, CK_TINY, RECOMPUTE, OPT_B, W0, UPD, SCALE,
} from '../three/learn/ptrStoryData';

const FLOW = ['Clean data', 'Pack rows', 'Tokens a step', 'Learning rate', '16-bit maths', 'Bytes a weight', 'Shard state', 'Split work', 'A real run', 'Loss spikes', 'Checkpoints', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="LLM pretraining flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const e1 = (v: number, d = 2) => { const e = Math.floor(Math.log10(Math.abs(v))); return `${nz(v / 10 ** e, d)} × 10${String(e).replace('-', '⁻').replace(/\d/g, (x) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+x])}`; };
const w0 = wordSums('the cat sat on the mat');
const B = R.base;

const STEPS: LessonStep[] = [
  {
    title: 'Start by throwing text away',
    body: (
      <>
        <p className="lsn-definition"><b>Pretraining</b> is the long first stage of building a language model: the model reads a huge pile of text and learns, at every position, to guess the next token. Almost all of a model's compute is spent here, and almost all of its knowledge arrives here. Everything later (instruction tuning, preference tuning) reshapes what pretraining produced. This lesson follows one run from raw text to checkpoints, and every number in it is arithmetic you can redo.</p>
        <p>{`The first job is subtraction. A crawl contains the same page many times, and a model that reads a sentence a thousand times memorises it instead of learning from it. Take six toy documents. Documents 1 and 4 look different to a computer ("the cat sat on the mat" against "The cat sat on the mat.") but say the same thing, so first lower-case the text and keep only letters and spaces. Then give every document a short fingerprint. Our toy fingerprint adds up the letter values (a = 1, b = 2, … z = 26) and keeps the remainder after dividing by ${97}. For document 1 the words add to ${w0.join(' + ')} = ${w0.reduce((a, b) => a + b, 0)}, and ${w0.reduce((a, b) => a + b, 0)} mod 97 = ${DOC_HASH[0]}. Document 4 also lands on ${DOC_HASH[3]}, and documents 2 and 6 both land on ${DOC_HASH[1]}. Equal fingerprints send us to compare the cleaned text, which is identical, so the later copies go. Only comparing the text is safe: this toy fingerprint ignores word order, so "cat sat" and "sat cat" would collide, and real fingerprints can collide too. That leaves documents ${AFTER_EXACT.map((i) => i + 1).join(', ')}.`}</p>
        <p>{`Exact copies are the easy case. Document 5 changes one word ("a mat" for "the mat"). Compare the sets of different words: document 1 has 5, document 5 has 6, ${J_CAT.inter} are shared and ${J_CAT.union} appear in either, so the overlap is ${J_CAT.inter} / ${J_CAT.union} = ${nz(J_CAT.j, 3)}. We call anything above 0.8 a near-copy (a threshold we chose; real pipelines tune it). At crawl scale nobody compares every pair; a method called MinHash estimates this same overlap quickly from short signatures. Then come quality rules. Ours are three: at least 4 words, at least 70% of the non-space marks are letters, and at least half the words are different. "click here click here …" has 8 words but only 2 different (25%), so it goes; "water boils at 100 degrees" has 19 letters among 22 marks (86%) and stays. ${Q_PASS} of ${QDOCS.length} documents pass. The rules are crude on purpose: a table of numbers is a fine document with few letters. Last, benchmark questions must be removed from the training text, or a test score measures memory.`}</p>
        <p>{`At crawl scale the surviving share is small. With shares we assumed (70%, 60% and 50% kept at the three stages) a crawl of 1,000 documents leaves ${c(FUNNEL[3].left)}. That is the point of the next ten steps: they follow those survivors into the machine. For what the model does with the tokens once they arrive, see `}<L to="deep-learning/attention-transformers">attention and transformers</L>{`, and for what a token costs in compute, `}<L to="llms-genai/foundation-model-internals">foundation model internals</L>{`.`}</p>
      </>
    ),
    stage: at(0, <CleanMovie />),
    takeaway: `Hash then compare: docs ${AFTER_EXACT.map((i) => i + 1).join(', ')} survive exact dedup; overlap ${nz(J_CAT.j, 2)} drops doc 5; 1,000 crawled → ${c(FUNNEL[3].left)}.`,
  },
  {
    title: 'Pack the survivors into fixed rows',
    body: (
      <>
        <p>{`A GPU wants a rectangle: every row the same length. Documents are not that shape. Suppose our five documents are ${PK_DOCS.join(', ')} tokens long (an end marker is already counted in each, and tokens are whole words here to keep the counting honest; real models cut words into pieces). The row length is ${PK_T}. If each document gets its own row, a document of 6 fills 6 of 8 slots and the remaining 2 are padding. Five documents take ${PK_PAD_ROWS} rows, ${PK_PAD_ROWS * PK_T} slots, and only ${PK_TOTAL} of them hold text: ${pc(PK_PAD_UTIL, 0)}. Packing joins the documents into one stream, ${PK_DOCS.join(' + ')} = ${PK_TOTAL} tokens, and cuts it every ${PK_T}: ceil(${PK_TOTAL} / ${PK_T}) = ${PK_ROWS} rows, ${PK_ROWS * PK_T} slots, ${pc(PK_PACK_UTIL, 2)} useful. The end marker tells the model where one document stops and the next begins.`}</p>
        <p>{`The same arithmetic at real scale: three documents of 300, 500 and 1,100 tokens plus three end markers make ${c(PK_BIG.tot)} tokens. In rows of 2,048 they fit one row, ${pc(PK_BIG.packed, 1)} full; padded they take three rows and are ${pc(PK_BIG.padded, 1)} full. Packing has a cost: a token near the start of one document can now "see" the end of the previous one in the same row, so good pipelines mask attention at the end marker, or accept the small leak.`}</p>
        <p>{`What does one row teach? A language model guesses each token from the ones before it, so the targets are the row shifted by one. The row "${SHIFT.join(' ')}" has ${SHIFT.length} tokens and gives ${SHIFT.length - 1} lessons: the → cat, "the cat" → sat, "the cat sat" → on, "the cat sat on" → mat. A row of ${PK_T} gives ${PK_PRED}. All the guesses in a row are scored in one pass, which is the reason a causal model trains so efficiently on text.`}</p>
      </>
    ),
    stage: at(1, <PackMovie />),
    takeaway: `${PK_TOTAL} tokens: ${PK_PAD_ROWS} padded rows (${pc(PK_PAD_UTIL, 0)} useful) against ${PK_ROWS} packed (${pc(PK_PACK_UTIL, 1)}); a row of ${PK_T} gives ${PK_PRED} guesses.`,
  },
  {
    title: 'How many tokens does one step read?',
    body: (
      <>
        <p>{`An optimiser step moves the weights once, using the gradient from a batch. How big is the batch? Take 4 rows of 2,048 tokens on each GPU at a time (a micro-batch of ${c(MICRO_TOK)} tokens, as much as memory allows), repeat that ${BS.accum} times before updating, and run ${BS.dp} GPUs in parallel. Tokens per step: ${BS.micro} × ${c(BS.seq)} × ${BS.accum} × ${BS.dp} = ${c(TOK_PER_STEP)}, which is ${SEQS_PER_STEP} sequences. With a budget of ${c(TOKENS_TOTAL / 1e9)} billion tokens (assumed), the run has ${c(TOKENS_TOTAL / 1e9)}e9 / ${c(TOK_PER_STEP)} = ${c(STEPS_TOTAL)} steps. A batch of a quarter of that size would need four times as many steps; one four times larger a quarter as many. How many FLOPs those tokens cost is the 6ND rule from `}<L to="llms-genai/foundation-model-internals">foundation model internals</L>{`.`}</p>
        <p>{`Doing the ${BS.accum} rounds one after another and adding up the gradients before updating is called gradient accumulation. It lets a few GPUs act like many, because only one micro-batch is in memory at a time. There is one trap. Say four micro-batches report, for one weight, the sums of their per-token gradients ${ACC.sums.join(', ')} over ${ACC.n.join(', ')} tokens. The right answer is the mean over every token: ${ACC.sums.reduce((a, b) => a + b, 0)} / ${ACC.n.reduce((a, b) => a + b, 0)} = ${nz(ACC_TRUE, 3)}. Averaging the four micro-batch means (3, 4, 4, 4) gives ${nz(ACC_WRONG, 3)} instead, because the small micro-batch of 1 token got the same vote as the one with 5. With equal-sized micro-batches the two agree; padding and masks make them unequal, so add sums and counts, then divide once.`}</p>
        <Tex block>{String.raw`\bar g = \frac{\sum_{\text{micro-batches}} \sum_{\text{tokens}} g}{\text{total tokens in the step}}`}</Tex>
      </>
    ),
    stage: at(2, <BatchMovie />),
    takeaway: `${BS.micro} × ${c(BS.seq)} × ${BS.accum} × ${BS.dp} = ${c(TOK_PER_STEP)} tokens a step; ${c(STEPS_TOTAL)} steps for ${c(TOKENS_TOTAL / 1e9)}e9 tokens.`,
  },
  {
    title: 'Warm up, then decay: the learning-rate schedule',
    body: (
      <>
        <p>{`The learning rate says how far each step moves the weights, and it changes during a run. A common shape has two parts. For the first ${LR.warm} steps it climbs in a straight line from nearly zero to a peak of ${e1(LR.peak, 0)}; after that it follows half a cosine down to a floor of ${e1(LR.min, 0)} (a tenth of the peak) at step ${c(LR.total)}. The sizes here are chosen so the arithmetic is short; real runs warm up for thousands of steps. By hand: at step 25 the rate is ${e1(LR.peak, 0)} × 25 / ${LR.warm} = ${e1(lrAt(25))}, at step 50 it is ${e1(lrAt(50))}. At step 325 the decay is 225 of 900 steps along, an angle of π/4, and cos(π/4) = 0.7071, so the rate is ${e1(LR.min, 0)} + ½ × ${e1(LR.peak - LR.min, 1)} × (1 + 0.7071) = ${e1(lrAt(325))}. At step 550 the angle is π/2, cosine is 0, and the rate sits halfway at ${e1(lrAt(550))}.`}</p>
        <Tex block>{String.raw`\text{lr}(t)=\begin{cases}\text{peak}\cdot t/W & t\le W\\[2pt] \text{floor}+\tfrac12(\text{peak}-\text{floor})\bigl(1+\cos\pi\,\tfrac{t-W}{T-W}\bigr) & t>W\end{cases}`}</Tex>
        <p>The usual reasons: early on the optimiser's running averages of the gradient and its square have seen almost nothing, so its first steps are noisy and a big rate could throw the weights somewhere bad (warm-up); late in the run a smaller rate lets the weights settle instead of jittering around the best spot (decay). Step 9 tests both on a real training run, and the result is less tidy than this paragraph. Since the rate is a function of the step number, a run restarted from a checkpoint must know which step it is at.</p>
      </>
    ),
    stage: at(3, <LrMovie />),
    takeaway: `Up: ${e1(LR.peak, 0)} × t/100. Down: half a cosine. Step 325 → ${e1(lrAt(325))}, step 550 → ${e1(lrAt(550))}.`,
  },
  {
    title: 'Sixteen-bit arithmetic and why the update lives in 32',
    body: (
      <>
        <p>{`Reading and multiplying 16-bit numbers is twice as cheap as 32-bit, so training does its matrix maths in 16 bits. A float spends some bits on a range (exponent) and some on digits (mantissa). The format fp16 has 5 exponent bits and 10 mantissa bits: its largest number is ${c(maxOf(FP16))} and its steps near zero are 2⁻²⁴ = ${e1(minSub(FP16))}. bf16 has 8 exponent bits, the same range as 32-bit numbers (largest about ${e1(maxOf(BF16))}), but only 7 mantissa bits.`}</p>
        <p>{`Watch one tiny gradient, g = 10⁻⁸. In fp16 the nearest steps are 0 and ${e1(minSub(FP16))}, and 10⁻⁸ is less than half of the second one (${e1(minSub(FP16) / 2)}), so it is stored as ${G16}: the gradient vanishes. Loss scaling multiplies the loss, and so every gradient, by a constant before it is stored; take ${SCALE}. Then 10⁻⁸ × ${SCALE} = ${e1(1e-8 * SCALE)} is ${nz(G16S_UNITS, 1)} steps, stored as 172 steps = ${e1(G16S)}, and divided by ${SCALE} in 32-bit afterwards it reads ${e1(G16BACK, 4)}, within 0.12% of the truth. The scale cannot be too large: a gradient of 100 becomes ${c(OVER)}, past ${c(maxOf(FP16))}, and turns into infinity. When training sees an infinity it skips that step and halves the scale. bf16 rarely needs any of this because 10⁻⁸ is well inside its range.`}</p>
        <p>{`The second hazard is the update itself. A weight of ${W0} receiving ${UPD} (rate × gradient). In bf16 the gap between neighbouring numbers near 0.5 is 2⁻⁸ = 0.0039, so half a gap is 0.00195, far above ${UPD}: ${W0} + ${UPD} rounds back to ${W0} and the update is lost. fp16 has a gap of 0.000488 and loses it too; 32-bit keeps ${nz(W_32, 4)}. Repeat the update ${c(ACCUM_N)} times: bf16 and fp16 end at ${nz(ACCUM.bf, 1)}, 32-bit at ${nz(ACCUM.f32, 4)} (the exact answer is ${nz(ACCUM.exact, 1)}). So the optimiser keeps a 32-bit master copy of every weight, applies updates there, and hands a 16-bit copy to the matrix maths.`}</p>
      </>
    ),
    stage: at(4, <PrecMovie />),
    takeaway: `fp16 loses 1e-8 unless scaled by ${SCALE}; a ${UPD} update on ${W0} vanishes in 16 bits, so a 32-bit master copy keeps it.`,
  },
  {
    title: 'Sixteen bytes for every weight',
    body: (
      <>
        <p>{`Now count memory. Training a weight keeps five numbers about it: the 16-bit weight the maths reads (2 bytes), its 16-bit gradient (2), the 32-bit master copy (4), and two 32-bit running averages that the Adam optimiser uses, one of the gradient (m) and one of its square (v), 4 bytes each. That is 2 + 2 + 4 + 4 + 4 = ${B_PER_PARAM} bytes per weight (layouts differ; this is a common one). The run in step 9 has ${c(TINY_PARAMS)} weights, so it needs ${c(TINY_PARAMS)} × ${B_PER_PARAM} = ${c(TINY_PARAMS * B_PER_PARAM)} bytes: 6,132 for weights, 6,132 for gradients, 12,264 each for the master copy, m and v.`}</p>
        <p>{`Scale it up. A model with 7 billion weights needs 7e9 × ${B_PER_PARAM} = ${gb(MEM7, 0)} GB for this state alone, against 80 GB on one card (assumed), and that is before activations, which grow with batch size. Because the cost is a straight multiple, 1 billion weights need 16 GB, 7 billion ${gb(MEM7, 0)} GB (two cards at least), 70 billion 1,120 GB (fourteen cards). The inference footprint is far smaller (2 bytes a weight, as in `}<L to="llms-genai/evaluation-and-serving">evaluation and serving</L>{`); the other 14 bytes exist only for training. No model of interest fits on one GPU for training, so the next step is how to spread this state out.`}</p>
      </>
    ),
    stage: at(5, <MemMovie />),
    takeaway: `2 + 2 + 4 + 4 + 4 = ${B_PER_PARAM} bytes a weight: ${c(TINY_PARAMS * B_PER_PARAM)} B for our run, ${gb(MEM7, 0)} GB for 7B.`,
  },
  {
    title: 'Sharding the state across GPUs (data parallel and ZeRO)',
    body: (
      <>
        <p>{`Plain data parallel copies the whole model onto every GPU and gives each a different slice of the batch; afterwards the GPUs add up their gradients so all copies take the same step. It is simple and keeps all ${B_PER_PARAM} bytes on every GPU, which is the problem. ZeRO fixes that by sharding. Do it by hand for 8 weights on 4 GPUs: 8 × 16 = 128 bytes in all (16 of weights, 16 of gradients, 96 of optimiser state: master, m and v at 12 bytes each). Plain data parallel keeps 128 on every GPU. ZeRO-1 shards only the optimiser: 16 + 16 + 96/4 = ${Z_TINY[1].bytes}. ZeRO-2 also shards gradients: 16 + 16/4 + 96/4 = ${Z_TINY[2].bytes}. ZeRO-3 shards weights too: 16/4 + 16/4 + 96/4 = ${Z_TINY[3].bytes}, a quarter of 128.`}</p>
        <p>{`Now the 7-billion-weight model on ${GPUS} GPUs. Bytes per weight on each GPU become 16, then 4 + 12/${GPUS} = 5.5, then 2 + 14/${GPUS} = 3.75, then 16/${GPUS} = 2, i.e. ${Z_7B.map((z) => `${gb(z.bytes, 1)} GB`).join(', ')}. Only plain data parallel misses the 80 GB card. Sharding is not free: ZeRO-3 must rebuild each layer's weights on every GPU just in time. The gradients are 7e9 × 2 = 14 GB; a ring all-reduce makes each GPU send 2 × 7/8 × 14 = ${gb(COMM_DP, 1)} GB, whereas ZeRO-3 gathers weights twice and scatters gradients once, 3 × 7/8 × 14 = ${gb(COMM_Z3, 2)} GB, ${nz(COMM_Z3 / COMM_DP, 1)} times the traffic. You buy memory with network time. For the engineering side see `}<L to="training-fine-tuning/distributed-training">distributed training</L>{`.`}</p>
      </>
    ),
    stage: at(6, <ZeroMovie />),
    takeaway: `7B on ${GPUS} GPUs: ${Z_7B.map((z) => gb(z.bytes, 0)).join(' / ')} GB per GPU; ZeRO-3 sends ${nz(COMM_Z3 / COMM_DP, 1)}× the bytes.`,
  },
  {
    title: 'Splitting the maths: tensor and pipeline parallel',
    body: (
      <>
        <p>{`Sharding state does not make a single huge matrix multiplication smaller. Tensor parallelism cuts the matrix itself. Take x = [1, 2] and a matrix W with rows [1, 2, 3, 4] and [5, 6, 7, 8]; one GPU computes y = x·W = [${TP_Y.join(', ')}]. Cut W by columns: GPU 0 holds the first two, so it computes [1×1 + 2×5, 1×2 + 2×6] = [${TP_COL[0].join(', ')}]; GPU 1 holds the last two and gets [${TP_COL[1].join(', ')}]. Each half of the answer is complete, so we only glue them. Cut by rows instead: GPU 0 gets x's first number and row 1, giving [${TP_ROW[0].join(', ')}]; GPU 1 gets 2 and row 2, giving [${TP_ROW[1].join(', ')}]. Neither is the answer; their sum is, [${TP_Y.join(', ')}], and that sum is an all-reduce. A transformer's feed-forward block does a column cut then a row cut, so a whole block costs one all-reduce.`}</p>
        <p>{`Pipeline parallelism cuts differently: GPU 1 owns the first quarter of the layers, GPU 2 the next, and so on, and micro-batches stream through them. With p = ${PP_P} stages and m = 4 micro-batches, stage s works on micro-batch t − s in slot t, so the forward pass takes m + p − 1 = 7 slots, and of the 4 × 7 = 28 cells only 16 hold work. The idle share is (p − 1)/(m + p − 1) = 3/7 = ${pc(bubble(PP_P, 4), 1)}. More micro-batches shrink the bubble: m = ${PP_M.join(', ')} gives ${PP_M.map((q) => pc(bubble(PP_P, q), 1)).join(', ')}. Real runs combine data, tensor, pipeline and ZeRO sharding, each cutting a different thing (the batch, a matrix, the layers, the state), and the usual practice puts tensor parallelism inside one machine because it talks the most.`}</p>
      </>
    ),
    stage: at(7, <ParMovie />),
    takeaway: `Columns glue, rows add; a ${PP_P}-stage pipeline wastes ${pc(bubble(PP_P, 4), 1)} with 4 micro-batches, ${pc(bubble(PP_P, 32), 1)} with 32.`,
  },
  {
    title: 'A real run: a 3,066-weight model, trained end to end',
    body: (
      <>
        <p>{`Enough arithmetic; train something. The model reads ${CFG.K} characters and guesses the fifth, has ${c(TINY_PARAMS)} weights and a vocabulary of ${CFG.V} symbols. The text is a toy grammar ("the cat sat on the mat. a dog jumped over a log. …"). Before any training it knows nothing: each next character has chance 1/${CFG.V}, so the loss is −ln(1/${CFG.V}) = ${nz(UNIFORM, 3)}, which is a perplexity of ${CFG.V} (as unsure as a choice among ${CFG.V}). Loss is −ln of the chance given to the right answer, so p = 0.5 would score ln 2 = 0.693. We train ${CFG.STEPS} steps of ${CFG.B} examples with Adam, warm-up for 60 steps, peak 0.005, cosine to 0.0005, clipping at 1, a seed fixed everywhere, and measure on held-out text every 10 steps.`}</p>
        <p>{`The loss starts at ${nz(B.evalC[0], 3)}, falls to ${nz(B.evalC[10], 2)} by step 100, ${nz(B.evalC[30], 2)} by step 300, and ends at ${nz(B.final, 4)}, a perplexity of ${nz(PPL(B.final), 2)}. The fast fall followed by a slow tail is what real pretraining curves look like, and the tail is where most of the compute goes. Now the variants, which is where honesty matters. At this peak rate removing warm-up changes nothing (${nz(B.final, 4)} against ${nz(R.nowarm.final, 4)}). With a rate 60 times too high (0.3), warm-up won on ${WILD_WINS} of 4 seeds and averaged ${nz(WILD_MEAN.warm, 3)} against ${nz(WILD_MEAN.none, 3)}; one seed went the other way, so we call that weak evidence. The textbook claim that cosine decay ends lower did not show: a constant 0.005 finished at ${nz(R.const.final, 4)}, better than ${nz(B.final, 4)}, because with only ${CFG.STEPS} steps the model is still improving when the cosine cuts the rate. A peak 10 times higher ended lowest of all, ${nz(R.hot.final, 4)} with warm-up and ${nz(R.hotnowarm.final, 4)} without. Clipping never fired in the baseline (${B.clipped} times), so switching it off changed nothing. These effects are real in large runs; a 3,066-weight model has little to damage and little to settle.`}</p>
      </>
    ),
    stage: at(8, <RunMovie />),
    takeaway: `${nz(UNIFORM, 3)} → ${nz(B.final, 4)}; warm-up and decay did not show their textbook win at this scale.`,
  },
  {
    title: 'A bad batch: clip, skip or roll back',
    body: (
      <>
        <p>{`Large runs sometimes see the loss jump for no obvious reason: a corrupted shard, a rare sequence, an update that was too bold. The first defence is gradient clipping. By hand: a gradient g = (3, 4) has length √(9 + 16) = ${CLIP_NORM}. With a limit of 1 we multiply it by 1 / ${CLIP_NORM} = 0.2 and get (0.6, 0.8), the same direction with length 1. Gradients already under the limit are untouched, which is why our clean run never clipped.`}</p>
        <p>{`To test it we damage the run on purpose: in steps ${BAD.from} to ${BAD.to} the targets are replaced by random characters (our stand-in for a bad shard). Normal batches score about ${nz(SPK_NORMAL, 2)}; these score up to ${nz(SPK_PEAK, 1)}, above the blind-guess ${nz(UNIFORM, 2)}, because the model is confidently wrong. Held-out loss at step 320 is ${nz(R.base.evalC[32], 2)} for the clean run and ${nz(AT320('badNone'), 2)} for the damaged one, and it needs until step ${evalStepBelow('badNone', 0.35)} to get back under 0.35 (the clean run was there by step ${evalStepBelow('base', 0.35)}). Three responses, one seed each: no clipping ends at ${nz(R.badNoClip.final, 4)}; clipping at 1 ends at ${nz(R.badNone.final, 4)}; skipping any batch whose loss exceeds ${SPIKE_X} times the running average (${R.badSkip.skipped} batches skipped, each caught before the weights moved) ends at ${nz(R.badSkip.final, 4)}; and rolling back to the step-251 checkpoint, ${R.badRollback.lostSteps} steps earlier, ends at ${nz(R.badRollback.final, 4)}.`}</p>
        <p>{`Skipping won here, and the reason is specific: it fired before any bad update, so rolling back only threw away ${R.badRollback.lostSteps} good steps. Rollback is for the harder case, where the damage lands first and only shows up in the next batches. None of the guards fully matched the clean run's ${nz(R.base.final, 4)}, and a single seed cannot rank guards that differ by a few hundredths; it does show that one bad shard costs real steps, and that the cheapest defence is to notice it early.`}</p>
      </>
    ),
    stage: at(9, <SpikeMovie />),
    takeaway: `(3, 4) → (0.6, 0.8). Bad shard: loss ${nz(SPK_NORMAL, 1)} → ${nz(SPK_PEAK, 1)}; skip ${nz(R.badSkip.final, 4)}, clip ${nz(R.badNone.final, 4)}, none ${nz(R.badNoClip.final, 4)}.`,
  },
  {
    title: 'Checkpoints: what a failure costs',
    body: (
      <>
        <p>{`Big runs last weeks and machines fail, so the state is saved to disk every so often. By hand: save every 10 minutes and let a failure hit at minute 37. You restart from minute 30 and redo 7 minutes; on average a failure lands halfway through an interval, so you lose half the interval. But saving takes time too, so the interval is a trade. For the 7-billion-weight model the thing to save is the master weights, m and v, ${OPT_B} bytes a weight: ${OPT_B} × 7e9 = ${gb(CK_BYTES, 0)} GB (the 16-bit copy is rebuilt from the master). At an assumed ${CK.write / 1e9} GB/s that takes C = ${nz(CK_COST, 0)} s. If the cluster fails about every 6 hours (${c(CK.mtbf)} s, assumed), the share of time lost for an interval T is saving plus redoing, C/T + T/(2 × ${c(CK.mtbf)}). Every minute (T = 60) that is ${pc(ckOverhead(60), 1)}; every two hours (T = 7,200) ${pc(ckOverhead(7200), 1)}. Setting the slope to zero gives the interval to use, T = √(2 × C × ${c(CK.mtbf)}) = ${c(CK_OPT)} s, which loses only ${pc(ckOverhead(CK_OPT), 1)}; at 3 s a step that is about every ${c(CK_OPT / CK.step)} steps.`}</p>
        <p>{`A checkpoint that cannot resume the run exactly is worth little. Besides the master weights, m and v it must hold the step number (the learning-rate schedule reads it), the position in the data (so no text is repeated or skipped) and the random seeds. Without m and v the first steps after a restart jolt, because Adam starts over with empty averages. Our tiny run's checkpoint is ${c(TINY_PARAMS)} × ${OPT_B} = ${c(CK_TINY)} bytes. One more use of the word: activation checkpointing recomputes parts of the forward pass instead of storing them, which costs about ${pc(RECOMPUTE, 0)} more compute (one extra forward pass on top of the usual 2 + 4 units) to save memory. It has nothing to do with surviving failures.`}</p>
      </>
    ),
    stage: at(10, <CkptMovie />),
    takeaway: `${gb(CK_BYTES, 0)} GB per save (${nz(CK_COST, 0)} s); save about every ${c(CK_OPT)} s, losing ${pc(ckOverhead(CK_OPT), 1)}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why pack documents instead of padding them?</dt><dd>Padding wastes slots on tokens the model reads for nothing. Our five documents: {PK_PAD_ROWS} padded rows are {pc(PK_PAD_UTIL, 0)} useful, {PK_ROWS} packed rows {pc(PK_PACK_UTIL, 1)}. Mask attention at the end marker if you can.</dd></dl>
        <dl className="lsn-qa"><dt>A micro-batch has 4 × 2,048 tokens, 8 accumulation rounds, 8 GPUs. Tokens per step?</dt><dd>4 × 2,048 × 8 × 8 = {c(TOK_PER_STEP)}, so a {c(TOKENS_TOTAL / 1e9)}-billion-token budget is {c(STEPS_TOTAL)} steps. When accumulating, sum gradients and token counts, then divide once, or unequal micro-batches bias the mean ({nz(ACC_WRONG, 3)} against {nz(ACC_TRUE, 3)} in our example).</dd></dl>
        <dl className="lsn-qa"><dt>Why does mixed precision keep a 32-bit master copy?</dt><dd>A small update can fall below half the gap between 16-bit numbers and round away: {W0} + {UPD} stays {W0} in bf16 and fp16, while {c(ACCUM_N)} such updates sum to {nz(ACCUM.f32, 2)} in fp32.</dd></dl>
        <dl className="lsn-qa"><dt>What does loss scaling fix, and when is it unnecessary?</dt><dd>fp16 cannot hold gradients below about 3e-8, so a gradient of 1e-8 becomes 0; multiplying by {SCALE} first keeps it. bf16 has fp32's range, so it usually skips scaling.</dd></dl>
        <dl className="lsn-qa"><dt>How much memory does training a 7B model need, before activations?</dt><dd>16 bytes a weight (2 + 2 + 4 + 4 + 4) = {gb(MEM7, 0)} GB. ZeRO-3 on 8 GPUs makes that {gb(Z_7B[3].bytes, 0)} GB each, at {nz(COMM_Z3 / COMM_DP, 1)}× the communication of plain data parallel.</dd></dl>
        <dl className="lsn-qa"><dt>Column or row split for tensor parallel?</dt><dd>A column split gives complete pieces to glue; a row split gives partial sums to add (an all-reduce). Pairing them in the feed-forward block needs one all-reduce.</dd></dl>
        <dl className="lsn-qa"><dt>How big is a pipeline bubble?</dt><dd>(p − 1)/(m + p − 1): {PP_P} stages and 8 micro-batches waste {pc(bubble(PP_P, 8), 1)}.</dd></dl>
        <dl className="lsn-qa"><dt>The loss spiked. What now?</dt><dd>Clip the gradient norm, skip batches whose loss is far above the running average, and roll back to a checkpoint if damage already landed. In our run skipping ({nz(R.badSkip.final, 4)}) beat clipping ({nz(R.badNone.final, 4)}) and rollback ({nz(R.badRollback.final, 4)}); one seed, so treat it as an illustration.</dd></dl>
        <dl className="lsn-qa"><dt>How often should a big run checkpoint?</dt><dd>√(2 × save time × time between failures): {c(CK_OPT)} s for a {nz(CK_COST, 0)} s save and a 6-hour failure interval, losing about {pc(ckOverhead(CK_OPT), 1)}. Related: <L to="training-fine-tuning/pretraining-llms-from-scratch">pretraining from scratch</L>, <L to="llms-genai/training-pipeline">the LLM training pipeline</L>.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Clean, pack, count tokens, set the rate, 16-bit maths, 16 bytes, shard, watch, save.',
  },
];

export default function LcPretrainingLlmsFromScratch({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
