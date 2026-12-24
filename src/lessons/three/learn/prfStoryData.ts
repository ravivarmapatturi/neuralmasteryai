/**
 * Every number in the prompt / RAG / fine-tune lesson.
 * Typed in and labelled where shown (ASSUMED): the 100-ticket error analysis, token counts of a system prompt, ticket, answer, shot and chunk, the per-token prices of a hosted
 * model, the GPU rent and its capacity, the labelling and training prices, the latency figures, the six-chunk topic table and the eight-question relevance table.
 * Computed here: every token total, price per call and per 1000 calls, break-even volume, monthly bill, latency sum, cosine, ranking, recall@k and update cost.
 * Baked by scripts/gen-prf-runs.ts into prfRuns.json: 8 seeded worlds (prfSim.ts) with a knowledge task and a style task under prompt, RAG, fine-tuning and RAG + fine-tuning.
 */
import RUNS from './prfRuns.json';
import { readerP, NF, NUPD } from './prfSim.ts';

export { readerP, NF, NUPD, RUNS };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number) => f2(v, 2).replace(/0+$/, '').replace(/\.$/, '');
export const usd = (v: number, d = 2) => `$${v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
export const u5 = (v: number) => `$${v.toFixed(5)}`;
/** a mean from the baked runs as a percent, and its spread across the 8 worlds */
export const mp = (o: { m: number; sd: number }, d = 0) => pc(o.m, d);
export const sdp = (o: { m: number; sd: number }) => `±${f2(o.sd * 100, 0)}`;

/* ================= 1. diagnose: error analysis on 100 tickets ================= */
/** ASSUMED: a 100-ticket evaluation of the support assistant, each failure tagged by hand */
export const EV = { n: 100, fact: 17, format: 8, other: 3 };
export const EV_FAIL = EV.fact + EV.format + EV.other;
export const EV_PASS = EV.n - EV_FAIL;
export const EV_IF_FACT = EV_PASS + EV.fact;
export const EV_IF_FMT = EV_PASS + EV.format;
export const EV_IF_BOTH = EV_PASS + EV.fact + EV.format;

/* ================= 2. prompting: tokens and price per call ================= */
/** ASSUMED prices of a hosted large model, dollars per million tokens */
export const PRICE = { inp: 3, out: 12 };
/** ASSUMED token counts: system prompt, the ticket, the answer, one worked example (a 50-token ticket and a 90-token reply), one retrieved chunk */
export const TOK = { sys: 150, ticket: 80, answer: 120, shot: 140, chunk: 120 };
export const callIn = (shots: number, chunks = 0) => TOK.sys + shots * TOK.shot + TOK.ticket + chunks * TOK.chunk;
export const costIn = (n: number) => (n * PRICE.inp) / 1e6;
export const costOut = (n: number) => (n * PRICE.out) / 1e6;
export const apiCall = (inTok: number) => costIn(inTok) + costOut(TOK.answer);
export const SH6 = 6;
export const P_IN6 = callIn(SH6);

/* ================= 3. RAG: the cosine of one question against six chunks ================= */
export const AX = ['billing', 'shipping', 'account'];
/** ASSUMED: a topic score on three axes for the question "my parcel is late, can I get money back?" and for six chunks of the help centre */
export const Q3 = [2, 2, 0];
export const CH = [
  { n: 'refund window', v: [3, 0, 0] }, { n: 'late-parcel pay-out', v: [1, 3, 0] }, { n: 'delivery times', v: [0, 3, 1] },
  { n: 'reset a password', v: [0, 0, 3] }, { n: 'refund to a card', v: [3, 1, 1] }, { n: 'change an email', v: [0, 0, 2] },
];
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const norm = (a: number[]) => Math.sqrt(dot(a, a));
export const cosv = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b));
export const CH_DOT = CH.map((c) => dot(Q3, c.v));
export const CH_NORM = CH.map((c) => norm(c.v));
export const Q3_NORM = norm(Q3);
export const CH_COS = CH.map((c) => cosv(Q3, c.v));
export const CH_RANK = CH.map((_, i) => i).sort((a, b) => CH_COS[b] - CH_COS[a] || a - b);
export const GOLD3 = 1;
export const K3 = 3;
export const CTX3 = K3 * TOK.chunk;
export const RAG_IN3 = callIn(SH6, K3);

/* ================= 4. recall@k from a relevance table, context tokens and price ================= */
/** ASSUMED: for eight test questions, the rank the right chunk got in a retrieval */
export const REL = [1, 1, 2, 1, 3, 1, 5, 2];
export const recallAt = (k: number) => REL.filter((r) => r <= k).length / REL.length;
export const RK = [1, 2, 3, 5];
export const READ3 = readerP(3);
export const RAG_PRICE = (k: number) => apiCall(callIn(SH6, k));

/* ================= 5. fine-tuning: what it costs, and how much data ================= */
/** ASSUMED: 2,000 labelled examples of 250 tokens, 3 passes, a trainer that charges $8 per million tokens, 2 minutes of staff time per example at $30 an hour */
export const FT = { n: 2000, tok: 250, epochs: 3, perM: 8, minPer: 2, wage: 30 };
export const FT_TOKENS = FT.n * FT.tok * FT.epochs;
export const FT_TRAIN = (FT_TOKENS * FT.perM) / 1e6;
export const FT_HOURS = (FT.n * FT.minPer) / 60;
export const FT_LABEL = FT_HOURS * FT.wage;
export const FT_ONE = FT_TRAIN + FT_LABEL;
export const AMORT_M = 12;
export const FT_AMORT = FT_ONE / AMORT_M;
/** ASSUMED: one rented GPU for the month, and the queries per second it serves */
export const GPU = { hourly: 1.8, hours: 730, qps: 2 };
export const GPU_MONTH = GPU.hourly * GPU.hours;
export const GPU_CAP = GPU.qps * 3600 * GPU.hours;
export const INDEX_M = 50;

/* ================= 6. cost per 1000 queries and break-even ================= */
export type Path = { k: 'P' | 'R' | 'F' | 'B'; name: string; short: string; fixed: number; per: number; inTok: number };
export const PATHS: Path[] = [
  { k: 'P', name: 'prompt + 6 shots', short: 'prompt', fixed: 0, per: apiCall(callIn(SH6)), inTok: callIn(SH6) },
  { k: 'R', name: 'RAG + 6 shots', short: 'RAG', fixed: INDEX_M, per: apiCall(callIn(SH6, K3)), inTok: callIn(SH6, K3) },
  { k: 'F', name: 'fine-tuned small model', short: 'fine-tune', fixed: GPU_MONTH + FT_AMORT, per: 0, inTok: callIn(0) },
  { k: 'B', name: 'RAG + fine-tuned', short: 'RAG + FT', fixed: GPU_MONTH + FT_AMORT + INDEX_M, per: 0, inTok: callIn(0, K3) },
];
export const [PP, PR, PF, PB] = PATHS;
export const monthly = (p: Path, v: number) => p.fixed + p.per * v;
export const per1000 = (p: Path, v: number) => (monthly(p, v) / v) * 1000;
/** the volume above which the fixed-rent path is cheaper than the pay-per-token path */
export const breakEven = (pay: Path, rent: Path) => (rent.fixed - pay.fixed) / (pay.per - rent.per);
export const BE_PF = breakEven(PP, PF);
export const BE_RB = breakEven(PR, PB);
export const V_EX = 500000;
export const VOLS = [50000, 150000, 300000, 500000, 1000000];
export const cheapest = (v: number) => PATHS.reduce((a, b) => (monthly(b, v) < monthly(a, v) ? b : a));

/* ================= 7. latency ================= */
/** ASSUMED: network and queue wait, prompt reading speed, and time per written token for a hosted large model and for a small self-hosted one; and a vector search */
export const LAT = { api: { over: 250, prefill: 4000, dec: 20 }, small: { over: 30, prefill: 10000, dec: 8 }, retr: 40 };
export const latOf = (p: Path) => {
  const m = p.k === 'P' || p.k === 'R' ? LAT.api : LAT.small, retr = p.k === 'R' || p.k === 'B' ? LAT.retr : 0, read = (p.inTok / m.prefill) * 1000, first = m.over + retr + read, write = TOK.answer * m.dec;
  return { over: m.over, retr, read, first, write, total: first + write };
};

/* ================= 8. freshness: one rule changes ================= */
/** ASSUMED: the refund window goes from 30 to 14 days on a Tuesday; 20 new examples to write; 2 hours to evaluate and deploy; and a request mix of 200 a day, 6% on that rule */
export const UPD = { old: 30, now: 14, newEx: 20, deployH: 2, perDay: 200, share: 0.06, retrainEveryDays: 7, daysLeft: 4, promptEditH: 0.25, reindexH: 0.1 };
export const UPD_FT_LABEL_H = (UPD.newEx * FT.minPer) / 60;
export const UPD_FT_TRAIN_H = 1;
export const UPD_FT_H = UPD_FT_LABEL_H + UPD_FT_TRAIN_H + UPD.deployH;
export const UPD_FT_COST = UPD_FT_LABEL_H * FT.wage + FT_TRAIN;
export const UPD_STALE = UPD.perDay * UPD.share * UPD.daysLeft;
export const UPD_RAG_TOK = TOK.chunk;

/* ================= 9-12. the seeded experiment ================= */
export const M = RUNS.main;
export const SEEDS = RUNS.seeds;
export const EX = RUNS.example;
export const KS_ = RUNS.ks_;
export const KLIST: number[] = RUNS.ks;
export const EXS = RUNS.exSweep, EXL: number[] = RUNS.ex;
export const NSS = RUNS.nsSweep, NSL: number[] = RUNS.ns;
export const EPS = RUNS.epSweep, EPL: number[] = RUNS.eps;
export const RPS = RUNS.rpSweep, RPL: number[] = RUNS.replay;
export const SH_RES = RUNS.shots, SH_LIST: number[] = RUNS.shotList;
export const CHANCE = 1 / 6;
