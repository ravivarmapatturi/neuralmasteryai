import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GradBackMovie, RnnForecastMovie, UnrollMovie } from '../three/learn/RnnHouse3D';
import { getRnn } from '../three/learn/rnnHouses';
import { MAE } from '../three/learn/tsHouses';
import { GruCellMovie, LstmCellMovie, RnnCellMovie } from '../three/learn/SeqCellScenes';

const FLOW = ['Order matters', 'The RNN cell', 'Training through time', 'Memory fades', 'LSTM cell', 'GRU cell'];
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
        <p>The stage opens the cell. Two wires come in: last month's hidden state from the left and this month's input from below. They are weighted and added (the + node), squashed by tanh into the range −1 to 1, and the result leaves twice: to the output, and to the right as next month's hidden state. Pick a month to see the numbers change. To keep every value printable the stage uses a single hidden unit with hand-set weights (0.8 for the old state, 1.0 for the input); the trained network above does the same with 8 units and weight matrices.</p>
      </>
    ),
    stage: at(1, <RnnCellMovie />),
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
    title: 'The LSTM cell: a protected memory with three gates',
    body: (
      <>
        <p>The <b>LSTM</b> (long short-term memory) adds a second line running along the top of the cell: the <b>cell state</b> c. It is changed only by a multiplication and an addition, so information and gradients can pass along it for many steps.</p>
        <p>Three <b>gates</b> control it. Each gate is a sigmoid (σ) that outputs a number between 0 and 1, computed from last month's hidden state and this month's input:</p>
        <ul>
          <li><b>forget gate f</b>: how much of the old cell state to keep (the first × on the top line).</li>
          <li><b>input gate i</b> and <b>candidate g</b> (a tanh): what new information to write; i·g is added to the cell state (the + node).</li>
          <li><b>output gate o</b>: how much of tanh(c) to show as the new hidden state h.</li>
        </ul>
        <Tex block>{String.raw`c_t = f_t\odot c_{t-1} + i_t\odot g_t, \qquad h_t = o_t\odot\tanh(c_t)`}</Tex>
        <p>Watch the dot run through the cell: inputs reach the four gates, f scales the old memory, i·g is written in, and o reads the result out. When f stays near 1, the memory, and the gradient flowing back along it, passes through almost unchanged. That is how the LSTM avoids the fading you just saw.</p>
      </>
    ),
    stage: at(4, <LstmCellMovie />),
    takeaway: 'LSTM: a cell-state line changed only by × and +, controlled by forget, input and output gates.',
  },
  {
    title: 'The GRU cell, and what came after',
    body: (
      <>
        <p>The <b>GRU</b> (gated recurrent unit) is a lighter version with two gates and no separate cell state: the hidden state itself runs along the top.</p>
        <ul>
          <li><b>reset gate r</b>: how much of the old state to use when building the candidate n.</li>
          <li><b>update gate z</b>: how much to replace. The new state is a blend: keep (1 − z) of the old state and add z of the candidate.</li>
        </ul>
        <Tex block>{String.raw`h_t = (1 - z_t)\odot h_{t-1} + z_t\odot n_t`}</Tex>
        <p>With fewer weights the GRU trains faster and often matches the LSTM. All three cells still read one step at a time, which is slow to train and struggles with very long ranges. <b>Attention</b> and the <b>transformer</b> (next chapters) let every position look at every other directly, and replaced recurrent networks for language; state-space models revisit fast recurrence.</p>
        <dl className="lsn-qa"><dt>Why share weights across time steps?</dt><dd>So the same rule applies at every position and the model handles any sequence length with a fixed number of parameters.</dd></dl>
        <dl className="lsn-qa"><dt>Why do vanilla RNNs forget?</dt><dd>Backprop through time multiplies per-step derivatives; below 1 they vanish exponentially.</dd></dl>
        <dl className="lsn-qa"><dt>LSTM vs GRU?</dt><dd>LSTM: separate cell state, three gates (forget, input, output). GRU: one state, two gates (reset, update); fewer parameters, often similar accuracy.</dd></dl>
      </>
    ),
    stage: at(5, <GruCellMovie />),
    takeaway: 'GRU: reset and update gates blend the old state with a candidate; attention later replaced recurrence for language.',
  },
];

export default function LcSequenceModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
