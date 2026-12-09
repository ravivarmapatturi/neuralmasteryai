/** Toy mechanics for the mlops-architecture-and-roadmap companion. */
import { opsGauss, opsRng } from './OpsUtil.ts';

/* 1. the end-to-end architecture as a DAG: topological order (Kahn) + lineage walk */
export const STAGES = ['data v7', 'features', 'train run 42', 'registry', 'CI checks', 'canary', 'serving', 'monitoring'] as const;
export const EDGES: [number, number][] = [[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [1, 6]];
export function topoOrder() {
  const indeg = STAGES.map((_, i) => EDGES.filter(([, b]) => b === i).length);
  const q = indeg.flatMap((d, i) => (d === 0 ? [i] : []));
  const out: number[] = [];
  while (q.length) {
    const v = q.shift()!; out.push(v);
    for (const [a, b] of EDGES) if (a === v && --indeg[b] === 0) q.push(b);
  }
  return out;
}
/** every upstream stage of a node: the lineage of a production prediction */
export function lineage(node: number) {
  const seen = new Set<number>(); const stack = [node];
  while (stack.length) { const v = stack.pop()!; for (const [a, b] of EDGES) if (b === v && !seen.has(a)) { seen.add(a); stack.push(a); } }
  return [...seen].sort((a, b) => a - b);
}

/* 2. canary: 5% of traffic, check every 2,000 requests with a two-proportion z-test */
export function canary(canaryErr: number, baseErr = 0.01, batches = 10, perBatch = 2000, share = 0.05) {
  const r = opsRng(canaryErr * 1e4 + 3);
  let cn = 0, ce = 0, bn = 0, be = 0;
  const hist: { req: number; cRate: number; bRate: number; z: number; decision: string }[] = [];
  for (let k = 1; k <= batches; k++) {
    for (let i = 0; i < perBatch; i++) {
      if (r() < share) { cn++; if (r() < canaryErr) ce++; } else { bn++; if (r() < baseErr) be++; }
    }
    const p = (ce + be) / (cn + bn), se = Math.sqrt(p * (1 - p) * (1 / cn + 1 / bn));
    const z = se > 0 ? (ce / cn - be / bn) / se : 0;
    const decision = z > 2.33 ? 'rollback' : k === batches ? 'promote' : 'continue';
    hist.push({ req: k * perBatch, cRate: ce / cn, bRate: be / bn, z, decision });
    if (decision === 'rollback') break;
  }
  return hist;
}

/* 3. drift-triggered retraining: PSI of one feature against the training window, weekly */
export function psi(ref: number[], cur: number[], bins = 10) {
  const lo = Math.min(...ref), hi = Math.max(...ref);
  const edge = (x: number) => Math.max(0, Math.min(bins - 1, Math.floor(((x - lo) / (hi - lo)) * bins)));
  const h = (xs: number[]) => { const c = new Array(bins).fill(0); xs.forEach((x) => c[edge(x)]++); return c.map((v) => Math.max(v / xs.length, 1e-4)); };
  const a = h(ref), b = h(cur);
  return a.reduce((s, ai, i) => s + (b[i] - ai) * Math.log(b[i] / ai), 0);
}
export function driftWeeks(weeks = 12, shiftPerWeek = 0.08, threshold = 0.2) {
  const g = opsGauss(opsRng(11));
  const sample = (mu: number) => Array.from({ length: 2000 }, () => mu + g());
  let ref = sample(0); let base = 0;
  const out: { week: number; psi: number; retrain: boolean }[] = [];
  for (let w = 1; w <= weeks; w++) {
    const mu = w * shiftPerWeek;
    const cur = sample(mu);
    const v = psi(ref, cur);
    const retrain = v > threshold;
    out.push({ week: w, psi: v, retrain });
    if (retrain) { ref = cur; base = mu; }
  }
  void base;
  return out;
}
