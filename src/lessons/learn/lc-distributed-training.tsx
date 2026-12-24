import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { WhyMovie, DataParMovie, RingMovie, AccumMovie } from '../three/learn/DistMoviesA';
import { ZeroDeepMovie, TensorMovie, PipeMovie, LayoutMovie } from '../three/learn/DistMoviesB';
import { CommMovie, FaultMovie, ClockMovie, SheetMovie } from '../three/learn/DistMoviesC';
import {
  ACCUM_RUN, ACT_AR, ACT_CKPT, ACT_FULL, B_PER_PARAM, CARDS7, CARDS70, CFGS, CK, CK_C, CK_LOST, CK_M, CK_OPT, CM_VOL, DP, DP_G, DP_MEAN, DP_NEW, DP_UNEVEN_MEAN, GPUS_ROWS, GRAD_BYTES7, L3, L3_P, L3_PER,
  MAX_REPLICAS, N7, PP, PP_MS, R_A, RING, RING_SUM, STATE7, STATE70, T_BWD, T_COMP, T_IN, T_NET, TP_SUM, TP_Y, Z70, Z7, Z_MEAN, Z_NEW, Z_SUM, bubble, c, clusterMtbfH, commDP, commZ3, daysAt, effNo, effOf, gb,
  naiveRoot, nz, pc, ringVol, tpVol, waste,
} from '../three/learn/distStoryData';

const FLOW = ['One card', 'Data parallel', 'Ring', 'Accumulate', 'ZeRO', 'Tensor', 'Pipeline', '3-D layout', 'Wire vs maths', 'Failures', 'The clock', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Distributed training flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const sg = (v: number) => (v < 0 ? '−' : '') + Math.abs(v);
const r = (i: number) => RING.msgs[i][0];

const STEPS: LessonStep[] = [
  {
    title: 'One card is not enough: the bytes of a weight',
    body: (
      <>
        <p className="lsn-definition"><b>Distributed training</b> means one training run spread over many GPUs, either to go faster or because the model does not fit on one. Which of the two problems you have decides which kind of splitting you need, so we start by measuring what training actually stores. The <L to="training-fine-tuning/pretraining-llms-from-scratch">pretraining lesson</L> counts these bytes once; here we go on from there and split them.</p>
        <p>{`Follow one weight through one Adam step. The forward pass reads the weight in 16 bits: 2 bytes. The backward pass writes its gradient, another 2. The update is accumulated in 32 bits, so there is a master copy of 4 bytes, and Adam keeps two running averages (the mean of the gradient and the mean of its square) of 4 bytes each. 2 + 2 + 4 + 4 + 4 = ${B_PER_PARAM} bytes per weight, and 12 of the ${B_PER_PARAM} are optimiser state. Now multiply: 7 billion weights × ${B_PER_PARAM} = ${gb(STATE7, 0)} GB. On an 80 GB card (assumed) that is ${nz(STATE7 / 80e9, 2)} cards, so ${CARDS7} are needed to hold the state alone. For 70 billion weights it is ${c(STATE70 / 1e9)} GB and ${CARDS70} cards.`}</p>
        <p>{`Then come the activations, the values the forward pass keeps for the backward pass. Take a 4096-wide, 32-layer model (assumed shape) and a micro-batch of 4 sequences of 2,048 tokens, which is ${c(8192)} tokens. One 16-bit vector per token is 4096 × 2 = 8,192 bytes, and a layer keeps about 16 such vectors (assumed), giving ${c(8192)} × 8,192 × 16 × 32 = ${gb(ACT_FULL, 1)} GB. If we keep one vector per layer and rebuild the rest during the backward pass, it is ${gb(ACT_CKPT, 1)} GB, at the price of one extra forward pass. Either way a single card is far past full, which is why the rest of this lesson is about splitting.`}</p>
      </>
    ),
    stage: at(0, <WhyMovie />),
    takeaway: `${B_PER_PARAM} bytes a weight: 7B is ${gb(STATE7, 0)} GB, 70B is ${c(STATE70 / 1e9)} GB, against an 80 GB card.`,
  },
  {
    title: 'Data parallel: the same model, different examples',
    body: (
      <>
        <p>{`The simplest split copies the whole model onto every GPU and gives each a different slice of the batch. To see why this is exact, shrink everything to one weight, w = ${DP.w}, and the loss (w·x − y)². Four workers each hold one example: (x, y) = (1, 3), (2, 3), (3, 6), (4, 5). The gradient of (w·x − y)² with respect to w is 2x(w·x − y), so the workers compute ${DP_G.map(sg).join(', ')}. They then average: (${DP_G.map(sg).join(' + ')}) / 4 = ${sg(DP_MEAN)}. That averaging step is the all-reduce. Every worker applies the same update, w = ${DP.w} − ${DP.lr} × (${sg(DP_MEAN)}) = ${nz(DP_NEW, 3)}, so all four copies are still identical.`}</p>
        <p>{`The picture is four boxes, each holding a full copy, sending a gradient to the middle and receiving the same average back. Nothing in the model is split; only the data is. The general reason it works is that the gradient of an average loss is the average of the gradients, so splitting the batch and averaging gives exactly what one big GPU would. The condition is equal shard sizes: with a 1 + 3 split the means are −4 and −10 and their mean is ${sg(DP_UNEVEN_MEAN)}, not ${sg(DP_MEAN)}. Real pipelines weigh each worker by its token count, the same sums-and-counts rule as in the pretraining lesson.`}</p>
        <p>Data parallel makes training faster, but it does nothing for memory: every GPU still holds all 16 bytes of every weight. That is the job of the later steps.</p>
      </>
    ),
    stage: at(1, <DataParMovie />),
    takeaway: `Gradients ${DP_G.map(sg).join(', ')} average to ${sg(DP_MEAN)}; every copy becomes w = ${nz(DP_NEW, 3)}.`,
  },
  {
    title: 'The ring all-reduce, worked by hand',
    body: (
      <>
        <p>{`How do four workers add their gradients without sending everything to one of them? They pass pieces round a ring. Give each worker four numbers (a toy gradient cut into four chunks): w0 has ${RING.states[0][0].join(', ')}, w1 has ${RING.states[0][1].join(', ')}, w2 has ${RING.states[0][2].join(', ')}, w3 has ${RING.states[0][3].join(', ')}. The column totals we are after are ${RING_SUM.join(', ')}. In round 1 every worker passes one chunk to its right neighbour, which adds it: w${r(0).from} sends chunk ${r(0).chunk} (${r(0).value}) to w${r(0).to}, whose own chunk ${r(0).chunk} becomes ${RING.states[0][r(0).to][r(0).chunk]} + ${r(0).value} = ${RING.states[1][r(0).to][r(0).chunk]}. After three rounds each chunk has been added up on exactly one worker. That half is called reduce-scatter.`}</p>
        <p>{`The second half only copies. Each finished chunk goes round the ring for three more rounds, and at the end every row reads ${RING_SUM.join(', ')}. Count what one worker sent: 3 + 3 = 6 chunks, each a quarter of the vector, so 6/4 = 1.5 times the vector. The general rule is 2(N − 1)/N times the buffer. For 7B gradients (${gb(GRAD_BYTES7, 0)} GB in 16 bits) at N = 4 that is ${gb(ringVol(4, GRAD_BYTES7), 0)} GB, at N = 8 it is ${gb(ringVol(8, GRAD_BYTES7), 1)} GB, and at N = 1,024 it is ${gb(ringVol(1024, GRAD_BYTES7), 1)} GB: the factor creeps toward 2 and stops.`}</p>
        <Tex block>{String.raw`\text{sent per worker} = \frac{2(N-1)}{N}\times \text{buffer size}`}</Tex>
        <p>{`Compare sending everything to one root: at N = 8 the root receives 7 × 14 = ${c(naiveRoot(8, GRAD_BYTES7) / 1e9)} GB and sends it back, and its one wire sets the time. The ring spreads the same work over every wire. The collective library details are in `}<L to="mlops/gpu-and-distributed-training">GPU infrastructure and distributed training</L>.</p>
      </>
    ),
    stage: at(2, <RingMovie />),
    takeaway: `Chunks added round a ring give ${RING_SUM.join(', ')} on every worker; each sends 2(N−1)/N of the buffer.`,
  },
  {
    title: 'Gradient accumulation and the global batch',
    body: (
      <>
        <p>{`Suppose you want the effect of four GPUs but own one. Run the four micro-batches one after another and add their gradients into a buffer without updating the weights: ${DP_G.map(sg).join(', ')} gives the running sums ${ACCUM_RUN.map(sg).join(', ')}. Divide by 4 and you get ${sg(DP_MEAN)}, the same number the four GPUs gave, and the same update ${nz(DP_NEW, 3)}. This is gradient accumulation, and it is the exact twin of data parallel in time instead of space.`}</p>
        <p>{`Combine the two. The global batch is micro-batch × accumulation steps × GPUs. With a micro-batch of 4 sequences, 8 GPUs and 32 accumulation steps you get 4 × 32 × 8 = ${c(CFGS[0].seqs)} sequences; 256 GPUs with no accumulation reach the same ${c(CFGS[3].seqs)}. At 4,096 tokens a sequence (assumed) each step reads ${c(CFGS[0].tokens)} tokens either way. Fewer GPUs just make each step longer.`}</p>
        <p>{`There is a communication bonus. If each GPU sent its gradient after every micro-batch, 4 micro-batches would cost 4 × ${gb(ringVol(8, GRAD_BYTES7), 1)} = ${gb(4 * ringVol(8, GRAD_BYTES7), 1)} GB of sending per GPU. Adding locally first and sending once costs ${gb(ringVol(8, GRAD_BYTES7), 1)} GB. The result is identical because a sum of sums is the sum of everything. The sums-and-counts trap with unequal micro-batches is worked in the `}<L to="training-fine-tuning/pretraining-llms-from-scratch">pretraining lesson</L>.</p>
      </>
    ),
    stage: at(3, <AccumMovie />),
    takeaway: `Buffer ${ACCUM_RUN.map(sg).join(' → ')}, /4 = ${sg(DP_MEAN)}; 4 × 32 × 8 = 4 × 1 × 256 = ${c(CFGS[0].seqs)}.`,
  },
  {
    title: 'ZeRO: stop keeping every copy of the state',
    body: (
      <>
        <p>{`Data parallel wastes memory: eight GPUs hold eight identical copies of the 12 optimiser bytes. ZeRO gives each GPU only its own slice. First by hand with 8 weights on 4 GPUs: GPU j owns weights 2j and 2j+1. All four GPUs still compute gradients for all 8 weights, but instead of an all-reduce they do a reduce-scatter: the sum for weights 2 and 3 goes only to GPU 1, which gets sums ${Z_SUM[2]} and ${Z_SUM[3]}, means ${Z_MEAN[2]} and ${Z_MEAN[3]}, and updates w = 10 − 0.5 × mean to ${nz(Z_NEW[2], 1)} and ${nz(Z_NEW[3], 1)}. Every owner does this for its own pair at the same time, and an all-gather then gives every GPU the full new weight list [${Z_NEW.map((v) => nz(v, 1)).join(', ')}].`}</p>
        <p>{`Now the memory, on the seven-billion-parameter model over 8 GPUs. Plain data parallel keeps 16 bytes a weight: ${gb(Z7[0].bytes, 0)} GB. Stage 1 shards the 12 optimiser bytes: 2 + 2 + 12/8 = ${nz(Z7[1].per, 1)} bytes, ${gb(Z7[1].bytes, 1)} GB. Stage 2 shards gradients too: 2 + 14/8 = ${nz(Z7[2].per, 2)} bytes, ${gb(Z7[2].bytes, 2)} GB. Stage 3 shards the weights as well: 16/8 = 2 bytes, ${gb(Z7[3].bytes, 0)} GB. For 70 billion weights on 64 GPUs stage 3 leaves ${nz(Z70[3].bytes / 1e9, 1)} GB each, which fits.`}</p>
        <p>{`The price is traffic. Stages 1 and 2 move about as much as plain data parallel (${gb(commDP(8), 1)} GB a GPU at N = 8). Stage 3 must gather each layer's weights before using it, twice, plus scatter the gradients: 3 × 7/8 × 14 = ${gb(commZ3(8), 2)} GB, ${nz(commZ3(8) / commDP(8), 1)} times more, which is hidden by fetching the next layer while computing this one. The pretraining lesson has the shorter version of this table; this step shows the update itself.`}</p>
      </>
    ),
    stage: at(4, <ZeroDeepMovie />),
    takeaway: `7B on 8 GPUs: ${Z7.map((z) => gb(z.bytes, 2)).join(', ')} GB; stage 3 costs ${nz(commZ3(8) / commDP(8), 1)}× the traffic.`,
  },
  {
    title: 'Tensor parallel: cut one matrix across devices',
    body: (
      <>
        <p>{`When even one layer is too big, or when we want one batch finished faster, split the matrices themselves. Take x = [2, 1] and a 2 × 4 matrix W1 with rows [1, 2, 3, −1] and [2, 1, −4, 1]. One device computes x·W1 = [4, 5, 2, −1]. Cut the columns in two: device 0 holds the first two columns and gets [4, 5], device 1 holds the last two and gets [2, −1]. Neither needs the other's help; an all-gather (each sends its half to the other) puts [4, 5, 2, −1] on both.`}</p>
        <p>{`A transformer block has two matrices in a row, so we can save a step. ReLU works on each number alone, so each device applies it to its own half: h = [4, 5] and h = [2, 0]. Now cut the second matrix W2 (rows [1, 0], [2, 1], [0, 3], [1, 1]) by rows, so device 0 uses its rows 1-2 and device 1 uses rows 3-4. Device 0 gets 4·[1, 0] + 5·[2, 1] = [14, 5], device 1 gets 2·[0, 3] + 0·[1, 1] = [0, 6]. These are partial sums, and one all-reduce adds them: [${TP_SUM.join(', ')}], exactly the one-device answer [${TP_Y.join(', ')}]. Column split, then row split, costs one all-reduce per pair of matrices.`}</p>
        <p>{`The all-reduces sit on the critical path of every layer. In the usual layout a block needs two in the forward pass and two in the backward. With the assumed shape (4096 wide, 32 layers, ${c(8192)} tokens) one all-reduce is ${c(8192)} × 4096 × 2 = ${nz(ACT_AR / 1e6, 1)} MB, and at tensor-parallel size 8 a micro-batch sends ${gb(tpVol(8), 1)} GB: ${nz((tpVol(8) / 450e9) * 1000, 0)} ms on a 450 GB/s in-node link (assumed) but ${nz((tpVol(8) / 50e9) * 1000, 0)} ms at 50 GB/s between nodes. So tensor parallel stays inside one node.`}</p>
      </>
    ),
    stage: at(5, <TensorMovie />),
    takeaway: `Columns then rows: partial sums [14, 5] + [0, 6] = [${TP_SUM.join(', ')}] with one all-reduce.`,
  },
  {
    title: 'Pipeline parallel: stages, micro-batches and the bubble',
    body: (
      <>
        <p>{`Another split puts different layers on different GPUs: stage 1 runs the first layers, hands the activations to stage 2, and so on. If a whole batch went through at once, only one stage would work while the rest waited, so the batch is cut into micro-batches that follow each other down the pipe. With ${PP.p} stages and ${PP.m} micro-batches, the first micro-batch needs ${PP.p} slots to reach the last stage, and the rest follow one slot apart, so the forward pass takes ${PP.m} + ${PP.p} − 1 = ${PP.m + PP.p - 1} slots while each stage works only ${PP.m}. The idle share is ${PP.p - 1}/${PP.m + PP.p - 1} = ${pc(bubble(PP.p, PP.m), 1)}.`}</p>
        <Tex block>{String.raw`\text{bubble}=\frac{p-1}{m+p-1}`}</Tex>
        <p>{`The picture draws forward (blue) and backward (orange) for 4 stages and 4 micro-batches: ${4 * 8} busy cells in a 4 × 14 grid, ${56 - 32} grey, and 24/56 = ${pc(bubble(4, 4), 1)} equals 3/7. For m = ${PP_MS.join(', ')} with 4 stages the bubble is ${PP_MS.map((q) => pc(bubble(4, q), 1)).join(', ')}. More micro-batches shrink it, until activation memory says stop (assuming every slot takes equal time).`}</p>
        <p>{`That memory limit is where the schedule matters. If every forward pass runs first, a stage holds all ${PP.m} micro-batches' activations. If each stage switches to one backward per forward as soon as it can, stage 1 holds ${Math.min(PP.m, PP.p)} and the last stage only 1, with the same bubble. Pipeline traffic is light: one activation hand-off of ${nz(ACT_AR / 1e6, 1)} MB per micro-batch between neighbours, so it tolerates the slower links between nodes.`}</p>
      </>
    ),
    stage: at(6, <PipeMovie />),
    takeaway: `3/(8+3) = ${pc(bubble(4, 8), 1)}; m = ${PP_MS.join(', ')} gives ${PP_MS.map((q) => pc(bubble(4, q), 1)).join(', ')}.`,
  },
  {
    title: 'Putting the three splits on a grid of nodes',
    body: (
      <>
        <p>{`Large runs use all three at once. Take 64 GPUs as ${L3.tp} tensor × ${L3.pp} pipeline × ${L3.dp} data (an example layout) and give each GPU a rank from 0 to 63 with rank = dp × 32 + pp × 8 + tp. Rank ${R_A}: ${R_A} = 1 × 32 + 5, so dp = 1 and the rest is 5; 5 = 0 × 8 + 5, so pp = 0 and tp = 5. Its tensor group is every rank with the same dp and pp: 32 to 39, which is one node. Its pipeline group keeps dp and tp and varies pp: 37, 45, 53, 61. Its data group varies dp: 5 and 37.`}</p>
        <p>{`The grid shows 8 rows, one per node, coloured by pipeline stage, with the top four rows one data replica and the bottom four the other. The point of choosing it this way: the chatty traffic (tensor all-reduces, every layer) stays inside a row on the fast link; the pipeline sends one small hand-off between neighbouring stages; and the data-parallel sum happens once per step between two replicas.`}</p>
        <p>{`Memory for a 70-billion-parameter model: weights and gradients are split 8 × 4 = 32 ways, 4 × 70e9 / 32 = ${nz((4 * 70e9) / 32 / 1e9, 3)} GB; the 12 optimiser bytes are also split across the two replicas, 12 × 70e9 / 64 = ${nz((12 * 70e9) / 64 / 1e9, 3)} GB; total ${nz(L3_PER / 1e9, 3)} GB per GPU. Full stage-3 sharding over 64 GPUs would give 17.5 GB, but every layer would have its weights gathered across the whole cluster. The ${L3_P}-GPU 3-D layout trades a little memory for traffic that stays near its wire.`}</p>
      </>
    ),
    stage: at(7, <LayoutMovie />),
    takeaway: `64 = 8 × 4 × 2; rank ${R_A} is dp 1, pp 0, tp 5; ${nz(L3_PER / 1e9, 2)} GB a GPU for 70B.`,
  },
  {
    title: 'Communication against compute: the wire has a bill',
    body: (
      <>
        <p>{`All splitting is paid for in sending, so compare the two clocks. Take the 7B model, ${c(8192)} tokens on each GPU, 8 GPUs. Compute is about 6 × weights × tokens = 6 × 7e9 × ${c(8192)} FLOPs; on a chip that sustains 400 TFLOP/s (assumed, 40% of a 1,000 TFLOP/s peak) that is ${nz(T_COMP, 3)} s. The gradient all-reduce sends ${gb(CM_VOL, 1)} GB a GPU. At 450 GB/s inside a node (assumed) that is ${nz(T_IN, 3)} s; at 50 GB/s between nodes (assumed) it is ${nz(T_NET, 2)} s. If nothing overlaps, the busy share is ${pc(effNo(T_COMP, T_IN), 1)} in a node and ${pc(effNo(T_COMP, T_NET), 1)} between nodes.`}</p>
        <p>{`Two remedies. First, overlap: of the 6 units of work, the backward pass is 4 (${nz(T_BWD, 3)} s), and gradients become ready layer by layer, so sending can start while the backward pass still runs. If sending (${nz(T_NET, 2)} s) fits inside that window, nothing is exposed; this is the ideal, and real runs always leave the last piece exposed. Second, accumulate: with 1, 2, 4 and 8 micro-batches per send the busy share (no overlap, between nodes) is ${[1, 2, 4, 8].map((a) => pc(effNo(a * T_COMP, T_NET), 1)).join(', ')}.`}</p>
        <p>{`Stage-3 sharding sends ${nz(commZ3(8) / commDP(8), 1)} times as much as plain data parallel (${gb(commZ3(8), 2)} GB against ${gb(commDP(8), 1)} GB), so it leans on overlap even more. The fix for a slow wire is never a faster formula: it is more compute per byte sent, or a faster wire. Every time figure here follows from the assumed chip and link speeds, so replace them with measured ones before using the numbers.`}</p>
      </>
    ),
    stage: at(8, <CommMovie />),
    takeaway: `Compute ${nz(T_COMP, 2)} s against ${nz(T_IN, 3)} s in a node and ${nz(T_NET, 2)} s between nodes (assumed links).`,
  },
  {
    title: 'Failures and checkpoints at cluster scale',
    body: (
      <>
        <p>{`A long run on many GPUs will be interrupted, so the state is saved at intervals. By hand: suppose a 70B run on ${c(CK.n)} GPUs saves every ${CK.every} steps (assumed) and a failure strikes at step ${c(CK.failAt)}. The last save was at ${c(Math.floor(CK.failAt / CK.every) * CK.every)}, so ${CK_LOST} steps are lost; at 10 s a step (assumed) that is ${c(CK_LOST * 10)} s of the whole cluster's time, plus the time to reload. A failure lands on average halfway through an interval, so about half the interval is lost each time.`}</p>
        <p>{`Failures also get commoner as the cluster grows. If one GPU fails about once in 50,000 hours (assumed), a job on N GPUs stops about every 50,000/N hours: ${[8, 64, 1024, 16384].map((n) => `${c(n)} GPUs: ${nz(clusterMtbfH(n), n >= 1024 ? 1 : 0)} h`).join(', ')}. At 1,024 GPUs that is ${nz(clusterMtbfH(1024), 1)} h, or ${c(CK_M)} s between failures. This assumes independent failures, which is optimistic.`}</p>
        <p>{`How often to save? Saving costs time too. The state to save is 12 bytes a weight, 840 GB for 70B, at 100 GB/s (assumed) so C = ${nz(CK_C, 1)} s. Saving every τ seconds wastes C/τ of the run; failures waste about τ/(2M) where M = ${c(CK_M)} s is the time between failures. The sum is smallest where the two are equal, which gives τ = √(2CM) = √(2 × ${nz(CK_C, 1)} × ${c(CK_M)}) = ${c(CK_OPT)} s, about ${c(CK_OPT / 10)} steps, with ${pc(waste(CK_C, CK_M, CK_OPT), 2)} of the run wasted. Saving every 60 s wastes ${pc(waste(CK_C, CK_M, 60), 1)} and every 20,000 s wastes ${pc(waste(CK_C, CK_M, 20000), 1)}. The rule is first-order: it ignores restart time and slow saves.`}</p>
      </>
    ),
    stage: at(9, <FaultMovie />),
    takeaway: `Save every √(2CM) = ${c(CK_OPT)} s: ${pc(waste(CK_C, CK_M, CK_OPT), 2)} wasted, against ${pc(waste(CK_C, CK_M, 60), 1)} at 60 s.`,
  },
  {
    title: 'How many GPUs, how many days',
    body: (
      <>
        <p>{`Put the pieces on one clock. Training a 7B model on 1 trillion tokens (assumed) needs about 6 × 7e9 × 1e12 = 4.2 × 10²² FLOPs. Eight GPUs at 400 TFLOP/s sustain 3.2 × 10¹⁵ FLOP/s, so even with perfect use it takes ${c(4.2e22 / 3.2e15)} s = ${nz(daysAt(8, 1), 1)} days. With the in-node busy share ${pc(effOf(8), 1)} from the last step it is ${nz(daysAt(8, effOf(8)), 1)} days, about five months. One node will not do.`}</p>
        <p>{`More GPUs shorten it, but not for free: beyond one node the sends cross the slower link, and we take the busy share with 4 accumulation steps (${pc(effOf(64), 1)}). That gives ${GPUS_ROWS.slice(1).map((g) => `${c(g)} GPUs: ${nz(daysAt(g, effOf(g)), 2)} days`).join(', ')}. Going from 8 to 64 GPUs is ${nz(daysAt(8, effOf(8)) / daysAt(64, effOf(64)), 1)} times faster, not 8. Failures and restarts add more, as the last step showed.`}</p>
        <p>{`There is also a ceiling on data parallel itself. Suppose a step should read no more than ${c(4194304)} tokens (assumed; larger batches stop helping the loss). Each replica reads ${c(8192)} tokens, so there can be at most ${c(4194304)} / ${c(8192)} = ${c(MAX_REPLICAS)} replicas. A 4,096-GPU job is therefore ${c(MAX_REPLICAS)} replicas of 8 GPUs, and the 8 inside each replica are tensor or pipeline parallel. This is why large runs combine all three splits.`}</p>
      </>
    ),
    stage: at(10, <ClockMovie />),
    takeaway: `4.2 × 10²² FLOPs: ${nz(daysAt(8, effOf(8)), 0)} days on 8 GPUs, ${nz(daysAt(4096, effOf(4096)), 2)} on 4,096; at most ${c(MAX_REPLICAS)} replicas.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a 7B model not train on one 80 GB card?</dt><dd>Mixed-precision Adam keeps {B_PER_PARAM} bytes a weight (2 + 2 + 4 + 4 + 4): {gb(STATE7, 0)} GB before activations, which add {gb(ACT_FULL, 1)} GB in our example shape.</dd></dl>
        <dl className="lsn-qa"><dt>What does a ring all-reduce send, and why is it used?</dt><dd>2(N − 1)/N of the buffer per worker, at most twice the buffer ({gb(ringVol(8, GRAD_BYTES7), 1)} GB for 14 GB at N = 8), spread evenly, where a root would take {c(naiveRoot(8, GRAD_BYTES7) / 1e9)} GB through one wire.</dd></dl>
        <dl className="lsn-qa"><dt>What are ZeRO stages 1, 2 and 3?</dt><dd>They shard the optimiser state, then the gradients, then the weights across the data-parallel GPUs: {Z7.map((z) => gb(z.bytes, 2)).join(', ')} GB a GPU for 7B on 8. Stage 3 sends {nz(commZ3(8) / commDP(8), 1)}× the traffic.</dd></dl>
        <dl className="lsn-qa"><dt>How is a matmul split across devices?</dt><dd>By columns (outputs are independent, then gather) or by rows (partial sums, then all-reduce). Columns then rows gives one all-reduce per two matrices.</dd></dl>
        <dl className="lsn-qa"><dt>What is the pipeline bubble?</dt><dd>(p − 1)/(m + p − 1) of the time idle: {pc(bubble(4, 4), 1)} at m = 4 and {pc(bubble(4, 16), 1)} at m = 16 for 4 stages. Alternating forward and backward cuts memory, not the bubble.</dd></dl>
        <dl className="lsn-qa"><dt>Why keep tensor parallel inside a node?</dt><dd>It sends four all-reduces a layer on the critical path: {gb(tpVol(8), 1)} GB a micro-batch in our example, {nz((tpVol(8) / 450e9) * 1000, 0)} ms on a fast link and {nz((tpVol(8) / 50e9) * 1000, 0)} ms on a slow one (assumed speeds).</dd></dl>
        <dl className="lsn-qa"><dt>How often should a big run checkpoint?</dt><dd>About √(2 × save cost × time between failures): {c(CK_OPT)} s in our example. Related: <L to="training-fine-tuning/pretraining-llms-from-scratch">pretraining from scratch</L>, <L to="mlops/gpu-and-distributed-training">GPU infrastructure</L>.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Bytes, ring, ZeRO, tensor, pipeline, grid, wire, failures, clock.',
  },
];

export default function LcDistributedTraining({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
void N7; void ACT_CKPT; void DP_G; void TP_Y; void CARDS7; void CARDS70; void T_BWD;
