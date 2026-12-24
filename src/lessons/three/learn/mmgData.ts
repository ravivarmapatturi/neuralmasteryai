/**
 * Every number in the multimodal-and-generative-models lesson.
 * Typed in and labelled where shown (assumed): the image and prompt sizes, the 7B-class language-model shape, the tiny projector weights, the model sizes of the two-stage example,
 * the three image and caption vectors, the batch and device counts, the action values and rates, the decode speeds, the confidence of the masked-text example.
 * Computed here: every patch count, byte total, cosine, softmax, loss, quantisation error, noise-schedule value and amplification factor. Baked by scripts/gen-mmg-runs.ts into
 * mmgRuns.json: 10 seeded contrastive-training worlds (temperature and batch size) and 10 seeded sampling runs of an ideal denoiser (few steps, guidance), all with mmgSim.ts.
 */
import RUNS from './mmgRuns.json';
import { abar, x0Hat } from './mmgSim.ts';
import { sum, smx } from './tembStoryData';

export { f2, f3, f4, nt, pc, ci, sum } from './tembStoryData';
export { abar };
export const dot = (a: number[], b: number[]) => sum(a.map((x, i) => x * b[i]));
export const nrm = (a: number[]) => Math.sqrt(dot(a, a));
export const unit = (a: number[]) => a.map((x) => x / nrm(a));

/* ================= 1. pixels to tokens ================= */
export const IMG = 336, PATCH = 14, SIDE = IMG / PATCH, N_IMG = SIDE * SIDE, TXT = 20, PROMPT = N_IMG + TXT, SHARE = N_IMG / PROMPT, PIX_PATCH = PATCH * PATCH * 3;
export const SIDES = [224, 336, 448, 672].map((px) => ({ px, side: px / PATCH, n: (px / PATCH) ** 2 }));

/* ================= 2. resolution and tiling ================= */
export const TILE = 336, BIG = 672, TILE_GRID = (BIG / TILE) ** 2, TILES = TILE_GRID + 1, TILE_TOK = TILES * N_IMG, TILED_PROMPT = TILE_TOK + TXT;
export const LAYERS = 32, DMODEL = 4096, KV_BYTES = 2 * LAYERS * DMODEL * 2; // keys and values, 32 layers, width 4096, 2 bytes a number (assumed 7B-class shape)
export const MERGE = 4, MERGED_TILE = N_IMG / MERGE, MERGED_PROMPT = TILES * MERGED_TILE + TXT;
export const SINGLE_BIG_PROMPT = SIDES[3].n + TXT;
export const CASES = [
  { name: '336 px, one view', n: PROMPT },
  { name: '672 px, one view', n: SINGLE_BIG_PROMPT },
  { name: '672 px, 5 tiles', n: TILED_PROMPT },
  { name: '5 tiles, 2×2 merged', n: MERGED_PROMPT },
].map((c) => ({ ...c, pairs: c.n * c.n, kv: c.n * KV_BYTES }));
export const MIB = 1024 ** 2, GIB = 1024 ** 3;

/* ================= 3. the projector ================= */
export const PV = [0.5, -1.0, 2.0];
export const PW1 = [[1, 0, -1, 0.5], [0, 1, 1, -0.5], [0.5, -1, 0, 1]];
export const PW2 = [[1, 0, 1, 0], [0, 1, 0, -1], [-1, 0, 1, 1], [0.5, 0.5, 0, 1]];
export const PH = [0, 1, 2, 3].map((j) => sum(PV.map((v, i) => v * PW1[i][j])));
export const PHR = PH.map((h) => Math.max(0, h));
export const PO = [0, 1, 2, 3].map((j) => sum(PHR.map((h, i) => h * PW2[i][j])));
export const DV = 1024, DLLM = 4096;
export const P1 = DV * DLLM + DLLM, P2 = DLLM * DLLM + DLLM, PROJ = P1 + P2;

/* ================= 4. two training stages ================= */
export const ENC = 300_000_000, LLM = 6_700_000_000, ALL = ENC + PROJ + LLM;
export const S1_TRAIN = PROJ, S2_TRAIN = PROJ + LLM, S1_SHARE = S1_TRAIN / ALL, S2_SHARE = S2_TRAIN / ALL;
export const STATE_B = 4 + 8; // gradient plus two Adam moments, 4 bytes each (assumed 32-bit)
export const S1_GB = (S1_TRAIN * STATE_B) / 1e9, S2_GB = (S2_TRAIN * STATE_B) / 1e9;

/* ================= 5. the contrastive grid ================= */
export const IMGV = [[0.9, 0.3, 0.1], [0.3, 0.8, 0.5], [0.1, 0.6, 0.8]].map(unit);
export const CAPV = [[1.0, 0.2, 0.2], [0.2, 0.9, 0.4], [0.2, 0.4, 0.9]].map(unit);
export const COS = IMGV.map((a) => CAPV.map((c) => dot(a, c)));
export const colOf = (m: number[][], j: number) => m.map((r) => r[j]);
export function lossAt(tau: number) {
  const Z = COS.map((r) => r.map((c) => c / tau)), RP = Z.map(smx), CP = [0, 1, 2].map((j) => smx(colOf(Z, j)));
  const rl = RP.map((p, i) => -Math.log(p[i])), cl = CP.map((p, j) => -Math.log(p[j]));
  return { Z, RP, CP, rl, cl, row: sum(rl) / 3, col: sum(cl) / 3, sym: (sum(rl) + sum(cl)) / 6 };
}
export const TAU0 = 0.07, G0 = lossAt(TAU0), G1 = lossAt(1);
export const NEWIMG = unit([0.8, 0.4, 0.3]), ZS = CAPV.map((c) => dot(NEWIMG, c)), ZS_BEST = ZS.indexOf(Math.max(...ZS));
export const TAU_HAND = [1, 0.5, 0.2, 0.07, 0.03].map((tau) => { const g = lossAt(tau); return { tau, p: g.RP[1][1], loss: g.sym, pull: (1 - g.RP[1][1]) / tau }; });

/* ================= 7. batch size ================= */
export const BIGB = 32768, BIGB_ENT = BIGB * BIGB, BIGB_BYTES = BIGB_ENT * 4, DEV = 256, SHARD_ROWS = BIGB / DEV, SHARD_ENT = SHARD_ROWS * BIGB, SHARD_BYTES = SHARD_ENT * 4;

/* ================= 8. robot actions ================= */
export const BINS = 256, BW = 2 / BINS, AV = 0.3721, A_IDX = Math.floor(((AV + 1) / 2) * BINS), A_CTR = -1 + (A_IDX + 0.5) * BW, A_ERR = Math.abs(AV - A_CTR), A_MAX = BW / 2;
export const ACT_DIMS = 14, ACT_HZ = 50, ACT_TPS = ACT_DIMS * ACT_HZ, DEC_TPS = 30, ACT_SLOW = ACT_TPS / DEC_TPS;
export const FM_X0 = -0.8, FM_STEPS = 4, FM_V = AV - FM_X0, FM_PATH = Array.from({ length: FM_STEPS + 1 }, (_, k) => FM_X0 + (FM_V * k) / FM_STEPS);
export const CHUNK = 50, CHUNK_NUMS = CHUNK * ACT_DIMS, FM_PASSES = 10;

/* ================= 9 and 10. forward diffusion and recovery ================= */
export const DT = [0, 100, 250, 500, 750, 999].map((t) => ({ t, ab: abar[t], sa: Math.sqrt(abar[t]), sb: Math.sqrt(1 - abar[t]), snr: abar[t] / (1 - abar[t]), amp: Math.sqrt(1 - abar[t]) / Math.sqrt(abar[t]) }));
export const X0 = [0.8, -0.5, 0.3, 1.0], EPS = [0.1, 1.2, -0.7, 0.4], T5 = DT.find((d) => d.t === 500)!;
export const XT = X0.map((x, i) => T5.sa * x + T5.sb * EPS[i]);
export const REC_OK = XT.map((x, i) => (x - T5.sb * EPS[i]) / T5.sa);
export const REC_BAD = XT.map((x, i) => (x - T5.sb * 0.9 * EPS[i]) / T5.sa);
export const REC_ERR = REC_BAD.map((v, i) => v - X0[i]);

/* ================= 11. guidance ================= */
export const G_X = 0.5, G_T = 500;
export const G_AB = abar[G_T], G_SA = Math.sqrt(G_AB), G_SB = Math.sqrt(1 - G_AB);
export const G_EU = (G_X - G_SA * x0Hat(G_X, G_T, false)) / G_SB, G_EC = (G_X - G_SA * x0Hat(G_X, G_T, true)) / G_SB;
export const G_W = [0, 1, 3, 7].map((w) => { const e = G_EU + w * (G_EC - G_EU); return { w, e, x0: (G_X - G_SB * e) / G_SA }; });

/* ================= 12. autoregressive against diffusion ================= */
export const LAT = 1024, DSTEPS = 50, AR_EVALS = LAT, DF_EVALS = LAT * DSTEPS, AR_MS = 20, DF_MS = 60, AR_SEC = (LAT * AR_MS) / 1000, DF_SEC = (DSTEPS * DF_MS) / 1000;
export const TXTL = 12, MSTEPS = 4, PER_STEP = TXTL / MSTEPS, PAR_MISMATCH = 2 * 0.5 * 0.5;

/* ================= baked runs ================= */
type MS = { m: number; sd: number };
export const SEEDS = RUNS.seeds as number, K_CONCEPTS = RUNS.K as number, CHANCE = 1 / K_CONCEPTS, RUN_STEPS = RUNS.batchSteps as number, N_SAMPLES = RUNS.n as number;
export const R_TAU = RUNS.tau as unknown as { tau: number; acc: MS; loss: MS }[];
export const R_BATCH = RUNS.batch as unknown as { B: number; acc: MS; loss: MS }[];
export const R_STEPS = RUNS.steps as unknown as { S: number; onMode: MS; between: MS; absMean: MS }[];
export const R_CFG = RUNS.cfg as unknown as { w: number; plus: MS; over: MS; mean: MS; sdPlus: MS; sd: MS }[];
