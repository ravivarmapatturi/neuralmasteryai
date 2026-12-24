/**
 * Every number in the fine-tuning-embedding-models lesson.
 * Typed in and labelled where shown (assumed): the log and FAQ counts of the pair-building example, the synthetic-query counts, the cosines of the two tiny loss batches,
 * the labels of the regression example, the corpus size, throughput and ingest rate of the re-index example, the document counts of the BM25 example, the per-pair rerank time.
 * Computed here: every stage count, softmax, loss, probability, byte total, time and idf. Baked by scripts/gen-ftemb-runs.ts into ftembRuns.json: 10 seeded tiny text worlds
 * (a general model adapted to unseen topics with four recipes, recall after every epoch, a memorisation check, a BM25 baseline), all with the simulator in ftembSim.ts.
 */
import RUNS from './ftembRuns.json';
import { rng } from './bandSim.ts';
import { shuffle } from './tembSim.ts';
import { sum, smx } from './tembStoryData';

export { f2, f3, f4, nt, pc, ci, sum, vec } from './tembStoryData';

/* ================= 1. pairs from your own data ================= */
/** assumed counts for one support-search log and one FAQ page */
export const LOG = { searches: 1200, noClick: 210, repeats: 280, bounces: 90 };
export const LOG_KEPT = LOG.searches - LOG.noClick - LOG.repeats - LOG.bounces;
export const LOG_STAGES = [LOG.searches, LOG.searches - LOG.noClick, LOG.searches - LOG.noClick - LOG.repeats, LOG_KEPT];
export const FAQ = { entries: 140, already: 25 };
export const FAQ_NEW = FAQ.entries - FAQ.already;
export const PAIRS = LOG_KEPT + FAQ_NEW;
export const WRONG_RATE = 0.08;
export const WRONG_N = Math.round(WRONG_RATE * LOG_KEPT);

/* ================= 2. synthetic queries ================= */
export const SYN = { passages: 300, perPassage: 4, roundTrip: 864, dedup: 760 };
export const SYN_RAW = SYN.passages * SYN.perPassage;
export const SYN_RT_RATE = SYN.roundTrip / SYN_RAW, SYN_DD_RATE = SYN.dedup / SYN.roundTrip, SYN_ALL_RATE = SYN.dedup / SYN_RAW;
export const SYN_TOTAL = PAIRS + SYN.dedup;

/* ================= 3. multiple-negatives ranking loss on 3 pairs ================= */
export const M_TAU = 0.05;
export const M_COS = [[0.7, 0.62, 0.1], [0.45, 0.66, 0.2], [0.05, 0.15, 0.58]];
export const M_Z = M_COS.map((r) => r.map((c) => c / M_TAU));
export const M_P = M_Z.map(smx);
export const M_LOSS = M_P.map((p, i) => -Math.log(p[i]));
export const M_MEAN = sum(M_LOSS) / M_LOSS.length;
/** the same grid read down each column: the document must pick its own query */
export const M_COLP = [0, 1, 2].map((j) => smx(M_Z.map((r) => r[j])));
export const M_COLLOSS = M_COLP.map((p, j) => -Math.log(p[j]));
export const M_SYM = (M_MEAN + sum(M_COLLOSS) / 3) / 2;
export const M_UNIFORM = Math.log(3);
export const M_PUSH0 = M_P[0].map((p, j) => (j === 0 ? p - 1 : p));

/* ================= 4. duplicates in a batch ================= */
export const DUP_ROW = [0.7, 0.7, 0.15, 0.05];
export const DUP_CLEAN = [0.7, 0.3, 0.15, 0.05];
const lossRow = (c: number[]) => { const p = smx(c.map((x) => x / M_TAU)); return { p, loss: -Math.log(p[0]) }; };
export const DUP = lossRow(DUP_ROW), CLEAN = lossRow(DUP_CLEAN);
export const DUP_FLOOR = Math.log(2);
/** exact chance that a random batch of b pairs has no two pairs from the same passage: 750 pairs, 250 passages, 3 pairs each */
export const DB = { pairs: 750, passages: 250, per: 3 };
export const noDup = (b: number) => { let p = 1; for (let i = 0; i < b; i++) p *= (DB.per * (DB.passages - i)) / (DB.pairs - i); return p; };
export const DUP_B = [4, 8, 16, 32].map((b) => ({ b, p: noDup(b) }));

/* ================= 5. regression and ordering loss ================= */
export const R_LAB = [0.9, 0.7, 0.4, 0.1];
export const R_SCALE = 20;
export const R_A = [0.8, 0.55, 0.6, 0.2], R_B = [0.6, 0.45, 0.3, 0.1];
export const R_PAIRS: [number, number][] = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (R_LAB[i] > R_LAB[j]) R_PAIRS.push([i, j]);
export const mse = (c: number[]) => sum(c.map((x, i) => (x - R_LAB[i]) ** 2)) / c.length;
export const cosentTerms = (c: number[]) => R_PAIRS.map(([i, j]) => Math.exp(R_SCALE * (c[j] - c[i])));
export const cosent = (c: number[]) => Math.log(1 + sum(cosentTerms(c)));
export const R_RES = [R_A, R_B].map((c) => ({ c, diffs: c.map((x, i) => x - R_LAB[i]), mse: mse(c), terms: cosentTerms(c), loss: cosent(c) }));
export const R_BAD = R_PAIRS.findIndex(([i, j]) => R_A[j] > R_A[i]);

/* ================= 6. forgetting guards (seeded runs) ================= */
type MS = { m: number; sd: number };
type Rec = { id: string; name: string; lr: number; mix: boolean; dom: MS[]; gen: MS[]; trainDom: MS; testDom: MS };
export const SEEDS = RUNS.seeds as number, EPOCHS = RUNS.epochs as number, EPOCH_STEPS = RUNS.epochSteps as number;
export const REC = RUNS.recipes as unknown as Rec[];
export const [HOT, HOTMIX, COOL, COOLMIX] = REC;
export const BASE = RUNS.base as unknown as { dom: MS; gen: MS; all: MS };
export const BM25 = RUNS.bm25 as unknown as { all: MS; dom: MS; gen: MS };
export const FT_ALL = RUNS.ftAll as MS, SCRATCH_ALL = RUNS.scratchAll as MS;
export const PAIRS_PER_EPOCH = 240, BATCH_PAIRS = 12;
/** the worst general recall a recipe reaches and the epoch of it */
export const worstGen = (r: Rec) => { const k = r.gen.reduce((b, x, i) => (x.m < r.gen[b].m ? i : b), 0); return { epoch: k, v: r.gen[k].m }; };

/* ================= 7. evaluation set and leakage ================= */
/** 20 pairs from 5 passages, 4 questions each: pair i belongs to passage floor(i / 4) */
export const LK = { pairs: 20, passages: 5, per: 4, testPairs: 5 };
const lr = rng(7);
export const LK_ORDER = shuffle(lr, LK.pairs);
export const LK_TEST = LK_ORDER.slice(0, LK.testPairs).sort((a, b) => a - b);
const passOf = (i: number) => Math.floor(i / LK.per);
export const LK_TRAIN_PASSAGES = new Set(LK_ORDER.slice(LK.testPairs).map(passOf));
export const LK_LEAKED = LK_TEST.filter((i) => LK_TRAIN_PASSAGES.has(passOf(i)));
const gr = rng(11);
export const LK_GROUP_PASSAGE = shuffle(gr, LK.passages)[0];
export const LK_GROUP_TEST = Array.from({ length: LK.pairs }, (_, i) => i).filter((i) => passOf(i) === LK_GROUP_PASSAGE);
export const LK_GROUP_LEAKED = LK_GROUP_TEST.filter((i) => Array.from({ length: LK.pairs }, (_, k) => k).filter((k) => !LK_GROUP_TEST.includes(k)).some((k) => passOf(k) === passOf(i)));
/** how precisely a test set of n queries measures recall p: 95% half-width (normal approximation) */
export const halfWidth = (p: number, n: number) => 1.96 * Math.sqrt((p * (1 - p)) / n);
export const EV = { n: 150, p: 0.6 };
export const EV_HW = halfWidth(EV.p, EV.n);
export const EV_N_FOR = (hw: number, p = EV.p) => Math.ceil((1.96 ** 2 * p * (1 - p)) / (hw * hw));

/* ================= 8. re-indexing plan and cost ================= */
export const RI = { docs: 2_000_000, rate: 400, gpus: 4, dim: 768, bytes: 4, ingestPerMin: 40, sampleQueries: 500 };
export const RI_SEC = RI.docs / RI.rate, RI_MIN = RI_SEC / 60, RI_GPU_H = RI_SEC / 3600;
export const RI_MIN_PAR = RI_MIN / RI.gpus;
export const RI_VEC_BYTES = RI.dim * RI.bytes;
export const RI_GB = (RI.docs * RI_VEC_BYTES) / 1e9, RI_GB_DUAL = 2 * RI_GB, RI_GB_INT8 = (RI.docs * RI.dim) / 1e9;
export const RI_CATCHUP = Math.round(RI_MIN * RI.ingestPerMin);
export const RI_CATCHUP_SEC = RI_CATCHUP / RI.rate;

/* ================= 9. when not to fine-tune ================= */
export const BM = { n: 2000, dfRare: 3, dfCommon: 900, k1: 1.2 };
export const bmIdf = (df: number) => Math.log(1 + (BM.n - df + 0.5) / (df + 0.5));
export const BM_RARE = bmIdf(BM.dfRare), BM_COMMON = bmIdf(BM.dfCommon);
export const BM_RATIO = BM_RARE / BM_COMMON;
export const RR = { candidates: 50, msPerPair: 6 };
export const RR_MS = RR.candidates * RR.msPerPair;
