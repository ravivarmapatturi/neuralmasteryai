import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ASSOC_DIFF, AssocMovie, DM, NS_, OVERWRITE, RECALL, RecallMovie, SSM, SsmMovie, ops } from '../three/learn/LinearAttentionScenes';

const f2 = (v: number) => v.toFixed(2);
const at = (arr: number[], n: number) => f2(arr[NS_.indexOf(n)]);

const FLOW = ['Reorder', 'Recurrence', 'SSMs', 'Exact recall', 'Delta rule', 'Hybrids', 'Check'];
const railAt = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="linear attention and state space models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Linear attention: reorder the multiplication',
    body: (
      <>
        <p className="lsn-definition"><b>Linear attention</b> and <b>state-space models (SSMs)</b>, such as Mamba, replace quadratic softmax attention with operations whose cost grows linearly with sequence length, typically by carrying a fixed-size recurrent state through the sequence.</p>
        <p><b>In plain words:</b> instead of comparing every word with every other word, these models keep a fixed-size running summary and update it once per word, so cost grows linearly with length — at the price of forgetting exact details.</p>
        <p>Softmax attention must build the full n×n score matrix before touching V: O(n²d). Replace softmax with a feature map φ (e.g. elu + 1) and the product becomes associative:</p>
        <Tex block>{String.raw`\big(\varphi(Q)\varphi(K)^\top\big)V = \varphi(Q)\big(\varphi(K)^\top V\big)`}</Tex>
        <p>{`φ(K)ᵀV is d×d, independent of sequence length, so the cost is O(nd²). The stage computes both orders on a toy: they agree to ${ASSOC_DIFF.toExponential(0)}. At n = 32,768 and d = 128 that is ${(ops(32768, 128).quad / 1e9).toFixed(0)} G vs ${(ops(32768, 128).lin / 1e9).toFixed(1)} G multiply-adds.`}</p>
        <p>The price: softmax's sharp "pick the best key" behaviour is gone.</p>
      </>
    ),
    stage: railAt(0, <AssocMovie />),
    takeaway: 'No softmax → associativity → O(n d²) instead of O(n² d).',
  },
  {
    title: 'The same trick as a recurrence',
    body: (
      <>
        <p>Causal linear attention is an RNN with a matrix state:</p>
        <Tex block>{String.raw`S_i = S_{i-1} + \varphi(k_i) v_i^\top, \qquad y_i = \frac{\varphi(q_i)^\top S_i}{\varphi(q_i)^\top z_i}`}</Tex>
        <p>Token 10,000 costs the same as token 10, with no growing KV cache. But S is all of history compressed into one fixed-size matrix: nothing about an earlier token is stored separately.</p>
      </>
    ),
    stage: railAt(1, <RecallMovie />),
    takeaway: 'Constant memory per step, because history is compressed into S.',
  },
  {
    title: 'State-space models and selectivity',
    body: (
      <>
        <p>An SSM comes from control theory: <Tex>{'h_t = \\bar A h_{t-1} + \\bar B x_t,\\; y_t = C h_t'}</Tex>. In S4, Ā, B̄, C are fixed, so the recurrence is also one long convolution and trains in parallel. But a fixed Ā treats every token the same.</p>
        <p>{`The stage must remember one marked token through 34 noise tokens with a scalar state. Fixed a = 0.9 ends at ${SSM.fixed.at(-1)!.toFixed(3)}; a = 0.99 at ${SSM.slow.at(-1)!.toFixed(3)} (target 1). Mamba's S6 makes B, C and the step Δ functions of the input: a large Δ on the marked token writes it, Δ ≈ 0 on noise skips it, and the state ends at ${SSM.selective.at(-1)!.toFixed(3)}.`}</p>
        <p>Selectivity breaks the convolution trick, so Mamba uses a hardware-aware parallel scan instead.</p>
      </>
    ),
    stage: railAt(2, <SsmMovie />),
    takeaway: 'Selective SSM: the input decides what enters and what is forgotten.',
  },
  {
    title: 'The real trade-off: exact recall',
    body: (
      <>
        <p>{`A fixed-size state can hold only so much. The stage writes random key-value pairs into one ${DM}×${DM} state and reads them back. With the additive rule, mean error is ${at(RECALL.add, 2)} for 2 pairs, ${at(RECALL.add, 8)} for 8 and ${at(RECALL.add, 32)} for 32.`}</p>
        <p>Attention keeps an uncompressed KV cache, so it can copy and retrieve exactly; "Repeat After Me" (2024) proves a state of size N cannot. That is the reason hybrids exist.</p>
      </>
    ),
    stage: railAt(3, <RecallMovie />),
    takeaway: 'Compressed state = fast but lossy; a KV cache = exact but grows with n.',
  },
  {
    title: 'The delta rule: overwrite instead of add',
    body: (
      <>
        <p>Additive updates never erase. DeltaNet first removes what the state already says about k, then writes:</p>
        <Tex block>{String.raw`S_t = (I - \beta_t k_t k_t^\top) S_{t-1} + \beta_t k_t v_t^\top`}</Tex>
        <p>{`Write v = (${OVERWRITE.v1.slice(0, 2).join(', ')}) and then v = (${OVERWRITE.v2.slice(0, 2).join(', ')}) under the same unit key: additive reads back (${OVERWRITE.add.join(', ')}), a blur; the delta rule reads (${OVERWRITE.delta.join(', ')}), the update. On random keys it lowers error (${at(RECALL.delta, 8)} vs ${at(RECALL.add, 8)} at 8 pairs, ${at(RECALL.delta, 32)} vs ${at(RECALL.add, 32)} at 32) but adds no capacity: non-orthogonal keys still interfere.`}</p>
        <p>Gated DeltaNet and Kimi Delta Attention build on this.</p>
      </>
    ),
    stage: railAt(4, <RecallMovie />),
    takeaway: 'Delta rule makes the state editable, not bigger.',
  },
  {
    title: 'Hybrids on purpose',
    body: (
      <>
        <p>Jamba interleaves Transformer and Mamba layers (with MoE); other recent models keep a few full-attention layers among many linear or SSM layers. Cheap layers do long-range mixing; the few attention layers do exact retrieval. Which layers, and in what ratio, is now a design choice.</p>
      </>
    ),
    stage: railAt(5, <AssocMovie />),
    takeaway: 'Mostly linear/SSM layers for speed, a few attention layers for recall.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is linear attention O(n)?</dt><dd>Without softmax the product is associative, so φ(K)ᵀV (d×d) is computed once and never builds the n×n matrix.</dd></dl>
        <dl className="lsn-qa"><dt>What does linear attention give up?</dt><dd>Softmax's sharp selection and exact retrieval; all history is compressed into a fixed state.</dd></dl>
        <dl className="lsn-qa"><dt>What is selective in Mamba?</dt><dd>B, C and the step Δ depend on the input, so content decides what is written and forgotten.</dd></dl>
        <dl className="lsn-qa"><dt>Why can S4 train as a convolution but Mamba cannot?</dt><dd>S4's parameters are time-invariant; Mamba's vary per token, so it needs a parallel scan.</dd></dl>
        <dl className="lsn-qa"><dt>Why build hybrids?</dt><dd>SSMs are cheap but cannot copy or retrieve exactly from long context; a few attention layers restore that.</dd></dl>
      </>
    ),
    stage: railAt(6, <SsmMovie />),
    takeaway: 'Speed by compression; recall by attention.',
  },
];

export default function LinearAttentionLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
