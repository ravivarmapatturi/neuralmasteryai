import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BetaMovie, CompareMovie, trainDpo, TrainMovie } from '../three/llm/DpoScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const h1 = trainDpo(1);
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Idea', 'DPO loss', 'Beta', 'vs RLHF', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="dpo flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'RLHF without the RL',
    body: (
      <>
        <p className="lsn-definition"><b>Direct preference optimization (DPO)</b> aligns a model with preference data without a separate reward model or RL loop: it trains directly on pairs of preferred and rejected responses with a loss that raises the likelihood of the preferred one relative to a frozen reference model.</p>
        <p><b>In plain words:</b> we skip the separate scoring model and train directly on pairs of better and worse answers, making the better one more likely.</p>
        <p>PPO-based RLHF needs a reward model, a value model, sampling during training and careful tuning. <b>Direct Preference Optimization (DPO)</b> (Rafailov et al. 2023) gets the same kind of result with a single supervised-style loss on the preference pairs.</p>
        <p>The trick is maths from the RLHF lesson: the KL-regularised optimal policy is <Tex>{String.raw`\pi^*(y) \propto \pi_{\text{ref}}(y)\,e^{r(y)/\beta}`}</Tex>. Solve that for the reward and you get <Tex>{String.raw`r(y) = \beta \log \frac{\pi(y)}{\pi_{\text{ref}}(y)} + \text{const}`}</Tex>. The policy itself defines a reward, so no separate reward model is needed.</p>
      </>
    ),
    stage: at(0, <TrainMovie />),
    takeaway: 'The optimal policy implies a reward, β·log(π/π_ref); DPO trains on that directly.',
  },
  {
    title: 'The DPO loss',
    body: (
      <>
        <p>Plug the implicit reward into the reward model's Bradley–Terry loss:</p>
        <Tex block>{String.raw`\mathcal{L}_{\text{DPO}} = -\log \sigma\!\Big(\beta \log \frac{\pi_\theta(y_w)}{\pi_{\text{ref}}(y_w)} - \beta \log \frac{\pi_\theta(y_l)}{\pi_{\text{ref}}(y_l)}\Big)`}</Tex>
        <p>{`It raises the probability of the preferred answer and lowers the rejected one, measured relative to the frozen SFT model. On the stage, the same prompt, answers and 8 comparisons as the RLHF lesson are trained directly: the loss falls from ${f2(h1[0].L)} to ${f2(h1[h1.length - 1].L)}.`}</p>
      </>
    ),
    stage: at(1, <TrainMovie />),
    takeaway: 'DPO = Bradley–Terry loss on log-probability ratios of winner vs loser.',
  },
  {
    title: 'What β does',
    body: (
      <>
        <p>β scales the implicit reward. It plays the role of the KL coefficient: how strongly the policy is tied to the reference. Typical values are 0.1 to 0.5.</p>
        <p>The stage exposes a real weakness: with few pairs and no other regulariser, DPO keeps pushing winners up until every margin is huge, and the policy collapses onto one answer. In practice you train for one or two epochs, watch the reward margins, and use variants such as IPO or conservative DPO that cap the margin.</p>
      </>
    ),
    stage: at(2, <BetaMovie />),
    takeaway: 'β ties the policy to the reference; DPO can over-fit preference data, so train briefly.',
  },
  {
    title: 'DPO vs RLHF',
    body: (
      <>
        <p>On the same data both methods agree on the ranking of answers, but DPO is far more confident here, because PPO's explicit KL term stops the policy while DPO only sees the pairs.</p>
        <ul className="lsn-defs">
          <li style={def('#0d9488')}><b>DPO</b>Two models in memory (policy + frozen reference), no sampling, stable, cheap. Offline: learns only from the fixed dataset.</li>
          <li style={def('#7c3aed')}><b>RLHF with PPO</b>Four models, sampling, finicky. Online: it explores new answers and gets feedback on them, which can reach higher quality at scale.</li>
        </ul>
        <p>Many open models (Zephyr, Tulu, Llama 3 post-training) use DPO or variants; frontier labs often combine offline and online methods.</p>
      </>
    ),
    stage: at(3, <CompareMovie />),
    takeaway: 'DPO: simple, stable, offline. PPO: complex, online, can go further.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does DPO remove from RLHF?</dt><dd>The separately trained reward model and the RL loop (sampling, value model, PPO); it optimises a classification-style loss on preference pairs.</dd></dl>
        <dl className="lsn-qa"><dt>Write the DPO loss.</dt><dd>−log σ(β[log π(y_w)/π_ref(y_w) − log π(y_l)/π_ref(y_l)]), averaged over preference pairs.</dd></dl>
        <dl className="lsn-qa"><dt>What is the implicit reward in DPO?</dt><dd>β·log(π_θ(y|x)/π_ref(y|x)), the reward under which the current policy is KL-optimal.</dd></dl>
        <dl className="lsn-qa"><dt>Why is a reference model still needed?</dt><dd>The loss is defined on probability ratios to the reference; it anchors the policy so it doesn't drift arbitrarily.</dd></dl>
        <dl className="lsn-qa"><dt>When might PPO beat DPO?</dt><dd>When online exploration matters: the policy generates new outputs, gets them scored, and improves beyond what the static dataset covers.</dd></dl>
      </>
    ),
    stage: at(4, <BetaMovie />),
    takeaway: 'Implicit reward, DPO loss, reference model, offline vs online.',
  },
];

export default function Dpo({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
