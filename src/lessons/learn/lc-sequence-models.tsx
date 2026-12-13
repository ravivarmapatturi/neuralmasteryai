import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GradBackMovie, RnnForecastMovie, UnrollMovie } from '../three/learn/RnnHouse3D';
import { getRnn } from '../three/learn/rnnHouses';
import { MAE } from '../three/learn/tsHouses';

const FLOW = ['Order matters', 'The recurrent cell', 'Training through time', 'Memory fades', 'LSTM, GRU, and after'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Sequence models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
function RnnNumbers() { const r = getRnn(); return <>{`The trained RNN forecasts the held-out year with a mean absolute error of ${r.mae.toFixed(1)}: about the same as simply repeating last year (${MAE.snaive.toFixed(1)}), and clearly worse than Holt-Winters (${MAE.hw.toFixed(1)}) or the trend + season regression (${MAE.reg.toFixed(1)}).`}</>; }
function FadeNumbers() { const g = getRnn().gradBack; return <>{`Measured on the trained network: the error of the last prediction sends a signal of ${g[1].toExponential(1)} one month back, ${g[12].toExponential(1)} twelve months back, and under ${g[29].toExponential(0)} after 29 months.`}</>; }

const STEPS: LessonStep[] = [
  {
    title: 'What a sequence model is',
    body: (
      <>
        <p className="lsn-definition">A <b>sequence model</b> processes inputs that come in order (time series, text, audio) and lets earlier elements influence how later ones are handled. A <b>recurrent neural network (RNN)</b> does this by keeping a <b>hidden state</b> that it updates at every step; <b>LSTMs</b> and <b>GRUs</b> are RNNs with gates that help them remember for longer.</p>
        <p><b>In plain words:</b> the network reads one month at a time and carries a small memory from month to month, like you would when reading a sentence word by word.</p>
        <p>We reuse the running example from the time-series chapter: the agency's monthly listings. The task: predict next month from everything read so far.</p>
      </>
    ),
    stage: at(0, <UnrollMovie />),
    takeaway: 'Sequence model: read in order, carry a memory forward.',
  },
  {
    title: 'The recurrent cell, unrolled',
    body: (
      <>
        <p>Each month the same small network takes two things: that month's input (listings, plus where we are in the year) and the hidden state it produced last month. It mixes them into a new hidden state (8 numbers here, the bars), and reads a prediction out of it:</p>
        <Tex block>{String.raw`h_t = \tanh(W_h\,h_{t-1} + W_x\,x_t + b), \qquad \hat y_{t+1} = w_y \cdot h_t + c`}</Tex>
        <p>"Unrolling" just draws that one cell once per month. The weights are the <b>same</b> at every step: that is what lets an RNN handle sequences of any length.</p>
      </>
    ),
    stage: at(1, <UnrollMovie />),
    takeaway: 'One cell, shared weights, applied step after step.',
  },
  {
    title: 'Training through time, and an honest result',
    body: (
      <>
        <p>Training uses <b>backpropagation through time</b>: unroll over all 59 training months, compare every prediction with the real next month, and send the errors back through the unrolled chain to update the shared weights. Gradients are clipped so a few large steps cannot blow up training.</p>
        <p><RnnNumbers /></p>
        <p>That is a real lesson: with only 60 points, a neural sequence model does not beat simple methods that already know about trends and seasons. Neural models pay off with lots of data and many related series.</p>
      </>
    ),
    stage: at(2, <RnnForecastMovie />),
    takeaway: 'BPTT trains it; with little data, classical forecasts can still win.',
  },
  {
    title: 'Memory fades: vanishing gradients through time',
    body: (
      <>
        <p>Going back in time is like going back through layers: every month multiplies the signal by the cell's derivative, which is usually below 1.</p>
        <p><FadeNumbers /></p>
        <p>So the network learns almost nothing about how this month relates to the same month last year, exactly the yearly pattern that matters here. (We gave it the month of the year as an input to compensate.)</p>
      </>
    ),
    stage: at(3, <GradBackMovie />),
    takeaway: 'The training signal fades exponentially with distance in time.',
  },
  {
    title: 'LSTM, GRU, and what came next',
    body: (
      <>
        <p>The <b>LSTM</b> adds a separate <b>cell state</b> that runs through time with only element-wise changes, controlled by <b>gates</b> (forget, input, output): sigmoid switches between 0 and 1 that decide what to keep, what to add and what to show. When the forget gate stays near 1, information and gradients pass back many steps almost untouched. The <b>GRU</b> is a lighter version with two gates.</p>
        <p>RNNs still read one step at a time, which is slow to train and still struggles with very long ranges. <b>Attention</b> and the <b>transformer</b> (next chapters) let every position look at every other directly, and replaced RNNs for language; state-space models revisit fast recurrence.</p>
        <dl className="lsn-qa"><dt>Why share weights across time steps?</dt><dd>So the same rule applies at every position and the model handles any sequence length with a fixed number of parameters.</dd></dl>
        <dl className="lsn-qa"><dt>Why do vanilla RNNs forget?</dt><dd>Backprop through time multiplies per-step derivatives; below 1 they vanish exponentially.</dd></dl>
        <dl className="lsn-qa"><dt>What does the LSTM forget gate do?</dt><dd>It scales the cell state each step; near 1 it preserves information and gradient over long spans.</dd></dl>
      </>
    ),
    stage: at(4, <GradBackMovie />),
    takeaway: 'Gates keep memory (LSTM/GRU); attention replaced recurrence for language.',
  },
];

export default function LcSequenceModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
