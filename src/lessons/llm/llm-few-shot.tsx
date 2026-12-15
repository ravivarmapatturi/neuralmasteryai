import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { accuracy, BIAS_SETS, BiasMovie, CurveMovie, P, predict, SHOT_SETS, ShotsMovie, TEST } from '../three/llm/FewShotScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const died = (k: number) => pct(predict(TEST[0].text, SHOT_SETS[k])[0]);
const cf = (i: number) => pct(predict('N/A', BIAS_SETS[i].shots)[0]);

const FLOW = ['In-context', 'Inside view', 'Shot count', 'Bias', 'Choosing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="few shot flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Learning from the prompt, not from training',
    body: (
      <>
        <p className="lsn-definition"><b>Few-shot prompting</b> includes a small number of worked input–output examples in the prompt so the model infers the task and format from them; <b>zero-shot</b> gives instructions only.</p>
        <p><b>In plain words:</b> show the model a few solved examples right in the message, and it copies the pattern for the new one.</p>
        <p>So far, a model learned only during training, when its weights changed. <b>In-context learning</b> is different: we put a few solved examples in the prompt, and the model copies the pattern for the new input. No weight changes. Remove the examples and the skill is gone.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Shot</b>One solved example in the prompt: an input and its label.</li>
          <li style={def('#16a34a')}><b>Zero-shot</b>Only an instruction, no examples.</li>
          <li style={def('#c2410c')}><b>Few-shot</b>A handful of examples (often 1–10) before the real input.</li>
        </ul>
        <p>Our task: label short product reviews as positive or negative. The prompt ends with the new review and "Sentiment:", and we read the model's next-token probability for the two label words.</p>
      </>
    ),
    stage: at(0, <ShotsMovie />),
    takeaway: 'Few-shot examples steer the model at inference time; no weights change.',
  },
  {
    title: 'A model we can look inside',
    body: (
      <>
        <p>To show real numbers, we use a small transparent model. Its score for each label adds up three things:</p>
        <Tex block>{String.raw`z_\ell = \underbrace{\alpha\,\text{lex}_\ell(q)}_{\text{built-in knowledge}} + \sum_{i:\,y_i=\ell} \rho^{\,k-i}\big(\underbrace{\beta\,\text{sim}(q, x_i)}_{\text{content match}} + \underbrace{\gamma}_{\text{label vote}}\big)`}</Tex>
        <p>{`Built-in knowledge is a few sentiment words ("happy", "waste"). Each example pushes toward its own label: more if it shares words with the query (sim), plus a flat vote γ = ${P.gamma} just for being there. Recent examples weigh more (ρ = ${P.rho}). Probabilities are the softmax of the two scores.`}</p>
        <p>This mimics what is seen in real LLMs: attention reads most from examples that look like the query, and the mere count and position of labels also matter. The lines in the picture show each example's push for the query "Battery died after a week".</p>
      </>
    ),
    stage: at(1, <ShotsMovie initialK={3} />),
    takeaway: 'Each example pushes toward its label: by similarity, by count and by position.',
  },
  {
    title: 'How many shots?',
    body: (
      <>
        <p>{`Zero-shot, our model gets ${accuracy(SHOT_SETS[0])}/8 test reviews: it only knows a few words, and three reviews end in an exact 50/50 tie. One shot does not help (${accuracy(SHOT_SETS[1])}/8). The single example "Battery lasts all day, very happy" is positive, so every review is pushed positive, and "Battery died after a week" flips from ${died(0)} to ${died(1)} positive just because it shares the word "battery".`}</p>
        <p>{`Three balanced shots reach ${accuracy(SHOT_SETS[3])}/8, five reach ${accuracy(SHOT_SETS[5])}/8. Gains flatten quickly; this matches real models, where most of the benefit comes from the first few well-chosen examples.`}</p>
        <p>{`The one remaining error is an honest one: "Delivery took a month" shares "delivery" with a positive example. "It is fine I guess" is right, but only just (${pct(predict(TEST[6].text, SHOT_SETS[5])[0])} positive).`}</p>
      </>
    ),
    stage: at(2, <CurveMovie />),
    takeaway: 'A few varied examples help most; one example can bias everything.',
  },
  {
    title: 'Majority-label and recency bias',
    body: (
      <>
        <p>A fair test: give the model an input with no content, "N/A". It should say 50/50. Watch what the example set does to that number:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Majority-label bias</b>{`With 5 positive examples and 1 negative, "N/A" is ${cf(1)} positive.`}</li>
          <li style={def('#c2410c')}><b>Recency bias</b>{`Same 6 balanced examples, different order: negatives last gives ${cf(2)} positive, positives last gives ${cf(3)}.`}</li>
        </ul>
        <p>Both biases were measured in GPT-3 (Zhao et al., 2021, "Calibrate Before Use"): the label that appears most, or last, gets a free boost. So example order alone can change answers.</p>
        <p>The fix from that paper is <b>contextual calibration</b>: measure the probabilities for "N/A", then divide every prediction by them and renormalise, so no content means exactly 50/50. Switch to Calibrated: it fixes the prior, though on our 8 reviews accuracy only moves by about one either way.</p>
      </>
    ),
    stage: at(3, <BiasMovie />),
    takeaway: 'Balance labels, shuffle order, and check the "N/A" prior.',
  },
  {
    title: 'Choosing good examples',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Cover every label, in roughly equal numbers.</li>
          <li>Pick examples similar to the real input. Many systems retrieve the nearest labelled examples per query (kNN example selection).</li>
          <li>Shuffle the order, or test several orders and keep the best on a dev set.</li>
          <li>Use the exact output format you want; the model copies it.</li>
          <li>For reasoning tasks, show the worked steps in the examples, not only the answer. This is few-shot chain-of-thought, the next big lever (see the reasoning lesson).</li>
        </ol>
        <p>Examples cost tokens on every call, so stop adding them once dev-set accuracy stops rising.</p>
      </>
    ),
    stage: at(4, <ShotsMovie initialK={5} />),
    takeaway: 'Balanced, similar, shuffled examples in the exact target format.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is in-context learning?</dt><dd>The model adapts to a task from examples in the prompt, at inference time, without any weight update.</dd></dl>
        <dl className="lsn-qa"><dt>Few-shot prompting vs fine-tuning?</dt><dd>Few-shot is instant and needs no training, but costs tokens on every call and is sensitive to example choice; fine-tuning bakes the behaviour into weights and is cheaper per call at scale.</dd></dl>
        <dl className="lsn-qa"><dt>Name two biases of few-shot prompts.</dt><dd>Majority-label bias (the most frequent example label is favoured) and recency bias (the last examples' labels are favoured). Also common-token bias toward frequent label words.</dd></dl>
        <dl className="lsn-qa"><dt>What is contextual calibration?</dt><dd>Estimate the model's label probabilities for a content-free input like "N/A", then divide predictions by them so the prior becomes uniform.</dd></dl>
        <dl className="lsn-qa"><dt>How would you pick examples for a production prompt?</dt><dd>Retrieve labelled examples nearest to each input, keep labels balanced, and choose the count and order by dev-set accuracy.</dd></dl>
      </>
    ),
    stage: at(5, <BiasMovie />),
    takeaway: 'Examples steer; count, balance and order all matter.',
  },
];

export default function FewShot({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
