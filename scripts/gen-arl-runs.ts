// Bakes the slow averaged runs of the advanced-RL lesson into src/lessons/three/learn/arlRuns.json. Run: node scripts/gen-arl-runs.ts
import { writeFileSync } from 'node:fs';
import { AC_EPS, AC_KINDS, AC_SEEDS, AC_SM, DQN_CFG, DQN_SEEDS, acRun, dyna, mean, trainFA } from '../src/lessons/three/learn/arlSim.ts';

const rd = (v: number, d = 4) => Number(v.toFixed(d));
const dqn = DQN_CFG.map((c) => {
  const runs = Array.from({ length: DQN_SEEDS }, (_, i) => trainFA(c.cfg, 300 + i));
  return { key: c.key, name: c.name, goal: runs.filter((x) => x.goal).length / DQN_SEEDS, cliff: runs.filter((x) => x.cliff).length / DQN_SEEDS, qmax: rd(mean(runs.map((x) => x.qmax))), qmaxWorst: rd(Math.max(...runs.map((x) => x.qmax))), G0: rd(mean(runs.map((x) => x.G0))) };
});
const ac = AC_KINDS.map((k) => {
  const runs = Array.from({ length: AC_SEEDS }, (_, i) => acRun(k.key, 500 + i, AC_EPS)), avg = new Array(AC_EPS).fill(0);
  runs.forEach((x) => x.rets.forEach((v, i) => { avg[i] += v / AC_SEEDS; }));
  const sm = avg.map((_, i) => mean(avg.slice(Math.max(0, i - AC_SM + 1), i + 1)));
  return { key: k.key, name: k.name, sm: sm.map((v) => rd(v, 3)), goal: runs.filter((x) => x.goal).length / AC_SEEDS, cliff: runs.filter((x) => x.cliff).length / AC_SEEDS, last: rd(mean(avg.slice(-50))), at100: rd(sm[99]), at200: rd(sm[199]) };
});
const DS = 40, CAP = 3000;
const dy = [0, 5, 20].map((n) => {
  const runs = Array.from({ length: DS }, (_, i) => dyna(n, 700 + i, CAP));
  return { n, steps: rd(mean(runs.map((x) => x.found)), 1), solved: runs.filter((x) => x.solved).length, med: runs.map((x) => x.found).sort((a, b) => a - b)[DS >> 1], seeds: DS, cap: CAP };
});
writeFileSync(new URL('../src/lessons/three/learn/arlRuns.json', import.meta.url), JSON.stringify({ dqn, ac, dyna: dy }));
console.log(JSON.stringify({ dqn, dy, ac: ac.map((a) => ({ k: a.key, goal: a.goal, cliff: a.cliff, last: a.last })) }));
