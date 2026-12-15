import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BeamMovie, CORPUS, CutMovie, DartMovie, generate, GreedyMovie, LoopMovie, nextProbs, TempMovie, V } from '../three/llm/DecodingScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const afterThe = nextProbs('the');
const greedy = generate('the', 11, 'greedy').join(' ');

const FLOW = ['Loop', 'Greedy', 'Temperature', 'Top-k/top-p', 'Random draw', 'Pipeline', 'Beam search', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="decoding flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Generation is a loop',
    body: (
      <>
        <p className="lsn-definition"><b>Decoding</b> is how a language model turns its predicted probability distributions into text: choosing each next token by a strategy such as <b>greedy</b> (most likely token), <b>temperature sampling</b>, <b>top-k</b>, <b>top-p (nucleus)</b> or <b>beam search</b>.</p>
        <p><b>In plain words:</b> after the model scores the next word, we still have to choose one, and how we choose changes the text.</p>
        <p>A language model only ever predicts <i>one</i> next token. To write a sentence, we run it in a loop:</p>
        <ol className="lsn-steps">
          <li>Feed in the text so far.</li>
          <li>Get a probability for every token in the vocabulary.</li>
          <li><b>Choose</b> one token (this choice is "decoding").</li>
          <li>Append it to the text and repeat.</li>
        </ol>
        <p>Feeding each output back in as input is called <b>autoregressive</b> generation. To keep every number real, this lesson uses a tiny model: a bigram model that counted which word follows which in four sentences ("{CORPUS}"). After "the" it says: {V.map((w, i) => [w, afterThe[i]] as const).filter(([, p]) => p > 0.1).map(([w, p]) => `${w} ${p.toFixed(2)}`).join(', ')}.</p>
      </>
    ),
    stage: at(0, <LoopMovie />),
    takeaway: 'Generation = predict a distribution, choose a token, append, repeat.',
  },
  {
    title: 'Greedy decoding gets stuck',
    body: (
      <>
        <p>The simplest choice is <b>greedy</b>: always take the single most likely token. It is deterministic and often fine for short factual answers, but here it produces:</p>
        <Tex block>{String.raw`\text{${greedy}}`}</Tex>
        <p>Because the most likely continuation of "on" is "the", and of "the" is "cat", greedy falls into a loop. Large models show the same failure as repeated phrases. Switch to <b>Sampling</b>: drawing randomly in proportion to the probabilities gives varied, still plausible text.</p>
      </>
    ),
    stage: at(1, <GreedyMovie />),
    takeaway: 'Greedy picks the argmax every time: deterministic but repetitive.',
  },
  {
    title: 'Temperature: sharpen or flatten',
    body: (
      <>
        <p>Before sampling, the logits are divided by a <b>temperature</b> <Tex>{'T'}</Tex>:</p>
        <Tex block>{String.raw`p_i = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>T &lt; 1</b>Differences grow: the top token takes almost all the probability. <Tex>{'T \\to 0'}</Tex> becomes greedy.</li>
          <li style={def('#8b5cf6')}><b>T = 1</b>The model's own distribution.</li>
          <li style={def('#dc2626')}><b>T &gt; 1</b>Differences shrink: the distribution flattens and unlikely tokens get picked more often. Creative, but errors rise.</li>
        </ul>
        <p>Drag the slider and watch the bars and the entropy (how spread out the distribution is, in bits). Grey bars show T = 1 for comparison.</p>
      </>
    ),
    stage: at(2, <TempMovie />),
    takeaway: 'Temperature rescales logits: low = focused, high = diverse.',
  },
  {
    title: 'Top-k and top-p: cut off the long tail',
    body: (
      <>
        <p>Even at a sensible temperature, thousands of nonsense tokens each keep a tiny probability, and together they add up. Two cut-offs remove that tail before sampling, then <b>renormalise</b> what is left so it sums to 1:</p>
        <ul className="lsn-defs">
          <li style={def('#8b5cf6')}><b>Top-k</b>Keep only the <Tex>{'k'}</Tex> most likely tokens. Simple, but the same k is too many for a peaked distribution and too few for a flat one.</li>
          <li style={def('#c2410c')}><b>Top-p (nucleus)</b>Sort tokens by probability and keep the smallest set whose total reaches <Tex>{'p'}</Tex> (e.g. 0.9). The number of candidates adapts: few when the model is sure, many when it is not.</li>
        </ul>
        <p>Switch modes and move the sliders. In top-p, the strip shows the cumulative total and the red line is the cut.</p>
      </>
    ),
    stage: at(3, <CutMovie />),
    takeaway: 'Top-k keeps a fixed count; top-p keeps a fixed probability mass. Both renormalise.',
  },
  {
    title: 'How a random draw picks a token',
    body: (
      <>
        <p>Sampling lays the probabilities side by side on a strip from 0 to 1, draws a uniform random number <Tex>{'u'}</Tex>, and returns the token whose slice contains <Tex>{'u'}</Tex>. A slice twice as wide is hit twice as often.</p>
        <p>The histogram counts 40 draws. Press the button for a new random seed: different text each time, but the same proportions in the long run. Fixing the seed (and temperature 0) is how you make generation reproducible.</p>
      </>
    ),
    stage: at(4, <DartMovie />),
    takeaway: 'Sampling = uniform random number mapped through the cumulative distribution.',
  },
  {
    title: 'The full decoding pipeline',
    body: (
      <>
        <p>Real generation settings combine these steps, in this order, at every token:</p>
        <ol className="lsn-steps">
          <li>Model computes logits <Tex>{'z'}</Tex>. Optional penalties lower the logits of tokens already used (repetition / frequency penalty).</li>
          <li>Divide by temperature <Tex>{'T'}</Tex> and apply softmax.</li>
          <li>Apply top-k and/or top-p, renormalise.</li>
          <li>Sample one token; stop at an end-of-sequence token or a length limit.</li>
        </ol>
        <p>Typical chat settings are around <Tex>{'T = 0.7'}</Tex>, <Tex>{'p = 0.9'}</Tex>. For code and extraction, low temperature is safer. Structured output (JSON) can go further: invalid tokens are masked out before sampling (constrained decoding).</p>
      </>
    ),
    stage: at(5, <CutMovie />),
    takeaway: 'logits → penalties → /T → softmax → top-k / top-p → sample.',
  },
  {
    title: 'Beam search: search instead of sample',
    body: (
      <>
        <p>Greedy commits to one token at a time and can miss a better sentence that starts with a less likely word. <b>Beam search</b> keeps the <Tex>{'B'}</Tex> best partial sequences at each step, ranked by total log-probability:</p>
        <Tex block>{String.raw`\text{score}(y_{1:t}) = \sum_{i=1}^{t} \log p(y_i \mid y_{<i})`}</Tex>
        <p>Each step expands every beam by every token and keeps the top <Tex>{'B'}</Tex>. Width 1 is greedy. Beam search suits tasks with one right answer (translation, speech-to-text). For open-ended chat it produces bland, repetitive text, so chat models sample instead. Longer sequences have lower total log-probability, so implementations usually add a length penalty.</p>
      </>
    ),
    stage: at(6, <BeamMovie />),
    takeaway: 'Beam search keeps the B most likely partial sequences; good for translation, bland for chat.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does temperature do mathematically?</dt><dd>It divides the logits before softmax: <Tex>{'\\mathrm{softmax}(z/T)'}</Tex>. T &lt; 1 sharpens the distribution, T &gt; 1 flattens it, T → 0 approaches greedy.</dd></dl>
        <dl className="lsn-qa"><dt>Top-k vs top-p?</dt><dd>Top-k keeps a fixed number of tokens; top-p keeps the smallest set whose cumulative probability reaches p, so the candidate count adapts to the model's confidence. Both renormalise the kept probabilities.</dd></dl>
        <dl className="lsn-qa"><dt>Why does greedy decoding repeat itself?</dt><dd>Always taking the argmax can enter a cycle of locally most-likely continuations; nothing pushes it out. Sampling, repetition penalties or beam search with n-gram blocking help.</dd></dl>
        <dl className="lsn-qa"><dt>When would you use beam search?</dt><dd>When there is one best output and quality is judged against it: translation, summarisation, speech recognition. Not for open-ended chat, where it gives generic text.</dd></dl>
        <dl className="lsn-qa"><dt>How do you make LLM output reproducible?</dt><dd>Temperature 0 (greedy) or a fixed random seed with fixed settings. Even then, batching and GPU nondeterminism can change results slightly.</dd></dl>
        <dl className="lsn-qa"><dt>Does temperature change what the model knows?</dt><dd>No. It only changes how the token is chosen from the same distribution; the logits are unchanged.</dd></dl>
      </>
    ),
    stage: at(7, <TempMovie />),
    takeaway: 'Decoding chooses tokens; it never changes the model.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Generation loops: predict, choose, append.</li>
          <li>Greedy takes the top token and can loop.</li>
          <li>Temperature sharpens or flattens the distribution.</li>
          <li>Top-k and top-p remove the unlikely tail before sampling.</li>
          <li>Beam search keeps several candidate sequences; good for translation.</li>
        </ol>
        <p>Next: why generating each new token is fast after the first, thanks to the KV cache (prefill and decode).</p>
      </>
    ),
    stage: at(8, <LoopMovie />),
    takeaway: 'Decoding = how we turn next-token probabilities into text.',
  },
];

export default function Decoding({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
