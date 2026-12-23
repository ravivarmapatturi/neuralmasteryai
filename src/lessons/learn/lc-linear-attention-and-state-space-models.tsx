import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CostMovie, KernelMovie, OrderMovie, RunMovie } from '../three/learn/LinMovies1';
import { ConvMovie, DeltaMovie, DiscMovie, MemoryMovie, SsmMovie } from '../three/learn/LinMovies2';
import { CostCompareMovie, PickMovie, SelectiveMovie } from '../three/learn/LinMovies3';
import {
  COST, D_REAL, DELTA_HAND, DM, FIX, HY, KERNEL, LIN, LONG_N, MARK_KEPT, MEM, MEM_S3, MEM_PAIRS, OUTERS, PK, PQ, QI, RECALL, RUN, SEL, SOFT, SSM_RUN, big, euler, exactStep, fN, readS, recallAt, stepRun, zoh,
} from '../three/learn/linAttnStoryData';

const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const v2 = (v: number[]) => `(${v.map(fN).join(', ')})`;
const w2 = (v: number[]) => `(${v.map(f2).join(', ')})`;
const m2 = (M: number[][]) => `[[${M[0].map(fN).join(', ')}], [${M[1].map(fN).join(', ')}]]`;

const FLOW = ['Why n²', 'Kernel trick', 'Reorder', 'Running state', 'Fixed memory', 'Delta rule', 'State space', 'Discretise', 'Convolution', 'Selective', 'Cost', 'Which to use'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Linear attention and state-space models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const S = SOFT[QI], L = LIN[QI], R3 = RUN[3], R2 = RUN[2], D = DELTA_HAND, Z = zoh(0.5), E = euler(0.5), ZR = stepRun(0.5, 2, 'zoh'), ER = stepRun(0.5, 2, 'euler');
const GB = (HY.full / 2 ** 30).toFixed(0), GBH = (HY.hybrid / 2 ** 30).toFixed(0);

const STEPS: LessonStep[] = [
  {
    title: 'Why softmax attention costs n × n',
    body: (
      <>
        <p className="lsn-definition"><b>Linear attention</b> and <b>state-space models (SSMs)</b> are ways to read a long text without comparing every word with every other word. Instead of keeping all the past words around, they keep a small fixed-size summary and update it once per word. This lesson uses the same sentence as the <a href="/lessons/lc-attention-transformers">attention and transformers lesson</a>, "the cat sat down", with vectors of only two numbers so that every step can be done by hand.</p>
        <p>{`Start with what ordinary attention does for the last word, "down". Its query is q = (2.4, 0.4) (the divide by √d is already folded in). It is multiplied with the key of each word: 0.24 + 0.24 = ${f2(S.s[0])} for "the", then ${f2(S.s[1])} for "cat", ${f2(S.s[2])} for "sat" and ${f2(S.s[3])} for "down". Softmax turns each score into e to the power of the score, ${w2(S.ex)}, adds them to ${S.sum}, and divides: the weights are ${w2(S.w)}. "down" looks mostly at "cat". The new vector is the weighted sum of the four values, ${w2(S.out)}.`}</p>
        <p>{`The expensive part is not this one word but that every word needs its own row. Four words give a 4 × 4 grid of 16 scores; eight words give 64, sixteen give 256. Counting multiply-adds for the two big products, Q Kᵀ and (scores) V, gives 2 n² d, which is ${COST.quad(4, 2)} for our four words with d = 2 and about ${big(COST.quad(1000, 128))} for a thousand words at d = 128. Double the text and the work grows four times. There is a second cost while writing: every old key and value must stay in memory (the KV cache), so memory grows with every word too.`}</p>
        <p>The rest of the lesson looks for a way out of both costs. The trick is hiding in the exponential: it is the only thing that forces a score for every pair before anything can be added up.</p>
        <Tex block>{String.raw`\text{out}_i=\frac{\sum_j e^{q_i\cdot k_j}\,v_j}{\sum_j e^{q_i\cdot k_j}}`}</Tex>
      </>
    ),
    stage: at(0, <CostMovie />),
    takeaway: 'Softmax needs a score for every pair of words: n × n work, plus a KV cache that grows with n.',
  },
  {
    title: 'The kernel trick: replace e^(q·k) by φ(q)·φ(k)',
    body: (
      <>
        <p>{`Suppose the score between two words were not e^(q·k) but a product of two separate pieces, φ(q)·φ(k), where φ is a function applied to each vector on its own. A simple choice is φ(x) = x + 1 for positive x and e^x otherwise (called elu + 1), which is never zero or negative. For "down", φ(q) = (2.4 + 1, 0.4 + 1) = (3.4, 1.4). The keys become φ(k) = ${w2(PK[0])} for "the", ${w2(PK[1])} for "cat", ${w2(PK[2])} for "sat" and ${w2(PK[3])} for "down".`}</p>
        <p>{`The scores are now plain dot products: 3.4 × 1.1 + 1.4 × 1.6 = ${f2(L.s[0])} for "the", then ${f2(L.s[1])}, ${f2(L.s[2])} and ${f2(L.s[3])}. They add up to ${L.den}. The output is Σ score × value divided by Σ score: the top is ${v2(L.num)}, and dividing by ${L.den} gives ${v2(L.out)}. The weights, score ÷ sum, are ${w2(L.w)}.`}</p>
        <p>Compare them with softmax's ${w2(S.w)}. Linear weights are much flatter: the biggest is 0.30 instead of 0.59. That is the price of removing the exponential, which stretched small differences into a sharp choice. The second scene plots the two functions, the third shows all four rows of weights for both methods side by side. What we gained is that the score now splits into a q part and a k part, and the next step shows why that matters.</p>
        <Tex block>{String.raw`\text{out}_i=\frac{\sum_j \varphi(q_i)\cdot\varphi(k_j)\,v_j}{\sum_j \varphi(q_i)\cdot\varphi(k_j)}`}</Tex>
      </>
    ),
    stage: at(1, <KernelMovie />),
    takeaway: 'Swap the exponential for a feature map φ: scores become φ(q)·φ(k), flatter but separable.',
  },
  {
    title: 'Reorder the multiplication: build S once',
    body: (
      <>
        <p>{`Look at the top of the fraction for "down": the sum over words of φ(q)·φ(k_j) times v_j. Because φ(q) does not depend on j it can be pulled out of the sum. What is left inside is Σ φ(k_j) v_jᵀ, a sum of small grids, one per word. For "cat" the grid is φ(k) × vᵀ with φ(k) = (2.0, 1.2) and v = (1.0, 0.8), which is ${m2(OUTERS[1])}. Add the four grids, one for each word, and the first cell is ${OUTERS.map((M) => fN(M[0][0])).join(' + ').replace(/\+ -/g, '- ')} = ${fN(R3.S[0][0])}. The whole sum is S = ${m2(R3.S)}, and the same trick on the bottom of the fraction gives z = Σ φ(k) = ${v2(R3.z)}.`}</p>
        <p>{`Now read it with the query: the top is φ(q)ᵀ S, which is 3.4 × ${fN(R3.S[0][0])} + 1.4 × ${fN(R3.S[1][0])} = ${fN(R3.num[0])} and 3.4 × ${fN(R3.S[0][1])} + 1.4 × ${fN(R3.S[1][1])} = ${fN(R3.num[1])}; the bottom is φ(q)·z = ${R3.den}. Dividing gives ${v2(R3.out)}, the same output as before, digit for digit, because we only changed the order of multiplying and adding. Matrix multiplication is associative, so (φ(Q) φ(K)ᵀ) V = φ(Q) (φ(K)ᵀ V).`}</p>
        <p>{`The point is the size of what is in the middle. The left order builds an n × n grid of scores; the right order builds S, which is d × d, however many words there are. The cost falls from 2 n² d (${COST.quad(4, 2)} here) to 2 n d² (${COST.lin(4, 2)} here), and at n = 32,768 with d = 128 from ${big(COST.quad(32768, D_REAL))} to ${big(COST.lin(32768, D_REAL))} multiply-adds. With softmax this reordering is impossible, because the exponential sits between q and k.`}</p>
        <Tex block>{String.raw`\big(\varphi(Q)\varphi(K)^\top\big)V=\varphi(Q)\big(\varphi(K)^\top V\big)`}</Tex>
      </>
    ),
    stage: at(2, <OrderMovie />),
    takeaway: 'Pull φ(q) out of the sum: build S = Σ φ(k) vᵀ once (d × d), and the n × n grid is never needed.',
  },
  {
    title: 'The same thing as a running state',
    body: (
      <>
        <p>{`Because S is just a sum over words, it can be built word by word. This is the recurrent view. Before "sat" arrives the state holds the first two words, S = ${m2(RUN[1].S)} and z = ${v2(RUN[1].z)}. The new word adds its own grid, φ(k) vᵀ = ${m2(OUTERS[2])}, so S becomes ${m2(R2.S)}, and z becomes ${v2(R2.z)}. Now "sat" reads the state with its own φ(q) = ${v2(PQ[2])}: the top is ${v2(R2.num)}, the bottom ${R2.den}, so y = ${v2(R2.out)}. No earlier word is looked at again; everything it had to say is already inside S.`}</p>
        <p>{`Doing this for all four words gives the table of the second scene: the outputs of the running state are ${RUN.map((r) => w2(r.out)).join(', ')}, and the rows of the n × n attention form give exactly the same eight numbers. Linear attention is therefore an RNN whose memory is the matrix S, a recurrent network that was trained in the parallel, grid form.`}</p>
        <p>{`This is the second saving. A softmax model must keep keys and values for all words: 2 n d numbers, ${MEM.kv(1000, 128).toLocaleString('en-US')} for a thousand words at d = 128. The linear model keeps S and z, d² + d = ${MEM.lin(128).toLocaleString('en-US')} numbers, whether the text has ten words or a million. Token 10,000 costs the same as token 10.`}</p>
        <Tex block>{String.raw`S_t=S_{t-1}+\varphi(k_t)\,v_t^\top,\qquad z_t=z_{t-1}+\varphi(k_t),\qquad y_t=\frac{\varphi(q_t)^\top S_t}{\varphi(q_t)\cdot z_t}`}</Tex>
      </>
    ),
    stage: at(3, <RunMovie />),
    takeaway: 'Update S once per word and read it with φ(q): same outputs as the grid, with fixed memory.',
  },
  {
    title: 'What a fixed-size state can and cannot remember',
    body: (
      <>
        <p>{`A fixed memory cannot hold everything. Take the smallest case: a 2 × 2 state, so four numbers, and plain keys. Write the pair k1 = (1, 0) with value (3, 1) and the pair k2 = (0, 1) with value (2, 4): S = ${m2(MEM_PAIRS.slice(0, 2).reduce((M, p) => M.map((r, a) => r.map((x, c) => x + p.k[a] * p.v[c])), [[0, 0], [0, 0]]))}. Reading with k1 returns (3, 1) and with k2 returns (2, 4), both exact, because the two keys point in different directions.`}</p>
        <p>{`Now write a third pair, key (0.6, 0.8) with value (1, 5). The state becomes ${m2(MEM_S3)}. Reading k1 now returns ${v2(readS(MEM_PAIRS[0].k, MEM_S3))} instead of (3, 1), and reading k3 returns 0.6 × (3.6, 4) + 0.8 × (2.8, 8) = ${v2(readS(MEM_PAIRS[2].k, MEM_S3))} instead of (1, 5). Three items do not fit into a two-dimensional space without overlapping, so every read is blurred by the others.`}</p>
        <p>{`The second scene repeats this with random keys in a ${DM} × ${DM} state (64 numbers), averaged over 30 seeded runs. The read-back error, relative to the size of the stored value, is ${recallAt(RECALL.add, 2).toFixed(2)} for 2 pairs, ${recallAt(RECALL.add, 8).toFixed(2)} for 8 and ${recallAt(RECALL.add, 32).toFixed(2)} for 32. A softmax model's KV cache, which keeps every key and value separately, can look up any of them exactly. That is the real trade-off: a compressed state is fast and small but lossy, so it is weak at tasks such as copying a phone number from page three.`}</p>
      </>
    ),
    stage: at(4, <MemoryMovie />),
    takeaway: 'A d × d state holds about d separate items cleanly; beyond that, reads blur together.',
  },
  {
    title: 'The delta rule: overwrite instead of add',
    body: (
      <>
        <p>{`Adding has a second flaw: it never erases. Write the key (1, 0) with value (3, 1), and later the same key with a new value (5, 2). The additive state holds ${m2(D.addS)}, so reading the key gives (3 + 5, 1 + 2) = ${v2(D.addRead)}, a pile-up of old and new, when we wanted (5, 2).`}</p>
        <p>{`The delta rule first asks the state what it already says about this key. Reading gives ${v2(D.read)}. The error is the new value minus that: (5, 2) − (3, 1) = ${v2(D.err)}. Only the error is written, and the first row of the state becomes (3 + 2, 1 + 1) = ${v2(D.delS[0])}. Reading the key now gives ${v2(D.delRead)}: the update, exactly. This is the rule used by DeltaNet and its gated successors.`}</p>
        <p>{`On random keys in the ${DM} × ${DM} state the second scene shows the error falling from ${recallAt(RECALL.add, 8).toFixed(2)} to ${recallAt(RECALL.delta, 8).toFixed(2)} at 8 pairs and from ${recallAt(RECALL.add, 32).toFixed(2)} to ${recallAt(RECALL.delta, 32).toFixed(2)} at 32. It helps, but 64 numbers are still 64 numbers: the delta rule makes the memory editable, not bigger.`}</p>
        <Tex block>{String.raw`S_t=(I-\beta\,k_tk_t^\top)S_{t-1}+\beta\,k_tv_t^\top`}</Tex>
      </>
    ),
    stage: at(5, <DeltaMovie />),
    takeaway: 'Write only the error between the new value and what the state already says: overwrite, not pile up.',
  },
  {
    title: 'State-space models: a state, updated by a fixed rule',
    body: (
      <>
        <p>{`A state-space model (SSM) comes from control theory and has the same shape as the running state, but the update rule is written down first instead of derived from attention. A small hidden state h is updated for each input number x: h = A h + B x, and the output is y = C h. Take two numbers of state with A = [[0.5, 0.2], [0, 0.4]], B = (1, 0.5) and C = (1, 2), and give the four words of "the cat sat down" the input numbers 1, 0, 2, 0.`}</p>
        <p>{`Word 1: h = B × 1 = ${v2(SSM_RUN[0].h)}, so y = 1 × 1 + 2 × 0.5 = ${fN(SSM_RUN[0].y)}. Word 2 has x = 0, so the state just decays: A h = (0.5 × 1 + 0.2 × 0.5, 0 + 0.4 × 0.5) = ${v2(SSM_RUN[1].h)} and y = ${fN(SSM_RUN[1].y)}. Word 3 has x = 2: A h = (0.3 + 0.04, 0.08) = ${v2(SSM_RUN[2].ah)}, B x = (2, 1), so h = ${v2(SSM_RUN[2].h)} and y = 1 × 2.34 + 2 × 1.08 = ${fN(SSM_RUN[2].y)}. Word 4: h = ${v2(SSM_RUN[3].h)} and y = ${fN(SSM_RUN[3].y)}.`}</p>
        <p>Read the story in the numbers: the matrix A is how fast memory fades, B is how an input is written in, C is how the state is read out. The second scene runs sixteen steps and shows that one input of 1 produces the outputs 2, 1, 0.5, 0.25, halving at each step, and that two inputs simply add their effects. Compared with linear attention, the state is not a table of key-value pairs but a compact summary with a built-in fade, and the cost per word is the same however long the text.</p>
        <Tex block>{String.raw`h_t=\bar A\,h_{t-1}+\bar B\,x_t,\qquad y_t=C\,h_t`}</Tex>
      </>
    ),
    stage: at(6, <SsmMovie />),
    takeaway: 'h = A h + B x, y = C h: A sets how memory fades, B how input enters, C what is read out.',
  },
  {
    title: 'Discretisation: from continuous time to steps',
    body: (
      <>
        <p>{`SSMs are usually written for continuous time, h' = a h + b x, and then turned into steps of a chosen size Δ. Take the simplest case, a single number with a = −1 and b = 1, fed with the input 1 from rest. The exact answer is 1 − e^(−t). For a step of Δ = 0.5 the exact one-step rule (called zero-order hold) is Ā = e^(Δ a) = e^(−0.5) = ${f3(Z.A)} and B̄ = (Ā − 1) / a × b = ${f3(Z.B)}.`}</p>
        <p>{`Run two steps: h1 = ${f3(Z.A)} × 0 + ${f3(Z.B)} × 1 = ${f3(ZR[1])}, and h2 = ${f3(Z.A)} × ${f3(ZR[1])} + ${f3(Z.B)} = ${f3(ZR[2])}. The exact value at t = 1 is 1 − e^(−1) = ${f3(exactStep(1))}: they match, and not by luck. The same holds for one step of Δ = 1 or four steps of Δ = 0.25 (both end at ${f3(stepRun(0.25, 4, 'zoh')[4])}), so the step size is a free choice, as long as the input is held constant during a step.`}</p>
        <p>{`The cheap alternative, Euler, takes Ā = 1 + Δ a = ${f2(E.A)} and B̄ = Δ b = ${f2(E.B)}: h2 = ${f3(ER[2])}, clearly off from ${f3(exactStep(1))}. With Δ = 0.25 it needs four steps to reach ${f3(stepRun(0.25, 4, 'euler')[4])}, and with Δ = 1 a single step jumps to ${f3(stepRun(1, 1, 'euler')[1])}. This matters because in the selective models below Δ is something the model chooses for every word: Δ is the knob for how much time passes between words, so a large Δ forgets the past and a small Δ barely moves.`}</p>
        <Tex block>{String.raw`\bar A=e^{\Delta A},\qquad \bar B=A^{-1}\big(e^{\Delta A}-I\big)B`}</Tex>
      </>
    ),
    stage: at(7, <DiscMovie />),
    takeaway: 'Δ turns a continuous rule into steps: Ā = e^(Δ a) is exact, and Δ tells how much to forget.',
  },
  {
    title: 'The convolution view equals the recurrence view',
    body: (
      <>
        <p>{`Unroll the recurrence of step 7 and every output turns out to be a weighted sum of the past inputs, with weights that depend only on how long ago the input came. The weights are the kernel K_k = C Aᵏ B. For our matrices: K0 = C B = 1 × 1 + 2 × 0.5 = ${fN(KERNEL[0].k)}. A B = (0.5 + 0.1, 0.2) = (0.6, 0.2), so K1 = 0.6 + 0.4 = ${fN(KERNEL[1].k)}. A² B = (0.34, 0.08), so K2 = 0.34 + 0.16 = ${fN(KERNEL[2].k)}. A³ B = (0.186, 0.032), so K3 = ${fN(KERNEL[3].k)}.`}</p>
        <p>{`The fourth output is then y4 = K3 x1 + K2 x2 + K1 x3 + K0 x4 = 0.25 × 1 + 0.5 × 0 + 1 × 2 + 2 × 0 = ${fN(SSM_RUN[3].y)}, the very same number the recurrence gave. The second scene lines up all four outputs both ways and they agree exactly.`}</p>
        <p>Why have both views? The recurrence is cheap for generation: it keeps only h and needs one small update per new word. The convolution computes every output at once, which is what a GPU wants during training, when the whole text is known; it can even be done with the fast Fourier transform. This only works while A, B and C are the same for every word. The next step breaks that on purpose.</p>
        <Tex block>{String.raw`y_t=\sum_{k=0}^{t-1}K_k\,x_{t-k},\qquad K_k=C\,\bar A^{k}\bar B`}</Tex>
      </>
    ),
    stage: at(8, <ConvMovie />),
    takeaway: 'Unrolling gives y = Σ K_k x with K_k = C Aᵏ B: the same outputs, computable all at once.',
  },
  {
    title: 'Selective SSMs: the input chooses what to write and keep',
    body: (
      <>
        <p>{`A fixed A treats every word alike, and a fixed memory cannot tell "cat" from a filler word. The fix in selective models such as Mamba is to make the step Δ, and with it Ā and B̄, a function of the current word. Here each word gets a score u from a small learned map (we hand-picked −2, 2, −1, −2), Δ = softplus(u) = ln(1 + e^u), and with one number of state Ā = e^(−Δ) and B̄ = Δ. The words "the" and "down" get Δ = ${f3(SEL[0].d)}: tiny writes, memory almost untouched. "cat" gets Δ = ${f3(SEL[1].d)}.`}</p>
        <p>{`With the inputs x = (0, 1, 0.4, −0.3): after "cat", Ā = ${f3(SEL[1].A)} wipes the old state and h = ${f3(SEL[1].A)} × 0 + ${f3(SEL[1].B)} × 1 = ${f3(SEL[1].h)}. After "sat": ${f3(SEL[2].A)} × ${f3(SEL[2].prev)} + ${f3(SEL[2].B)} × 0.4 = ${f3(SEL[2].h)}. After "down": ${f3(SEL[3].A)} × ${f3(SEL[3].prev)} + ${f3(SEL[3].B)} × (−0.3) = ${f3(SEL[3].h)}. With one fixed Δ = 0.5 for every word the same input leaves only ${f3(FIX[3].h)}: the signal of "cat" is gone by the end.`}</p>
        <p>{`The second scene scales this up. One marked word, then ${LONG_N - 5} filler words with small seeded noise. With fixed Ā = 0.9 the marked word contributes ${MARK_KEPT.fast.toFixed(4)} at the end and with fixed Ā = 0.99 only ${MARK_KEPT.slow.toFixed(4)}, below the wiggle caused by the noise (about 0.02). The selective state still holds ${MARK_KEPT.sel.toFixed(3)}. The price is that Ā now changes with every word, so the convolution trick of step 9 no longer applies; Mamba computes the recurrence with a hardware-aware parallel scan instead.`}</p>
        <Tex block>{String.raw`\Delta_t=\text{softplus}(u_t),\qquad h_t=e^{-\Delta_t}h_{t-1}+\Delta_t\,x_t`}</Tex>
      </>
    ),
    stage: at(9, <SelectiveMovie />),
    takeaway: 'Make Δ depend on the word: important words are written strongly, filler words barely touch the state.',
  },
  {
    title: 'The cost comparison',
    body: (
      <>
        <p>{`Put the three side by side, first on our four words with d = 2. Softmax attention: Q Kᵀ is 16 scores × 2 numbers = 32, and (scores) V another 32, so ${COST.quad(4, 2)} multiply-adds. Linear attention: building φ(K)ᵀ V costs 16 and reading it with φ(Q) costs 16, so ${COST.lin(4, 2)}. Our two-number SSM does 4 + 2 + 2 = 8 multiplications per word, so 32. For four words the gap is small; it is the growth that matters.`}</p>
        <p>{`At d = 128 and n = 1,000 words attention needs ${big(COST.quad(1000, 128))} multiply-adds per layer and linear attention ${big(COST.lin(1000, 128))}. At n = 1,000,000 they need ${big(COST.quad(1e6, 128))} and ${big(COST.lin(1e6, 128))}, and a real SSM with a diagonal A and N = 16 states per channel needs only about 3 n d N = ${big(COST.ssm(1e6, 128))}. The two costs are equal at n = d, here 128 words; beyond that attention loses, and on the log chart of the second scene it is the one line with slope two. These are counted multiply-adds for the main products only, not measured speeds, and real hardware also cares about memory traffic.`}</p>
        <p>{`While writing text the picture is the same. Softmax keeps 2 n d numbers of keys and values: ${big(MEM.kv(512000, 128))} per layer at half a million words. Linear attention keeps ${MEM.lin(128).toLocaleString('en-US')} and an SSM ${MEM.ssm(128).toLocaleString('en-US')} (d × N), no matter how long the text is.`}</p>
      </>
    ),
    stage: at(10, <CostCompareMovie />),
    takeaway: 'Attention grows as n² in work and n in memory; linear attention and SSMs grow as n and stay constant.',
  },
  {
    title: 'Which one to use, and why hybrids',
    body: (
      <>
        <p>The costs and the memory test point to a simple rule. When the task needs exact recall of something far back, such as copying a number or finding one fact in a long text, keep attention: it is the only one of the three that stores every word separately. When the text is very long or never ends, as with audio or sensor streams, or memory is tight, a state is the better fit. When some blur is acceptable and training speed or cheap generation counts, linear attention or an SSM is the natural choice. The second scene lists these cases; it is a rule of thumb from the arithmetic above, not a benchmark.</p>
        <p>{`Many recent models do not choose: they mix. Keep a few attention layers among many state layers, and the few give exact recall while the many give speed and a small cache. In an assumed configuration of 32 layers, width 4096 and 16-bit numbers, each word costs 2 × 4096 × 2 = ${HY.kvPerLayerToken.toLocaleString('en-US')} bytes per attention layer. With all 32 layers using attention, a 32,768-word text needs ${GB} GB of cache. With 4 attention layers (one in eight) it needs ${GBH} GB, plus about ${(HY.ssmState / 1e6).toFixed(1)} MB of fixed state for the other 28 layers.`}</p>
        <dl className="lsn-qa"><dt>Why is linear attention O(n)?</dt><dd>Without the exponential, φ(q)·φ(k) lets us sum φ(k) vᵀ over words first. That d × d state is built once, so no n × n grid exists.</dd></dl>
        <dl className="lsn-qa"><dt>What does it give up?</dt><dd>The sharp "pick one word" of softmax and exact recall: all history is squeezed into a state that holds about d separate items.</dd></dl>
        <dl className="lsn-qa"><dt>What does the delta rule fix?</dt><dd>Additive writes pile up. Writing only the error between the new value and the current read lets the state overwrite, though its size does not change.</dd></dl>
        <dl className="lsn-qa"><dt>What is selective in Mamba?</dt><dd>Δ, B and C come from the current word, so the word decides how strongly it is written and how much old state is kept.</dd></dl>
        <dl className="lsn-qa"><dt>Why can an unselective SSM train as a convolution but Mamba cannot?</dt><dd>The kernel C Aᵏ B needs the same A at every step. When Ā changes per word, a parallel scan is used instead.</dd></dl>
        <p>Where the n × n grid and the growing cache come from is worked out in the <a href="/lessons/lc-attention-transformers">attention and transformers lesson</a>.</p>
      </>
    ),
    stage: at(11, <PickMovie />),
    takeaway: 'Attention for exact recall, states for length and memory, hybrids for both.',
  },
];

export default function LinearAttentionLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
