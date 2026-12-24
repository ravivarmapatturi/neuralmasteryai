/**
 * The card rows of the deep-network training movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: tdnpData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import * as D from './tdnpData';
import { f2, f3, f4, nt, ci } from './tdnpData';

const v2 = (a: number[], d = 3) => `(${a.map((x) => f2(x, d)).join(', ')})`;
const p = (x: number, d = 3) => f2(x, d).replace(/^0\./, '.').replace(/^−0\./, '−.');
const pv = (a: number[], d = 3) => `(${a.map((x) => p(x, d)).join(', ')})`;
const gbs = (b: number) => (b >= 1e11 ? `${ci(b / 1e9)} GB` : `${f2(b / 1e9, 2)} GB`);

/* ================= 1. clipping ================= */
export const t1h = [
  `weights w = ${v2(D.W0, 1)}, target ${v2(D.TGT, 1)} (assumed)`,
  `gradient g = w − target = ${v2(D.G0, 1)}`,
  `loss = ½ (1.5² + 1.7²) = ½ (2.25 + 2.89) = ${f2(D.LOSS0, 2)}`,
  `norm |g| = √(2.25 + 2.89) = ${f3(D.GN0)}`,
  `${f3(D.GN0)} > ${f2(D.CLIPV, 1)}, so scale by ${f2(D.CLIPV, 1)} ÷ ${f3(D.GN0)} = ${f3(D.SCALE0)}`,
  `clipped g' = ${v2(D.GC0)}, norm ${f3(D.GCN0)}`,
  `direction kept: −1.7 ÷ 1.5 = ${f3(-1.7 / 1.5)} and ${f3(D.GC0[1] / D.GC0[0])}`,
];
export const t1g = [
  `the seed-1 run: ${D.TOTAL} steps, ${D.SPE} an epoch`,
  `largest gradient norm on a clean batch: ${f2(D.GMAX, 2)}; mean ${f2(D.GMEAN, 2)}`,
  `clip at ${f2(D.CLIPV, 1)} fired on ${D.R.base.clipped} of ${D.TOTAL} steps`,
  `a clip that never fires costs nothing`,
  `a corrupted batch (step ${D.SPS}) has norm ${f2(D.SP.gnorm[D.SPI], 2)}, over ${f2(D.CLIPV, 1)}`,
  `the clip scales that one gradient by ${f2(D.SPSCALE, 2)}, nothing else`,
];

/* ================= 2. AdamW ================= */
const A1 = D.AC[0], N1 = D.AN[0], A5 = D.AC[4], N5 = D.AN[4];
export const t2h = [
  `lr ${D.LR2}, β1 ${D.B1}, β2 ${D.B2}, decay ${D.WD2} (assumed); g' = ${pv(D.GC0)}`,
  `m = .1 × g' = ${pv(D.M1, 4)}`,
  `v = .001 × g'² = ${pv(D.V1, 6)}`,
  `fix the start: m̂ = m ÷ (1 − .9) = ${pv(A1.mh)}`,
  `v̂ = v ÷ (1 − .999) = ${pv(A1.vh)}, so √v̂ = ${pv(A1.vh.map(Math.sqrt))}`,
  `m̂ ÷ √v̂ = ${v2(A1.upd, 3)}`,
  `decay term .01 × w = ${pv(D.W0.map((w) => w * D.WD2), 3)}`,
  `w = w − .1 × (ratio + decay) = ${v2(A1.w, 4)}`,
  `unclipped g = ${v2(D.G0, 1)} gives ${v2(N1.upd, 3)} and the same w`,
];
const gap5 = Math.max(...A5.w.map((x, i) => Math.abs(x - N5.w[i])));
export const t2g = [
  `same start, 5 steps, with clip ${f2(D.CLIPV, 1)} and without`,
  `step 1: both reach ${v2(A1.w, 4)}`,
  `step 5 clipped: ${v2(A5.w, 3)}; unclipped ${v2(N5.w, 3)}`,
  `gap after 5 steps: ${f3(gap5)} (clip fired on ${D.AC.filter((r) => r.gn > D.CLIPV).length} of 5)`,
  `Adam divides the scale out of m̂ and √v̂ here`,
  `clip helps when one spike enters m and v and lingers`,
];

/* ================= 3. decay ================= */
const d1 = D.DEC[0], d2 = D.DEC[1];
export const t3h = [
  `one weight w = 2, data gradient 0, lr ${D.LRD}, decay λ = .1 (assumed)`,
  `folded in: g = λw = .2; m̂ = .2; √v̂ = .2; ratio 1`,
  `w = 2 − .01 × 1 = ${f2(d1.l2[1], 3)}`,
  `decoupled: w = 2 − .01 × (0 + .1 × 2) = ${f3(d1.dc[1])}`,
  `now λ = .001: folded g = .002, ratio still 1, w = ${f2(d2.l2[1], 3)}`,
  `decoupled: w = 2 − .01 × .001 × 2 = ${f2(d2.dc[1], 5)}`,
  `folded decay ignores λ; decoupled follows it`,
];
export const t3g = [
  `100 steps, same weight, no data gradient`,
  `folded in: λ .1 ends at ${f3(d1.l2[100])}, λ .001 ends at ${f3(d2.l2[100])}`,
  `decoupled: λ .1 ends at ${f3(d1.dc[100])}, λ .001 ends at ${f3(d2.dc[100])}`,
  `data gradient 1, λ .1: folded ${f3(d1.l2b[100])}, decoupled ${f3(d1.dcb[100])}`,
  `data gradient 1, λ .001: folded ${f3(d2.l2b[100])}, decoupled ${f3(d2.dcb[100])}`,
  `folded: set by gradient size; decoupled: set by λ`,
];

/* ================= 4. zero_grad ================= */
const R = D.ZR, A = D.ZA;
export const t4h = [
  `y = w·x, loss ½(wx − y)², SGD lr ${D.ZLR}, w = 0 (assumed)`,
  `batch 1 (x 1, y 3): g = (0 − 3) × 1 = ${f2(R[0].g, 1)}; w = ${f2(R[0].w, 2)}`,
  `batch 2 (x 2, y 6): g = (.3 × 2 − 6) × 2 = ${f2(R[1].g, 1)}`,
  `zero_grad each step: w = .30 + .1 × 10.8 = ${f2(R[1].w, 2)}`,
  `forgotten: buffer = ${f2(R[0].g, 1)} + ${f2(R[1].g, 1)} = ${f2(A[1].used, 1)}; w = ${f2(A[1].w, 2)}`,
  `batch 3 (x 1.5, y 4.5): own g ${f2(R[2].g, 2)}; buffer ${f2(A[2].used, 2)}`,
  `w after 3 steps: ${f2(R[2].w, 2)} against ${f2(A[2].w, 2)} (target 3)`,
];
export const t4g = [
  `8 steps, the three batches in turn, target w = 3`,
  `with zero_grad: ${R.slice(0, 4).map((r) => f2(r.w, 2)).join(', ')} … ${f2(R[7].w, 2)}`,
  `forgotten: ${A.slice(0, 4).map((r) => f2(r.w, 2)).join(', ')} … ${f2(A[7].w, 2)}`,
  `it passes 3 at step 3 and swings (max ${f2(Math.max(...A.map((r) => r.w)), 2)})`,
  `set_to_none frees the bf16 gradients: .20 GB for 100M (assumed)`,
];

/* ================= 5. memory ================= */
export const t5h = [
  `${ci(D.NM)} weights (assumed); 1 GB = 10⁹ bytes`,
  `bf16 weights: ${ci(D.NM / 1e6)}M × 2 B = ${gbs(D.NM * 2)}`,
  `bf16 gradients: ${ci(D.NM / 1e6)}M × 2 B = ${gbs(D.NM * 2)}`,
  `fp32 master copy: ${ci(D.NM / 1e6)}M × 4 B = ${gbs(D.NM * 4)}`,
  `AdamW m and v: ${ci(D.NM / 1e6)}M × (4 + 4) B = ${gbs(D.NM * 8)}`,
  `total: 2 + 2 + 4 + 4 + 4 = ${D.BPP} B a weight = ${gbs(D.NM * D.BPP)}`,
  `activations are extra: they depend on batch and length`,
];
export const t5g = [
  `plain fp32 SGD: weights and gradients, 8 B × 100M = ${gbs(D.NM * 8)}`,
  `AdamW in mixed precision: ${D.BPP} B × 100M = ${gbs(D.NM * D.BPP)}, twice that`,
  `7 billion weights (assumed): ${D.BPP} B × 7×10⁹ = ${gbs(D.N7 * D.BPP)}`,
  `one 80 GB card cannot hold that before an activation`,
  `this lesson's net: ${D.NP} weights × ${D.BPP} B = ${D.NP * D.BPP} B`,
];

/* ================= 6. number formats ================= */
export const t6h = [
  `a gradient of 1e−8 (assumed) stored in each format`,
  `fp16: smallest nonzero is 2⁻²⁴ = ${D.sc(D.FP16_MINSUB)}, so 1e−8 becomes 0`,
  `bf16 keeps fp32's 8 exponent bits: 1e−8 becomes ${D.sc4(D.SMALLB)}`,
  `70,000 (assumed) in fp16 passes 65,504: ${D.BIG16 === Infinity ? 'inf' : D.BIG16}; in bf16 ${ci(D.BIGB)}`,
  `weight 1.0 with an update of 1e−4 (assumed)`,
  `bf16 spacing at 1.0 is 2⁻⁷ = .0078: 1.0001 rounds to ${f2(D.PA_B, 1)}`,
  `${D.NU} such updates: bf16 alone stays ${f2(D.LOWP, 1)}; fp32 master ${f4(D.MASTER)}`,
  `the master rounded for the forward pass: ${f4(D.MASTER_B)}`,
];
export const t6g = [
  `fp32: 8 exponent + 23 mantissa bits; ${D.sc(D.FMT[0].minN)} to ${D.sc(D.FMT[0].max)}`,
  `fp16: 5 + 10 bits; ${D.sc(D.FMT[1].minN)} to 65,504; spacing at 1: ${D.sc(D.FMT[1].sp)}`,
  `bf16: 8 + 7 bits; ${D.sc(D.FMT[2].minN)} to ${D.sc(D.FMT[2].max)}; spacing at 1: ${D.sc(D.FMT[2].sp)}`,
  `fp16 gives up range; bf16 gives up detail`,
  `bf16 needs no loss scale, but its updates need an fp32 copy`,
];

/* ================= 7. depth ================= */
export const t7h = [
  `one number a block: how much it multiplies a gradient`,
  `plain sigmoid block: slope .25 × weight 1.5 = ${D.SLOPE} (assumed weight)`,
  `residual block: 1 + branch slope ${D.BRSL} = ${f2(1 + D.BRSL, 2)} (assumed slope)`,
  `after 1 block: ${D.SLOPE} against ${f2(D.CH[0].res, 3)}`,
  `after 2 blocks: ${f3(D.CH[1].plain)} against ${f3(D.CH[1].res)}`,
  `after 4 blocks: ${f4(D.CH[3].plain)} against ${f3(D.CH[3].res)}`,
  `after 50 blocks: ${D.sc(D.CH50.plain)} against ${f2(D.CH50.res, 2)}`,
  `the "1 +" is the identity wire; the branch must stay small`,
];
const dl = D.dl;
export const t7g = [
  `4 wirings, 50 blocks, width 8; median of 10 seeded nets`,
  `plain sigmoid: block 1 gets ${D.sc(dl('sigmoid', 0))}, block 25 ${D.sc(dl('sigmoid', 24))}, block 50 ${f2(dl('sigmoid', 49), 2)}`,
  `plain ReLU, gain 2: ${ci(dl('relu', 0))} at block 1, ${ci(dl('relu', 24))} at 25 (assumed gain)`,
  `pre-norm residual: ${f2(dl('pre', 0), 2)}, ${f2(dl('pre', 24), 2)}, ${f2(dl('pre', 49), 2)} at 1, 25, 50`,
  `post-norm residual: ${f2(dl('post', 0), 2)}, ${f2(dl('post', 24), 2)}, ${f2(dl('post', 49), 2)} at 1, 25, 50`,
  `toy: gradient of one fixed output direction`,
];

/* ================= 8. pre-norm and post-norm ================= */
const m4 = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
export const t8h = [
  `stream x = ${v2(D.XB)}, size ${f2(D.XB_NORM, 2)}`,
  `branch output f = ${v2(D.FB, 1)} (assumed)`,
  `x + f = ${v2(D.SB)}, size ${f2(D.SB_NORM, 2)}`,
  `pre-norm: this sum is the new stream; the x wire is untouched`,
  `post-norm: mean ${f2(m4(D.SB), 2)}, std ${f3(D.SB_STD)}; subtract and divide`,
  `result ${v2(D.POSTB)}, size ${f2(D.POST_NORM, 2)}`,
  `post-norm rescales the x wire by 1 ÷ ${f3(D.SB_STD)} = ${f3(1 / D.SB_STD)} each block`,
  `${f3(1 / D.SB_STD)}⁵⁰ = ${f2((1 / D.SB_STD) ** 50, 2)} if nothing else changed (rough)`,
];
export const t8g = [
  `block-1 gradient, ten seeded 50-block nets`,
  `pre-norm: from ${f2(D.mn(D.L1S('pre')), 2)} to ${f2(D.mx(D.L1S('pre')), 2)} (median ${f2(dl('pre', 0), 2)})`,
  `post-norm: from ${f2(D.mn(D.L1S('post')), 2)} to ${f2(D.mx(D.L1S('post')), 2)} (median ${f2(dl('post', 0), 2)})`,
  `neither collapses; pre-norm is steadier at the start`,
  `measured at initialisation only, no training`,
];

/* ================= 9. one run ================= */
const FYS = D.FY_STEPS, B = D.R.base;
export const t9h = [
  `${D.R.ntr} training rows in batches of ${D.R.batch}: ${D.R.ntr} ÷ ${D.R.batch} = ${D.SPE} steps`,
  `${D.R.epochs} epochs × ${D.SPE} = ${D.TOTAL} steps; reshuffle every epoch`,
  `Fisher–Yates on rows 0..5: place 5 draws j in 0..5`,
  `place ${FYS[0].i}: j = ${FYS[0].j}; swap; rows ${FYS[0].after.join(' ')}`,
  `place ${FYS[1].i}: j = ${FYS[1].j}; swap; rows ${FYS[1].after.join(' ')}`,
  `place ${FYS[2].i}: j = ${FYS[2].j}; swap; rows ${FYS[2].after.join(' ')}`,
  `places ${FYS[3].i} and ${FYS[4].i}: j = ${FYS[3].j}, ${FYS[4].j}; rows ${FYS[4].after.join(' ')}`,
  `batches of 3 here: (${D.FY.order.slice(0, 3).join(', ')}) then (${D.FY.order.slice(3).join(', ')})`,
];
export const t9g = [
  `2→8→1 tanh net, ${D.NP} weights, dropout .2 on the 8`,
  `AdamW lr ${D.LRM}, decay .01; ${D.WARM} warm-up steps, then cosine`,
  `epoch 1: train ${f3(B.trainLoss[0])}, validation ${f3(B.valLoss[0])}`,
  `epoch 20: train ${f3(B.trainLoss[19])}, validation ${f3(B.valLoss[19])}`,
  `epoch 40: train ${f3(B.trainLoss[39])}, validation ${f3(B.valLoss[39])}, accuracy ${f3(B.valAcc[39])}`,
  `train counts dropout noise; validation does not`,
];

/* ================= 10. a corrupted batch ================= */
const S = D.SP, nrmG = S.gnorm.filter((_, i) => i !== D.SPI);
export const t10h = [
  `step ${D.SPS}: all 16 labels flipped (assumed corrupted batch)`,
  `its gradient norm ${f2(S.gnorm[D.SPI], 2)}; neighbours ${f2(Math.min(...nrmG), 2)} to ${f2(Math.max(...nrmG), 2)}`,
  `clip: ${f2(D.CLIPV, 1)} ÷ ${f2(S.gnorm[D.SPI], 2)} = ${f2(D.SPSCALE, 2)}, so g' = ${f2(D.SPSCALE, 2)} × g`,
  `AdamW step size at ${D.SPS}: unclipped ${f4(S.updNo[D.SPI])}, clipped ${f4(S.updCl[D.SPI])}`,
  `same step without the bad batch: ${f4(S.updBase[D.SPI])}`,
  `${f2(S.updNo[D.SPI] / S.updBase[D.SPI], 1)}× and ${f2(S.updCl[D.SPI] / S.updBase[D.SPI], 1)}× a normal step`,
  `clipped, not cancelled: m and v still take the spike in`,
];
export const t10g = [
  `step size of the 20 steps around ${D.SPS}, seed 1`,
  `10 seeds, step ${D.SPS}: unclipped ${f2(D.R.multi.updNo, 2)}×, clipped ${f2(D.R.multi.updCl, 2)}× a normal step`,
  `final validation: no spike ${f3(D.R.multi.baseVal)}, unclipped ${f3(D.R.multi.noVal)}, clipped ${f3(D.R.multi.clVal)}`,
  `this net recovers either way: final gaps under .002`,
  `the clip is cheap insurance, not a cure (toy: 33 weights)`,
];

/* ================= 11. evaluation mode ================= */
export const t11h = [
  `hidden h = ${pv(D.EH, 1)}; output weights ${pv(D.EW, 1)}`,
  `eval: z = .60 − .15 − .64 + .04 = ${f2(D.ZEV, 2)}; p = ${f3(D.PEV)}`,
  `train, dropout .2: mask ${v2(D.EM, 2)} (assumed)`,
  `z = .75 + 0 − .80 + .05 = ${f2(D.ZTR, 2)}; p = ${f3(D.PTR)}`,
  `same input and weights, two answers`,
  `validate with model.eval() and no_grad, then model.train()`,
  `LayerNorm keeps no batch statistics: same in both modes`,
];
export const t11g = [
  `trained net, seed 1, validation loss`,
  `dropout off: ${f3(B.evalOff)}; left on (mean of 50 masks): ${f3(B.evalOn)}`,
  `10 seeds: off ${f3(D.R.multi.off)}, on ${f3(D.R.multi.on)}`,
  `worse with dropout on in ${D.R.multi.onWorse} of 10 seeds`,
  `with it on the number also changes on every call`,
];

/* ================= 12. recap ================= */
export const t12 = [
  `clip: |g| ${f2(D.GN0, 2)} → 1.00; fired ${B.clipped} times on clean batches`,
  `AdamW: step 1 is ±lr whatever the scale; decay is applied to w`,
  `memory: ${D.BPP} B a weight: ${gbs(D.NM * D.BPP)} for 100M`,
  `bf16 keeps range; the update lives in an fp32 copy`,
  `depth: pre-norm block-1 gradient ${f2(dl('pre', 0), 2)} against ${D.sc(dl('sigmoid', 0))}`,
  `eval: dropout off, no_grad`,
];
void nt;
export const ALL_ROWS = { t1h, t1g, t2h, t2g, t3h, t3g, t4h, t4g, t5h, t5g, t6h, t6g, t7h, t7g, t8h, t8g, t9h, t9g, t10h, t10g, t11h, t11g, t12 };
