/**
 * Running example for "training a classical ML model end to end": 24 customers of a phone company, two features
 * (tenure in months, support calls last quarter) and a label (churned or stayed). Everything below is computed:
 * the split, the scaling statistics (from the training rows only), a logistic regression trained by gradient
 * descent, validation accuracy for three regularization strengths, and one final test score.
 */
export interface Row { id: number; tenure: number; calls: number; churn: 0 | 1 }

/* deterministic pseudo-random numbers so the example never changes */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export const ROWS: Row[] = (() => {
  const r = rng(7);
  return Array.from({ length: 24 }, (_, i) => {
    const tenure = Math.round(2 + r() * 58);
    const calls = Math.round(r() * 9);
    // churn is likelier for new customers who call support a lot, with some noise
    const risk = 0.55 * (calls / 9) + 0.45 * (1 - tenure / 60) + (r() - 0.5) * 0.35;
    return { id: i + 1, tenure, calls, churn: (risk > 0.5 ? 1 : 0) as 0 | 1 };
  });
})();

/* train / validation / test split: shuffle once with a fixed seed, then 16 / 4 / 4 */
export const SPLIT = (() => {
  const r = rng(42);
  const idx = ROWS.map((_, i) => i).sort(() => r() - 0.5);
  return { train: idx.slice(0, 16), val: idx.slice(16, 20), test: idx.slice(20) };
})();
export const partOf = (i: number): 'train' | 'val' | 'test' => (SPLIT.train.includes(i) ? 'train' : SPLIT.val.includes(i) ? 'val' : 'test');

/* standardization statistics computed on the training rows only (no leakage) */
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const std = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) || 1; };
export const SCALE = (() => {
  const t = SPLIT.train.map((i) => ROWS[i]);
  return { tMean: mean(t.map((r) => r.tenure)), tStd: std(t.map((r) => r.tenure)), cMean: mean(t.map((r) => r.calls)), cStd: std(t.map((r) => r.calls)) };
})();
export const scaled = (r: Row): [number, number] => [(r.tenure - SCALE.tMean) / SCALE.tStd, (r.calls - SCALE.cMean) / SCALE.cStd];

/* logistic regression by batch gradient descent; returns the weights after every epoch */
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export function train(lambda: number, epochs = 60, lr = 0.5) {
  let w = [0, 0], b = 0;
  const hist: { w: number[]; b: number; loss: number }[] = [];
  const data = SPLIT.train.map((i) => ({ x: scaled(ROWS[i]), y: ROWS[i].churn }));
  for (let e = 0; e < epochs; e++) {
    let g0 = 0, g1 = 0, gb = 0, loss = 0;
    for (const { x, y } of data) {
      const p = sigmoid(w[0] * x[0] + w[1] * x[1] + b);
      g0 += (p - y) * x[0]; g1 += (p - y) * x[1]; gb += p - y;
      loss += -(y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9));
    }
    const n = data.length;
    w = [w[0] - lr * (g0 / n + lambda * w[0]), w[1] - lr * (g1 / n + lambda * w[1])];
    b -= lr * (gb / n);
    hist.push({ w: [...w], b, loss: loss / n });
  }
  return hist;
}
export const predict = (w: number[], b: number, r: Row) => (sigmoid(w[0] * scaled(r)[0] + w[1] * scaled(r)[1] + b) >= 0.5 ? 1 : 0);
export const accuracy = (w: number[], b: number, ids: number[]) => ids.filter((i) => predict(w, b, ROWS[i]) === ROWS[i].churn).length / ids.length;

/* tuning: three regularization strengths, chosen by validation accuracy (ties → simpler, i.e. stronger λ) */
export const LAMBDAS = [0, 0.1, 1];
export const RUNS = LAMBDAS.map((lambda) => { const h = train(lambda); const last = h[h.length - 1]; return { lambda, hist: h, w: last.w, b: last.b, trainAcc: accuracy(last.w, last.b, SPLIT.train), valAcc: accuracy(last.w, last.b, SPLIT.val) }; });
export const BEST = [...RUNS].sort((a, b) => b.valAcc - a.valAcc || b.lambda - a.lambda)[0];
export const TEST_ACC = accuracy(BEST.w, BEST.b, SPLIT.test);
export const FLOW = ['Structured data', 'Split', 'Scale (fit on train)', 'Train the model', 'Validate', 'Tune', 'Test once'];
