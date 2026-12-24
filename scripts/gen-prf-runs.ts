// Generates src/lessons/three/learn/prfRuns.json (seeded toy worlds: prompt against RAG against fine-tuning on a knowledge task and a style task). Run: node scripts/gen-prf-runs.ts
import { writeFileSync } from 'node:fs';
import { world, finetune, knowAcc, questions, acc, promptStyle, rag, traceQuestion, styleTrace, predict, MAIN_FT, NF, NUPD, type FtCfg, type Net, type World } from '../src/lessons/three/learn/prfSim.ts';

const SEEDS = 8, KS = [1, 2, 3, 5, 8], SHOTS = [0, 3, 6, 12, 24, 48, 96], EX = [1, 2, 4, 8, 16], NS = [25, 50, 100, 200, 400, 800], EPS = [3, 10, 30, 100], REPLAY = [0, 250, 1000], K_MAIN = 3, SH_MAIN = 6;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const ms = (a: number[]) => ({ m: rd(mean(a)), sd: rd(sd(a)) });
const cache = new Map<string, Net>();
const ft = (w: World, c: FtCfg) => { const key = `${w.seed}|${JSON.stringify(c)}`; let n = cache.get(key); if (!n) { n = finetune(w, c); cache.set(key, n); } return n; };
const per = <T,>(f: (w: World, qs: ReturnType<typeof questions>) => T): T[] => Array.from({ length: SEEDS }, (_, s) => { const w = world(100 + s); cache.clear(); return f(w, questions(w)); });

const main = per((w, qs) => {
  const base = w.base, n = ft(w, MAIN_FT), rp = ft(w, { ...MAIN_FT, replay: 1000 });
  const kb = knowAcc(base, w, qs), kf = knowAcc(n, w, qs), r3 = rag(w, qs, K_MAIN, base), r3f = rag(w, qs, K_MAIN, n);
  const sP = promptStyle(w, SH_MAIN), sF = acc(n, w.styTest);
  return {
    gBase: acc(base, w.genTest), gFt: acc(n, w.genTest), gRp: acc(rp, w.genTest), kRp: knowAcc(rp, w, qs).old, sRp: acc(rp, w.styTest),
    kP: kb.all, kPu: kb.upd, kPo: kb.old, sP,
    kR: r3.all, kRu: r3.upd, kRo: r3.old, sR: sP,
    kF: kf.all, kFu: kf.upd, kFo: kf.old, sF,
    kB: r3f.all, kBu: r3f.upd, kBo: r3f.old, sB: sF,
    bP: kb.all * sP, bR: r3.all * sP, bF: kf.all * sF, bB: r3f.all * sF,
  };
});
const keys = Object.keys(main[0]) as (keyof (typeof main)[0])[];
const out: Record<string, unknown> = { seeds: SEEDS, nf: NF, nupd: NUPD, kMain: K_MAIN, shMain: SH_MAIN, ks: KS, shotList: SHOTS, ex: EX, ns: NS, eps: EPS, replay: REPLAY };
out.main = Object.fromEntries(keys.map((k) => [k, ms(main.map((m) => m[k]))]));
const shots = per((w) => SHOTS.map((s) => promptStyle(w, s)));
out.shots = SHOTS.map((_, i) => ms(shots.map((r) => r[i])));
const ks = per((w, qs) => { const n = ft(w, MAIN_FT); return KS.map((k) => { const a = rag(w, qs, k, w.base), b = rag(w, qs, k, n); return { recall: a.recall, ra: a.all, rb: b.all, rbu: b.upd, cw: a.confWrong, fb: a.fallback }; }); });
out.ks_ = KS.map((_, i) => Object.fromEntries((['recall', 'ra', 'rb', 'rbu', 'cw', 'fb'] as const).map((k) => [k, ms(ks.map((r) => r[i][k]))])));
const ex = per((w, qs) => EX.map((e) => { const n = ft(w, { ...MAIN_FT, exPerFact: e }); const k = knowAcc(n, w, qs); return { old: k.old, upd: k.upd, sty: acc(n, w.styTest) }; }));
out.exSweep = EX.map((_, i) => Object.fromEntries((['old', 'upd', 'sty'] as const).map((k) => [k, ms(ex.map((r) => r[i][k]))])));
const ns = per((w, qs) => NS.map((e) => { const n = ft(w, { ...MAIN_FT, nStyle: e }); return { sty: acc(n, w.styTest), old: knowAcc(n, w, qs).old }; }));
out.nsSweep = NS.map((_, i) => Object.fromEntries((['sty', 'old'] as const).map((k) => [k, ms(ns.map((r) => r[i][k]))])));
const ep = per((w, qs) => EPS.map((e) => { const n = ft(w, { ...MAIN_FT, epochs: e }), p = ft(w, { ...MAIN_FT, epochs: e, replay: 1000 }); return { g: acc(n, w.genTest), gr: acc(p, w.genTest), old: knowAcc(n, w, qs).old, sty: acc(n, w.styTest) }; }));
out.epSweep = EPS.map((_, i) => Object.fromEntries((['g', 'gr', 'old', 'sty'] as const).map((k) => [k, ms(ep.map((r) => r[i][k]))])));
const rp = per((w, qs) => REPLAY.map((e) => { const n = ft(w, { ...MAIN_FT, replay: e }); return { g: acc(n, w.genTest), old: knowAcc(n, w, qs).old, sty: acc(n, w.styTest) }; }));
out.rpSweep = REPLAY.map((_, i) => Object.fromEntries((['g', 'old', 'sty'] as const).map((k) => [k, ms(rp.map((r) => r[i][k]))])));
{
  const w = world(100), qs = questions(w), n = ft(w, MAIN_FT), t = w.styTest[0];
  out.example = { old: traceQuestion(w, qs, 5 * 5, 3, n), upd: traceQuestion(w, qs, (NF - 1) * 5, 3, n), style: { ...styleTrace(w, 3, 0), tuned: predict(n, t.x) } };
}
writeFileSync(new URL('../src/lessons/three/learn/prfRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out.main, null, 0));
