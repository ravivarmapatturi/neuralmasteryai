import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BpttMovie, OrderMovie, RnnStepMovie, UnrollMovie } from '../three/learn/SeqMoviesA';
import { BiMovie, GruMovie, LstmMovie } from '../three/learn/SeqMoviesB';
import { AttnNextMovie, ForcingMovie, Seq2SeqMovie } from '../three/learn/SeqMoviesC';
import {
  ATT_CTX, ATT_SCORE, ATT_W, BACK, BWD, BWD_BAD, CONTEXT, CONV, D0, DEC, FIRST_WORD, FIT_A, FIT_C, FREE_ERR, FWD, GHAND, HAND, LHAND, LONG, PARAMS, RNN30, RUN, RUN_SWAP, TF_ERR, YHAT, score,
} from '../three/learn/seqStoryData';

const n = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')).replace('-', '−');
const fv = (v: number[]) => `(${v.map(n).join(', ')})`;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const FLOW = ['Order matters', 'One RNN step', 'Unrolled', 'Backprop through time', 'LSTM', 'GRU', 'Bidirectional', 'Encoder–decoder', 'Teacher forcing', 'Toward attention', 'Interview check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Sequence models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const e = (v: number) => v.toExponential(0).replace('e-', ' × 10⁻').replace('e+', ' × 10');
const g = LHAND, G = GHAND, H = HAND;
const first = (100 * BACK[4].norm) / BACK[0].norm;

const STEPS: LessonStep[] = [
  {
    title: 'Why order matters',
    body: (
      <>
        <p className="lsn-definition">A <b>sequence model</b> reads inputs that come in order (words, audio, sensor readings) and lets what it read earlier change how it treats what comes next. A <b>recurrent neural network (RNN)</b> does this by carrying a small <b>hidden state</b> from one step to the next.</p>
        <p>{`Everything on this page follows one sentence, “the film was not good”, written as five words. The simplest way to feed text to a model is a bag of words: count how often each word appears. Count the words of “the film was not good”, then of “the film was good not”, and you get the same five 1s. The bag cannot tell the two apart, yet the meanings differ, so something that keeps the order is needed.`}</p>
        <p>{`Each word is a two-number vector, (how positive, how negated); “not” is (0, 1) and “good” is (1, 0). A network that reads the words one at a time, keeping a two-number state, ends the first sentence in state ${fv(RUN[4].h)} and the swapped one in ${fv(RUN_SWAP[4].h)}. A score read from that last state is ${n(score(RUN[4].h))} for the first and ${n(score(RUN_SWAP[4].h))} for the second: the same words in another order, a different answer. The weights here are small hand-chosen numbers, so every number on screen can be redone with a calculator; they are not trained.`}</p>
      </>
    ),
    stage: at(0, <OrderMovie />),
    takeaway: 'Counting words throws the order away; reading word by word with a carried state keeps it.',
  },
  {
    title: 'One RNN step, worked by hand',
    body: (
      <>
        <p>{`The step is a recipe with three ingredients: last step’s state h, the current word x, and a few fixed weights. Take the moment the network reads “not”. It carries h = ${fv(H.h0)} from “the film was” and the word is x = (0, 1). The recurrent matrix W looks at the old state: row 1 gives 0.5 × ${n(H.h0[0])} + (−0.6) × ${n(H.h0[1])} = ${n(H.wh[0])}. The input matrix U looks at the word: row 1 gives 1 × 0 + (−0.8) × 1 = ${n(H.ux[0])}. Add the shift b₁ = 0.1 and the raw value is z₁ = ${n(H.wh[0])} + ${n(H.ux[0])} + 0.1 = ${n(H.z[0])}.`}</p>
        <p>{`Then tanh squeezes z into the range −1 to 1: tanh(${n(H.z[0])}) = ${n(H.h[0])}. The second unit goes the same way and gives z₂ = ${n(H.z[1])} and h₂ = ${n(H.h[1])}, so the new state is ${fv(H.h)}. Every state in this lesson is rounded to two decimals after each step so that the arithmetic stays checkable. The second scene draws the same step as a cell: two things come in (the last state and the word), W and U weigh them, tanh squashes the sum, and the result leaves twice, once as the output and once as the state for the next step.`}</p>
        <Tex block>{String.raw`h_t = \tanh(W\,h_{t-1} + U\,x_t + b)`}</Tex>
      </>
    ),
    stage: at(1, <RnnStepMovie />),
    takeaway: 'New state = tanh(W · old state + U · word + b).',
  },
  {
    title: 'Unrolled over the sentence, with the state carried',
    body: (
      <>
        <p>{`Reading the whole sentence is that one step repeated five times. Drawn with a loop, the cell feeds its own state back to itself; drawn out, there is one copy of the cell per word and the state travels along the arrows between them. The two drawings are the same thing, and the chain is simply easier to follow and to train.`}</p>
        <p>{`Starting from a state of (0, 0), the five states are ${RUN.map((r) => fv(r.h)).join(', ')}. The last one carries the whole sentence in two numbers, and a read-out of −1.2 × ${n(RUN[4].h[0])} + 0.9 × ${n(RUN[4].h[1])} turns it into a score of ${n(score(RUN[4].h))}. All five copies are the same cell: W, U and b together are 4 + 4 + 2 = 10 numbers, whether the text has five words or five hundred. That sharing is what lets a recurrent network read any length with a fixed number of parameters.`}</p>
      </>
    ),
    stage: at(2, <UnrollMovie />),
    takeaway: 'One cell, copied once per word, the same ten numbers everywhere.',
  },
  {
    title: 'Backprop through time, and why the signal fades',
    body: (
      <>
        <p>{`To learn, the network compares its score with the right answer and sends the error back along the chain. Say the right score for this sentence is −1 and the network gave ${n(YHAT)}: the error slope is ${n(YHAT)} − (−1) = ${n(YHAT + 1)}. Multiplied by the read-out weights (−1.2, 0.9) it gives the signal at the last word, δ₅ = ${fv(D0)}. To go one step back it is multiplied by the slope of tanh, 1 − h² = ${fv(BACK[0].gate)}, which gives ${fv(BACK[0].pre)}, and then by the transpose of W, which gives δ₄ = ${fv(BACK[1].d)}. Each step back repeats that: a slope below 1, then W.`}</p>
        <p>{`Both factors tend to make the signal smaller. In this sentence its length is ${n(BACK[0].norm)} at the last word, ${n(BACK[1].norm)} at “not”, ${n(BACK[2].norm)} at “was”, ${n(BACK[3].norm)} at “film”, and ${n(BACK[4].norm)} at “the”: the first word gets ${first.toFixed(1)}% of what the last word got. Over a long read the effect is far stronger. After 29 steps back the signal is ${e(LONG[1].norms[29])} of its starting size, with the W used here; with W three times larger it is ${e(LONG[2].norms[29])}, and with W scaled by 0.6 it is ${e(LONG[0].norms[29])}. A word that is far back almost never gets a say in the update, so the network does not learn long-range links. This is the vanishing gradient. The opposite problem, a signal that grows, also happens for some weights, and gradient clipping is the usual guard against it.`}</p>
      </>
    ),
    stage: at(3, <BpttMovie />),
    takeaway: 'Each step back multiplies by a slope below 1 and by W, so the learning signal shrinks with distance.',
  },
  {
    title: 'LSTM: a conveyor with three gates',
    body: (
      <>
        <p>{`The LSTM fixes the fading by adding a second line, the cell state c, that runs along the top of the cell like a conveyor belt. It is only ever multiplied and added to, so a signal can ride it for a long way. Three gates, each a number between 0 and 1, control the belt: the forget gate f says how much of the old c to keep, the input gate i says how much of the new candidate g to write, and the output gate o says how much of the result to show as the state h.`}</p>
        <p>{`Here is the step on “not”, with h = ${fv(g.h0)}, c = ${fv(g.c0)} and x = (0, 1). The forget gate for unit 1 is σ(0.4 × 0.06 + 0.2 × 0.01 + 0.3 × 0 − 1 × 1 + 1) = σ(${n(g.zf[0])}) = ${n(g.f[0])}; unit 2 gives ${n(g.f[1])}. The other gates come out as i = ${fv(g.i)}, candidate g = ${fv(g.g)} and o = ${fv(g.o)}. The belt is updated as c = f × old c + i × g = ${fv(g.fc)} + ${fv(g.ig)} = ${fv(g.c)}, and the state is h = o × tanh(c) = ${fv(g.h)}. The forget gate started with a bias of 1, which is the usual trick: it begins with the gate mostly open.`}</p>
        <p>{`Along the belt, the signal going back is multiplied only by the forget gates. Over 29 steps that product is ${e(CONV[0].prod[29])} with forget bias 0, ${e(CONV[1].prod[29])} with bias 1 and ${e(CONV[2].prod[29])} with bias 3, against ${e(RNN30[29])} for the plain RNN above. The belt does not remove the fading, but it makes it a choice the network can learn.`}</p>
        <Tex block>{String.raw`c_t = f_t\odot c_{t-1} + i_t\odot g_t,\qquad h_t = o_t\odot\tanh(c_t)`}</Tex>
      </>
    ),
    stage: at(4, <LstmMovie />),
    takeaway: 'Forget, input and output gates control a cell-state belt that is only multiplied and added to.',
  },
  {
    title: 'GRU: the same idea with fewer parts',
    body: (
      <>
        <p>{`The GRU keeps the idea and drops the extra belt: the state h is itself the memory. Two gates do the work. The update gate z says how much of the state to replace, and the reset gate r says how much of the old state the candidate n may look at. On “not”, with h = ${fv(G.h0)}, the update gate comes out as z = ${fv(G.z)} and the reset gate as r = ${fv(G.r)}. The candidate, built from r × h = ${fv(G.rh)} and the word, is n = ${fv(G.n)}.`}</p>
        <p>{`The new state is a blend. Keep (1 − z) of the old state: ${fv(G.keep)}; put in z of the candidate: ${fv(G.put)}; add them: h = ${fv(G.h)}. Counting weights for two hidden units and two inputs, the plain RNN has ${PARAMS.rnn}, the GRU ${PARAMS.gru} (three blocks) and the LSTM ${PARAMS.lstm} (four blocks). The GRU is lighter and often matches the LSTM; the LSTM keeps a state that is not shown to the outside.`}</p>
        <Tex block>{String.raw`h_t = (1-z_t)\odot h_{t-1} + z_t\odot n_t`}</Tex>
      </>
    ),
    stage: at(5, <GruMovie />),
    takeaway: 'GRU: two gates, no separate belt; the new state blends the old state and a candidate.',
  },
  {
    title: 'Bidirectional: read it both ways',
    body: (
      <>
        <p>{`A reader that goes left to right knows nothing about what comes after the current word. At “not”, the forward state after “the film was not” is ${fv(FWD[3].h)}, and it stays exactly that whether the sentence ends in “good” or “bad”. A bidirectional RNN adds a second network that reads from the right. Starting at “good”, it reaches “not” with a state of ${fv(BWD[3].h)}: it has its own weights, and its step is the same recipe as before.`}</p>
        <p>{`At each word, the two states are joined side by side. For “not” that gives (${[...FWD[3].h, ...BWD[3].h].map(n).join(', ')}). If the last word is “bad”, the forward half is unchanged and the backward half becomes ${fv(BWD_BAD[3].h)}. So the joined vector knows the neighbours on both sides. The price is that the whole input must be available first, so it suits tagging and understanding a given text, not writing text one word at a time.`}</p>
      </>
    ),
    stage: at(6, <BiMovie />),
    takeaway: 'Two readers, one from each side; join their states at every word.',
  },
  {
    title: 'Encoder–decoder: the whole sentence as one context',
    body: (
      <>
        <p>{`To turn one sequence into another (a sentence into a translation or a summary), two RNNs are chained. The encoder reads the input and its last state is the context: here ${fv(CONTEXT)}, the whole sentence in two numbers. The decoder starts from that context and writes its output one step at a time, feeding each output back in as the next input.`}</p>
        <p>{`One decoder step by hand: the state s = ${fv(DEC[0].s0)} and the start signal 0 give Wd·s = ${fv(DEC[0].ws)}, plus nothing from the input, so s = tanh = ${fv(DEC[0].s)} and the first output is 1 × ${n(DEC[0].s[0])} + 0.8 × ${n(DEC[0].s[1])} = ${n(DEC[0].y)}. The next outputs are ${DEC.slice(1).map((d) => n(d.y)).join(', ')}. The decoder here writes one number per step so that every value stays checkable.`}</p>
        <p>{`The weak point is the size of the context. If the first word of a sentence is changed from “the” to “good”, the final state moves by ${n(FIRST_WORD[0].d)} for a one-word input, ${n(FIRST_WORD[4].d)} for five words and ${n(FIRST_WORD[7].d)} for ten. Everything the decoder knows has to fit in a fixed-size vector, and the early words are the first to be lost.`}</p>
      </>
    ),
    stage: at(7, <Seq2SeqMovie />),
    takeaway: 'The encoder squeezes the input into one fixed-size context; early words get lost in it.',
  },
  {
    title: 'Teacher forcing against free-running',
    body: (
      <>
        <p>{`While training a decoder there is a choice about its input. In teacher forcing, each step is fed the true previous output, however wrong the model’s own guess was. In free-running, each step is fed its own previous guess, as it will have to be when it is used for real. To keep the numbers checkable the model here is a simple one: each output is ${n(FIT_A)} times the last output ${FIT_C < 0 ? 'minus' : 'plus'} ${n(Math.abs(FIT_C))} times the one before, fitted on a true series, a wave with a little wobble.`}</p>
        <p>{`For output number 5, teacher forcing is told the true last two values and misses by ${n(TF_ERR[3])}; free-running uses its own last two guesses and misses by ${n(FREE_ERR[3])}. Over the whole series the average error of the first four predictions is ${n(mean(TF_ERR.slice(0, 4)))} with teacher forcing and ${n(mean(FREE_ERR.slice(0, 4)))} free-running; for the last four it is ${n(mean(TF_ERR.slice(10, 14)))} against ${n(mean(FREE_ERR.slice(10, 14)))}. Training with teacher forcing is fast and stable, but the model never practises on its own mistakes, and a slip made in the middle is carried into everything after it. Tricks such as feeding in its own guesses part of the time exist to close this gap.`}</p>
      </>
    ),
    stage: at(8, <ForcingMovie />),
    takeaway: 'Teacher forcing trains on true inputs; at use time the model feeds on its own, and its slips pile up.',
  },
  {
    title: 'Why attention came next',
    body: (
      <>
        <p>{`Two problems remain: one fixed context for the whole input, and a long chain between a word and the decoder. Attention removes both by letting the decoder look at every encoder state at every step. The decoder forms a question q, here ${fv([-1.5, 2])}, and scores each word’s state with a dot product: ${ATT_SCORE.map(n).join(', ')} for the five words. A softmax turns the scores into weights ${ATT_W.map(n).join(', ')}, so “not” gets ${n(ATT_W[3])} of the attention, and the mix of the states with those weights is ${fv(ATT_CTX)}.`}</p>
        <p>{`That mix is a fresh context at every step, built from what the decoder needs then. It also shortens the path: in a recurrent chain the first word is five steps away from the decoder and, as seen above, passes on ${first.toFixed(1)}% of the signal; with attention every word is one step away. Replacing the recurrence altogether, so that the words attend to each other and everything can be computed at once, gives the transformer. That is the next lesson: `}<a href="/docs/deep-learning/attention-transformers">attention and transformers</a>{`.`}</p>
      </>
    ),
    stage: at(9, <AttnNextMovie />),
    takeaway: 'Attention gives each decoder step a fresh weighted mix of every word, one step away.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why can a bag of words not handle “the film was not good”?</dt><dd>It only counts words, so “not good” and “good not” give identical counts. A recurrent state changes with the order (here {fv(RUN[4].h)} against {fv(RUN_SWAP[4].h)}).</dd></dl>
        <dl className="lsn-qa"><dt>Write one RNN step.</dt><dd>h = tanh(W·h_prev + U·x + b). With h_prev = {fv(H.h0)} and x = (0, 1): z = {fv(H.z)}, h = {fv(H.h)}.</dd></dl>
        <dl className="lsn-qa"><dt>Why share weights across time steps?</dt><dd>The same rule then applies at every position, and any length is handled with a fixed count of parameters (10 here).</dd></dl>
        <dl className="lsn-qa"><dt>What goes wrong in backprop through time?</dt><dd>Each step back multiplies by a tanh slope below 1 and by Wᵀ, so the signal shrinks: the first word got {first.toFixed(1)}% of the last word’s signal in five words, and {e(LONG[1].norms[29])} of it 29 steps back.</dd></dl>
        <dl className="lsn-qa"><dt>How does the LSTM help?</dt><dd>The cell state is only multiplied by the forget gate and added to, so the signal back along it is the product of forget gates; with a forget bias of 3 that is {e(CONV[2].prod[29])} after 29 steps against {e(RNN30[29])} for the plain RNN.</dd></dl>
        <dl className="lsn-qa"><dt>GRU against LSTM?</dt><dd>GRU: two gates and no separate cell state, h = (1 − z)·h_prev + z·n, {PARAMS.gru} numbers here. LSTM: three gates and a cell state, {PARAMS.lstm} numbers.</dd></dl>
        <dl className="lsn-qa"><dt>When is a bidirectional RNN not usable?</dt><dd>When the output must be written step by step with no future input, as in generation, because the backward reader needs the whole input first.</dd></dl>
        <dl className="lsn-qa"><dt>What is wrong with a single context vector?</dt><dd>It has a fixed size, so early words fade: a first-word change moved the state by {n(FIRST_WORD[4].d)} for 5 words and {n(FIRST_WORD[7].d)} for 10.</dd></dl>
        <dl className="lsn-qa"><dt>Teacher forcing: what is the catch?</dt><dd>Training feeds true previous outputs, use feeds the model’s own; one slip then feeds the next step (average error {n(mean(FREE_ERR.slice(10, 14)))} against {n(mean(TF_ERR.slice(10, 14)))} late in the series).</dd></dl>
        <dl className="lsn-qa"><dt>What does attention change?</dt><dd>The decoder scores every encoder state and mixes them with softmax weights ({ATT_W.map(n).join(', ')}), so every word is one step away.</dd></dl>
      </>
    ),
    stage: at(10, <AttnNextMovie />),
    takeaway: 'Know one worked step for each cell, and what each one repairs.',
  },
];

export default function LcSequenceModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
