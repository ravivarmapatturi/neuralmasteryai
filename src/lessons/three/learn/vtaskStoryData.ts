/**
 * Every number in the vision-tasks lesson. One tiny 8 x 8 scene (a cat and a ball) is used for every task, and everything
 * is computed here from it: boxes, IoU, anchors, NMS, AP, the per-pixel loss, Dice, the U-Net toy, keypoints, tracking, depth, embeddings.
 * Two stand-ins are labelled on screen as such: the "network output" for segmentation (a blurred copy of the true mask) and the
 * 2-number embeddings of the last step. Nothing else is typed in except inputs (logits, scores, offsets).
 */
export type Box = [number, number, number, number];
type P2 = [number, number];
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const n2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) || r === 0 ? 0 : r).toFixed(d).replace('-', '−'); };
export const n3 = (v: number) => n2(v, 3);

/* ================= the scene ================= */
export const W = 8;
const ART = ['........', '..CCC...', '.CCCCC..', '.CCCCC..', '..CCC.BB', '......BB', '........', '........'];
export const CLASSES = ['background', 'cat', 'ball'];
export const MASK: number[][] = ART.map((r) => [...r].map((ch) => (ch === 'C' ? 1 : ch === 'B' ? 2 : 0)));
export const countOf = (m: number[][], k: number) => m.flat().filter((v) => v === k).length;
export const bboxOf = (m: number[][], k: number): Box => {
  let x0 = 99, y0 = 99, x1 = -1, y1 = -1;
  m.forEach((row, i) => row.forEach((v, j) => { if (v === k) { x0 = Math.min(x0, j); y0 = Math.min(y0, i); x1 = Math.max(x1, j + 1); y1 = Math.max(y1, i + 1); } }));
  return [x0, y0, x1, y1];
};
export const CAT_BOX = bboxOf(MASK, 1), BALL_BOX = bboxOf(MASK, 2);
export const area = (b: Box) => (b[2] - b[0]) * (b[3] - b[1]);
export function iouParts(a: Box, b: Box) {
  const ix0 = Math.max(a[0], b[0]), iy0 = Math.max(a[1], b[1]), ix1 = Math.min(a[2], b[2]), iy1 = Math.min(a[3], b[3]);
  const iw = Math.max(0, ix1 - ix0), ih = Math.max(0, iy1 - iy0), inter = iw * ih, aa = area(a), ab = area(b), uni = aa + ab - inter;
  return { box: [ix0, iy0, ix1, iy1] as Box, iw, ih, inter, aa, ab, uni, iou: uni ? inter / uni : 0 };
}
export const iou = (a: Box, b: Box) => iouParts(a, b).iou;
export const softmax = (z: number[]) => { const e = z.map(Math.exp), s = e.reduce((a, b) => a + b, 0); return { e, s, p: e.map((v) => v / s) }; };

/* ---------- 1. the four tasks ---------- */
export const CLS_Z = [2.2, 0.9, -0.3];
export const CLS = softmax(CLS_Z);
export const KP_NAMES = ['left ear', 'right ear', 'nose'];
export const KP_GT: P2[] = [[2.5, 1.5], [4.5, 1.5], [3.6, 3.4]];
export const TASKS = {
  px: W * W, cat: countOf(MASK, 1), ball: countOf(MASK, 2), bg: countOf(MASK, 0),
  clsOut: CLS_Z.length, detOut: 2 * (4 + CLASSES.length - 1 + 1), segOut: W * W * CLASSES.length, kpOut: KP_GT.length * 2,
};
// detection output per object: 4 box numbers + 3 class scores (background, cat, ball)
TASKS.detOut = 2 * (4 + 3);

/* ---------- 2. IoU ---------- */
export const PRED: Box = [2, 2, 7, 6];
export const IOU1 = iouParts(CAT_BOX, PRED);
export const SHIFT = [0, 1, 2, 3, 4, 5].map((dx) => ({ dx, box: [CAT_BOX[0] + dx, CAT_BOX[1], CAT_BOX[2] + dx, CAT_BOX[3]] as Box, ...iouParts(CAT_BOX, [CAT_BOX[0] + dx, CAT_BOX[1], CAT_BOX[2] + dx, CAT_BOX[3]]) }));
export const CANDS: { name: string; box: Box; iou: number }[] = ([['A', [1, 1, 6, 5]], ['B', [2, 1, 7, 5]], ['C', [2, 2, 7, 6]], ['D', [4, 3, 8, 7]]] as [string, Box][]).map(([name, box]) => ({ name, box, iou: iou(CAT_BOX, box) }));

/* ---------- 3. anchors and box regression ---------- */
export type Anchor = { id: number; cx: number; cy: number; w: number; h: number; box: Box; best: number; gt: number };
export const SHAPES: P2[] = [[2, 2], [4, 4], [6, 4]];
export const GTS: Box[] = [CAT_BOX, BALL_BOX];
export const ANCHORS: Anchor[] = [];
for (const cy of [1, 3, 5, 7]) for (const cx of [1, 3, 5, 7]) for (const [w, h] of SHAPES) {
  const box: Box = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], v = GTS.map((g) => iou(g, box));
  ANCHORS.push({ id: ANCHORS.length, cx, cy, w, h, box, best: Math.max(...v), gt: v.indexOf(Math.max(...v)) });
}
export const POS_T = 0.5;
export const N_POS = ANCHORS.filter((a) => a.best >= POS_T).length, N_ANCH = ANCHORS.length;
export const POS_CAT = ANCHORS.filter((a) => a.best >= POS_T && a.gt === 0).length, POS_BALL = N_POS - POS_CAT;
export const AWORK = ANCHORS.find((a) => a.cx === 3 && a.cy === 3 && a.w === 4 && a.h === 4)!;
const ctr = (b: Box) => ({ cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, w: b[2] - b[0], h: b[3] - b[1] });
export const GC = ctr(CAT_BOX);
export const ENC = { t: [(GC.cx - AWORK.cx) / AWORK.w, (GC.cy - AWORK.cy) / AWORK.h, Math.log(GC.w / AWORK.w), Math.log(GC.h / AWORK.h)] };
export const TH: number[] = [0.05, 0.1, 0.1, -0.1];
const sl1 = (d: number) => (Math.abs(d) < 1 ? 0.5 * d * d : Math.abs(d) - 0.5);
export const DIFF = TH.map((v, i) => v - ENC.t[i]);
export const SL1 = DIFF.map(sl1);
export const DEC = { cx: AWORK.cx + TH[0] * AWORK.w, cy: AWORK.cy + TH[1] * AWORK.h, w: AWORK.w * Math.exp(TH[2]), h: AWORK.h * Math.exp(TH[3]) };
export const DECBOX: Box = [DEC.cx - DEC.w / 2, DEC.cy - DEC.h / 2, DEC.cx + DEC.w / 2, DEC.cy + DEC.h / 2];
export const DEC_IOU = iou(CAT_BOX, DECBOX), ANCH_IOU = iou(CAT_BOX, AWORK.box);
export const DEC_BACK = { cx: AWORK.cx + ENC.t[0] * AWORK.w, w: AWORK.w * Math.exp(ENC.t[2]) };

/* ---------- 4. non-max suppression ---------- */
export type Det = { id: string; box: Box; s: number };
export const DETS: Det[] = [
  { id: 'a', box: [1, 1, 6, 5], s: 0.92 }, { id: 'b', box: [2, 1, 7, 5], s: 0.81 }, { id: 'c', box: [1, 2, 6, 6], s: 0.67 },
  { id: 'd', box: [6, 4, 8, 6], s: 0.88 }, { id: 'e', box: [6, 4, 8, 7], s: 0.55 }, { id: 'f', box: [0, 0, 2, 2], s: 0.12 },
];
export const S_MIN = 0.3, NMS_T = 0.5;
export function nms(thr: number, smin = S_MIN) {
  const alive = DETS.filter((d) => d.s >= smin).sort((a, b) => b.s - a.s), rounds: { pick: Det; kills: { d: Det; iou: number }[]; keeps: { d: Det; iou: number }[] }[] = [], kept: Det[] = [];
  let rest = alive.slice();
  while (rest.length) {
    const pick = rest[0], others = rest.slice(1).map((d) => ({ d, iou: iou(pick.box, d.box) }));
    rounds.push({ pick, kills: others.filter((o) => o.iou > thr), keeps: others.filter((o) => o.iou <= thr) });
    kept.push(pick); rest = others.filter((o) => o.iou <= thr).map((o) => o.d);
  }
  return { rounds, kept, dropped: DETS.filter((d) => d.s < smin) };
}
export const NMS = nms(NMS_T);
export const NMS_SWEEP = [0.3, 0.5, 0.7, 0.9].map((t) => ({ t, kept: nms(t).kept.map((d) => d.id) }));

/* ---------- 5. one-stage vs two-stage: imbalance and focal loss ---------- */
export const NEG = N_ANCH - N_POS;
export const GAMMA = 2, P_EASY = 0.05, P_HARD = 0.3;
const ce = (p: number) => -Math.log(p);
export const FOC = {
  easyCE: ce(1 - P_EASY), easyFL: (P_EASY ** GAMMA) * ce(1 - P_EASY),
  hardCE: ce(P_HARD), hardFL: ((1 - P_HARD) ** GAMMA) * ce(P_HARD),
};
export const FOC_SUM = { negCE: NEG * FOC.easyCE, negFL: NEG * FOC.easyFL };
export const K_PROP = 4, SAMPLE = { pos: 1, neg: 3 };

/* ---------- 6. mean average precision ---------- */
export type RDet = { s: number; iou: number };
export const CAT_D: RDet[] = [{ s: 0.95, iou: 0.91 }, { s: 0.9, iou: 0.82 }, { s: 0.85, iou: 0.31 }, { s: 0.78, iou: 0.68 }, { s: 0.66, iou: 0.45 }, { s: 0.55, iou: 0.77 }, { s: 0.4, iou: 0.58 }];
export const CAT_GT = 6;
export const BALL_D: RDet[] = [{ s: 0.9, iou: 0.88 }, { s: 0.7, iou: 0.4 }, { s: 0.6, iou: 0.72 }];
export const BALL_GT = 3;
export function prTable(d: RDet[], gt: number, thr: number) {
  let tp = 0, fp = 0;
  const rows = d.map((x, i) => { const ok = x.iou >= thr; if (ok) tp++; else fp++; return { rank: i + 1, s: x.s, ok, tp, fp, p: tp / (tp + fp), r: tp / gt, pi: 0 }; });
  for (let i = rows.length - 1; i >= 0; i--) rows[i].pi = Math.max(rows[i].p, i + 1 < rows.length ? rows[i + 1].pi : 0);
  let ap = 0, prev = 0; const parts: { r0: number; r1: number; pi: number; area: number }[] = [];
  for (const r of rows) if (r.r > prev + 1e-12) { const a = (r.r - prev) * r.pi; parts.push({ r0: prev, r1: r.r, pi: r.pi, area: a }); ap += a; prev = r.r; }
  return { rows, ap, parts };
}
export const AP_CAT = prTable(CAT_D, CAT_GT, 0.5), AP_BALL = prTable(BALL_D, BALL_GT, 0.5);
export const MAP50 = (AP_CAT.ap + AP_BALL.ap) / 2;
export const THR10 = Array.from({ length: 10 }, (_, i) => 0.5 + 0.05 * i);
export const APT = THR10.map((t) => ({ t, cat: prTable(CAT_D, CAT_GT, t).ap, ball: prTable(BALL_D, BALL_GT, t).ap }));
export const MAP_COCO = APT.reduce((s, a) => s + (a.cat + a.ball) / 2, 0) / APT.length;
export const AP_AT = (t: number) => APT.find((a) => Math.abs(a.t - t) < 1e-9)!;

/* ---------- 7. semantic segmentation: a stand-in output and the per-pixel loss ---------- */
/** logits = SHARP * (3 x 3 mean of the one-hot mask) + bias: a blurred copy of the truth (cat channel shifted one pixel), a stand-in for a real network's output */
export const SHARP = 4, BIAS = [0.3, 0, 0];
/** the cat's channel is off by one pixel to the right (a realistic localisation error); the ball's channel is exact */
export const OFFSET = [0, 1, 0];
const blur = (k: number) => MASK.map((row, i) => row.map((_, j) => { let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const y = i + a, x = j + b - OFFSET[k]; if (y >= 0 && y < W && x >= 0 && x < W && MASK[y][x] === k) s++; } return s / 9; }));
const BL = [0, 1, 2].map(blur);
export const LOGIT = (i: number, j: number) => [0, 1, 2].map((k) => SHARP * BL[k][i][j] + BIAS[k]);
export const PROB = MASK.map((row, i) => row.map((_, j) => softmax(LOGIT(i, j)).p));
export const PREDM = PROB.map((row) => row.map((p) => p.indexOf(Math.max(...p))));
export const PIXLOSS = MASK.map((row, i) => row.map((y, j) => -Math.log(PROB[i][j][y])));
export const MEAN_CE = PIXLOSS.flat().reduce((a, b) => a + b, 0) / (W * W);
export const WORK_PX: P2 = [3, 1];
export const WP = (() => { const [i, j] = WORK_PX, z = LOGIT(i, j), sm = softmax(z), y = MASK[i][j]; return { z, ...sm, y, loss: -Math.log(sm.p[y]), blur: BL.map((b) => b[i][j] * 9) }; })();
export const CE_SUM = PIXLOSS.flat().reduce((a, b) => a + b, 0);
export const CE_BY_CLASS = [0, 1, 2].map((k) => { const v = PIXLOSS.flat().filter((_, n) => MASK.flat()[n] === k); return { k, n: v.length, mean: v.reduce((a, b) => a + b, 0) / v.length }; });
// two touching cats: semantic (class) mask vs instance ids
export const TWO_ART = ['........', '.AAABBB.', '.AAABBB.', '.AAABBB.', '........', '........', '........', '........'];
export const TWO_INST: number[][] = TWO_ART.map((r) => [...r].map((c) => (c === 'A' ? 1 : c === 'B' ? 2 : 0)));
export const TWO_SEM: number[][] = TWO_INST.map((r) => r.map((v) => (v ? 1 : 0)));
export function components(m: number[][]) {
  const seen = m.map((r) => r.map(() => false)); let n = 0;
  m.forEach((row, i) => row.forEach((v, j) => {
    if (!v || seen[i][j]) return; n++;
    const st = [[i, j]]; seen[i][j] = true;
    while (st.length) { const [y, x] = st.pop()!; for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = y + dy, b = x + dx; if (a >= 0 && a < W && b >= 0 && b < W && m[a][b] === v && !seen[a][b]) { seen[a][b] = true; st.push([a, b]); } } }
  }));
  return n;
}
export const TWO = { semPx: countOf(TWO_SEM, 1), semComps: components(TWO_SEM), instA: countOf(TWO_INST, 1), instB: countOf(TWO_INST, 2), instComps: components(TWO_INST) };

/* ---------- 8. Dice and IoU on masks ---------- */
export function maskStats(pred: number[][], gt: number[][], k: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  gt.forEach((row, i) => row.forEach((g, j) => { const p = pred[i][j] === k, t = g === k; if (p && t) tp++; else if (p) fp++; else if (t) fn++; else tn++; }));
  return { tp, fp, fn, tn, dice: tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : 1, iou: tp / (tp + fp + fn), acc: (tp + tn) / (W * W) };
}
export const DC = maskStats(PREDM, MASK, 1), DB = maskStats(PREDM, MASK, 2);
export const ALLBG = MASK.map((r) => r.map(() => 0));
export const DC_BG = maskStats(ALLBG, MASK, 1);
export const PIX_ACC_BG = TASKS.bg / (W * W);
export const SOFT = (() => {
  const p = PROB.map((r) => r.map((q) => q[1])), g = MASK.map((r) => r.map((v) => (v === 1 ? 1 : 0)));
  const pg = p.flat().reduce((s, v, n) => s + v * g.flat()[n], 0), sp = p.flat().reduce((a, b) => a + b, 0), sg = g.flat().reduce((a, b) => a + b, 0);
  return { pg, sp, sg, dice: (2 * pg) / (sp + sg), loss: 1 - (2 * pg) / (sp + sg) };
})();

/* ---------- 9. U-Net toy ---------- */
export const CATMASK = MASK.map((r) => r.map((v) => (v === 1 ? 1 : 0)));
export const POOL = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => Math.max(CATMASK[2 * i][2 * j], CATMASK[2 * i][2 * j + 1], CATMASK[2 * i + 1][2 * j], CATMASK[2 * i + 1][2 * j + 1])));
export const UP = CATMASK.map((r, i) => r.map((_, j) => POOL[i >> 1][j >> 1]));
export const UP_WRONG = UP.flat().filter((v, n) => v !== CATMASK.flat()[n]).length;
export const FIXED = UP.map((r, i) => r.map((v, j) => Math.min(v, CATMASK[i][j])));
export const FIX_WRONG = FIXED.flat().filter((v, n) => v !== CATMASK.flat()[n]).length;
export const UB: P2 = [0, 2]; // the 2 x 2 block (block row, block col) used by hand
export const UBLK = { cells: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => CATMASK[2 * UB[0] + a][2 * UB[1] + b]), pooled: POOL[UB[0]][UB[1]] };
export const CH = 16, K3 = 3;
export const CONV = { plain: K3 * K3 * CH * CH, skip: K3 * K3 * 2 * CH * CH };
export const LEVELS = [{ s: 8, c: 16 }, { s: 4, c: 32 }, { s: 2, c: 64 }];

/* ---------- 10. keypoints ---------- */
export const SIG = 1, HM_PRED: P2 = [3.8, 3.3];
const gk = (c: P2, x: number, y: number) => Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2) / (2 * SIG * SIG));
export const HM = MASK.map((row, i) => row.map((_, j) => gk(HM_PRED, j + 0.5, i + 0.5)));
export const HM_MAX = (() => { let b = { i: 0, j: 0, v: -1 }; HM.forEach((r, i) => r.forEach((v, j) => { if (v > b.v) b = { i, j, v }; })); return b; })();
export const HARD: P2 = [HM_MAX.j + 0.5, HM_MAX.i + 0.5];
export const WIN3 = (() => {
  const cells: { i: number; j: number; v: number }[] = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) cells.push({ i: HM_MAX.i + a, j: HM_MAX.j + b, v: HM[HM_MAX.i + a][HM_MAX.j + b] });
  const s = cells.reduce((t, c) => t + c.v, 0), x = cells.reduce((t, c) => t + c.v * (c.j + 0.5), 0) / s, y = cells.reduce((t, c) => t + c.v * (c.i + 0.5), 0) / s;
  return { cells, s, soft: [x, y] as P2 };
})();
const dist = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const NOSE = KP_GT[2];
export const ERR = { hard: dist(HARD, NOSE), soft: dist(WIN3.soft, NOSE), truth: dist(HM_PRED, NOSE) };
export const KP_PRED: P2[] = [[2.8, 1.7], [4.9, 1.9], WIN3.soft];
export const KP_VIS = [1, 0, 1], KAPPA = [0.25, 0.25, 0.35];
export const OBJ_AREA = area(CAT_BOX);
export const OKS = (() => {
  const rows = KP_GT.map((g, i) => { const d2 = (KP_PRED[i][0] - g[0]) ** 2 + (KP_PRED[i][1] - g[1]) ** 2, den = 2 * OBJ_AREA * KAPPA[i] ** 2; return { name: KP_NAMES[i], d2, den, e: Math.exp(-d2 / den), vis: KP_VIS[i] }; });
  const used = rows.filter((r) => r.vis > 0), oks = used.reduce((s, r) => s + r.e, 0) / used.length;
  return { rows, oks, used: used.length };
})();

/* ---------- 11. tracking and depth ---------- */
export const TRK: { name: string; box: Box }[] = [{ name: 'T1', box: [1, 1, 5, 5] }, { name: 'T2', box: [3, 1, 6, 5] }];
export const NDET: { name: string; box: Box }[] = [{ name: 'D1', box: [2, 1, 6, 5] }, { name: 'D2', box: [4, 1, 8, 5] }];
export const IOU_MIN = 0.3;
export const TM = TRK.map((t) => NDET.map((d) => iou(t.box, d.box)));
export const GREEDY = (() => {
  const pairs: [number, number][] = [[0, 0], [0, 1], [1, 0], [1, 1]].sort((a, b) => TM[b[0]][b[1]] - TM[a[0]][a[1]]) as [number, number][];
  const used = [new Set<number>(), new Set<number>()], out: [number, number][] = [];
  for (const [t, d] of pairs) if (!used[0].has(t) && !used[1].has(d)) { used[0].add(t); used[1].add(d); out.push([t, d]); }
  const ok = out.filter(([t, d]) => TM[t][d] >= IOU_MIN);
  return { all: out, ok, total: ok.reduce((s, [t, d]) => s + TM[t][d], 0) };
})();
export const OPTIMAL = (() => {
  const opts: [number, number][][] = [[[0, 0], [1, 1]], [[0, 1], [1, 0]]];
  const sc = opts.map((o) => ({ o, total: o.reduce((s, [t, d]) => s + TM[t][d], 0), ok: o.every(([t, d]) => TM[t][d] >= IOU_MIN) }));
  return sc.sort((a, b) => b.total - a.total)[0];
})();
export const FOCAL_PX = 700, BASE = 0.12;
export const depth = (d: number, B = BASE) => (FOCAL_PX * B) / d;
export const depthErr = (Z: number, B = BASE) => (Z * Z) / (FOCAL_PX * B);

/* ---------- 12. open vocabulary (2-number stand-in embeddings) ---------- */
export const REGION: P2 = [3, 1.2];
export const PROMPTS: { name: string; v: P2 }[] = [{ name: 'a photo of a cat', v: [4, 2] }, { name: 'a photo of a ball', v: [1, 4] }, { name: 'a photo of a dog', v: [4, 0.6] }];
export const NEWP = { name: 'a photo of a fox', v: [3.2, 1.9] as P2 };
export const TEMP = 10;
const cosv = (a: P2, b: P2) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b));
export const norm = (a: P2) => Math.hypot(a[0], a[1]);
export const COS = PROMPTS.map((p) => ({ ...p, dot: REGION[0] * p.v[0] + REGION[1] * p.v[1], cos: cosv(REGION, p.v) }));
export const OV = softmax(COS.map((c) => TEMP * c.cos));
export const COS2 = [...PROMPTS, NEWP].map((p) => ({ ...p, cos: cosv(REGION, p.v) }));
export const OV2 = softmax(COS2.map((c) => TEMP * c.cos));
/** a heatmap of the 8 x 8 grid with a gaussian peak at c (what a keypoint head is trained to output) */
export const heatOf = (c: P2) => MASK.map((row, i) => row.map((_, j) => gk(c, j + 0.5, i + 0.5)));
export const MAX_QUANT = Math.hypot(0.5, 0.5);
export const REGION_B: P2 = [1.2, 3.4];
export const OV_B = (() => { const c = PROMPTS.map((p) => ({ name: p.name, cos: cosv(REGION_B, p.v) })), s = softmax(c.map((x) => TEMP * x.cos)); return { c, p: s.p, best: s.p.indexOf(Math.max(...s.p)) }; })();
export const OV_A = { best: OV.p.indexOf(Math.max(...OV.p)) };
