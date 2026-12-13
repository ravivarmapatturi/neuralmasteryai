import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ConstMovie, FITS, FocalMovie, GradMovie, MEAN, focal, gradCE, gradSE } from '../three/learn/LossScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const c = (k: string) => FITS.find((f) => f.k === k)!.c.toFixed(2);

const FLOW = ['Where losses come from', 'Regression losses', 'What they predict', 'Cross-entropy', 'Imbalance & masks', 'Loss vs metric', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="loss functions flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Where losses come from',
    body: (
      <>
        <p className="lsn-definition">A <b>loss function</b> measures how wrong a model's prediction is compared with the true target, as one number to minimize during training: for example mean squared error for regression and cross-entropy for classification.</p>
        <p><b>In plain words:</b> the loss is the single number that says how wrong the model is, and training only ever tries to make that number smaller. Choose it badly and the model optimises the wrong thing.</p>
        <p>Most standard losses come from one recipe: assume the target is the prediction plus some noise, then pick the parameters that make the data most probable. Maximising likelihood is minimising</p>
        <Tex block>{String.raw`\text{loss} = -\log p(y \mid \mathbf{x}; \theta)`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Gaussian noise</b>gives mean squared error.</li>
          <li style={def('#16a34a')}><b>Laplace noise</b>gives mean absolute error.</li>
          <li style={def('#ea580c')}><b>A coin flip</b>gives binary cross-entropy.</li>
          <li style={def('#9333ea')}><b>One of K classes</b>gives categorical cross-entropy, −log p of the true class.</li>
        </ul>
        <p>When you don't know the noise, or errors have unequal costs, you choose a loss for the behaviour you want.</p>
      </>
    ),
    stage: at(0, <ConstMovie />),
    takeaway: 'A loss is a negative log-likelihood under some noise assumption.',
  },
  {
    title: 'Regression losses',
    body: (
      <>
        <p>With error <Tex>{'e = \\hat y - y'}</Tex>: <b>MSE</b> <Tex>{'e^2'}</Tex> has gradient 2e, smooth near the optimum but dominated by outliers. <b>MAE</b> <Tex>{'|e|'}</Tex> has gradient ±1 whatever the size, so it is robust. <b>Huber</b> is quadratic up to δ and linear beyond:</p>
        <Tex block>{String.raw`L_\delta(e) = \begin{cases}\tfrac12 e^2 & |e|\le\delta \\ \delta(|e| - \tfrac12\delta) & |e|>\delta\end{cases}`}</Tex>
        <p>The <b>quantile</b> loss charges τ per unit of under-prediction and 1 − τ per unit of over-prediction.</p>
      </>
    ),
    stage: at(1, <ConstMovie />),
    takeaway: 'MSE: smooth, outlier-sensitive. MAE: robust. Huber: both. Quantile: asymmetric.',
  },
  {
    title: 'What each loss predicts',
    body: (
      <>
        <p>Strip the model away: fit one constant c to 10, 11, 12, 13, 14 and an outlier at 100, by real gradient descent from c = 0. Switch the loss on the stage.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>{`MSE → ${c('mse')}`}</b>{`the mean (${MEAN.toFixed(2)}), dragged up by the outlier.`}</li>
          <li style={def('#16a34a')}><b>{`MAE → ${c('mae')}`}</b>a median: anything between 12 and 13 is optimal; the outlier is just "one point above".</li>
          <li style={def('#ea580c')}><b>{`Huber → ${c('huber')}`}</b>near the median, since the outlier sits in the linear region.</li>
          <li style={def('#9333ea')}><b>{`Quantile 0.9 → ${c('q90')}`}</b>the top of the data.</li>
        </ul>
        <p>A network does the same per input: MSE learns the conditional mean, MAE the median, quantile loss the quantile. Pick the loss by what you want to predict.</p>
      </>
    ),
    stage: at(2, <ConstMovie />),
    takeaway: 'MSE → mean, MAE → median, quantile τ → τ-quantile.',
  },
  {
    title: 'Why classifiers use cross-entropy',
    body: (
      <>
        <p>With a sigmoid output <Tex>{'p = \\sigma(z)'}</Tex>, the sigmoid's slope cancels in cross-entropy but not in squared error:</p>
        <Tex block>{String.raw`\frac{\partial L_\text{CE}}{\partial z} = p - y, \qquad \frac{\partial (p-y)^2}{\partial z} = 2(p-y)\,p(1-p)`}</Tex>
        <p>{`At logit −6 with true label 1 the model is confidently wrong. Cross-entropy's gradient is ${gradCE(-6).toFixed(4)}; squared error's is ${gradSE(-6).toFixed(4)}, about 200 times weaker, exactly when the model most needs correcting.`}</p>
        <p>Categorical cross-entropy with softmax has the same gradient, <Tex>{'\\mathbf p - \\mathbf y'}</Tex>. <b>Label smoothing</b> (0.9 on the true class) stops logits racing to infinity.</p>
      </>
    ),
    stage: at(3, <GradMovie />),
    takeaway: 'Cross-entropy gradient on the logit is p − y: it never vanishes when wrong.',
  },
  {
    title: 'Imbalance, embeddings and masks',
    body: (
      <>
        <p><b>Focal loss</b> down-weights examples the model already gets right:</p>
        <Tex block>{String.raw`L = -\alpha (1-p_t)^\gamma \log p_t`}</Tex>
        <p>{`With γ = 2 an easy example at p_t = 0.9 costs ${focal(0.9, 2).toFixed(4)} (100× less than plain cross-entropy) while a hard one at 0.1 keeps ${focal(0.1, 2).toFixed(2)}. Detectors use it against tens of thousands of easy background boxes.`}</p>
        <p><b>Embeddings</b> use distances: triplet loss <Tex>{'\\max(0, d(a,p) - d(a,n) + m)'}</Tex> and InfoNCE, a softmax cross-entropy over similarities with in-batch negatives (CLIP). <b>Segmentation</b> uses Dice, <Tex>{'1 - 2|P\\cap G|/(|P|+|G|)'}</Tex>, so a tumour covering 1% of pixels still counts.</p>
      </>
    ),
    stage: at(4, <FocalMovie />),
    takeaway: 'Focal for imbalance, InfoNCE for embeddings, Dice for small masks.',
  },
  {
    title: 'Loss is not the metric',
    body: (
      <>
        <p>Accuracy, F1 and IoU are step functions with zero gradient almost everywhere, so you train a smooth <b>surrogate</b> and report the metric.</p>
        <ol className="lsn-steps">
          <li>Validation loss can rise while accuracy improves: the model grows overconfident on its mistakes.</li>
          <li>The 0.5 threshold is a separate decision; tune it on validation data.</li>
          <li>Class weights raise recall but break calibration; for real probabilities train unweighted and move the threshold.</li>
        </ol>
        <p>Defaults: MSE for regression, BCE or cross-entropy on logits for classification, token cross-entropy for language models, InfoNCE for retrieval, cross-entropy plus Dice for segmentation.</p>
      </>
    ),
    stage: at(5, <GradMovie />),
    takeaway: 'Train the surrogate, choose checkpoints and thresholds on the metric.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Where does MSE come from?</dt><dd>Negative log-likelihood of Gaussian noise around the prediction; it makes the model predict the conditional mean.</dd></dl>
        <dl className="lsn-qa"><dt>Why is MAE robust to outliers?</dt><dd>Its gradient is ±1 regardless of error size, so an outlier pulls no harder than any point; it predicts the median.</dd></dl>
        <dl className="lsn-qa"><dt>Why not squared error for classification?</dt><dd>Its gradient on the logit has a p(1−p) factor that vanishes when confidently wrong; cross-entropy's is p − y.</dd></dl>
        <dl className="lsn-qa"><dt>What does focal loss do?</dt><dd>Multiplies cross-entropy by (1 − p_t)^γ so easy examples contribute little; used for severe class imbalance.</dd></dl>
        <dl className="lsn-qa"><dt>How are embedding models like CLIP trained?</dt><dd>InfoNCE: softmax cross-entropy where the positive must beat all in-batch negatives in similarity, with a temperature.</dd></dl>
      </>
    ),
    stage: at(6, <FocalMovie />),
    takeaway: 'Loss = what mistakes you consider worse.',
  },
];

export default function LossFunctionsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
