/** Toy mechanics for the engineering-foundations companion. Pure functions; run with node to check numbers. */
import { opsGauss, opsRng, pctl } from './OpsUtil.ts';

/* 1. notebook hidden state: three cells run against one shared namespace */
export const CELLS = ['x = 10', 'x = x * 2', 'y = x + 1'];
export function runCells(order: readonly number[]) {
  const ns: { x?: number; y?: number } = {};
  return order.map((c) => {
    if (c === 0) ns.x = 10;
    if (c === 1) ns.x = (ns.x ?? 0) * 2;
    if (c === 2) ns.y = (ns.x ?? 0) + 1;
    return { cell: c, x: ns.x, y: ns.y };
  });
}
export const ORDERS = { fresh: [0, 1, 2], rerun: [0, 1, 1, 2] } as const;

/* 2. resolver: highest published version allowed by the range ">=1.7", as of an install month */
export const RELEASES = [
  { v: '1.7.0', month: 1 }, { v: '1.7.2', month: 3 }, { v: '1.8.0', month: 6 }, { v: '1.9.1', month: 10 },
];
const cmp = (a: string, b: string) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
export function resolve(min: string, month: number) {
  return RELEASES.filter((r) => r.month <= month && cmp(r.v, min) >= 0).sort((a, b) => cmp(b.v, a.v))[0]?.v ?? 'none';
}
export const LOCK_MONTH = 3;
export const install = (month: number, locked: boolean) => resolve('1.7.0', locked ? LOCK_MONTH : month);

/* 3. property-based testing: risk_band with and without its range check */
export function riskBand(score: number, checked: boolean): string {
  if (checked && !(score >= 0 && score <= 1)) return 'error';
  return score >= 0.8 ? 'high' : score >= 0.5 ? 'medium' : 'low';
}
export function fuzz(checked: boolean, n = 200) {
  const r = opsRng(42);
  const specials = [NaN, Infinity, -Infinity, -0.0001, 1.0001];
  let silent = 0, raised = 0, ok = 0;
  const inputs: { s: number; bad: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const s = i < specials.length ? specials[i] : r() * 2 - 0.5; // [-0.5, 1.5)
    const valid = s >= 0 && s <= 1;
    const out = riskBand(s, checked);
    const bad = !valid && out !== 'error';
    if (bad) silent++; else if (!valid) raised++; else ok++;
    inputs.push({ s, bad });
  }
  return { silent, raised, ok, inputs };
}

/* 4. load test: closed-loop users (think time 0.05-0.2 s) against 2 workers, 30 s */
export function loadTest(users: number, workers = 2, seconds = 30) {
  const r = opsRng(7 + users), g = opsGauss(r);
  const service = () => 0.003 * Math.exp(0.5 * g()) * (r() < 0.01 ? 15 : 1); // seconds, 1% slow requests
  const think = () => 0.05 + 0.15 * r();
  const ready = Array.from({ length: users }, (_, u) => u / 10); // ramp 10 users/s
  const free = new Array(workers).fill(0);
  const lat: number[] = [];
  for (;;) {
    let u = 0; for (let i = 1; i < users; i++) if (ready[i] < ready[u]) u = i;
    const arrive = ready[u];
    if (arrive > seconds) break;
    let w = 0; for (let i = 1; i < workers; i++) if (free[i] < free[w]) w = i;
    const done = Math.max(arrive, free[w]) + service();
    free[w] = done;
    lat.push((done - arrive) * 1000);
    ready[u] = done + think();
  }
  return { reqs: lat.length, rps: lat.length / seconds, p50: pctl(lat, 0.5), p90: pctl(lat, 0.9), p99: pctl(lat, 0.99), max: Math.max(...lat) };
}
export const LOAD_USERS = [10, 50, 100] as const;
