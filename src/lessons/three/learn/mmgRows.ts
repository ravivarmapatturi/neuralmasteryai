/**
 * The card rows of the multimodal-and-generative-models story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: mmgData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  A_CTR, A_ERR, A_IDX, A_MAX, ACT_DIMS, ACT_HZ, ACT_SLOW, ACT_TPS, AR_EVALS, AR_MS, AR_SEC, AV, BIGB, BIGB_BYTES, BIGB_ENT, BINS, BW, CASES, CHANCE, CHUNK, CHUNK_NUMS, COS, DEC_TPS, DEV, DF_EVALS, DF_MS, DF_SEC,
  DLLM, DSTEPS, DT, DV, ENC, EPS, FM_PASSES, FM_PATH, FM_V, FM_X0, G0, G_EC, G_EU, G_SA, G_SB, G_T, G_W, G_X, IMG, KV_BYTES, LAT, LAYERS, LLM, MERGE, MERGED_TILE, MIB, GIB, MSTEPS,
  N_IMG, PAR_MISMATCH, PATCH, PER_STEP, PH, PHR, PIX_PATCH, PO, PROJ, PROMPT, PV, P1, P2, R_BATCH, R_CFG, R_STEPS, R_TAU, REC_ERR, SEEDS, SHARD_BYTES, SHARD_ROWS, SHARE, SIDE, SIDES, SINGLE_BIG_PROMPT,
  S1_GB, S1_SHARE, S1_TRAIN, S2_GB, S2_SHARE, S2_TRAIN, STATE_B, T5, TAU0, TAU_HAND, TILED_PROMPT, TILES, TILE_GRID, TILE_TOK, TXT, TXTL, X0, XT, ZS, ZS_BEST, RUN_STEPS,
  ci, f2, f3, f4, nt, pc, ALL,
} from './mmgData';

const d3 = (x: number) => f3(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
const d4 = (x: number) => f4(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
const mn = (x: number | string) => String(x).replace('-', '−');
const v3 = (v: number[], d = 2) => `(${v.map((x) => nt(x, d)).join(', ')})`;
const mib = (b: number) => `${f2(b / MIB, 0)} MiB`;
const gib = (b: number) => `${f2(b / GIB, 2)} GiB`;

/* ================= 1. pixels to tokens ================= */
export const f1h = [
  `image: ${IMG} × ${IMG} pixels, patches of ${PATCH} × ${PATCH} pixels`,
  `patches per side: ${IMG} ÷ ${PATCH} = ${SIDE}`,
  `patches: ${SIDE} × ${SIDE} = ${N_IMG}, one token each`,
  `each patch holds ${PATCH} × ${PATCH} × 3 colours = ${PIX_PATCH} numbers`,
  `question: ${TXT} text tokens (assumed)`,
  `prompt: ${N_IMG} + ${TXT} = ${PROMPT} tokens`,
  `image share: ${N_IMG} ÷ ${PROMPT} = ${pc(SHARE, 1)}`,
];
export const f1g = [
  'image tokens = (side ÷ patch)²; the patch size is fixed by the encoder',
  ...SIDES.map((s) => `${s.px} px: ${s.side} × ${s.side} = ${ci(s.n)} tokens`),
  'doubling the side multiplies the tokens by 4, not 2',
  'the language model reads these exactly like prompt tokens',
  'how the encoder cuts patches is in the vision lesson',
];

/* ================= 2. resolution and tiling ================= */
export const f2h = [
  `one ${IMG} px view: ${N_IMG} tokens; prompt ${PROMPT}`,
  `a ${SIDES[3].px} px photo as ONE view: ${ci(SIDES[3].n)} + ${TXT} = ${ci(SINGLE_BIG_PROMPT)} tokens`,
  `or cut into ${TILE_GRID} tiles of ${IMG} px, plus 1 shrunk overview = ${TILES} views`,
  `${TILES} × ${N_IMG} = ${ci(TILE_TOK)} image tokens; prompt ${ci(TILED_PROMPT)}`,
  `attention pairs: ${PROMPT}² = ${ci(CASES[0].pairs)} against ${ci(TILED_PROMPT)}² = ${ci(CASES[2].pairs)}`,
  `that is ${f2(CASES[2].pairs / CASES[0].pairs, 1)} times as many pairs for 4.9 times the tokens`,
  `cache a token: 2 × ${LAYERS} layers × 4096 × 2 bytes = ${ci(KV_BYTES)} B (assumed)`,
  `${PROMPT} tokens: ${mib(CASES[0].kv)}; ${ci(TILED_PROMPT)} tokens: ${gib(CASES[2].kv)}`,
];
export const f2g = [
  'tiling keeps the encoder at the size it was trained for',
  'but every tile is a full set of tokens in the prompt',
  ...CASES.map((c) => `${c.name}: ${ci(c.n)} tokens, cache ${c.kv >= GIB ? gib(c.kv) : mib(c.kv)}`),
  `merging ${MERGE} neighbours into 1 cuts a tile to ${MERGED_TILE} tokens`,
  'merging drops fine detail: small text suffers first',
];

/* ================= 3. the projector ================= */
export const f3h = [
  `one patch vector v = ${v3(PV)} (3 numbers, assumed)`,
  `layer 1 (3 → 4): v × W1 = ${v3(PH)}`,
  `keep the positive part: ${v3(PHR)} (ReLU for GELU)`,
  `layer 2 (4 → 4): × W2 = ${v3(PO, 3)}`,
  'the 4 numbers now have the width of a word vector',
  `real sizes: ${ci(DV)} → ${ci(DLLM)} → ${ci(DLLM)}, same two steps`,
  `weights: ${ci(DV)} × ${ci(DLLM)} + ${ci(DLLM)} = ${ci(P1)}`,
  `and ${ci(DLLM)} × ${ci(DLLM)} + ${ci(DLLM)} = ${ci(P2)}; total ${ci(PROJ)}`,
];
export const f3g = [
  'the projector turns every patch vector into a word-width vector',
  'the same small network is applied to each of the 576 patches',
  `${ci(PROJ)} weights: about 21 million, a tiny part of the model`,
  'one linear layer works; a second layer with a bend works better',
  `average ${MERGE} neighbours first and ${N_IMG} tokens become ${MERGED_TILE}`,
  'a different design adds attention layers inside the language model',
  'the prompt-token design needs no change to the language model',
];

/* ================= 4. two training stages ================= */
export const f4h = [
  `encoder ${ci(ENC)}, projector ${ci(PROJ)}, LLM ${ci(LLM)}`,
  `all together: ${ci(ALL)} weights`,
  `stage 1 trains the projector only: ${ci(S1_TRAIN)}`,
  `share of the model that moves: ${ci(S1_TRAIN)} ÷ ${ci(ALL)} = ${pc(S1_SHARE, 2)}`,
  `stage 2 trains projector + language model: ${ci(S2_TRAIN)}`,
  `share: ${ci(S2_TRAIN)} ÷ ${ci(ALL)} = ${pc(S2_SHARE, 1)}`,
  `state: gradient + 2 Adam moments = ${STATE_B} B a weight (assumed)`,
  `stage 1: ${f2(S1_GB, 2)} GB; stage 2: ${f2(S2_GB, 1)} GB of state`,
];
export const f4g = [
  'start from two models that are already good at their own job',
  'stage 1: caption pairs teach the projector to translate',
  'encoder and language model stay frozen, so little can break',
  'stage 2: instruction data, projector and language model move',
  'a frozen encoder keeps the picture meaning it learned',
  'stage 1 is cheap: only the translator is learning',
  'sizes are assumed; the ratio is what carries over',
];

/* ================= 5. the contrastive grid ================= */
const C2 = (x: number) => d3(x);
export const f5h = [
  `3 images, 3 captions, all length 1; image 2 = ${v3([0.3, 0.8, 0.5].map((x) => x / Math.hypot(0.3, 0.8, 0.5)), 3)}`,
  `cosines of image 2: ${COS[1].map(C2).join(', ')}`,
  `÷ τ ${TAU0} gives logits ${G0.Z[1].map((z) => nt(z, 2)).join(', ')}`,
  `e^logit ÷ e^${nt(Math.max(...G0.Z[1]), 2)}: ${G0.Z[1].map((z) => nt(Math.exp(z - Math.max(...G0.Z[1])), 4)).join(', ')}`,
  `softmax: ${G0.RP[1].map(d3).join(', ')}; the match gets ${d3(G0.RP[1][1])}`,
  `loss of image 2 = −ln ${d3(G0.RP[1][1])} = ${d4(G0.rl[1])}`,
  `rows: ${G0.rl.map(d4).join(', ')}; mean ${d4(G0.row)}`,
  `columns (caption picks its image): mean ${d4(G0.col)}; both: ${d4(G0.sym)}`,
];
export const f5g = [
  'a grid: rows are images, columns are captions, the diagonal is right',
  'each row is a softmax: the image must pick its own caption',
  'each column is the same for captions; the loss averages both',
  'caption 3 and image 2 are close (.834 here): the costly mistake',
  `zero-shot: a new image has cosines ${ZS.map(d3).join(', ')}`,
  `the largest is caption ${ZS_BEST + 1}, so that is the label`,
  'no label list was needed in training: captions are the labels',
  'the full InfoNCE derivation is in the embedding-training lesson',
];

/* ================= 6. temperature ================= */
const TR = (i: number) => TAU_HAND[i];
export const f6h = [
  'same grid, image 2, only the divisor τ changes',
  `τ ${TR(0).tau}: p(own) ${d3(TR(0).p)}, loss ${d4(TR(0).loss)}`,
  `τ ${TR(1).tau}: p(own) ${d3(TR(1).p)}, loss ${d4(TR(1).loss)}`,
  `τ ${TR(2).tau}: p(own) ${d3(TR(2).p)}, loss ${d4(TR(2).loss)}`,
  `τ ${TR(3).tau}: p(own) ${d3(TR(3).p)}, loss ${d4(TR(3).loss)}`,
  `τ ${TR(4).tau}: p(own) ${d3(TR(4).p)}, loss ${d4(TR(4).loss)}`,
  `pull on the own cosine = (1 − p) ÷ τ: ${f2(TR(0).pull, 2)} at τ 1`,
  `…${f2(TR(3).pull, 2)} at τ ${TAU_HAND[3].tau}, and ${f2(TR(4).pull, 2)} at τ ${TAU_HAND[4].tau}`,
];
export const f6g = [
  `toy runs: ${K_NOTE()}`,
  ...R_TAU.map((r) => `τ ${r.tau}: top-1 ${d3(r.acc.m)} ± ${d3(r.acc.sd)}, final loss ${f2(r.loss.m, 2)}`),
  `chance is ${d3(CHANCE)}; every setting learned something`,
  'τ 0.01 is the worst here: its loss stays far higher',
  'τ 0.5 scores highest here, by about one spread over τ 0.07',
  'the best τ depends on data and batch, so treat it as a setting',
];
function K_NOTE() { return `${SEEDS} seeds, 48 concepts, batch 16, ${RUN_STEPS} steps`; }

/* ================= 7. batch size ================= */
export const f7h = [
  'each pair meets every other pair in its batch as a wrong answer',
  `batch 4: 3 wrong captions each; ln 4 = ${f2(Math.log(4), 3)} is the untrained loss`,
  `batch ${ci(BIGB)}: ${ci(BIGB - 1)} wrong captions; ln = ${f2(Math.log(BIGB), 3)}`,
  `grid: ${ci(BIGB)} × ${ci(BIGB)} = ${ci(BIGB_ENT)} cosines`,
  `at 4 bytes each: ${ci(BIGB_BYTES)} B = ${f2(BIGB_BYTES / 1e9, 2)} GB on one device`,
  `split over ${DEV} devices (assumed): ${SHARD_ROWS} rows each`,
  `each holds ${SHARD_ROWS} × ${ci(BIGB)} = ${ci(SHARD_ROWS * BIGB)} cosines`,
  `= ${ci(SHARD_BYTES)} B = ${f2(SHARD_BYTES / 1e6, 1)} MB`,
];
export const f7g = [
  `toy runs: batch size changes, ${RUN_STEPS} steps each, τ ${TAU0}`,
  ...R_BATCH.map((r) => `batch ${r.B}: top-1 ${d3(r.acc.m)} ± ${d3(r.acc.sd)}`),
  'it rises with batch size, but with big spread between seeds',
  'larger batches also saw more pairs in the same number of steps',
  'the grid grows as B², so the grid is split over devices',
];

/* ================= 8. robot actions ================= */
export const f8h = [
  `one joint command: ${AV} on a scale from −1 to 1 (assumed)`,
  `${BINS} bins over a range of 2: each bin is 2 ÷ ${BINS} = ${f4(BW)} wide`,
  `bin number: floor((${AV} + 1) ÷ 2 × ${BINS}) = ${A_IDX}`,
  `bin centre: −1 + (${A_IDX} + 0.5) × ${f4(BW)} = ${f4(A_CTR)}`,
  `error: ${AV} − ${f4(A_CTR)} = ${f4(A_ERR)}; at worst ${f4(A_MAX)}`,
  `smooth: noise ${mn(nt(FM_X0, 1))} → target ${AV}, speed ${f4(FM_V)} a unit`,
  `4 steps of 0.25: ${FM_PATH.map((x) => mn(nt(x, 3))).join(' → ')}`,
  'the path ends on the target (speed assumed perfect)',
];
export const f8g = [
  `${ACT_DIMS} joints at ${ACT_HZ} Hz as tokens: ${ACT_DIMS} × ${ACT_HZ} = ${ACT_TPS} tokens a second`,
  `decoding ${DEC_TPS} tokens a second (assumed): ${f2(ACT_SLOW, 1)} times too slow`,
  `flow matching: a chunk of ${CHUNK} steps = ${ci(CHUNK_NUMS)} numbers at once`,
  `${FM_PASSES} small passes (assumed) make one chunk, one second of motion`,
  'tokens suit short, coarse moves; continuous suits smooth ones',
  'the picture-reading half is the same in both designs',
];

/* ================= 9. forward diffusion ================= */
export const f9h = [
  'schedule: noise β rises from 0.0001 to 0.02 over 1000 steps',
  `alpha-bar at step 500 = product of 501 factors (1 − β) = ${d4(T5.ab)}`,
  `signal weight sqrt = ${d3(T5.sa)}; noise weight sqrt(1 − ab) = ${d3(T5.sb)}`,
  `image ${v3(X0)}, noise ${v3(EPS)} (assumed)`,
  `pixel 1: ${d3(T5.sa)} × ${X0[0]} + ${d3(T5.sb)} × ${EPS[0]} = ${d3(XT[0])}`,
  `pixel 2: ${d3(T5.sa)} × ${mn(X0[1])} + ${d3(T5.sb)} × ${EPS[1]} = ${d3(XT[1])}`,
  `pixel 3: ${d3(T5.sa)} × ${X0[2]} + ${d3(T5.sb)} × ${mn(EPS[2])} = ${d3(XT[2])}`,
  `pixel 4: ${d3(T5.sa)} × ${X0[3]} + ${d3(T5.sb)} × ${EPS[3]} = ${d3(XT[3])}`,
];
export const f9g = [
  'x_t = signal weight × clean image + noise weight × noise',
  ...DT.filter((d) => [100, 500, 999].includes(d.t)).map((d) => `step ${d.t}: signal ${d3(d.sa)}, noise ${d3(d.sb)}`),
  'signal ÷ noise (as squares) is the signal-to-noise ratio',
  `${f2(DT[1].snr, 2)} at step 100, ${f2(DT[3].snr, 3)} at 500, ${f2(DT[5].snr, 5)} at 999`,
  'the last step is almost pure noise: the start of generation',
  'a network is trained to guess the noise that was added',
];

/* ================= 10. recovery and number of steps ================= */
export const f10h = [
  `from x_t at step 500: clean = (x_t − ${d3(T5.sb)} × noise) ÷ ${d3(T5.sa)}`,
  `perfect noise guess: pixel 2 = (${d3(XT[1])} − ${d3(T5.sb)} × ${EPS[1]}) ÷ ${d3(T5.sa)} = ${mn(X0[1])}`,
  'now guess 10% too small: 0.9 × 1.2 = 1.08 for pixel 2',
  `pixel 2 = (${d3(XT[1])} − ${d3(T5.sb)} × 1.08) ÷ ${d3(T5.sa)} = ${d3(X0[1] + REC_ERR[1])}`,
  `error ${d3(REC_ERR[1])}, which is ${f2(Math.abs(REC_ERR[1] / X0[1]) * 100, 0)}% of the pixel`,
  `factor: ${d3(T5.sb)} ÷ ${d3(T5.sa)} = ${f2(T5.amp, 2)}`,
  `at step 100 the factor is ${f2(DT[1].amp, 2)}; at step 999 it is ${f2(DT[5].amp, 1)}`,
  'so one big jump from noise cannot be exact',
];
export const f10g = [
  `ideal denoiser, 1-D data of two bumps at ±1, ${SEEDS} seeds, ${ci(2000)} samples`,
  ...R_STEPS.map((r) => `${r.S} step${r.S > 1 ? 's' : ''}: ${pc(r.onMode.m, 1)} land on a bump, ${pc(r.between.m, 1)} between`),
  'one step returns the average of the data: between the bumps',
  'from 10 steps on, nearly all samples land on a real bump',
  'that average is the blur: no real sample looks like it',
];

/* ================= 11. guidance ================= */
export const f11h = [
  `one noisy value x = ${G_X} at step ${G_T} (signal ${d3(G_SA)}, noise ${d3(G_SB)})`,
  `model guess of the noise with no condition: ${d3(G_EU)}`,
  `model guess with the condition "right bump": ${d3(G_EC)}`,
  `guided = free + w × (condition − free), difference ${d3(G_EC - G_EU)}`,
  `w 1: ${d3(G_EU)} + 1 × ${d3(G_EC - G_EU)} = ${d3(G_W[1].e)}; clean guess ${d3(G_W[1].x0)}`,
  `w 3: ${d3(G_W[2].e)}; clean guess ${d3(G_W[2].x0)}`,
  `w 7: ${d3(G_W[3].e)}; clean guess ${d3(G_W[3].x0)}`,
  `the data sits at 1 ± 0.45, so w 3 and 7 overshoot`,
];
export const f11g = [
  'toy: 50 steps, condition "right bump", 10 seeds, 2000 samples',
  ...R_CFG.map((r) => `w ${r.w}: mean ${d3(r.mean.m)}, spread inside the bump ${d3(r.sdPlus.m)}`),
  'w 0 ignores the condition: half the samples go to the wrong bump',
  'w 1 is the plain condition; larger w narrows the spread',
  'past w 1 the mean drifts beyond the data (more extreme, less varied)',
  'a middle scale buys prompt-following without the overshoot',
];

/* ================= 12. autoregressive against diffusion ================= */
export const f12h = [
  `an image of ${ci(LAT)} latent positions (assumed 32 × 32)`,
  `one by one: ${ci(LAT)} passes, 1 new token each = ${ci(AR_EVALS)} evaluations`,
  `all at once, ${DSTEPS} steps: ${DSTEPS} passes × ${ci(LAT)} = ${ci(DF_EVALS)} evaluations`,
  `time: ${ci(LAT)} × ${AR_MS} ms = ${f2(AR_SEC, 2)} s against ${DSTEPS} × ${DF_MS} ms = ${f2(DF_SEC, 1)} s (assumed)`,
  `text: ${TXTL} masked tokens, ${MSTEPS} passes, ${PER_STEP} revealed per pass`,
  'two tokens that must agree: "A A" or "B B", half each',
  `picked apart: 0.5 × 0.5 × 2 = ${f2(PAR_MISMATCH, 2)} chance of "A B"`,
  'revealing together is fast, but it cannot see its own choices',
];
export const f12g = [
  'one at a time: many cheap passes, exact probabilities',
  'all at once: fewer, bigger passes, more total compute',
  'images have no natural order; text does',
  'masked text diffusion reveals the surest tokens first',
  'its limit: tokens revealed together do not see each other',
  'text generation in practice stays one token at a time',
];

/* ================= 13. cheat sheet ================= */
export const f13h = f1h;
