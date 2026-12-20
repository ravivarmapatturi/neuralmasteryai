import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ABAR, ForwardMovie, ReverseMovie, STATS } from '../three/learn/GenerativeScenes';
import { GanArchMovie, UnetMovie } from '../three/learn/CnnVggScene';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;

const FLOW = ['Generate', 'GANs', 'Add noise', 'Reverse', 'Flow matching', 'Steering', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="generative models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What it means to generate',
    body: (
      <>
        <p className="lsn-definition">A <b>generative model</b> learns the distribution of its training data so it can create new samples: <b>GANs</b> train a generator against a discriminator, <b>diffusion models</b> learn to reverse a gradual noising process, and <b>flow matching</b> learns a velocity field that moves noise to data.</p>
        <p><b>In plain words:</b> a generative model learns what real examples look like well enough to make new ones; diffusion does it by learning to undo noise, one small step at a time.</p>
        <p>A classifier learns p(y | x). A <b>generative model</b> learns p(x) well enough to draw new samples from it. Every modern approach starts from easy noise <Tex>{'\\mathbf z \\sim \\mathcal N(\\mathbf 0, I)'}</Tex> and learns a transformation into data:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>VAE</b>a decoder from a regularised code space.</li>
          <li style={def('#dc2626')}><b>GAN</b>a one-step generator trained against a critic.</li>
          <li style={def('#7c3aed')}><b>Diffusion, flow matching</b>many small steps, each trained by plain regression.</li>
        </ul>
        <p>Two qualities pull against each other: <b>fidelity</b> (each sample looks real) and <b>diversity</b> (samples cover the whole data). Our toy "images" are points on a ring of radius 2.</p>
      </>
    ),
    stage: at(0, <ForwardMovie />),
    takeaway: 'Learn a map from noise to data; judge it on fidelity and diversity.',
  },
  {
    title: 'GANs: a two-player game',
    body: (
      <>
        <p>A generator G maps noise to samples; a discriminator D tries to tell real from fake:</p>
        <Tex block>{String.raw`\min_G \max_D\; \mathbb E_{x}[\log D(x)] + \mathbb E_{z}[\log(1 - D(G(z)))]`}</Tex>
        <p>With the best D, the generator minimises the Jensen-Shannon divergence to the data. But a game is not a loss, and gradient descent on it does not reliably converge:</p>
        <ol className="lsn-steps">
          <li><b>Mode collapse</b>: G finds a few outputs that fool D and stops covering the data.</li>
          <li><b>Vanishing gradients</b> when D wins early (hence the non-saturating −log D(G(z)) loss).</li>
          <li><b>No progress signal</b>: quality is measured separately, with FID.</li>
        </ol>
        <p>GANs are fast (one pass) and sharp, but unstable. Diffusion fixed that.</p>
        <p>The stage shows a typical DCGAN for 28×28 digits. The <b>generator</b> takes 100 random numbers, a dense layer reshapes them to 7×7×128, and transposed convolutions grow that to a 28×28 image. The <b>discriminator</b> is an ordinary CNN running the other way: strided convolutions shrink the image to 7×7×128, then one sigmoid output says how likely it is to be real. They train against each other.</p>
      </>
    ),
    stage: at(1, <GanArchMovie />),
    takeaway: 'GAN: sharp and fast, but a game that is hard to train and drops modes.',
  },
  {
    title: 'Diffusion: the forward process',
    body: (
      <>
        <p>Define a fixed process that destroys data with small Gaussian noise over T steps:</p>
        <Tex block>{String.raw`q(\mathbf x_t\mid\mathbf x_{t-1}) = \mathcal N(\sqrt{1-\beta_t}\,\mathbf x_{t-1}, \beta_t I)`}</Tex>
        <p>Sums of Gaussians are Gaussian, so any step is one jump away:</p>
        <Tex block>{String.raw`\mathbf x_t = \sqrt{\bar\alpha_t}\,\mathbf x_0 + \sqrt{1-\bar\alpha_t}\,\boldsymbol\epsilon`}</Tex>
        <p>{`With the Learn page's schedule (200 steps, β from 1e-4 to 0.05), √ᾱ is ${Math.sqrt(ABAR[20]).toFixed(2)} at step 21, ${Math.sqrt(ABAR[60]).toFixed(2)} at step 61 and ${Math.sqrt(ABAR[199]).toFixed(2)} at step 200: the ring is gone.`}</p>
      </>
    ),
    stage: at(2, <ForwardMovie />),
    takeaway: 'Closed form: any noise level is one weighted mix of data and fresh noise.',
  },
  {
    title: 'Learning to reverse it',
    body: (
      <>
        <p>DDPM trains a network to predict the noise that was added, by ordinary regression:</p>
        <Tex block>{String.raw`\mathcal L = \mathbb E\,\big\lVert \boldsymbol\epsilon - \boldsymbol\epsilon_\theta(\mathbf x_t, t)\big\rVert^2`}</Tex>
        <p>Sampling starts from pure noise and removes predicted noise step by step, adding a little fresh noise each time. The predicted noise is, up to scale, the <b>score</b> ∇ log p: it points towards the data.</p>
        <p>{`The stage uses the ideal noise predictor for our 128 ring points, computed exactly, in place of a trained network. From 400 noise points (${pc(STATS.noise.on)} on the ring by chance), 200 DDPM steps put ${pc(STATS.ddpm.on)} on the ring, with every eighth of the circle getting ${STATS.ddpm.min.toFixed(3)}–${STATS.ddpm.max.toFixed(3)} of the samples. The Learn page's trained network reaches 99%.`}</p>
        <p>Honest caveat: the ideal predictor for a finite set reproduces the training points; a real network generalises because it cannot fit that exactly.</p>
        <p>The network that predicts the noise is usually a <b>U-Net</b> (stage): a down path of convolutions that shrinks the image and gathers context, a bottleneck, and an up path that grows it back to full size. <b>Skip connections</b> copy each down level straight across to the matching up level, so fine detail is not lost. The output has the same shape as the input: one predicted noise value per pixel. The step number t is fed in too, so the same network knows how noisy its input is.</p>
      </>
    ),
    stage: at(3, <UnetMovie />),
    takeaway: 'Diffusion = regression on noise; no adversary, no game.',
  },
  {
    title: 'Flow matching: straight paths',
    body: (
      <>
        <p>Draw a straight line from a noise sample to a data sample and learn its velocity:</p>
        <Tex block>{String.raw`\mathbf x_t = (1-t)\,\mathbf x_0 + t\,\mathbf x_1, \qquad \mathcal L = \mathbb E\,\big\lVert(\mathbf x_1-\mathbf x_0) - \mathbf v_\theta(\mathbf x_t,t)\big\rVert^2`}</Tex>
        <p>{`Generate by integrating dx/dt = v with a few Euler steps. With 20 steps, ${pc(STATS.flow.on)} of samples land on the ring: a tenth of DDPM's calls. With only 2 steps it fails (${pc(STATS.flow2.on)}): the averaged velocity field is curved near t = 0, where every point first heads for the centre of the data.`}</p>
        <p>That is why few-step generation needs straighter paths (rectified flow) or distillation.</p>
      </>
    ),
    stage: at(4, <ReverseMovie />),
    takeaway: 'Flow matching regresses a velocity; near-straight paths need few steps.',
  },
  {
    title: 'Steering and speeding up',
    body: (
      <>
        <p><b>Classifier-free guidance</b>: train with the condition sometimes dropped, then extrapolate:</p>
        <Tex block>{String.raw`\tilde\epsilon = \epsilon_\theta(x_t,t) + w\,\big(\epsilon_\theta(x_t,t,c) - \epsilon_\theta(x_t,t)\big)`}</Tex>
        <p>w = 3 to 8 matches prompts far better, at some cost in diversity and two passes per step.</p>
        <ol className="lsn-steps">
          <li><b>Samplers</b>: DDIM, DPM-Solver: 20–50 steps instead of 1,000.</li>
          <li><b>Distillation</b>: consistency models jump to the end in 1–4 steps.</li>
          <li><b>Latent space</b>: diffuse in an autoencoder's small latent (Stable Diffusion).</li>
          <li><b>Network</b>: U-Net, now often a Diffusion Transformer (DiT).</li>
        </ol>
      </>
    ),
    stage: at(5, <ReverseMovie />),
    takeaway: 'CFG for control; better samplers, distillation and latents for speed.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why did diffusion overtake GANs?</dt><dd>Its objective is plain regression: stable, scales like supervised learning, covers all modes and its loss tracks quality.</dd></dl>
        <dl className="lsn-qa"><dt>What does a DDPM network predict?</dt><dd>The noise ε that was mixed into x_t (equivalently the score), trained with squared error.</dd></dl>
        <dl className="lsn-qa"><dt>Why is the closed form x_t = √ᾱ x_0 + √(1−ᾱ) ε important?</dt><dd>Training can sample any t in one jump instead of simulating t noising steps.</dd></dl>
        <dl className="lsn-qa"><dt>What is mode collapse?</dt><dd>A GAN generator producing only a few outputs that fool the discriminator, losing diversity.</dd></dl>
        <dl className="lsn-qa"><dt>What does classifier-free guidance trade?</dt><dd>Prompt adherence for diversity, and doubles the network calls per step.</dd></dl>
      </>
    ),
    stage: at(6, <ForwardMovie />),
    takeaway: 'Noise in, regression-trained steps, data out.',
  },
];

export default function GenerativeModelsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
