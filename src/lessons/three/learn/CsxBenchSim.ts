/** Benchmarking toys: a frozen workload matrix, percentiles with and without warm-up, and the page's gate decision. */

const rng = (seed: number) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };

/** Toy serving model (illustrative, not measured): TPOT grows with concurrency; TTFT grows with prompt length and concurrency. */
export const CANDS = {
  'small-int8': { tpotBase: 9, tpotPerConc: 0.42, prefillPerTok: 0.16 },
  'large-fp16': { tpotBase: 15, tpotPerConc: 0.36, prefillPerTok: 0.3 },
};
export type Cand = keyof typeof CANDS;
export const INPUTS = [128, 2048], OUTPUTS = [128, 512], CONCS = [1, 16, 64];
export function cell(c: Cand, input: number, output: number, conc: number) {
  const m = CANDS[c];
  const tpot = m.tpotBase + m.tpotPerConc * conc;
  const ttft = input * m.prefillPerTok * (1 + conc / 32);
  return { tpot, ttft, e2e: ttft + output * tpot, perUserTokS: 1000 / tpot };
}
/** The two unequal records from the page's quiz, reproduced with the toy model. */
export const unequal = () => ({ a: cell('small-int8', 128, 128, 1), b: cell('large-fp16', 2048, 128, 32) });
export function matrix() {
  const rows: { label: string; ratio: number }[][] = [];
  for (const i of INPUTS) for (const o of OUTPUTS) rows.push(CONCS.map((c) => ({ label: `${i}/${o}`, ratio: cell('large-fp16', i, o, c).e2e / cell('small-int8', i, o, c).e2e })));
  return rows;
}

/** 200 requests: lognormal latency around 400 ms plus a 3% slow tail; the first 20 pay compilation/cache warm-up. */
export function latencies(discardWarmup: boolean) {
  const r = rng(21);
  const g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const all = Array.from({ length: 200 }, (_, i) => {
    let ms = 400 * Math.exp(0.25 * g());
    if (r() < 0.03) ms += 900;
    if (i < 20) ms += 1800 * (1 - i / 20);
    return ms;
  });
  const xs = (discardWarmup ? all.slice(20) : all).slice().sort((a, b) => a - b);
  const q = (p: number) => xs[Math.min(xs.length - 1, Math.ceil((p / 100) * xs.length) - 1)];
  return { xs, n: xs.length, mean: xs.reduce((s, v) => s + v, 0) / xs.length, p50: q(50), p95: q(95), p99: q(99) };
}

/** The page's illustrative decision record. */
export const LIMITS = { quality: 0.88, p95_ttft_ms: 800, p95_tpot_ms: 40, cost: 0.5 };
export function decide(smallQuality: number) {
  const results = {
    'small-int8': { quality: smallQuality, p95_ttft_ms: 410, p95_tpot_ms: 22, cost: 0.18 },
    'large-fp16': { quality: 0.91, p95_ttft_ms: 790, p95_tpot_ms: 38, cost: 0.44 },
  };
  const passes = (r: typeof results['small-int8']) => r.quality >= LIMITS.quality && r.p95_ttft_ms <= LIMITS.p95_ttft_ms && r.p95_tpot_ms <= LIMITS.p95_tpot_ms && r.cost <= LIMITS.cost;
  const eligible = (Object.keys(results) as Cand[]).filter((k) => passes(results[k]));
  const decision = eligible.sort((a, b) => results[a].cost - results[b].cost)[0];
  return { results, eligible, decision };
}
