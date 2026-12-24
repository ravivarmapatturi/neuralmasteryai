import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { PatchMovie, ProjMovie, StageMovie, TileMovie } from '../three/learn/MmgMovies1';
import { ActMovie, BatchMovie, GridMovie, TauMovie } from '../three/learn/MmgMovies2';
import { ArMovie, CfgMovie, FwdMovie, RecMovie } from '../three/learn/MmgMovies3';
import {
  A_CTR, A_ERR, A_IDX, ACT_SLOW, ACT_TPS, AR_SEC, AV, BIGB, BIGB_BYTES, BINS, CASES, CHANCE, CHUNK_NUMS, DF_SEC, DT, ENC, G0, G1, G_W, GIB, IMG, KV_BYTES, LLM, MERGED_TILE, MIB, N_IMG, PAR_MISMATCH,
  PROJ, PROMPT, COS, K_CONCEPTS, XT, R_BATCH, R_CFG, R_STEPS, R_TAU, REC_ERR, S1_GB, S1_SHARE, S2_GB, S2_SHARE, SEEDS, SHARD_BYTES, SHARE, SIDE, SIDES, T5, TAU_HAND, TILED_PROMPT, TILES, TILE_TOK, ZS, ALL, ci, f2, f3, f4, nt, pc,
} from '../three/learn/mmgData';

const FLOW = ['Patches', 'Tiling', 'Projector', 'Two stages', 'Contrast', 'Temperature', 'Batch', 'Actions', 'Noising', 'Steps', 'Guidance', 'Sequence', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Multimodal and generative models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const d4 = (x: number) => f4(x).replace(/^0\./, '.');
const mib = (b: number) => `${f2(b / MIB, 0)} MiB`;
const gib = (b: number) => `${f2(b / GIB, 2)} GiB`;
const [C0, C1, C2] = CASES;
const best = R_TAU.reduce((a, b) => (b.acc.m > a.acc.m ? b : a));
const one = R_STEPS[0], ten = R_STEPS[3];

const STEPS_: LessonStep[] = [
  {
    title: 'A picture becomes a row of tokens',
    body: (
      <>
        <p className="lsn-definition"><b>A vision-language model</b> reads an image the way it reads words: as a row of vectors. The image is cut into small squares, and each square becomes one token in front of the question.</p>
        <p><b>In plain words:</b> the language model never sees pixels. It sees a row of numbers per square, placed before the question as if they were the first words.</p>
        <p>{`Take a ${IMG} × ${IMG} pixel image and squares of ${14} × ${14} pixels. ${IMG} ÷ 14 = ${SIDE} squares across and ${SIDE} down, so ${SIDE} × ${SIDE} = ${N_IMG} tokens. Each square holds 14 × 14 × 3 colours = 588 numbers. Add a ${20}-token question (assumed) and the model reads ${N_IMG} + 20 = ${PROMPT} tokens, of which ${pc(SHARE, 1)} are the picture.`}</p>
        <p>{`The count is (side ÷ patch)², so it grows with the square of the image side: ${SIDES.map((s) => `${s.px} px gives ${ci(s.n)}`).join(', ')}. Twice the side is four times the tokens. How the encoder turns each square into a vector is worked in the `}<LL to="lc-vision-architectures">vision architectures</LL>{' lesson; here we only count what reaches the language model, because that count sets every cost that follows.'}</p>
      </>
    ),
    stage: at(0, <PatchMovie />),
    takeaway: `${IMG} ÷ 14 = ${SIDE}; ${SIDE}² = ${N_IMG} image tokens; with a 20-token question the prompt is ${PROMPT}, ${pc(SHARE, 1)} picture.`,
  },
  {
    title: 'Bigger images: one view, or five tiles',
    body: (
      <>
        <p>{`A ${SIDES[3].px} px photo could go in as one view: 48 × 48 = ${ci(SIDES[3].n)} tokens, ${ci(C1.n)} with the question. The encoder was trained at ${IMG} px, so another common design cuts the photo into 4 tiles of ${IMG} px and adds one shrunk overview of the whole: ${TILES} views of ${N_IMG} tokens, ${ci(TILE_TOK)} image tokens, ${ci(TILED_PROMPT)} in the prompt.`}</p>
        <p>{`Why that matters: attention scores every pair of tokens, so ${PROMPT}² = ${ci(C0.pairs)} pairs become ${ci(TILED_PROMPT)}² = ${ci(C2.pairs)}, about ${f2(C2.pairs / C0.pairs, 1)} times as many for 4.9 times the tokens. And every token is cached while the answer is written. For an assumed 7B-class model (32 layers, width 4096, 2 bytes a number) one token costs 2 × 32 × 4096 × 2 = ${ci(KV_BYTES)} bytes, so the single view needs ${mib(C0.kv)} and the tiled photo ${gib(C2.kv)} before a single answer word.`}</p>
        <p>{`A fourth design merges neighbours: averaging 4 patches into 1 turns each tile into ${MERGED_TILE} tokens, ${ci(CASES[3].n)} in the prompt and ${mib(CASES[3].kv)} of cache. It is cheap, and it is exactly where small print disappears first. The cache arithmetic itself, and what to do when it grows, is in `}<LL to="lc-evaluation-and-serving">evaluation and serving</LL>{'.'}</p>
      </>
    ),
    stage: at(1, <TileMovie />),
    takeaway: `One 672 px view ${ci(C1.n)} tokens; five tiles ${ci(C2.n)} tokens and ${gib(C2.kv)} of cache; merged tiles ${ci(CASES[3].n)}.`,
  },
  {
    title: 'The projector: a small bridge into word space',
    body: (
      <>
        <p className="lsn-definition"><b>The projector</b> is a small network that maps each patch vector from the encoder's width to the language model's width, so the language model can read it like a word.</p>
        <p>{`A tiny version, with made-up numbers: a patch vector (0.5, −1, 2) times a 3 × 4 matrix gives (1.5, −3, −1.5, 2.75). Keep only the positive parts (a stand-in for the smoother bend real projectors use): (1.5, 0, 0, 2.75). A second 4 × 4 matrix gives (2.875, 1.375, 1.5, 2.75), four numbers, the width the next model expects.`}</p>
        <p>{`At real size the two steps are 1,024 → 4,096 and 4,096 → 4,096. The weights are 1,024 × 4,096 + 4,096 = 4,198,400 and 4,096 × 4,096 + 4,096 = 16,781,312, ${ci(PROJ)} together. The same small network is applied to every one of the ${N_IMG} patches. That is about 21 million weights: tiny next to the billions around it, and it is the only part that has to learn the translation. The alternative design, adding attention layers inside the language model, changes the model; the prompt-token design does not.`}</p>
      </>
    ),
    stage: at(2, <ProjMovie />),
    takeaway: `(0.5, −1, 2) becomes (2.875, 1.375, 1.5, 2.75) in two steps; the real bridge is ${ci(PROJ)} weights.`,
  },
  {
    title: 'Two stages: translate first, then teach',
    body: (
      <>
        <p>{`Assume an encoder of ${ci(ENC)} weights, the projector of ${ci(PROJ)} and a language model of ${ci(LLM)} (the two big sizes are assumed, round numbers for a 7B-class model). Together ${ci(ALL)}. In stage 1 only the projector learns, on picture and caption pairs, with both big models frozen: ${ci(PROJ)} ÷ ${ci(ALL)} = ${pc(S1_SHARE, 2)} of the model moves. In stage 2 the projector and the language model learn together on instruction data: ${pc(S2_SHARE, 1)} moves, the encoder still frozen.`}</p>
        <p>{`Training also needs memory for what moves. With a gradient and two Adam moments at 4 bytes each (assumed), that is 12 bytes a weight: ${f2(S1_GB, 2)} GB for stage 1 and ${f2(S2_GB, 1)} GB for stage 2, weights themselves not counted. The point of stage 1 is cost and safety: it is cheap, it cannot damage what the language model already knows, and it gives the projector a sensible starting point before the expensive stage. The alignment trick that makes the encoder's vectors worth translating is the next three steps.`}</p>
      </>
    ),
    stage: at(3, <StageMovie />),
    takeaway: `Stage 1 moves ${pc(S1_SHARE, 2)} of the weights (${f2(S1_GB, 2)} GB of state); stage 2 moves ${pc(S2_SHARE, 1)} (${f2(S2_GB, 1)} GB). Sizes assumed.`,
  },
  {
    title: 'The contrastive grid, one row by hand',
    body: (
      <>
        <p className="lsn-definition"><b>Contrastive image-text training</b> pushes each image toward its own caption and away from the other captions in the batch. The loss is a softmax over a grid of cosines, and the correct answers sit on the diagonal.</p>
        <p>{`Take 3 images and 3 captions, each a vector of length 1 (made up). Image 2 has cosines ${COS[1].map(d3).join(', ')} with captions 1, 2, 3. Divide by τ = 0.07: logits ${G0.Z[1].map((z) => nt(z, 2)).join(', ')}. The softmax gives ${G0.RP[1].map(d3).join(', ')}, so the right caption gets ${d3(G0.RP[1][1])} and the loss of this row is −ln ${d3(G0.RP[1][1])} = ${d4(G0.rl[1])}. The three row losses are ${G0.rl.map(d4).join(', ')}, mean ${d4(G0.row)}. Reading the grid down its columns asks each caption to pick its image: mean ${d4(G0.col)}. The symmetric loss averages both, ${d4(G0.sym)}.`}</p>
        <Tex block>{String.raw`\mathcal{L}=\tfrac12\Big(-\tfrac1B\sum_i \ln \tfrac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ij}/\tau}}-\tfrac1B\sum_j \ln \tfrac{e^{s_{jj}/\tau}}{\sum_i e^{s_{ij}/\tau}}\Big)`}</Tex>
        <p>{`The costly confusion in this grid is image 2 against caption 3 (cosine .834): the two are close, so the model has to separate them. After training, a new image can be classified with no labelled examples: its cosines with the three captions are ${ZS.map(d3).join(', ')}, so it takes the label of caption 1. The same step-by-step loss, with hard negatives and the full derivation, is in the `}<LL to="lc-training-embedding-models">training embedding models</LL>{' lesson.'}</p>
      </>
    ),
    stage: at(4, <GridMovie />),
    takeaway: `Image 2 gives its caption ${d3(G0.RP[1][1])}, loss ${d4(G0.rl[1])}; the symmetric grid loss is ${d4(G0.sym)}.`,
  },
  {
    title: 'The temperature: one divisor changes the push',
    body: (
      <>
        <p>{`The same grid, only the divisor changes. For image 2: τ = 1 gives ${d3(TAU_HAND[0].p)} on the right caption and a grid loss of ${d4(G1.sym)}; τ = 0.5 gives ${d3(TAU_HAND[1].p)}; τ = 0.2 gives ${d3(TAU_HAND[2].p)}; τ = 0.07 gives ${d3(TAU_HAND[3].p)} and ${d4(G0.sym)}; τ = 0.03 gives ${d3(TAU_HAND[4].p)}. A small τ stretches the gaps between cosines before the softmax. The pull on the correct cosine is (1 − p) ÷ τ: ${f2(TAU_HAND[0].pull, 2)} at τ = 1, ${f2(TAU_HAND[2].pull, 2)} at 0.2, ${f2(TAU_HAND[3].pull, 2)} at 0.07 and only ${f2(TAU_HAND[4].pull, 2)} at 0.03, where the row is already solved.`}</p>
        <p>{`What does this do in training? I trained linear encoders on a toy world of ${K_CONCEPTS} concepts with noisy "images" and "captions", ${SEEDS} seeded worlds, batch 16, 300 steps, zero-shot top-1 over all 48 captions (chance ${d3(CHANCE)}). τ = 0.01 scored ${d3(R_TAU[0].acc.m)}, τ = 0.07 ${d3(R_TAU[1].acc.m)}, τ = ${best.tau} ${d3(best.acc.m)} (the best), τ = 1 ${d3(R_TAU[3].acc.m)}. So the textbook value 0.07 is not the winner in this toy: the best setting was about one spread (± ${d3(best.acc.sd)}) above it, and the smallest τ was clearly worse. It is a small linear world, not an image model. What carries over is that τ is a setting you measure, not a constant you copy.`}</p>
      </>
    ),
    stage: at(5, <TauMovie />),
    takeaway: `p(own) ${TAU_HAND.map((t) => d3(t.p)).join(', ')} for τ = ${TAU_HAND.map((t) => t.tau).join(', ')}. Toy runs: best τ = ${best.tau} at ${d3(best.acc.m)}.`,
  },
  {
    title: 'Batch size: negatives, and the bill for the grid',
    body: (
      <>
        <p>{`Every other pair in the batch is a wrong answer. With a batch of 4 each image faces 3 wrong captions and the untrained loss is ln 4 = ${f2(Math.log(4), 3)}. With a batch of ${ci(BIGB)} (a size used for large image-text models) it faces ${ci(BIGB - 1)} and the untrained loss is ln ${ci(BIGB)} = ${f2(Math.log(BIGB), 3)}. The grid is ${ci(BIGB)} × ${ci(BIGB)} = ${ci(BIGB * BIGB)} cosines; at 4 bytes each, ${f2(BIGB_BYTES / 1e9, 2)} GB, too much for one device to keep. Split over 256 devices (assumed) each holds 128 rows, ${f2(SHARD_BYTES / 1e6, 1)} MB.`}</p>
        <p>{`In the toy runs (${SEEDS} worlds, 300 steps, τ = 0.07) zero-shot top-1 rose with batch size: ${R_BATCH.map((r) => `batch ${r.B} ${d3(r.acc.m)}`).join(', ')}. The trend is real but the spread between worlds is large (± ${d3(R_BATCH[4].acc.sd)} at batch 32), and the larger batches also saw more pairs in the same number of steps, so this does not isolate the effect of negatives alone. What is certain is the cost: the grid grows with the square of the batch, which is why contrastive training spreads it over many devices. Batches where two pairs share a caption are a separate trap, covered in the `}<LL to="lc-fine-tuning-embedding-models">fine-tuning embedding models</LL>{' lesson.'}</p>
      </>
    ),
    stage: at(6, <BatchMovie />),
    takeaway: `Batch ${ci(BIGB)}: ${ci(BIGB - 1)} wrong captions each, a ${f2(BIGB_BYTES / 1e9, 2)} GB grid. Toy top-1 ${d3(R_BATCH[0].acc.m)} at batch 2, ${d3(R_BATCH[5].acc.m)} at 48.`,
  },
  {
    title: 'Robot actions: a token bin, or a smooth path',
    body: (
      <>
        <p className="lsn-definition"><b>A vision-language-action model</b> is a vision-language model whose answer is a robot command. A language model emits tokens, so there are two ways to hand it numbers.</p>
        <p>{`Way one: cut the range into bins. One joint command is ${AV} on a scale from −1 to 1 (assumed). With ${BINS} bins each bin is 2 ÷ ${BINS} = ${f4(2 / BINS)} wide; floor((${AV} + 1) ÷ 2 × ${BINS}) = ${A_IDX}, and the bin centre is ${f4(A_CTR)}. The error is ${f4(A_ERR)} and never more than ${f4(1 / BINS)}. The model writes the bin number as a token, so ordinary next-token training applies.`}</p>
        <p>{`Way two: a smooth path. Start from random noise (−0.8) and move to the target ${AV} in 4 equal steps: −0.8 → −0.507 → −0.214 → 0.079 → 0.372 (the speed is assumed to be perfect; training is what makes it so). This is flow matching, the continuous cousin of diffusion. Rates decide between them: 14 joints at 50 Hz as tokens is ${ci(ACT_TPS)} tokens a second, ${f2(ACT_SLOW, 1)} times the 30 a second (assumed) a language model can decode, while one chunk of 50 steps is ${ci(CHUNK_NUMS)} numbers made in about 10 small passes. Tokens suit short, coarse moves; a smooth path suits fast, fine ones.`}</p>
      </>
    ),
    stage: at(7, <ActMovie />),
    takeaway: `${AV} → bin ${A_IDX}, error ${f4(A_ERR)}; 14 joints × 50 Hz = ${ci(ACT_TPS)} tokens a second against a 30 a second budget (assumed).`,
  },
  {
    title: 'Diffusion: noise a clean image, step by step',
    body: (
      <>
        <p className="lsn-definition"><b>The forward process</b> mixes a clean image with random noise, a little more at every step, until nothing but noise is left. A network is then trained to undo one step.</p>
        <p>{`With noise β rising from 0.0001 to 0.02 over 1000 steps, the share of signal left at step 500 is the product of 501 factors (1 − β), alpha-bar = ${d4(T5.ab)}. Its square roots are the weights: signal ${d3(T5.sa)}, noise ${d3(T5.sb)}. Take a 4-pixel image (0.8, −0.5, 0.3, 1) and noise (0.1, 1.2, −0.7, 0.4) (both made up). Pixel 1 becomes .279 × 0.8 + .960 × 0.1 = ${d3(XT[0])}, pixel 2 becomes ${d3(XT[1])}, pixel 3 ${d3(XT[2])}, pixel 4 ${d3(XT[3])}.`}</p>
        <Tex block>{String.raw`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon`}</Tex>
        <p>{`Across the schedule the signal weight is ${d3(DT[1].sa)} at step 100, ${d3(DT[3].sa)} at 500 and ${d3(DT[5].sa)} at 999. Signal ÷ noise (the squares) falls from ${f2(DT[1].snr, 2)} to ${f2(DT[3].snr, 3)} to ${f2(DT[5].snr, 5)}. The last step is almost pure noise, which is where generation starts. The general picture of diffusion, GANs and latent models is in the `}<LL to="lc-generative-models">generative models</LL>{' lesson.'}</p>
      </>
    ),
    stage: at(8, <FwdMovie />),
    takeaway: `At step 500 the signal weight is ${d3(T5.sa)} and the noise weight ${d3(T5.sb)}; by step 999 the signal is ${d3(DT[5].sa)}.`,
  },
  {
    title: 'Why one jump is blurry, and how many steps are enough',
    body: (
      <>
        <p>{`Recovering the clean image from a noisy one means dividing by the signal weight. From step 500 with a perfect noise guess, pixel 2 is (1.013 − .960 × 1.2) ÷ .279 = −0.5, exactly right. Now let the guess be 10% too small, 1.08 instead of 1.2: (1.013 − .960 × 1.08) ÷ .279 = −.087, an error of ${d3(REC_ERR[1])}, which is 83% of the pixel. The error is multiplied by .960 ÷ .279 = ${f2(T5.amp, 2)}. At step 100 that factor is ${f2(DT[1].amp, 2)}; at step 999 it is ${f2(DT[5].amp, 1)}.`}</p>
        <p>{`So one big jump from noise cannot be exact. I ran an ideal denoiser (exact, so only the sampler can fail) on one-dimensional data made of two narrow bumps at −1 and +1, ${SEEDS} seeded worlds. With 1 step, ${pc(one.onMode.m, 1)} of samples land on a bump and ${pc(one.between.m, 1)} sit between them, at the average of the data, where no real sample lives: that is the blur. With 2 steps ${pc(R_STEPS[1].onMode.m, 1)}, 5 steps ${pc(R_STEPS[2].onMode.m, 1)}, 10 steps ${pc(ten.onMode.m, 1)}, and 50 or 1000 steps ${pc(R_STEPS[4].onMode.m, 1)}. Ten to fifty small steps are enough in this toy; real image models need more because real data is far more detailed.`}</p>
      </>
    ),
    stage: at(9, <RecMovie />),
    takeaway: `A 10% noise error becomes ${d3(REC_ERR[1])} at step 500 (factor ${f2(T5.amp, 2)}). One step: ${pc(one.onMode.m, 0)} on a bump; ten steps: ${pc(ten.onMode.m, 1)}.`,
  },
  {
    title: 'Guidance: asking for the condition more loudly',
    body: (
      <>
        <p>{`The network can guess the noise twice: once knowing nothing about the request, once knowing it ("the right-hand bump"). Guidance combines them: guessed noise = free guess + w × (conditioned guess − free guess). At one noisy value, x = 0.5 at step 500, the free guess is ${d3(G_W[0].e)} and the conditioned one is ${d3(G_W[1].e)}, a difference of ${d3(G_W[1].e - G_W[0].e)}. With w = 1 the result is the conditioned guess, and the clean-value guess is ${d3(G_W[1].x0)}. With w = 3 it is ${d3(G_W[2].e)} and the clean guess ${d3(G_W[2].x0)}; with w = 7 it is ${d3(G_W[3].e)} and ${d3(G_W[3].x0)}. The data sits at 1 ± 0.45, so w = 3 and 7 shoot past it.`}</p>
        <p>{`Seeded runs of the ideal denoiser, 50 steps, ${SEEDS} worlds, asking for the right-hand bump: w = 0 ignores the request (the mean sample is ${d3(R_CFG[0].mean.m)}, half on each side); w = 1 gives mean ${d3(R_CFG[1].mean.m)} with spread ${d3(R_CFG[1].sdPlus.m)} inside the bump; w = 2, 4 and 8 give means ${R_CFG.slice(2).map((r) => d3(r.mean.m)).join(', ')} and spreads ${R_CFG.slice(2).map((r) => d3(r.sdPlus.m)).join(', ')}. Larger w follows the request harder, makes samples less varied, and past w = 1 moves them beyond the data. In image models that overshoot appears as over-saturated, over-sharp pictures, so a middle scale is chosen by looking at samples.`}</p>
      </>
    ),
    stage: at(10, <CfgMovie />),
    takeaway: `Clean guess at x = 0.5: ${d3(G_W[1].x0)} (w 1), ${d3(G_W[2].x0)} (w 3), ${d3(G_W[3].x0)} (w 7). Toy mean ${d3(R_CFG[1].mean.m)} at w 1, ${d3(R_CFG[4].mean.m)} at w 8.`,
  },
  {
    title: 'One token at a time, or all at once',
    body: (
      <>
        <p>{`An image of 1,024 latent positions (assumed, 32 × 32). One at a time needs 1,024 passes of one new token: 1,024 evaluations. All at once with 50 denoising steps needs 50 passes over all 1,024 positions: 51,200 evaluations. Diffusion does fifty times the arithmetic but only 50 passes in a row. With assumed speeds of 20 ms for a one-token pass and 60 ms for a full pass, that is 1,024 × 20 ms = ${f2(AR_SEC, 2)} s against 50 × 60 ms = ${f2(DF_SEC, 1)} s. Fewer passes in sequence wins when the passes are the bottleneck; it loses on total compute.`}</p>
        <p>{`Text can be denoised too: start with 12 masked tokens, reveal 3 per pass, 4 passes instead of 12. The catch is shown by two tokens that must agree, "A A" or "B B", half each. Revealed in the same pass, each picks A or B alone, so the pair is mixed with chance 0.5 × 0.5 × 2 = ${f2(PAR_MISMATCH, 2)}. Tokens revealed together cannot see each other's choice, which is why text generation in production stays one token at a time, and why images, which have no left-to-right order, fit diffusion.`}</p>
      </>
    ),
    stage: at(11, <ArMovie />),
    takeaway: `1,024 passes against 50 (${f2(AR_SEC, 1)} s against ${f2(DF_SEC, 1)} s, assumed); 51,200 evaluations against 1,024; parallel text reveals mismatch half the time.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How many tokens does an image cost?</dt><dd>(side ÷ patch)². A {IMG} px image with 14 px patches is {N_IMG} tokens; with a 20-token question {ci(PROMPT)}, {pc(SHARE, 1)} picture. Tiling to five views makes {ci(C2.n)} tokens and {gib(C2.kv)} of cache.</dd></dl>
        <dl className="lsn-qa"><dt>What does the projector do and how big is it?</dt><dd>Maps each patch vector to the language model's width, two layers of 1,024 → 4,096 → 4,096, {ci(PROJ)} weights, about 21 million.</dd></dl>
        <dl className="lsn-qa"><dt>Why two training stages?</dt><dd>Stage 1 moves {pc(S1_SHARE, 2)} of the weights (the projector) and cannot hurt the language model; stage 2 trains the projector and the language model together. Sizes in the example were assumed.</dd></dl>
        <dl className="lsn-qa"><dt>What is the contrastive loss?</dt><dd>A softmax over a batch grid of cosines divided by τ, correct answers on the diagonal, averaged over rows and columns. The worked grid gave {d4(G0.sym)} at τ = 0.07 and {d4(G1.sym)} at τ = 1.</dd></dl>
        <dl className="lsn-qa"><dt>Is τ = 0.07 always right?</dt><dd>No. In the toy runs τ = {best.tau} scored highest ({d3(best.acc.m)} against {d3(R_TAU[1].acc.m)}), and τ = 0.01 was clearly worst. Measure it.</dd></dl>
        <dl className="lsn-qa"><dt>How are robot actions produced?</dt><dd>As tokens (one bin per number, error at most {f4(1 / BINS)} with 256 bins) or as a smooth path from noise (flow matching). 14 joints at 50 Hz is {ci(ACT_TPS)} tokens a second, too fast for token decoding at 30 a second.</dd></dl>
        <dl className="lsn-qa"><dt>Why is one denoising jump blurry?</dt><dd>Recovering the image divides by the signal weight, so noise errors grow {f2(T5.amp, 2)} times at step 500 and {f2(DT[5].amp, 0)} times at the end. One step landed {pc(one.onMode.m, 0)} on a bump in the toy; ten steps {pc(ten.onMode.m, 1)}.</dd></dl>
        <dl className="lsn-qa"><dt>What does guidance trade?</dt><dd>Obedience for variety: larger w narrows the spread ({d3(R_CFG[1].sdPlus.m)} at w 1, {d3(R_CFG[4].sdPlus.m)} at w 8) and pushes samples past the data. Related: <L to="llms-genai/multimodal-generative-models">the page this lesson follows</L>, <LL to="lc-attention-transformers">attention and transformers</LL>.</dd></dl>
      </>
    ),
    stage: at(12, <GridMovie />),
    takeaway: 'Patches and tokens, tiling cost, the projector, two stages, contrast and temperature, batch grid, action bins, noising, steps, guidance, parallel against sequential.',
  },
];

export default function LcMultimodalGenerativeModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
