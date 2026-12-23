import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AutoregMovie, CmpMovie, DiffFwdMovie, ElboMovie, FlowMovie, GanMovie, IntroMovie, RecapMovie, RevMovie, VaeMovie } from '../three/learn/GenMoviesExports';
import {
  ABAR, AR, CMP, COLLAPSE, COUNTS, CUM, DIFF, FLOW, GAN, KL_CASES, N, PCELL, REV, SAMPLE1, S_STAR, T, VAE, X1, ALPHA, CELL_NAME, elboAt, n2, n3, sg2, sg3,
} from '../three/learn/gmStoryData';

const FLOWN = ['Generate', 'Autoregressive', 'VAE', 'ELBO', 'GAN', 'Flows', 'Add noise', 'Denoise', 'Compare', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Generative models flow">
      {FLOWN.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const G0 = GAN.first, GH = GAN.hand, A = FLOW.aff;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const best = elboAt(S_STAR);

const STEPS: LessonStep[] = [
  {
    title: 'Generating means learning p(x) and drawing from it',
    body: (
      <>
        <p className="lsn-definition">A <b>generative model</b> learns the distribution p(x) of its training data, then draws new x from it. A classifier learns p(y given x); this learns how the data itself is spread out.</p>
        <p>{`Our running example is twelve points in the plane: five near (−1.5, −1.5), five near (1.5, 1.5) and two strays. The cheapest possible generator is a counting table. Split the plane into four cells by the signs of x1 and x2 and count: ${CELL_NAME.map((c, i) => `${c} has ${COUNTS[i]}`).join(', ')}. Divide by ${N} and the cells have probabilities ${PCELL.map(n3).join(', ')}.`}</p>
        <p>{`To draw a new point, stack those probabilities from 0 to 1 (the running totals are ${CUM.map(n2).join(', ')}), draw a random number, and see which slice it lands in. We drew u = ${n2(SAMPLE1.u)}, which falls in cell ${CELL_NAME[SAMPLE1.cell]}, and put the new point at (${sg2(SAMPLE1.x)}, ${sg2(SAMPLE1.y)}). Do that twelve times and the new points sit where the old ones did. Every method below is a cleverer way to do exactly this when the data is far too big to count in cells: autoregressive models, VAEs, GANs, flows and diffusion.`}</p>
      </>
    ),
    stage: at(0, <IntroMovie />),
    takeaway: 'Learn p(x), then sample from it. Counting cells is the smallest example.',
  },
  {
    title: 'Autoregressive models: one piece at a time',
    body: (
      <>
        <p>{`The chain rule says p(x1, x2) = p(x1) · p(x2 given x1). Both pieces are easy to count. Of our ${N} points, ${AR.n1[0]} have x1 on the left, so p(x1 = L) = ${AR.n1[0]} ÷ ${N} = ${n3(AR.p1[0])}. Of those ${AR.n1[0]}, ${COUNTS[0]} also have x2 on the left, so p(x2 = L given x1 = L) = ${COUNTS[0]} ÷ ${AR.n1[0]} = ${n3(AR.cond[0][0])}. Multiply: ${n3(AR.p1[0])} × ${n3(AR.cond[0][0])} = ${n3(AR.joint[0])}, exactly the plain count ${COUNTS[0]} ÷ ${N}.`}</p>
        <Tex block>{String.raw`p(x_1, \dots, x_D) = \prod_{i=1}^{D} p(x_i \mid x_1, \dots, x_{i-1})`}</Tex>
        <p>{`Sampling goes in the same order. Draw u1 = ${n2(AR.u1)} against p(x1 = L) = ${n2(AR.p1[0])}: x1 is ${AR.a === 0 ? 'left' : 'right'}. Then, given that, draw u2 = ${n2(AR.u2)} against p(x2 = L given x1) = ${n3(AR.cond[AR.a][0])}: x2 is ${AR.b === 0 ? 'left' : 'right'}. Language models are this, with tokens in place of coordinates and a network in place of the counting table.`}</p>
        <p>{`The prize is an exact likelihood: our twelve points cost ${n2(AR.bits)} bits each on average, against ${AR.uniformBits} bits for a model that ignores structure. The price is speed, one pass per piece: 2 here, ${CMP.pixels28} for a 28×28 image.`}</p>
      </>
    ),
    stage: at(1, <AutoregMovie />),
    takeaway: 'p(x) = product of conditionals. Exact likelihood, one pass per piece.',
  },
  {
    title: 'VAE: encode to a bell, then draw z = mean + σ·ε',
    body: (
      <>
        <p>{`A variational autoencoder squeezes x through a small code z, and instead of one code it gives a bell around it: a mean and a spread. Take the point (${sg2(VAE.pt.x)}, ${sg2(VAE.pt.y)}). An encoder whose two weights we set by hand (not trained) gives mean = 0.5·${sg2(VAE.pt.x)} + 0.5·${sg2(VAE.pt.y)} = ${sg2(VAE.mu)} and log σ² = ${VAE.logvar}, so σ = e^(${VAE.logvar / 2}) = ${n3(VAE.sigma)}.`}</p>
        <p>{`Now draw the code. The trick that lets training pass through the draw is to take the randomness out as a separate number: ε ~ N(0,1), here ε = ${sg2(VAE.eps)}. Then z = mean + σ·ε = ${sg2(VAE.mu)} + ${n3(VAE.sigma)} × ${sg2(VAE.eps)} = ${sg3(VAE.z)}. A decoder (here x̂ = (z, z), also set by hand) turns z back into a point, (${sg2(VAE.xhat.x)}, ${sg2(VAE.xhat.y)}). Because z is a plain sum and product, gradients flow to the mean and σ.`}</p>
        <Tex block>{String.raw`z = \mu + \sigma\,\varepsilon, \qquad \varepsilon \sim \mathcal N(0, 1)`}</Tex>
        <p>{`New data comes from the prior: draw z from N(0,1) and decode. In the third scene the twelve encoded means fall in two groups, and decoded draws land on the line x̂ = (z, z). That line is a limit of our toy decoder, not of VAEs.`}</p>
      </>
    ),
    stage: at(2, <VaeMovie />),
    takeaway: 'Encode to mean and σ; z = mean + σ·ε keeps the draw differentiable.',
  },
  {
    title: 'The ELBO: reconstruct, but keep the bells near N(0,1)',
    body: (
      <>
        <p>{`The loss has two parts. Reconstruction asks that x̂ be close to x: (${sg2(VAE.pt.x)} − ${sg2(VAE.z)})² + (${sg2(VAE.pt.y)} − ${sg2(VAE.z)})² = ${n3(VAE.recon)}. The KL term asks that the bell N(mean, σ²) stay close to the standard bell the prior draws from, and for a bell there is a closed form: KL = ½(σ² + mean² − 1 − ln σ²) = ½(${n3(VAE.sigma2)} + ${n3(VAE.mu * VAE.mu)} − 1 + 1.2) = ${n3(VAE.kl)}. The total, ${n3(VAE.recon)} + ${n3(VAE.kl)} = ${n3(VAE.loss)}, is minus the evidence lower bound, the ELBO.`}</p>
        <Tex block>{String.raw`\mathcal L = \underbrace{\lVert x - \hat x\rVert^2}_{\text{reconstruction}} + \underbrace{\mathrm{KL}\big(\mathcal N(\mu,\sigma^2)\,\Vert\,\mathcal N(0,1)\big)}_{\text{keep the code space tidy}}`}</Tex>
        <p>{`Try the KL on four cases: mean 0, σ 1 gives ${n3(KL_CASES[0].kl)} (it is the prior); mean 1.5, σ 1 gives ${n3(KL_CASES[1].kl)}; mean 0, σ 0.3 gives ${n3(KL_CASES[2].kl)}; our case gives ${n3(KL_CASES[3].kl)}. The two terms pull against each other. Averaged over ε, reconstruction is ${n2((VAE.pt.x - VAE.mu) ** 2 + (VAE.pt.y - VAE.mu) ** 2)} + 2σ², which wants a small σ, while the KL wants σ near 1. Setting the slope to zero gives σ = 1/√5 = ${n3(S_STAR)}, with a total of ${n3(best.tot)}.`}</p>
      </>
    ),
    stage: at(3, <ElboMovie />),
    takeaway: 'Loss = reconstruction + KL to N(0,1); the best σ sits between the two wants.',
  },
  {
    title: 'GANs: a generator and a critic play a game',
    body: (
      <>
        <p>{`A generative adversarial network skips p(x) altogether. A generator G turns noise into a fake, a discriminator D gives each input a probability of being real. Take one real number ${sg2(GAN.real)} and one noise number ${GAN.zn}, with weights set by hand. D(x) = σ(${G0.w}·x ${G0.c < 0 ? '−' : '+'} ${Math.abs(G0.c)}) gives D(real) = σ(${n2(G0.w * GAN.real + G0.c)}) = ${n3(G0.dr)}. The generator makes ${G0.a}·${GAN.zn} ${G0.b < 0 ? '−' : '+'} ${Math.abs(G0.b)} = ${sg2(G0.fake)}, and D(fake) = ${n3(G0.df)}.`}</p>
        <Tex block>{String.raw`\min_G \max_D \; \mathbb E[\log D(x)] + \mathbb E[\log(1 - D(G(z)))]`}</Tex>
        <p>{`D wants real high and fake low: loss_D = −ln ${n3(G0.dr)} − ln(1 − ${n3(G0.df)}) = ${n3(G0.lossD)}. G wants D(fake) high, and in practice minimises −ln D(fake) = ${n3(G0.lossG)}. One round with learning rate ${GAN.lr}: D's weight changes by ${sg3(-GAN.lr * GH.dw)} to ${n3(GH.w1)}, then G's bias moves from ${G0.b} to ${n3(GH.b1)}, so the fake goes from ${sg2(G0.fake)} to ${sg3(GH.fake3)}, towards the real ${sg2(GAN.real)}.`}</p>
        <p>{`The two networks improve in turns, and no single loss falls steadily, which is why GANs are hard to train. The classic failure is mode collapse: if the generator finds one place that fools D, nothing makes it cover the rest. In the last scene the real values fill both clusters and the staged fakes only one (an illustration, not a measured run).`}</p>
      </>
    ),
    stage: at(4, <GanMovie />),
    takeaway: 'Two losses, two networks, trained in turns: sharp samples, no p(x), unstable.',
  },
  {
    title: 'Normalizing flows: an invertible map with a known stretch',
    body: (
      <>
        <p>{`A flow keeps the exact density by using only invertible maps. Take noise z ~ N(0,1) and the map x = ${A.a}z + ${A.b}. To find the density at x = ${n2(FLOW.xq)}, undo the map: z = (${n2(FLOW.xq)} − ${A.b}) ÷ ${A.a} = ${n2(FLOW.zq)}, where the bell has height ${n3(FLOW.pz)}. The map stretched everything by ${A.a}, so the density is spread thinner by that factor: p_X = ${n3(FLOW.pz)} × ${n2(1 / A.a)} = ${n3(FLOW.px)}. That matches the Gaussian with mean 1 and sd 2 directly: ${n3(FLOW.direct)}.`}</p>
        <Tex block>{String.raw`p_X(x) = p_Z\big(f^{-1}(x)\big)\,\left|\frac{d f^{-1}}{d x}\right|`}</Tex>
        <p>{`A bending map does the same with a stretch that changes from place to place. We made up g(z) = 0.4z + 0.6√π·erf(z), whose slope is g′(z) = 0.4 + 1.2e^(−z²). For x = ${n2(FLOW.xn)} we solve g(z) = ${n2(FLOW.xn)} to get z = ${n3(FLOW.zn)}, so p_X = ${n3(FLOW.pzn)} ÷ ${n3(FLOW.jac)} = ${n3(FLOW.pxn)}, and the curve integrates to ${n3(FLOW.area)}. Stack layers and the stretches multiply: for z = ${n2(FLOW.z0)}, the two-layer density is ${n3(FLOW.px2)}. Every layer must be invertible with an easy slope, which limits the designs, but sampling is one pass and the likelihood is exact.`}</p>
      </>
    ),
    stage: at(5, <FlowMovie />),
    takeaway: 'p_X(x) = p_Z(z) ÷ stretch. Exact density, one pass, restricted layers.',
  },
  {
    title: 'Diffusion, forward: noise any value in one jump',
    body: (
      <>
        <p>{`Diffusion starts by destroying data on purpose. Each step mixes in a bit of noise: with ${T} steps and β from ${n2(0.05)} to ${n2(0.5)}, the share kept is α = 1 − β. Multiplying the first ${DIFF.t} gives ᾱ_${DIFF.t} = ${ALPHA.slice(0, DIFF.t).map(n2).join(' × ')} = ${n3(DIFF.ab)}.`}</p>
        <p>{`The useful fact is that the ${DIFF.t} small steps collapse into one jump: x_t = √ᾱ·x0 + √(1 − ᾱ)·ε. For x0 = ${sg2(DIFF.x0)}: √ᾱ = ${n3(DIFF.sa)}, √(1 − ᾱ) = ${n3(DIFF.sn)}, and a drawn ε = ${sg2(DIFF.eps)} gives x_${DIFF.t} = ${n3(DIFF.sa)} × ${sg2(DIFF.x0)} + ${n3(DIFF.sn)} × ${sg2(DIFF.eps)} = ${sg3(DIFF.xt)}. As a check, √0.95·√0.90·√0.85·√0.80 = ${n3(DIFF.prodSqrt)} is the same ${n3(DIFF.sa)}.`}</p>
        <Tex block>{String.raw`x_t = \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon`}</Tex>
        <p>{`At t = ${T} the data share is √${n3(ABAR[T - 1])} = ${n2(Math.sqrt(ABAR[T - 1]))}: almost pure noise, so the two clusters have merged into one standard bell. That bell is what generation will start from.`}</p>
      </>
    ),
    stage: at(6, <DiffFwdMovie />),
    takeaway: 'x_t = √ᾱ·x0 + √(1−ᾱ)·ε: any noise level in one jump.',
  },
  {
    title: 'Diffusion, reverse: predict the noise, step back',
    body: (
      <>
        <p>{`Learning to undo it is plain regression. We know the ε we mixed in, ${sg2(DIFF.eps)}, so we ask a network to guess it and score the guess with squared error. A made-up guess of ${sg2(DIFF.guess)} gives a loss of (${sg2(DIFF.eps)} − ${sg2(DIFF.guess)})² = ${n3(DIFF.loss)}. Training repeats this for random data points and random t; there is no opponent and no bound to balance.`}</p>
        <Tex block>{String.raw`\mathcal L = \mathbb E\,\lVert \varepsilon - \varepsilon_\theta(x_t, t)\rVert^2`}</Tex>
        <p>{`A guess of the noise is also a guess of the data: x0 ≈ (x_${DIFF.t} − √(1−ᾱ)·ε̂) ÷ √ᾱ = (${sg2(DIFF.xt)} − ${n3(DIFF.sn)} × ${sg2(DIFF.guess)}) ÷ ${n3(DIFF.sa)} = ${sg2(DIFF.x0hat)}, against the true ${sg2(DIFF.x0)}. One reverse step moves x_${DIFF.t} to ${sg3(DIFF.mean)} (the formula is on screen), plus a little fresh noise.`}</p>
        <p>{`To generate, start from a standard bell and apply the step ${T} times. For the scenes we used the exact best noise predictor for our twelve values, computed from them, in place of a trained network. From 400 starts, ${pct(REV.nearTrain)} end within 0.4 of a training value (pure noise would give ${pct(REV.noiseNear)}), and ${pct(REV.negShare)} end on the negative side against ${pct(REV.dataNeg)} of the data. A real network cannot copy the twelve values and so generalises between them.`}</p>
      </>
    ),
    stage: at(7, <RevMovie />),
    takeaway: 'Diffusion trains by predicting the noise; sampling walks it back step by step.',
  },
  {
    title: 'Comparing the five on one page',
    body: (
      <>
        <p>{`Count the passes to draw our toy point. Autoregressive: one per coordinate, ${CMP.evals[0].toy}. VAE, GAN and flow: one. Diffusion: one per step, ${CMP.evals[4].toy}. At image size the picture changes: ${CMP.pixels28} passes for a 28×28 image drawn pixel by pixel, one for the others, and ${CMP.ddpmSteps} for the original diffusion setup (faster samplers use far fewer).`}</p>
        <p>{`Likelihood is the other axis. Autoregressive models and flows give an exact p(x): ours costs ${n2(AR.bits)} bits per point. VAEs and diffusion give a bound, which is the loss you saw. A GAN gives nothing, which is why it is judged by looking at samples.`}</p>
        <p>The table in the last scene sums up the rest with rough, widely reported ratings, not numbers measured here. Autoregressive and diffusion lead on quality, GANs and flows on speed, and diffusion is the most stable to train. Which to pick depends on what you must have: a probability, speed, or quality.</p>
      </>
    ),
    stage: at(8, <CmpMovie />),
    takeaway: 'Exact p(x) and slow, or fast and no p(x): each recipe picks a corner.',
  },
  {
    title: 'Check yourself',
    body: (
      <>
        <dl className="lsn-qa"><dt>{`In our counting model, what is p(x1 = L, x2 = L)?`}</dt><dd>{`p(x1 = L) × p(x2 = L given x1 = L) = ${n3(AR.p1[0])} × ${n3(AR.cond[0][0])} = ${n3(AR.joint[0])}, which is ${COUNTS[0]} ÷ ${N}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why write z = mean + σ·ε instead of drawing z directly?</dt><dd>It moves the randomness into ε, so z is a smooth function of the mean and σ and the gradient can reach the encoder.</dd></dl>
        <dl className="lsn-qa"><dt>{`What is the KL for mean 0 and σ = 0.3?`}</dt><dd>{`½(0.09 + 0 − 1 − ln 0.09) = ${n3(KL_CASES[2].kl)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is mode collapse?</dt><dd>{`A generator that covers only part of the data (one of two clusters, as in the staged scene: ${COLLAPSE.hf.join(', ')} per bin against ${COLLAPSE.hr.join(', ')} real), because the critic does not punish the missing part.`}</dd></dl>
        <dl className="lsn-qa"><dt>{`A flow maps z to x = 2z + 1. What is p_X(2)?`}</dt><dd>{`p_Z(0.5) ÷ 2 = ${n3(FLOW.pz)} ÷ 2 = ${n3(FLOW.px)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why can diffusion training jump to any noise level?</dt><dd>{`Because the small steps combine into x_t = √ᾱ·x0 + √(1−ᾱ)·ε; for t = ${DIFF.t} the factor is ${n3(DIFF.sa)} either way.`}</dd></dl>
        <dl className="lsn-qa"><dt>Which of the five gives no likelihood at all?</dt><dd>The GAN. Autoregressive and flow give it exactly, VAE and diffusion give a bound.</dd></dl>
      </>
    ),
    stage: at(9, <RecapMovie />),
    takeaway: 'Count, chain, bell, game, stretch, denoise: five ways to write p(x).',
  },
];
void X1;

export default function GenerativeModelsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
