import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AnomalyMovie, BottleneckMovie, DenoiseMovie, SparseMovie } from '../three/learn/AeMovies2';
import { ArchMovie, LatentMovie, LossMovie, PcaMovie } from '../three/learn/AeMovies';
import { BetaMovie, InterpMovie, KlMovie, ReparamMovie } from '../three/learn/AeMovies3';
import {
  DAE, DAE_HAND, LAT_NN, SAMPLE_DIST, ERR_ODD, ERR_TRAIN_MAX, H2, IMG_ERR, LIN, LOSS1, MAIN, NN_SAME, SPARSE, SPARSE_HAND, SPARSE_UNITS, SWEEP, SWEEP_PCA, THR, TOY, VAE, VAE_HAND, INTERP_HAND, HAND_IMG,
  f1, f2, f3, f4, pc, sg, vaeLoss,
} from '../three/learn/aeStoryData';

const FLOW = ['Encoder and decoder', 'Reconstruction loss', 'Latent map', 'Linear = PCA', 'Bottleneck size', 'Denoising', 'Sparse codes', 'Anomalies', 'Reparameterising', 'KL term', 'Interpolation', 'β knob', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Autoencoders flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const hz = H2.z.map((v) => v.toFixed(2)), h = VAE_HAND, L = VAE.map(vaeLoss);
const nUsed = SPARSE_UNITS.filter((u) => u.used).length, nOdd = ERR_ODD.filter((e) => e > THR).length;

const STEPS: LessonStep[] = [
  {
    title: 'Encoder, bottleneck, decoder: squeeze an image, then rebuild it',
    body: (
      <>
        <p className="lsn-definition">An <b>autoencoder</b> is a network trained to rebuild its own input through a narrow middle layer. The <b>encoder</b> compresses the input into a short list of numbers called the <b>code</b> (the <b>bottleneck</b>), and the <b>decoder</b> turns that code back into an input-sized picture. No labels are needed: the image is its own target.</p>
        <p>{`Start with the smallest possible example: an image of four pixels, 0.90, 0.10, 0.20, 0.70. The encoder takes two averages. The first number is half of pixel 1 plus half of pixel 4, 0.45 + 0.35 = ${hz[0]}; the second is half of pixel 2 plus half of pixel 3, 0.05 + 0.10 = ${hz[1]}. Two numbers now stand in for four. The decoder writes each code number back into the pixels it came from, giving ${H2.xh.map(f2).join(', ')}. The differences from the original are ${H2.e.map((v) => sg(v)).join(', ')}; square them, average them, and the loss is ${H2.mse.toFixed(5)}. The picture is not perfect, and it cannot be, because two numbers cannot hold four.`}</p>
        <p>{`The rest of the lesson uses forty 5×5 images in five kinds (bar across, bar down, slash, ring, dot), eight images of each. A real network reads the 25 pixels, passes them through a layer of 12 units, squeezes to a code of two numbers, widens again to 12, and writes 25 pixels. That is 25 numbers through a gate of 2, twelve and a half times smaller. If the middle were as wide as the picture the network could just copy it and learn nothing; the narrow middle is what forces it to keep only what matters.`}</p>
      </>
    ),
    stage: at(0, <ArchMovie />),
    takeaway: 'Squeeze through a few numbers, rebuild, and the squeeze forces the network to keep what matters.',
  },
  {
    title: 'The reconstruction loss, pixel by pixel',
    body: (
      <>
        <p>{`How does the network know it rebuilt well? It compares the output x̂ with the input x pixel by pixel. Take one bar-down image early in training, at step 120. Its centre pixel should be 1.00 and the network drew ${f2(LOSS1.xh[12])}; the error is ${sg(LOSS1.xh[12] - 1)} and its square is ${f3((LOSS1.xh[12] - 1) ** 2)}. Do the same for all 25 pixels and the squares add up to ${f3(LOSS1.sum)}; divide by 25 and the loss of this image is ${f4(LOSS1.mse)}. Squaring does two jobs: it makes over- and under-shooting both count, and it punishes one big miss more than several small ones.`}</p>
        <p>{`Training is that number pushed down. Averaged over the forty images it starts near 0.2, when the network draws a grey smudge for everything, and reaches ${f4(MAIN.mse)} after 4000 steps, by when the same image is drawn almost exactly. The right-hand bars show every image's own loss: the worst is ${f4(Math.max(...IMG_ERR.slice(0, 40)))} and the mean is ${f4(MAIN.mse)}.`}</p>
        <Tex block>{String.raw`\mathcal L=\frac{1}{25}\sum_{p=1}^{25}\left(\hat x_p-x_p\right)^2`}</Tex>
      </>
    ),
    stage: at(1, <LossMovie />),
    takeaway: 'Loss = the mean of the squared pixel differences between output and input.',
  },
  {
    title: 'The latent map: every image becomes a point',
    body: (
      <>
        <p>{`The code of this network has two numbers, so every image is a point on a flat map. The bar-down image we have been following becomes (${sg(MAIN.codes[HAND_IMG][0])}, ${sg(MAIN.codes[HAND_IMG][1])}), the first bar-across image lands at (${sg(MAIN.codes[0][0])}, ${sg(MAIN.codes[0][1])}), and a ring somewhere else again. Nobody told the network that there are five kinds or what they are; the map is a by-product of being forced to rebuild images through two numbers.`}</p>
        <p>{`Watch the map form. At step 0 all forty codes sit in one clump, and only ${pc(LAT_NN[0])} of images have a same-kind nearest neighbour. As training goes on the kinds drift apart, and at the end ${pc(NN_SAME)} of the images have a nearest neighbour of their own kind: five tidy groups, each stretched along a line because brightness changes the code smoothly. The last scene asks the decoder to draw what sits at 25 evenly spaced spots of the map, which shows what the code numbers mean: moving across the map morphs one kind of glyph into another.`}</p>
      </>
    ),
    stage: at(2, <LatentMovie />),
    takeaway: 'The code is a map position; similar images land close together without any labels.',
  },
  {
    title: 'A linear autoencoder is PCA',
    body: (
      <>
        <p>{`Remove every nonlinearity and the autoencoder is just two matrices. Take six points on a tilted line, with mean (${f2(TOY.m[0])}, ${f2(TOY.m[1])}). The best single direction through them is d = (${f2(TOY.d[0])}, ${f2(TOY.d[1])}). One point, x = (${f2(TOY.pts[3][0])}, ${f2(TOY.pts[3][1])}), is centred to (${sg(TOY.c[3][0])}, ${sg(TOY.c[3][1])}) and dotted with d to give the code z = ${sg(TOY.z[3])}; decoding multiplies z by d and adds the mean back, giving (${f2(TOY.rec[3][0])}, ${f2(TOY.rec[3][1])}) with squared error ${f3(TOY.err[3])}. The encoder weights are d and so are the decoder weights, and that is exactly principal component analysis.`}</p>
        <p>{`On our images the equality holds to five decimals. Two PCA axes rebuild with loss ${f4(LIN.pcaMse)}; a linear autoencoder with a code of two numbers, trained by gradient descent from random weights, reaches ${f4(LIN.linMse)}. The picture difference between them is zero in every pixel. The two learned columns look nothing like the PCA axes, yet each PCA axis is a mix of the two columns, and the cosines of the angles between the two planes are ${LIN.cosAngles[0].toFixed(3)} and ${LIN.cosAngles[1].toFixed(3)}: the same plane, with a different choice of axes inside it. What the nonlinear network adds is curvature: with the same two code numbers its loss is ${f4(MAIN.mse)}, about ${Math.round(LIN.pcaMse / MAIN.mse)} times lower.`}</p>
        <p>See <a href="/docs/machine-learning/pca-svd">PCA and SVD</a> for the linear case in depth.</p>
      </>
    ),
    stage: at(3, <PcaMovie />),
    takeaway: 'Linear autoencoder = PCA (same plane); nonlinearity buys curved codes.',
  },
  {
    title: 'How wide should the code be?',
    body: (
      <>
        <p>{`The width of the bottleneck is the main knob. Rebuild the bar-down image from a code of one number and the centre pixel, which should be 1, comes back as ${f2(SWEEP[0].recon[0][12])}; a code of two numbers brings it to ${f2(SWEEP[1].recon[0][12])}. Over the forty images the loss falls from ${f4(SWEEP[0].mse)} at one number to ${f4(SWEEP[1].mse)} at two and ${f4(SWEEP[3].mse)} at four. One number cannot separate five kinds, two can, and past four the gains are slight: sixteen numbers reach ${f4(SWEEP[6].mse)}.`}</p>
        <p>{`Compare with PCA at the same width: one axis ${f4(SWEEP_PCA[1])}, two axes ${f4(SWEEP_PCA[2])}, three ${f4(SWEEP_PCA[3])}. The curved code beats the flat one at every size, most strongly at two numbers. At the far end a code as wide as the image (25) can copy it, loss 0, and learn nothing. Choosing the width is choosing how much to throw away: narrow enough that only the structure survives, wide enough that what you need is still there.`}</p>
      </>
    ),
    stage: at(4, <BottleneckMovie />),
    takeaway: 'Loss falls fast, then flattens as the code widens; a code as wide as the input just copies.',
  },
  {
    title: 'Denoising: noisy in, clean out',
    body: (
      <>
        <p>{`A narrow code is not the only way to stop an autoencoder copying. You can also corrupt the input and ask for the clean image. Take one image and add random noise to every pixel: a pixel that was ${f2(DAE_HAND.clean[DAE_HAND.shown[0]])} plus a noise of ${sg(DAE_HAND.nz[DAE_HAND.shown[0]])} arrives as ${f2(DAE_HAND.noisy[DAE_HAND.shown[0]])}. The network sees only the noisy picture, but its loss is computed against the clean one. To score well it must learn what a bar or a ring looks like, because that is the only thing that survives the noise. For this image the error against the clean version is ${f4(DAE.mseIn)} before the network and ${f4(DAE.mseDae)} after it.`}</p>
        <p>{`Measured on 400 fresh noisy images, the noisy input is ${f4(DAE.evIn)} away from the truth, a plain autoencoder (trained on clean images only) gets ${f4(DAE.evPlain)}, and the denoising autoencoder ${f4(DAE.evDae)}. Same size, same data; only the training game changed. This is the idea behind modern image generators: train a network to remove noise, and with enough noise levels it can generate a picture starting from pure noise.`}</p>
      </>
    ),
    stage: at(5, <DenoiseMovie />),
    takeaway: 'Corrupt the input, score against the clean target, and the network must learn the structure.',
  },
  {
    title: 'Sparse codes: few units awake at a time',
    body: (
      <>
        <p>{`A third way is to allow a wide code but charge for every active unit. Give the hidden layer 12 units and add a penalty λ·Σ|h| to the loss, with λ = ${SPARSE_HAND.sparse.lam}. For the bar-down image a plain network wakes ${SPARSE_HAND.dense.h.filter((v) => v > 0.05).length} units with total activation ${f2(SPARSE_HAND.dense.l1)}, which would cost ${f4(SPARSE_HAND.dense.l1 * SPARSE_HAND.sparse.lam)}. The sparse network wakes one unit with activation ${f2(SPARSE_HAND.sparse.l1)}, a penalty of ${f4(SPARSE_HAND.sparse.pen)}, and its rebuild error is still only ${f4(SPARSE_HAND.sparse.se)}; the loss is ${f4(SPARSE_HAND.sparse.se)} + ${f4(SPARSE_HAND.sparse.pen)} = ${f4(SPARSE_HAND.sparse.total)}.`}</p>
        <p>{`Over all forty images a plain network uses about ${f1(SPARSE.dense.active)} of 12 units per image, the sparse one ${f2(SPARSE.sparse.active)}. When only a few units may fire, each must stand for something reusable: ${nUsed} of the 12 units end up used and each one draws a whole glyph, a bar, a ring, a slash. This is the same recipe that interpretability researchers apply to a language model's inner activations: train a wide sparse autoencoder on them and the units become readable features. See `}<a href="/docs/deep-learning/deep-learning-and-llm-interpretability">interpretability of deep networks</a>{'.'}</p>
      </>
    ),
    stage: at(6, <SparseMovie />),
    takeaway: 'Penalise active units and each remaining unit becomes one reusable feature.',
  },
  {
    title: 'Anomaly detection: a high loss means "not like the training data"',
    body: (
      <>
        <p>{`An autoencoder rebuilds only what it has seen. The normal bar-down image has loss ${f4(IMG_ERR[HAND_IMG])}. Feed it a plus sign, which was never in the training set, and the network redraws it as something it knows: the loss is ${f4(IMG_ERR[40])}, ${Math.round(IMG_ERR[40] / IMG_ERR[HAND_IMG]).toLocaleString('en-US')} times larger. The loss itself is the anomaly score.`}</p>
        <p>{`Across the forty normal images the highest loss is ${f4(ERR_TRAIN_MAX)}; the five odd glyphs (plus, X, frame, checker, L) score between ${f3(Math.min(...ERR_ODD))} and ${f3(Math.max(...ERR_ODD))}. A threshold of ${THR} flags ${nOdd} of 5 odd glyphs and 0 of 40 normal ones. In practice you choose the threshold from held-out normal data and accept a rate of false alarms. The weakness is that a network can also learn to rebuild some odd inputs well, so the score is a clue to follow up, not proof.`}</p>
        <p>For a wider comparison with other detectors see <a href="/docs/machine-learning/anomaly-detection">anomaly detection</a>.</p>
      </>
    ),
    stage: at(7, <AnomalyMovie />),
    takeaway: 'Train on normal data only; the reconstruction loss of a new input is its strangeness score.',
  },
  {
    title: 'The variational autoencoder: a code that is a cloud',
    body: (
      <>
        <p className="lsn-definition">A <b>variational autoencoder (VAE)</b> makes the code a small probability cloud instead of a point. The encoder outputs two numbers per dimension, a mean μ and a log-variance, and the decoder receives a random sample from that cloud. Doing so makes it possible to generate new images by sampling.</p>
        <p>{`Follow the bar-down image. The encoder says μ = (${f3(h.mu[0])}, ${f3(h.mu[1])}) and log σ² = (${f2(h.lv[0])}, ${f2(h.lv[1])}), so σ = e^(log σ²/2) = (${f3(h.sd[0])}, ${f3(h.sd[1])}). Roll two dice, ε = (0.60, −0.80). The sample is z₁ = ${f3(h.mu[0])} + ${f3(h.sd[0])} × 0.60 = ${f3(h.z[0])} and z₂ = ${f3(h.mu[1])} + ${f3(h.sd[1])} × (−0.80) = ${f3(h.z[1])}. The decoder draws a bar down from that z. Roll again and z lands somewhere else in the ellipse, and the decoder still draws a bar down, slightly different.`}</p>
        <p>The formula z = μ + σ·ε is called the <b>reparameterisation trick</b>. Drawing z straight from a distribution is a random event with no slope, so the loss could not tell μ and σ how to change. Written as arithmetic with the randomness moved into ε, which is an input and needs no gradient, the slopes are ∂z/∂μ = 1 and ∂z/∂σ = ε, and backpropagation works as normal.</p>
      </>
    ),
    stage: at(8, <ReparamMovie />),
    takeaway: 'z = μ + σ·ε turns sampling into arithmetic that gradients can pass through.',
  },
  {
    title: 'The KL term: keeping the clouds near N(0, 1)',
    body: (
      <>
        <p>{`If the rebuild loss were the only term, each image would shrink its cloud to a pinprick (σ near 0) and sit anywhere it liked, and the VAE would collapse back to an ordinary autoencoder. So we add a term that pulls every cloud toward a standard bell curve N(0, 1). For one dimension its price is KL = ½(σ² + μ² − 1 − ln σ²). For the image above: dimension 1 has σ² = ${f3(h.sd[0] ** 2)} and μ² = ${f3(h.mu[0] ** 2)}, so KL = ½(${f3(h.sd[0] ** 2)} + ${f3(h.mu[0] ** 2)} − 1 + ${f3(-h.lv[0])}) = ${f3(h.kl[0])}; dimension 2 gives ${f3(h.kl[1])}. The image's KL is ${f3(h.klSum)}. It would be exactly 0 only if its cloud were N(0, 1) itself.`}</p>
        <p>{`The total loss is rebuild + β·KL. At β = 1 the average KL is ${f2(VAE[2].kl)} and the rebuild term (squared error summed over pixels, times 10) is ${f2(L[2].rec)}. Slide β from 0 to 4 and the map changes shape: with β = 0 the clusters fly out to a spread of about ${f1(Math.abs(Math.min(...VAE[0].mu.flat())))} units, far from the grey ring; at β = 1 they sit in and around it. The KL term is the price of a tidy, sampleable map.`}</p>
        <Tex block>{String.raw`\mathcal L=\underbrace{\lVert \mathbf x-\hat{\mathbf x}\rVert^2}_{\text{rebuild}}+\beta\;\underbrace{\tfrac12\textstyle\sum_d\left(\sigma_d^2+\mu_d^2-1-\ln\sigma_d^2\right)}_{\mathrm{KL}\,(q\,\Vert\,\mathcal N(0,1))}`}</Tex>
      </>
    ),
    stage: at(9, <KlMovie />),
    takeaway: 'KL measures how far each cloud is from N(0, 1); β sets how hard it is pulled.',
  },
  {
    title: 'Interpolating and sampling: why the VAE map is useful',
    body: (
      <>
        <p>{`Take image A (a bar across) and image B (a bar down) with VAE codes A = (${f3(INTERP_HAND.za[0])}, ${sg(INTERP_HAND.za[1], 3)}) and B = (${f3(INTERP_HAND.zb[0])}, ${f3(INTERP_HAND.zb[1])}). A quarter of the way along, z = 0.75·A + 0.25·B = (${f3(INTERP_HAND.z[0])}, ${sg(INTERP_HAND.z[1], 3)}). Decoding that point gives a picture between the two glyphs. Do it for α = 0, ¼, ½, ¾, 1 and you have a morph; the VAE and the plain autoencoder walk the same kind of straight line in their own maps and the strips show what each decoder draws.`}</p>
        <p>{`The test of a good map is what happens at points no image occupies. A VAE is trained so that its clouds fill the region around N(0, 1), so a random z drawn from that bell should decode to a plausible glyph: that is how new images are generated. We can measure it. Decode the same eight fixed codes with each network and, for each picture, find the closest training image and the mean squared pixel difference to it. The plain autoencoder's pictures average ${f4(SAMPLE_DIST.ae)} away from a real glyph; the VAE's average ${f4(SAMPLE_DIST.vae[2])}, about ${Math.round(SAMPLE_DIST.ae / SAMPLE_DIST.vae[2])} times closer. The last scene shows the two rows side by side.`}</p>
        <p>The plain autoencoder was never asked to make the gaps of its map meaningful, so a code that lands between the groups can decode to a blend of glyphs. This is the property that makes the VAE a generator and not just a compressor.</p>
      </>
    ),
    stage: at(10, <InterpMovie />),
    takeaway: 'Decode points between and around the data: a VAE map makes them meaningful, a plain one does not.',
  },
  {
    title: 'The β knob: tidy map or sharp pictures',
    body: (
      <>
        <p>{`Four networks were trained from scratch with β = 0, 0.25, 1 and 4. Their average losses are rebuild + β × KL: ${f2(L[0].rec)} + 0 × ${f2(VAE[0].kl)} = ${f2(L[0].total)}; ${f2(L[1].rec)} + 0.25 × ${f2(VAE[1].kl)} = ${f2(L[1].total)}; ${f2(L[2].rec)} + 1 × ${f2(VAE[2].kl)} = ${f2(L[2].total)}; and ${f2(L[3].rec)} + 4 × ${f2(VAE[3].kl)} = ${f2(L[3].total)}. As β grows the KL part shrinks (${f2(VAE[0].kl)} to ${f2(VAE[3].kl)}) because the clouds are held near N(0, 1), and the rebuild error grows (${f2(L[0].rec)} to ${f2(L[3].rec)}) because less information gets through the code.`}</p>
        <p>{`The four-column picture shows the effect: with β = 0 the pictures are sharp but random codes decode to pictures that sit far from any real glyph (average distance ${f3(SAMPLE_DIST.vae[0])}); a moderate β gives a map you can sample from (${f3(SAMPLE_DIST.vae[2])} at β = 1); a very large β squeezes so much that every image comes back as a soft average. Plotted as rebuild error against KL the four networks lie on one curve, and β is the dial that chooses where on it you want to be.`}</p>
        <p>Next, see how autoencoders sit inside bigger generators in <a href="/docs/deep-learning/generative-models">generative models</a>: latent diffusion runs its denoising in an autoencoder's small latent space, and VQ-VAE replaces the cloud with a discrete codebook.</p>
      </>
    ),
    stage: at(11, <BetaMovie />),
    takeaway: 'β trades rebuild sharpness against a tidy, sampleable code.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does an autoencoder need a bottleneck?</dt><dd>{`Without one it can copy the input and learn nothing. With a code of two numbers for 25 pixels our network is forced to keep only what is shared across images, and the loss falls from about 0.2 to ${f4(MAIN.mse)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the loss?</dt><dd>{`The mean squared difference between output and input pixels. For one image: squares of the 25 pixel errors add to ${f3(LOSS1.sum)}, divided by 25 gives ${f4(LOSS1.mse)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does a linear autoencoder relate to PCA?</dt><dd>{`With squared error it learns the same subspace as PCA: loss ${f4(LIN.linMse)} against ${f4(LIN.pcaMse)} and angle cosines ${LIN.cosAngles[0].toFixed(3)}, ${LIN.cosAngles[1].toFixed(3)}. Only nonlinear layers allow curved codes.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick the code size?</dt><dd>{`Sweep it. The loss falls steeply and flattens: ${f4(SWEEP[0].mse)} at 1, ${f4(SWEEP[1].mse)} at 2, ${f4(SWEEP[6].mse)} at 16. Choose the knee, and always narrower than the input.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does a denoising autoencoder avoid copying?</dt><dd>{`It receives a corrupted input and is scored against the clean one, so it must learn the structure: error against clean ${f4(DAE.evDae)} versus ${f4(DAE.evIn)} for the noisy input.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does a sparse autoencoder add and why does it matter?</dt><dd>{`An L1 penalty on the hidden activations, so only a few units fire (${f2(SPARSE.sparse.active)} of 12 here). Each unit then becomes an interpretable feature; the same method is used on language-model activations.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you detect anomalies with one?</dt><dd>{`Train on normal data and use the reconstruction loss as the score: the worst normal image is ${f4(ERR_TRAIN_MAX)}, odd glyphs score ${f3(Math.min(...ERR_ODD))} or more.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the reparameterisation trick?</dt><dd>{`Write z = μ + σ·ε with ε from N(0, 1), so sampling is differentiable in μ and σ. With μ = ${f3(h.mu[0])}, σ = ${f3(h.sd[0])}, ε = 0.60: z = ${f3(h.z[0])}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does the KL term do?</dt><dd>{`It pulls each encoded cloud toward N(0, 1): KL = ½(σ² + μ² − 1 − ln σ²), ${f3(h.klSum)} for our example image. It is what makes sampling from N(0, 1) produce sensible images.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does β do?</dt><dd>{`It weights the KL term. Larger β gives a tidier map and blurrier pictures: KL ${f2(VAE[0].kl)} → ${f2(VAE[3].kl)}, rebuild error ${f2(L[0].rec)} → ${f2(L[3].rec)} from β = 0 to 4.`}</dd></dl>
      </>
    ),
    stage: at(12, <BetaMovie />),
    takeaway: 'Squeeze, rebuild, then (for a VAE) keep the code near N(0, 1) so it can be sampled.',
  },
];

export default function AutoencodersLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
