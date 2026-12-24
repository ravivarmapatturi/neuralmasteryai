// Generates src/lessons/three/learn/dpoRuns.json (seeded tiny preference-optimisation worlds: DPO against a reward model + sampled policy gradient). Run: node scripts/gen-dpo-runs.ts
import { writeFileSync } from 'node:fs';
import { world, makePairs, trainDPO, trainRMPG, evalPolicy, logp, probs, sig, N_PAIRS, STEPS, D, K, P_TR, P_TE, type Snap } from '../src/lessons/three/learn/dpoSim.ts';
import { rng } from '../src/lessons/three/learn/bandSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const worlds = Array.from({ length: SEEDS }, (_, s) => world(100 + s));
const avgCurve = (cs: Snap[][]) => {
  const keys = ['q', 'kl', 'win', 'len', 'cho', 'rej', 'fell'] as const, out: Record<string, number[]> = { step: cs[0].map((s) => s.step) };
  for (const k of keys) out[k] = cs[0].map((_, j) => rd(mean(cs.map((c) => c[j][k]))));
  return out;
};
const out: Record<string, unknown> = { seeds: SEEDS, steps: STEPS, D, K, P_TR, P_TE, N_PAIRS };
const pairsOf = (s: number, lam = 0) => makePairs(worlds[s], worlds[s].thRef, N_PAIRS, lam, 900 + s);

// reference, and the label quality of the pairs
out.ref = rd(mean(worlds.map((w, s) => evalPolicy(w, w.thRef, pairsOf(s)).q)));
out.refWin = rd(mean(worlds.map((w, s) => evalPolicy(w, w.thRef, pairsOf(s)).win)));
out.labelAcc = rd(mean(worlds.map((w, s) => pairsOf(s).reduce((a, q) => a + (w.wStar.reduce((z, v, i) => z + v * (w.trF[q.x][q.w][i] - w.trF[q.x][q.l][i]), 0) > 0 ? 1 : 0), 0) / N_PAIRS)));

// main comparison at beta 0.1 and its finals
const BETA = 0.1;
const dpoR = worlds.map((w, s) => trainDPO(w, pairsOf(s), BETA)), ppoR = worlds.map((w, s) => trainRMPG(w, pairsOf(s), BETA, 300 + s));
const fin = (rs: { curve: Snap[] }[], k: keyof Snap) => rs.map((r) => r.curve[r.curve.length - 1][k] as number);
const stat = (rs: { curve: Snap[] }[]) => ({ curve: avgCurve(rs.map((r) => r.curve)), q: rd(mean(fin(rs, 'q'))), qsd: rd(sd(fin(rs, 'q'))), kl: rd(mean(fin(rs, 'kl'))), klsd: rd(sd(fin(rs, 'kl'))), win: rd(mean(fin(rs, 'win'))), winsd: rd(sd(fin(rs, 'win'))), len: rd(mean(fin(rs, 'len')), 2), fell: rd(mean(fin(rs, 'fell'))), cho: rd(mean(fin(rs, 'cho'))), rej: rd(mean(fin(rs, 'rej'))) });
out.main = { dpo: stat(dpoR), ppo: stat(ppoR), beta: BETA };
// held-out pair accuracy of the implicit reward (dpo) and the reward model (ppo)
{
  const test = worlds.map((w, s) => makePairs(w, w.thRef, 400, 0, 5000 + s));
  const accD = worlds.map((w, s) => mean(test[s].map((q) => { const lp = logp(dpoR[s].th, w.trF[q.x]), lr = logp(w.thRef, w.trF[q.x]); return (lp[q.w] - lr[q.w]) - (lp[q.l] - lr[q.l]) > 0 ? 1 : 0; })));
  const accR = worlds.map((w, s) => { const rm = trainRMPG(w, pairsOf(s), BETA, 300 + s, 0).w; return mean(test[s].map((q) => rm.reduce((z, v, i) => z + v * (w.trF[q.x][q.w][i] - w.trF[q.x][q.l][i]), 0) > 0 ? 1 : 0)); });
  out.acc = { dpo: rd(mean(accD)), rm: rd(mean(accR)) };
}
// beta sweeps
const BETAS = [0.01, 0.03, 0.1, 0.3, 1, 3];
out.sweep = BETAS.map((b) => {
  const d = worlds.map((w, s) => trainDPO(w, pairsOf(s), b)), p = worlds.map((w, s) => trainRMPG(w, pairsOf(s), b, 300 + s));
  const f = (rs: { curve: Snap[] }[]) => ({ q: rd(mean(fin(rs, 'q'))), kl: rd(mean(fin(rs, 'kl'))), win: rd(mean(fin(rs, 'win'))), fell: rd(mean(fin(rs, 'fell'))), len: rd(mean(fin(rs, 'len')), 2) });
  return { beta: b, dpo: f(d), ppo: f(p) };
});
// length bias: labeller prefers longer replies (lam), judged on quality and on the biased judge
{
  const LAM = 0.8, res = (lam: number) => {
    const rs = worlds.map((w, s) => { const pr = pairsOf(s, lam), r = trainDPO(w, pr, BETA, STEPS, undefined, lam); const e = evalPolicy(w, r.th, pr, lam); const longer = pr.reduce((a, q) => a + (w.trLen[q.x][q.w] > w.trLen[q.x][q.l] ? 1 : 0), 0) / pr.length; return { e, longer, base: evalPolicy(w, w.thRef, pr, lam) }; });
    return { lenRef: rd(mean(rs.map((r) => r.base.len)), 2), len: rd(mean(rs.map((r) => r.e.len)), 2), q: rd(mean(rs.map((r) => r.e.q))), qRef: rd(mean(rs.map((r) => r.base.q))), winQ: rd(mean(rs.map((r) => r.e.win))), winL: rd(mean(rs.map((r) => r.e.winL))), longer: rd(mean(rs.map((r) => r.longer))), lenSd: rd(sd(rs.map((r) => r.e.len)), 2) };
  };
  out.length = { lam: LAM, fair: res(0), biased: res(LAM) };
}
// on-policy against offline pairs, same total number of pairs
{
  const res = (f: (w: ReturnType<typeof world>, s: number) => number[]) => { const rs = worlds.map((w, s) => { const th = f(w, s); return evalPolicy(w, th, []); }); return { q: rd(mean(rs.map((r) => r.q))), qsd: rd(sd(rs.map((r) => r.q))), win: rd(mean(rs.map((r) => r.win))), kl: rd(mean(rs.map((r) => r.kl))) }; };
  const offline = res((w, s) => trainDPO(w, pairsOf(s), BETA).th);
  // pairs from a different policy than the reference (old model): thetaOld is a random direction of the same size
  const other = res((w, s) => { const r = rng(777 + s), thO = w.thRef.map((v, i) => (i === 0 ? 0 : v + 0.5 * (r() - 0.5) * 2)); return trainDPO(w, makePairs(w, thO, N_PAIRS, 0, 950 + s), BETA).th; });
  const R = 4, per = N_PAIRS / R;
  const online = res((w, s) => { let th = w.thRef; for (let i = 0; i < R; i++) th = trainDPO(w, makePairs(w, th, per, 0, 960 + s * 10 + i), BETA, STEPS / R, th).th; return th; });
  out.onpol = { offline, other, online, rounds: R };
}
// evaluation example: world 0, DPO against the reference, 100 test prompts, one sampled reply each, labelled by the quality judge
{
  const w = worlds[0], r = rng(4242), N = 100; let k = 0; const th = dpoR[0].th;
  for (let p = 0; p < N; p++) { const F = w.teF[p], a = (() => { const pr = probs(th, F); let u = r(), c = 0; for (let j = 0; j < K; j++) { c += pr[j]; if (u < c) return j; } return K - 1; })(), b = (() => { const pr = probs(w.thRef, F); let u = r(), c = 0; for (let j = 0; j < K; j++) { c += pr[j]; if (u < c) return j; } return K - 1; })(); const qa = w.wStar.reduce((z, v, i) => z + v * F[a][i], 0), qb = w.wStar.reduce((z, v, i) => z + v * F[b][i], 0); if (r() < sig(qa - qb)) k++; }
  out.evalEx = { N, k, exact: rd(evalPolicy(w, th, []).win) };
}
writeFileSync(new URL('../src/lessons/three/learn/dpoRuns.json', import.meta.url), JSON.stringify(out));
const m = out.main as any;
console.log('ref q', out.ref, 'refWin', out.refWin, 'labelAcc', out.labelAcc, 'acc', JSON.stringify(out.acc));
for (const k of ['dpo', 'ppo']) console.log(k, 'q', m[k].q, '±', m[k].qsd, 'kl', m[k].kl, 'win', m[k].win, '±', m[k].winsd, 'fell', m[k].fell, 'cho', m[k].cho, 'rej', m[k].rej, 'len', m[k].len);
for (const s of out.sweep as any[]) console.log('beta', s.beta, 'dpo', JSON.stringify(s.dpo), 'ppo', JSON.stringify(s.ppo));
console.log('length', JSON.stringify(out.length)); console.log('onpol', JSON.stringify(out.onpol)); console.log('evalEx', JSON.stringify(out.evalEx));
