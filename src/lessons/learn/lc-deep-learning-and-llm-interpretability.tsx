import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { IgMovie, ProbeMovie, SaeMovie } from '../three/learn/CsxDlInterpScenes';
import { TOKENS, ablate, attributions, neuronResponds, probe, trainSae } from '../three/learn/CsxDlInterpSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const a = attributions();
const pr = probe(), abP = ablate('plural direction'), abS = ablate('sentiment direction');
const nr = neuronResponds();
const s0 = trainSae(0), s1 = trainSae(600);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Rigor ladder', 'Integrated grads', 'Activations', 'Probes + ablation', 'Sparse autoencoders', 'Circuits', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="deep learning and llm interpretability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A rigor ladder, not a toolbox of equals',
    body: (
      <>
        <p className="lsn-definition"><b>Neural-network interpretability</b> asks which inputs and internal components cause a model's output: <b>saliency</b> and gradient attributions highlight influential input parts, while <b>causal methods</b> (activation patching, probing, sparse features) test what internal activations actually do.</p>
        <p><b>In plain words:</b> these tools look inside a neural network to see what it noticed and which inner parts actually did the work.</p>
        <p>Tools for looking inside a network differ in the strength of evidence they give. Saliency maps are cheap and correlational. Probes show information is present. Ablations and patching show it is used. A verified circuit names the mechanism. Match the method to the claim you want to make.</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Correlational</b>Saliency, attention maps, activation visualization.</li>
          <li style={def('#2563eb')}><b>Representational</b>Probes, sparse autoencoder features.</li>
          <li style={def('#16a34a')}><b>Causal</b>Ablation, activation patching, verified circuits.</li>
        </ul>
      </>
    ),
    stage: at(0, <IgMovie />),
    takeaway: 'A saliency map is not a circuit-level explanation.',
  },
  {
    title: 'Saliency saturates; integrated gradients does not',
    body: (
      <>
        <p>{`Saliency takes the gradient of the output with respect to the input. Here F(x) = sigmoid(3x1 + 2x2 + 0.5x3 − 2) is already ${a.fx.toFixed(4)} at the input, deep in the flat part, so gradient × input gives ${a.sal.map(f3).join(', ')}: almost nothing, even though x1 decided the score.`}</p>
        <p>{`Integrated gradients sums gradients along the straight path from a zero baseline. A 40-step midpoint sum gives ${a.ig.map(f3).join(', ')}, which add up to ${f3(a.igSum)}, matching F(x) − F(0) = ${f3(a.gap)}: the completeness property. Grad-CAM addresses noisy pixel gradients differently, by weighting convolutional feature maps.`}</p>
        <Tex block>{String.raw`\text{IG}_i(x) = (x_i - x_i') \int_0^1 \frac{\partial F(x' + \alpha (x - x'))}{\partial x_i}\, d\alpha`}</Tex>
      </>
    ),
    stage: at(1, <IgMovie />),
    takeaway: 'Integrate along the path when the endpoint gradient is flat.',
  },
  {
    title: 'Activation visualization and attention analysis',
    body: (
      <>
        <p>Activation visualization asks the reverse question: which input makes this neuron fire most? Gradient ascent on the input, with regularisers, produced the classic "what this neuron wants to see" images.</p>
        <p>Attention weights are already a softmax distribution, so they can be read as a heatmap with no gradients. Patterns such as previous-token heads and induction heads show up directly. But high attention does not prove causal importance: attention is one signal the model combines with others, so a claim needs an intervention to back it.</p>
      </>
    ),
    stage: at(2, <IgMovie />),
    takeaway: 'Attention maps show where a head looks, not what the model relied on.',
  },
  {
    title: 'Probes show presence; ablation shows use',
    body: (
      <>
        <p>{`A probing classifier predicts a property from a layer's activations. On ${TOKENS.length} toy token activations a linear probe recovers "plural" with ${(pr.acc * 100).toFixed(0)}% accuracy. That only shows the information is there.`}</p>
        <p>{`To test use, zero a direction and watch the output. Zeroing the plural direction flips ${abP.flips} of ${TOKENS.length} outputs: the output head never reads it. Zeroing the sentiment direction flips ${abS.flips}. Same probe-friendly representation, opposite causal answers.`}</p>
      </>
    ),
    stage: at(3, <ProbeMovie />),
    takeaway: 'Information can be decodable and still unused.',
  },
  {
    title: 'Superposition and sparse autoencoders',
    body: (
      <>
        <p>{`Networks pack more features than neurons by using non-orthogonal directions, which works when features are rarely active together. In the toy, three sparse features live in two neurons, so neuron 1 responds to features ${nr[0].map((f) => f + 1).join(' and ')} and neuron 2 to ${nr[1].map((f) => f + 1).join(', ')}: polysemantic.`}</p>
        <p>{`A sparse autoencoder maps activations into a wider, sparsely active code and back. Our tied 3-unit SAE starts with reconstruction error ${f3(s0.mse)}; after 600 gradient steps on MSE plus an L1 penalty it reaches ${f3(s1.mse)}, with each unit firing for exactly one feature (${(s1.recovered * 100).toFixed(0)}% match). Honest caveat: that match holds from the start (${(s0.recovered * 100).toFixed(0)}%) because we initialise the three units at spread-out angles; with a random start one unit died and only two features were recovered. Training here fixes the scale, not the assignment.`}</p>
        <Tex block>{String.raw`\mathcal{L} = \lVert h - D\,\mathrm{ReLU}(E h + c) \rVert^2 + \lambda \lVert \mathrm{ReLU}(E h + c) \rVert_1`}</Tex>
      </>
    ),
    stage: at(4, <SaeMovie />),
    takeaway: 'SAE features are often cleaner units of analysis than neurons.',
  },
  {
    title: 'Circuits and mechanistic interpretability',
    body: (
      <>
        <p>A circuit is a subgraph of heads, neurons or SAE features that implements a specific computation, such as the induction circuit that copies a token after an earlier repeat. Verifying one means intervening: ablate or patch the components and show the behaviour changes as predicted, across many inputs, not one example.</p>
        <ol className="lsn-steps">
          <li>Hypothesise components from attention patterns or SAE features.</li>
          <li>Patch or ablate them and measure the behaviour.</li>
          <li>Replicate on new inputs and test where it breaks.</li>
        </ol>
        <p>Mechanistic interpretability is the programme that ties these together: decompiling a trained network into algorithms people can read.</p>
      </>
    ),
    stage: at(5, <ProbeMovie />),
    takeaway: 'A circuit claim stands on interventions that replicate.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why can saliency miss a decisive feature?</dt><dd>{`Saturation: at F = ${a.fx.toFixed(4)} the gradient is near zero (sum ${f3(a.salSum)} vs gap ${f3(a.gap)}).`}</dd></dl>
        <dl className="lsn-qa"><dt>What does integrated gradients guarantee?</dt><dd>Completeness: attributions sum to F(x) − F(baseline), up to the Riemann-sum error.</dd></dl>
        <dl className="lsn-qa"><dt>Probe accuracy is 100%. Does the model use the feature?</dt><dd>{`Not necessarily; ablating it flipped ${abP.flips} outputs here. Run interventions.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is superposition?</dt><dd>More features than neurons, stored in overlapping directions; neurons become polysemantic.</dd></dl>
        <dl className="lsn-qa"><dt>Are attention weights explanations?</dt><dd>No, they are one correlational signal; test with patching or ablation.</dd></dl>
      </>
    ),
    stage: at(6, <SaeMovie />),
    takeaway: 'Climb the ladder only as far as your claim requires, and no less.',
  },
];

export default function LcDeepLearningAndLlmInterpretability({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
