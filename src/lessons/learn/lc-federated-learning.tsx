import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CLIENT_SIZES, FedMovie, SA, SecAggMovie } from '../three/learn/OpsFedScenes';
import { fedAvg, mse, pooled } from '../three/learn/OpsFedSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const P = pooled(), PL = mse(P.w, P.b);
const H1 = fedAvg(1), H5 = fedAvg(5), H100 = fedAvg(100);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Move compute', 'FedAvg', 'Client drift', 'Privacy', 'Fine-tuning', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="federated learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Move the computation, not the data',
    body: (
      <>
        <p className="lsn-definition"><b>Federated learning</b> trains a shared model across many devices or organizations without collecting their raw data: each client trains locally on its own data and sends only model updates, which a server aggregates (as in FedAvg).</p>
        <p><b>In plain words:</b> the model travels to each phone or hospital to learn there, so the private data never leaves.</p>
        <p>Federated learning trains one model across many devices or organisations without collecting their data. Each round the server sends the current model, clients train on their own data, and only model updates come back.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Cross-device</b>Millions of phones, few rounds each, many drop out (keyboard prediction).</li>
          <li style={def('#16a34a')}><b>Cross-silo</b>A handful of hospitals or banks, reliable, each with large datasets.</li>
        </ul>
      </>
    ),
    stage: at(0, <FedMovie />),
    takeaway: 'Data stays put; models travel.',
  },
  {
    title: 'FedAvg',
    body: (
      <>
        <p>McMahan et al.’s Federated Averaging: each client k runs E local steps from the global weights, then the server averages, weighted by data size:</p>
        <Tex block>{String.raw`w_{t+1} = \sum_k \frac{n_k}{n}\, w^{k}_{t+1}`}</Tex>
        <p>{`The stage runs it for real: 5 clients with ${CLIENT_SIZES.join(', ')} examples, different feature ranges and slightly different slopes, fitting y = wx + b. Training on the pooled data would reach MSE ${f3(PL)}. FedAvg with E = 1 reaches ${f3(H1.at(-1)!.loss)} after 30 rounds, but is still at ${f3(H1[5].loss)} after 5.`}</p>
      </>
    ),
    stage: at(1, <FedMovie />),
    takeaway: 'Local training, weighted averaging, repeat.',
  },
  {
    title: 'Non-IID data and client drift',
    body: (
      <>
        <p>{`More local steps means fewer communication rounds: with E = 5 the loss is ${f3(H5[5].loss)} after only 5 rounds. But each client drifts toward its own optimum. With E = 100 the global model stalls at ${f3(H100.at(-1)!.loss)}, ${(((H100.at(-1)!.loss - PL) / PL) * 100).toFixed(0)}% worse than the pooled fit, because the average of local optima is not the global optimum.`}</p>
        <p>The four defining difficulties: non-IID data, unbalanced client sizes, massive and unreliable participation, and limited communication. FedProx (a proximal term) and SCAFFOLD (control variates) correct the drift.</p>
      </>
    ),
    stage: at(2, <FedMovie />),
    takeaway: 'Tune local steps: too few wastes rounds, too many drifts on non-IID data.',
  },
  {
    title: 'Privacy is not automatic',
    body: (
      <>
        <p>Updates can leak training data (gradient inversion, membership inference). Two tools fix different halves:</p>
        <p>{`Secure aggregation: each pair of clients shares a random mask; one adds it, the other subtracts it. The server receives ${SA.masked.map((v) => v.toFixed(2)).join(', ')}, which reveal nothing individually, yet sum to ${SA.sum.toFixed(2)}, exactly the true ${SA.trueSum.toFixed(2)}.`}</p>
        <p>Differential privacy: clip each update to norm C and add Gaussian noise so no single client’s contribution can be inferred, at some accuracy cost.</p>
      </>
    ),
    stage: at(3, <SecAggMovie />),
    takeaway: 'Secure aggregation hides individual updates; DP bounds what the sum reveals.',
  },
  {
    title: 'Federated fine-tuning and frameworks',
    body: (
      <>
        <p>For LLMs, clients exchange only LoRA adapters: megabytes per round instead of gigabytes. Flower is the common framework: a <code>ClientApp</code> implements <code>fit</code> and <code>evaluate</code>, a <code>ServerApp</code> picks a strategy (FedAvg, FedProx) and a number of rounds; the same code runs in simulation and on real devices. TensorFlow Federated, NVIDIA FLARE and FATE cover other niches.</p>
        <p>Use it when data truly cannot move (law, contracts, bandwidth). If you can centralise, do: it is simpler and more accurate.</p>
      </>
    ),
    stage: at(4, <SecAggMovie />),
    takeaway: 'Share adapters, use Flower, and only federate when centralising is impossible.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Describe FedAvg.</dt><dd>Server broadcasts weights; selected clients run local SGD for E steps; server averages the returned weights by data size.</dd></dl>
        <dl className="lsn-qa"><dt>Why does non-IID data hurt?</dt><dd>Local optima differ, so many local steps drift each client away; their average misses the global optimum.</dd></dl>
        <dl className="lsn-qa"><dt>Is federated learning private by itself?</dt><dd>No: updates leak information. Add secure aggregation and differential privacy.</dd></dl>
        <dl className="lsn-qa"><dt>How does secure aggregation work?</dt><dd>Pairwise random masks added by one client and subtracted by the other cancel in the sum, so the server only learns the total.</dd></dl>
        <dl className="lsn-qa"><dt>How do you federate an LLM fine-tune?</dt><dd>Freeze the base, train and exchange only LoRA adapters each round.</dd></dl>
      </>
    ),
    stage: at(5, <FedMovie />),
    takeaway: 'FedAvg, drift, secure aggregation, DP, adapters.',
  },
];

export default function FederatedLearning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
