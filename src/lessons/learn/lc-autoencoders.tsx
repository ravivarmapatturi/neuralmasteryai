import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AE_TEST_MSE, ANOM, AnomMovie, PCA_TEST_MSE, ReconMovie, VAE_CASES, VaeMovie, klGauss } from '../three/learn/AutoencoderScenes';
import { AutoencoderArchMovie } from '../three/learn/CnnVggScene';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['Bottleneck', 'vs PCA', 'Variants', 'Anomaly score', 'VAE', 'Discrete codes', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="autoencoders flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Encoder, bottleneck, decoder',
    body: (
      <>
        <p className="lsn-definition">An <b>autoencoder</b> is a network trained to reconstruct its input through a narrow bottleneck: an encoder compresses the input to a latent code and a decoder rebuilds it. A <b>variational autoencoder (VAE)</b> makes the latent code a probability distribution, so new samples can be generated.</p>
        <p><b>In plain words:</b> an autoencoder squeezes each input through a small middle layer and learns to rebuild it, so the middle layer is forced to keep only what matters.</p>
        <p>An <b>encoder</b> f maps the input to a small <b>latent code</b> z = f(x); a <b>decoder</b> g maps it back. Both are trained together to reconstruct the input:</p>
        <Tex block>{String.raw`\mathcal L = \lVert \mathbf x - g(f(\mathbf x)) \rVert^2`}</Tex>
        <p>No labels: the input is its own target (self-supervised). The <b>bottleneck</b> is essential: if z were as large as x, the networks could learn the identity and learn nothing. A narrow code forces them to keep only what matters.</p>
        <p>The stage shows a typical convolutional autoencoder for 28×28 digit images. The encoder's strided convolutions shrink 28×28×1 to 14×14×32 and 7×7×64; a dense layer squeezes those 3,136 numbers into a <b>16-number code</b>. The decoder mirrors it: a dense layer expands the code, transposed convolutions grow it back to 14×14 and 28×28, and the output is compared with the input. The next steps use a 2-D toy so every number can be shown.</p>
      </>
    ),
    stage: at(0, <AutoencoderArchMovie />),
    takeaway: 'Compress, then reconstruct; the bottleneck forces useful structure.',
  },
  {
    title: 'Autoencoders versus PCA',
    body: (
      <>
        <p>A linear autoencoder with squared error learns the same subspace as PCA. The difference comes from nonlinearity: a curved data set cannot be described by a position along a straight line.</p>
        <p>{`On the stage, 160 points lie on an arc. PCA with one component (closed form) projects every point onto a line: held-out MSE ${PCA_TEST_MSE.toFixed(4)}. A 2-16-1-16-2 tanh autoencoder, trained here with 2,500 Adam steps, follows the arc: ${AE_TEST_MSE.toFixed(4)}, about ${Math.round(PCA_TEST_MSE / AE_TEST_MSE)}× lower.`}</p>
        <p>The Learn page sees the same effect on real digits (2-number code: PCA 0.0526, autoencoder 0.0409). PCA still wins on simplicity: no training, ordered orthogonal components, no overfitting.</p>
      </>
    ),
    stage: at(1, <ReconMovie />),
    takeaway: 'Nonlinear codes follow curved data; PCA can only use flat subspaces.',
  },
  {
    title: 'Variants that avoid copying',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Denoising</b>Corrupt the input, reconstruct the clean original: copying no longer works.</li>
          <li style={def('#16a34a')}><b>Sparse</b>A wide code with an L1 penalty so few units fire; used today to find interpretable features inside LLMs.</li>
          <li style={def('#dc2626')}><b>Masked (MAE)</b>Hide 75% of an image's patches and reconstruct them with a ViT: BERT's idea for images.</li>
        </ul>
      </>
    ),
    stage: at(2, <ReconMovie />),
    takeaway: 'Noise, sparsity or masking can replace a narrow bottleneck.',
  },
  {
    title: 'Reconstruction error as an anomaly score',
    body: (
      <>
        <p>An autoencoder only learns to rebuild things like its training data. Anything else comes back wrong, so reconstruction error flags anomalies: fraud, defects, sensor faults.</p>
        <p>{`On the stage, new points on the arc reconstruct with mean error ${ANOM.normal.toFixed(4)}; random points in the same box give ${ANOM.noise.toFixed(4)}, about ${Math.round(ANOM.noise / ANOM.normal)}× larger. (On digits vs noise images the Learn page measured 0.018 vs 0.23.)`}</p>
        <p>The weakness of a plain autoencoder shows up when you try to generate: its codes sit wherever training put them, so random codes decode to garbage.</p>
      </>
    ),
    stage: at(3, <AnomMovie />),
    takeaway: 'High reconstruction error = not like the training data.',
  },
  {
    title: 'The variational autoencoder',
    body: (
      <>
        <p>A VAE's encoder outputs a Gaussian (μ, σ) per input, and the loss pulls it towards the prior N(0, I):</p>
        <Tex block>{String.raw`\mathcal L = \mathbb E_{q}\lVert \mathbf x - g(\mathbf z)\rVert^2 + \beta\,\tfrac12\sum_j\left(\mu_j^2+\sigma_j^2-1-\log\sigma_j^2\right)`}</Tex>
        <p>{`The KL term for one dimension: μ = ${VAE_CASES[0].mu}, σ = ${VAE_CASES[0].sigma} costs ${klGauss(VAE_CASES[0].mu, VAE_CASES[0].sigma).toFixed(3)}; μ = 1, σ = 0.5 costs ${klGauss(1, 0.5).toFixed(3)}; the prior itself costs 0. Reconstruction wants precise, distinct codes; KL wants them all to look like N(0, 1). The compromise is a code space you can sample.`}</p>
        <p><b>Reparameterization</b>: z = μ + σ·ε with ε ~ N(0, I) moves the randomness outside the network, so gradients reach μ and σ.</p>
      </>
    ),
    stage: at(4, <VaeMovie />),
    takeaway: 'VAE = probabilistic encoder + KL to N(0, I) + reparameterization trick.',
  },
  {
    title: 'Discrete codes and latent generators',
    body: (
      <>
        <p>VAE samples are blurry: squared error means Gaussian pixel noise, so uncertainty becomes an average image. Two descendants fixed that:</p>
        <ol className="lsn-steps">
          <li><b>VQ-VAE</b> snaps each code to the nearest of K codebook vectors (straight-through gradients). Images and audio become token sequences a transformer can model; neural codecs like EnCodec use residual quantization.</li>
          <li><b>Latent diffusion</b> (Stable Diffusion) trains an autoencoder that shrinks a 512×512×3 image to 64×64×4, then runs diffusion in that small space, ~48× fewer numbers.</li>
        </ol>
      </>
    ),
    stage: at(5, <VaeMovie />),
    takeaway: 'Autoencoders now supply the compact space other generators work in.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does an autoencoder need a bottleneck (or another constraint)?</dt><dd>Otherwise it can learn the identity map and reconstruct perfectly while learning no structure.</dd></dl>
        <dl className="lsn-qa"><dt>How does a linear autoencoder relate to PCA?</dt><dd>With squared error it spans the same principal subspace; nonlinear autoencoders can follow curved manifolds.</dd></dl>
        <dl className="lsn-qa"><dt>Why can't you sample a plain autoencoder?</dt><dd>Nothing arranges its codes; random codes fall where no training data mapped and decode to nonsense.</dd></dl>
        <dl className="lsn-qa"><dt>What is the reparameterization trick?</dt><dd>Write z = μ + σ·ε with ε independent noise, so sampling becomes differentiable in μ and σ.</dd></dl>
        <dl className="lsn-qa"><dt>Why VQ-VAE?</dt><dd>Discrete codebook tokens let autoregressive transformers model images and audio like text.</dd></dl>
      </>
    ),
    stage: at(6, <AnomMovie />),
    takeaway: 'Compress, detect anomalies, sample (VAE), tokenise (VQ-VAE).',
  },
];

export default function AutoencodersLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
