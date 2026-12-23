import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ChainMovie, CountMovie, RnnChainMovie, ShareMovie } from '../three/learn/LoopMovies1';
import { DepthTimeMovie, HaltMovie, LoopMovie, MemoryMovie } from '../three/learn/LoopMovies2';
import { RecapLoopMovie, RltMovie, TradeMovie, TtcMovie } from '../three/learn/LoopMovies3';
import { AX, BIG, CH, COUNT, HALT, LOOP, MEM, PAR, RLT, RNN, TRADE, TTC, nf, sgn, v2 } from '../three/learn/loopStoryData';

const FLOW = ['Counting', 'RNN chain', 'Fixed depth', 'Shared block', 'One loop', 'Halting', 'Depth vs time', 'Memory', 'RLT', 'Test-time', 'Trade-offs', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Recurrent looped transformers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const { n, L, k } = COUNT, S = HALT.sat, Z = LOOP.zs, S2 = LOOP.st[1], P = PAR, c = CH.byLoops, M = MEM;

const STEPS: LessonStep[] = [
  {
    title: 'Counting the steps that must wait for each other',
    body: (
      <>
        <p className="lsn-definition">A <b>recurrent neural network (RNN)</b> reads one word at a time and carries a running summary. A <b>looped transformer</b> applies the same block again and again to its own output, so it can think for longer without adding weights.</p>
        <p>{`Every sequence model can be compared on one simple number: how many block evaluations must wait for the one before them. Take ${n} words and a block that is ${L} layers deep. An RNN has one cell per word and each cell needs the previous one, so ${n} steps in a row. A transformer runs its ${L} layers over all words at once, so ${L} steps in a row, however many words there are. Loop that ${L}-layer block ${k} times and you wait ${L} × ${k} = ${L * k}. The recurrent looped transformer (RLT, Zhang 2026) keeps one decoder state running from word to word, so word ${n} waits for ${L} encoder layers plus ${L} × ${n} decoder layers: ${L} + ${L * n} = ${L + L * n}.`}</p>
        <p>{`Only the RNN and RLT chains grow with the text. At real size, with 48 layers, the RLT chain behind word 500 is ${nf(BIG.rlt(500))} while a plain transformer stays at ${BIG.L}. These RLT counts follow from the published design; nobody has measured them as quality.`}</p>
      </>
    ),
    stage: at(0, <CountMovie />),
    takeaway: 'Count the evaluations that must wait: RNN n, Transformer L, looped L×k, RLT L + L×n.',
  },
  {
    title: 'The RNN chain: one running number, and a fading gradient',
    body: (
      <>
        <Tex block>{String.raw`h_t = \tanh(w\,h_{t-1} + x_t)`}</Tex>
        <p>{`Here is the smallest possible RNN: one number h and one weight w = ${RNN.w}. Feed it five inputs ${RNN.xs.map(sgn).join(', ')}. Word 1: ${RNN.w} × 0 + ${sgn(RNN.xs[0])} = ${sgn(RNN.pre[0])}, and tanh of that is ${sgn(RNN.hs[1])}. Word 2: ${RNN.w} × ${sgn(RNN.hs[1])} = ${sgn(RNN.wh[1])}, plus ${sgn(RNN.xs[1])} is ${sgn(RNN.pre[1])}, tanh gives ${sgn(RNN.hs[2])}. The scene carries on to ${sgn(RNN.hs[5])}. Each step needs the one before, so nothing can run in parallel.`}</p>
        <p>{`Training sends a gradient backwards through the same chain, and every step multiplies it by w × (1 − h²). At word 5 that is ${RNN.w} × ${RNN.slope[4].toFixed(2)} = ${RNN.fac[4].toFixed(2)}; at word 4, ${RNN.fac[3].toFixed(2)}; and the running product after five steps is ${RNN.prod[4].toFixed(2)}. Stretch it to fifty steps with a constant input of 0.5 and the signal reaching step 0 is ${RNN.cases[1].g[50].toExponential(1)} for w = ${RNN.cases[1].w}, and even ${RNN.cases[2].g[50].toExponential(1)} for w = ${RNN.cases[2].w}, because saturated tanh has a tiny slope. LSTMs and GRUs patched this without removing the chain.`}</p>
      </>
    ),
    stage: at(1, <RnnChainMovie />),
    takeaway: 'Sequential, and every step back multiplies by less than 1.',
  },
  {
    title: 'Why a fixed number of layers hits a wall',
    body: (
      <>
        <p>{`Transformers removed the chain: every word reads every other in one parallel step (see the `}<a href="/lessons/lc-attention-transformers">attention and transformers lesson</a>{`). The cost is that every word gets the same fixed number of layers, however hard the question.`}</p>
        <p>{`Here is a question that needs several steps. Seven nodes sit in a line, 0 to 6, and one pass of the block lets each node learn about its neighbours: one hop. Can node 0 reach node 5? After loop 1 node 0 knows nodes 0 to 1, after loop 2 nodes 0 to 2, and so on: five loops are needed. A model with only ${CH.layers} layers stops at node ${CH.layers} and cannot tell.`}</p>
        <p>{`Over all ${CH.total} questions "can i reach j?" the share answered by ${CH.layers} layers is ${CH.solved(2)} ÷ ${CH.total} = ${(CH.acc(2) * 100).toFixed(0)}%. With 1 loop it is ${c[1].n} ÷ ${CH.total} = ${(c[1].acc * 100).toFixed(0)}%, with 4 loops ${(c[4].acc * 100).toFixed(0)}%, and with 6 loops all ${CH.total}. The depth the problem needs is not known when the model is built; looping lets it be chosen when the model runs.`}</p>
      </>
    ),
    stage: at(2, <ChainMovie />),
    takeaway: 'k hops need k passes; a fixed depth answers only what it can reach.',
  },
  {
    title: 'One shared block: parameters counted by hand',
    body: (
      <>
        <Tex block>{String.raw`z^{(j)} = \text{Block}\big(z^{(j-1)}\big), \qquad j = 1, \dots, N \quad(\text{the same Block each time})`}</Tex>
        <p>{`The Universal Transformer (2018) replaced N different blocks with one block used N times. Count what that saves for a block of width d = ${P.d}. Attention has four d × d matrices (query, key, value, output): 4 × ${P.d}² = 4 × ${nf(P.dd)} = ${nf(P.attn)}. The feed-forward part has two matrices of d × 4d: 8 × ${nf(P.dd)} = ${nf(P.mlp)}. One block is ${nf(P.blk)} weights, ignoring small biases and norms. Four separate blocks cost 4 × ${nf(P.blk)} = ${nf(P.sep(4))}; one block used four times still costs ${nf(P.blk)}.`}</p>
        <p>{`What looping does not save is work. Each pass is ${nf(P.flops)} operations per word (two per weight, leaving out the attention scores), so twelve passes cost ${nf(12 * P.flops)} whether the twelve blocks are different or the same. Weights shrink twelve times; the operations stay. The block here is the attention and feed-forward pair from the attention lesson.`}</p>
      </>
    ),
    stage: at(3, <ShareMovie />),
    takeaway: 'Looping shrinks the weights by N and leaves the work unchanged.',
  },
  {
    title: 'One loop iteration on a two-number vector',
    body: (
      <>
        <Tex block>{String.raw`z_{\text{new}} = \tanh(W\,z_{\text{old}} + x)`}</Tex>
        <p>{`To see a loop, shrink the block to a 2 × 2 matrix W = [[0.5, 0.3], [−0.4, 0.6]] (hand-set, not trained) and let the word x = ${v2(LOOP.x)} be fed in on every pass. Loop 1 starts from z = (0, 0), so W·z is zero and z becomes tanh(x) = ${v2(Z[1])}. Loop 2, row 1: 0.5 × ${sgn(Z[1][0])} = ${sgn(S2.terms[0][0])} and 0.3 × ${sgn(Z[1][1])} = ${sgn(S2.terms[0][1])}, sum ${sgn(S2.a[0])}, plus 0.80 is ${sgn(S2.pre[0])}, tanh gives ${sgn(S2.z[0])}. Row 2: ${sgn(S2.terms[1][0])} and ${sgn(S2.terms[1][1])} make ${sgn(S2.a[1])}, minus 0.40 is ${sgn(S2.pre[1])}, tanh gives ${sgn(S2.z[1])}. So z = ${v2(Z[2])}.`}</p>
        <p>{`Keep going and the moves shrink: ${LOOP.delta.slice(0, 5).map((d) => d.toFixed(2)).join(', ')}. By loop ${LOOP.settle} z has settled at ${v2(LOOP.fixed)}, a fixed point where one more pass changes nothing. Three different blocks would not do the same: after three passes the shared W gives ${v2(Z[3])} and three separate matrices give ${v2(LOOP.sep[3])}. Looping is a choice to reuse one function, not a free upgrade.`}</p>
      </>
    ),
    stage: at(4, <LoopMovie />),
    takeaway: 'Same weights, new state each pass; the moves shrink toward a fixed point.',
  },
  {
    title: 'Adaptive halting: stop when the running total reaches 0.90',
    body: (
      <>
        <p>{`Not every word needs the same number of loops. Adaptive computation time gives each pass a halting chance p, the sigmoid of a score (here hand-set, not trained). For the word "sat": σ(${sgn(S.logits[0])}) = ${S.p[0].toFixed(2)}, σ(${sgn(S.logits[1])}) = ${S.p[1].toFixed(2)}, σ(${sgn(S.logits[2])}) = ${S.p[2].toFixed(2)}. The running total is ${S.cum.map((v) => v.toFixed(2)).join(', ')}; at pass ${S.N} it reaches ${HALT.thr.toFixed(2)}, so the word halts after N = ${S.N} loops.`}</p>
        <Tex block>{String.raw`\text{out} = \sum_{j<N} p_j\, z_j \;+\; R\, z_N, \qquad R = 1 - \sum_{j<N} p_j`}</Tex>
        <p>{`The last pass is given the remainder R = 1 − (${S.p[0].toFixed(2)} + ${S.p[1].toFixed(2)}) = ${S.R.toFixed(2)}, so the weights ${S.weights.map((w) => w.toFixed(2)).join(', ')} add to exactly 1. The output blends the three loop states from the previous step: ${S.weights[0].toFixed(2)} × ${v2(Z[1])} + ${S.weights[1].toFixed(2)} × ${v2(Z[2])} + ${S.weights[2].toFixed(2)} × ${v2(Z[3])} = ${v2(HALT.mix)}. Across the four words the loop counts are ${HALT.res.map((r) => `${r.w} ${r.N}`).join(', ')}: ${HALT.total} passes instead of ${HALT.res.length * Math.max(...HALT.res.map((r) => r.N))} if every word got the hardest word's five. Training adds a small penalty for the passes used, so the model does not simply loop forever.`}</p>
      </>
    ),
    stage: at(5, <HaltMovie />),
    takeaway: 'Add halting chances until 0.90; the remainder fills the last weight.',
  },
  {
    title: 'Recurrence over depth versus recurrence over time',
    body: (
      <>
        <p>{`Both an RNN and a looped transformer reuse one set of weights, but along different directions. The RNN reuses its cell along time: ${AX.n} words means ${AX.n} uses in a row, and word 5 cannot start before word 4 is done. The looped transformer reuses its block along depth: all ${AX.n} words go through pass 1 together, then pass 2 together. With ${AX.k} loops that is ${AX.k} steps in a row and ${AX.n} × ${AX.k} = ${AX.loopWork} evaluations in total, many of them side by side. Less waiting, more total work.`}</p>
        <p>{`Put both arrows in one picture, with 4 words and 3 loops: along time only gives a chain of 4 to the last word, along depth only gives 3, and both together gives 4 × 3 = 12, which is where RLT sits. The extra chain is what buys more sequential thinking; the price is that the time direction cannot be spread across words during training.`}</p>
      </>
    ),
    stage: at(6, <DepthTimeMovie />),
    takeaway: 'Same weights reused along time (RNN), depth (looped) or both (RLT).',
  },
  {
    title: 'Memory across segments',
    body: (
      <>
        <p>{`A long text is cut into segments, and the hidden states of the previous segment are kept as read-only memory for the next. Take ${M.T} words in segments of ${M.S}. Word ${M.hand} sits in segment 2. Without memory it sees only words ${M.handKeysNoMem.join(' and ')}: ${M.handKeysNoMem.length} words. With memory it also sees words 0 to 3 from the segment before: ${M.handKeys.length} words.`}</p>
        <p>{`Memory is stacked layer on layer. A last-word state in layer 2 reads layer-1 states of the previous segment, and those already read the segment before that. Counting the links exactly for the last word (15): with 1 layer it reaches back ${M.byLayers[0].span} words, with 2 layers ${M.byLayers[1].span}, with 3 layers ${M.byLayers[2].span}, against ${M.byLayers[0].noMem} for any depth without memory. The old states are only read, not trained through, which keeps the cost bounded. This is recurrence over time at the level of segments rather than single words.`}</p>
      </>
    ),
    stage: at(7, <MemoryMovie />),
    takeaway: 'Keep last segment\'s states: each extra layer reaches one segment further back.',
  },
  {
    title: 'RLT: looping carried across every word',
    body: (
      <>
        <p>{`The Recurrent Looped Transformer (Zhang, 2026) joins both ideas: a parallel causal encoder acts as a memory of the words so far, and a recurrent decoder keeps its loop state from one word to the next, even across the boundary between prompt and answer. With a ${L}-layer block, word ${RLT.chain[0].t} waits for ${RLT.chain[0].tot} evaluations, word 2 for ${RLT.chain[1].tot}, word 3 for ${RLT.chain[2].tot}, word 4 for ${RLT.chain[3].tot}: ${L} + ${L} × t.`}</p>
        <p>{`At real size (48 plus 48 layers) the work per word stays ${2 * BIG.L} evaluations, while the chain is ${nf(BIG.rlt(1))} for word 1, ${nf(BIG.rlt(100))} for word 100 and ${nf(BIG.rlt(500))} for word 500. Carrying state through the prompt also removes a mismatch in reinforcement-learning fine-tuning, which the paper gives as its motivation. Everything on screen is counted from the design, not measured: the paper reports no throughput or reasoning-quality numbers, no comparison with Universal Transformers, and the sequential decoder brings back part of the RNN's training cost.`}</p>
      </>
    ),
    stage: at(8, <RltMovie />),
    takeaway: 'RLT: the chain grows with every word while the work per word stays fixed.',
  },
  {
    title: 'Test-time compute: more loops for harder questions',
    body: (
      <>
        <p>{`Loops are a dial for thinking time at run time, with no new weights. Back to node 0 and node 5: two loops cost 2 × ${nf(TTC.per)} = ${nf(TTC.cost2)} operations per word and cannot tell; five loops cost 5 × ${nf(TTC.per)} = ${nf(TTC.costNeed)} and answer. Over the whole set of ${CH.total} questions, answers rise with the loops spent: ${TTC.rows.map((r) => `${r.k} loops ${(r.acc * 100).toFixed(0)}%`).join(', ')}. This is a toy, so the curve is exact and its sharp finish at 6 is a property of the chain; real tasks give softer curves.`}</p>
        <p>{`Then let each question stop early. The questions need 1 to 6 loops (6, 5, 4, 3, 2 and 1 of them respectively). Giving all 21 questions six loops costs 21 × 6 = 126 passes; stopping when done costs 6×1 + 5×2 + 4×3 + 3×4 + 2×5 + 1×6 = 56. That is the halting idea from earlier, used for budgeting. Compare reasoning models, which add thinking by writing more tokens: a loop adds depth inside the model without writing anything out.`}</p>
      </>
    ),
    stage: at(9, <TtcMovie />),
    takeaway: 'Loops turn run-time compute into accuracy; halting spends it where it is needed.',
  },
  {
    title: 'Trade-offs, honestly',
    body: (
      <>
        <p>{`Take twelve passes at d = ${P.d}. Twelve separate blocks hold ${nf(TRADE[2].params)} weights; one block looped twelve times holds ${nf(TRADE[3].params)}. Both do ${nf(TRADE[2].flops)} operations per word and both wait for 12 steps in a row. Training also has to keep the activations of every pass to run backpropagation, so that memory grows with the number of loops too. Looping is a way to pay in time instead of weights, which suits small devices and tasks that need variable depth.`}</p>
        <p>{`What is not shown yet: a looped block has to do the job of all twelve different blocks, so at equal weights it is a different, not a stronger, model; the table of four designs on screen compares costs, not quality. For RLT specifically the paper reports no measured speed or accuracy, so its benefit is a structural argument for now, and its decoder cannot be spread across words in training.`}</p>
      </>
    ),
    stage: at(10, <TradeMovie />),
    takeaway: 'Fewer weights and variable depth, but the same operations and no free quality.',
  },
  {
    title: 'Check yourself',
    body: (
      <>
        <dl className="lsn-qa"><dt>{`Four words, a ${L}-layer block looped ${k} times: how many steps in a row?`}</dt><dd>{`${L} × ${k} = ${L * k}. An RNN would need ${n}, a plain transformer ${L}.`}</dd></dl>
        <dl className="lsn-qa"><dt>{`How many weights does one block with d = ${P.d} have, and what does looping it 12 times cost?`}</dt><dd>{`${nf(P.attn)} + ${nf(P.mlp)} = ${nf(P.blk)}. Twelve loops cost no extra weights; twelve separate blocks cost ${nf(P.sep(12))}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does a looped block help on node 0 to node 5?</dt><dd>One pass moves information one hop, so five hops need five passes. A 2-layer model cannot get there; the loop count can be chosen when it runs.</dd></dl>
        <dl className="lsn-qa"><dt>{`Halting chances 0.18, 0.35, 0.55 with threshold 0.90: what are N and R?`}</dt><dd>{`The totals are 0.18, 0.53, 1.08, so it halts at N = 3 and R = 1 − 0.53 = ${S.R.toFixed(2)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the difference between recurrence over time and over depth?</dt><dd>Over time the weights are reused word after word, so words wait for each other. Over depth they are reused pass after pass on all words together.</dd></dl>
        <dl className="lsn-qa"><dt>What does looping not save?</dt><dd>Operations and the activations stored for training: both grow with the number of passes.</dd></dl>
        <dl className="lsn-qa"><dt>What has RLT not shown?</dt><dd>Measured speed, or that the extra depth turns into better reasoning.</dd></dl>
      </>
    ),
    stage: at(11, <RecapLoopMovie />),
    takeaway: 'Chain, parallel, looped, looped across words: weights down, thinking time up.',
  },
];

export default function RecurrentLoopedLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
