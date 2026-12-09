/** RL fundamentals toy: value iteration on the 4x3 gridworld, and Q-learning vs SARSA on a 4x8 cliff walk. */
import { msrRng } from './MsrKit';

/* ---- 4x3 gridworld (x 0..3, y 0..2), wall (1,1), +1 at (3,2), −1 at (3,1); 80% intended move, 10% each side ---- */
export const GW = { W: 4, H: 3, wall: [1, 1] as [number, number], plus: [3, 2] as [number, number], minus: [3, 1] as [number, number], step: -0.04, gamma: 0.9 };
const DIRS: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // N E S W
export const DIR_NAME = ['N', 'E', 'S', 'W'];
const isWall = (x: number, y: number) => x === GW.wall[0] && y === GW.wall[1];
const terminal = (x: number, y: number) => (x === GW.plus[0] && y === GW.plus[1] ? 1 : x === GW.minus[0] && y === GW.minus[1] ? -1 : 0);
function move(x: number, y: number, d: number): [number, number] {
  const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
  return nx < 0 || ny < 0 || nx >= GW.W || ny >= GW.H || isWall(nx, ny) ? [x, y] : [nx, ny];
}
export function msrValueIteration(sweeps = 30) {
  let V = Array.from({ length: GW.W }, () => new Array(GW.H).fill(0));
  const hist: number[][][] = [V.map((c) => [...c])];
  const q = (V: number[][], x: number, y: number, a: number) =>
    [[a, 0.8], [(a + 1) % 4, 0.1], [(a + 3) % 4, 0.1]].reduce((s, [d, p]) => { const [nx, ny] = move(x, y, d); return s + p * V[nx][ny]; }, 0);
  for (let k = 0; k < sweeps; k++) {
    const N = V.map((c) => [...c]);
    for (let x = 0; x < GW.W; x++) for (let y = 0; y < GW.H; y++) {
      if (isWall(x, y)) continue;
      const tr = terminal(x, y);
      N[x][y] = tr !== 0 ? tr : GW.step + GW.gamma * Math.max(...[0, 1, 2, 3].map((a) => q(V, x, y, a)));
    }
    V = N; hist.push(V.map((c) => [...c]));
  }
  const pol = V.map((c, x) => c.map((_, y) => (isWall(x, y) || terminal(x, y) ? -1 : [0, 1, 2, 3].reduce((b, a) => (q(V, x, y, a) > q(V, x, y, b) ? a : b), 0))));
  return { hist, V, pol };
}
export const MSR_VI = msrValueIteration();
export const msrGwWall = isWall;
export const msrGwTerminal = terminal;

/* ---- cliff walk 8x4: start (0,0), goal (7,0), cliff (1..6, 0) = −100 and back to start, every step −1 ---- */
export const CW = { W: 8, H: 4 };
const cliff = (x: number, y: number) => y === 0 && x >= 1 && x <= 6;
export const msrCliff = cliff;
function cstep(x: number, y: number, a: number): { nx: number; ny: number; r: number; done: boolean } {
  let nx = Math.min(CW.W - 1, Math.max(0, x + DIRS[a][0])), ny = Math.min(CW.H - 1, Math.max(0, y + DIRS[a][1]));
  if (cliff(nx, ny)) return { nx: 0, ny: 0, r: -100, done: false };
  return { nx, ny, r: -1, done: nx === 7 && ny === 0 };
}
export type MsrTd = 'q' | 'sarsa';
export function msrTrainCliff(kind: MsrTd, episodes = 500, eps = 0.1, alpha = 0.5, seed = 3) {
  const r = msrRng(seed), Q = Array.from({ length: CW.W * CW.H }, () => [0, 0, 0, 0]);
  const id = (x: number, y: number) => y * CW.W + x;
  const greedy = (s: number) => Q[s].reduce((b, v, a) => (v > Q[s][b] ? a : b), 0);
  const act = (s: number) => (r() < eps ? Math.floor(r() * 4) : greedy(s));
  const returns: number[] = [];
  for (let e = 0; e < episodes; e++) {
    let x = 0, y = 0, a = act(id(0, 0)), G = 0;
    for (let t = 0; t < 400; t++) {
      const s = id(x, y), o = cstep(x, y, a), s2 = id(o.nx, o.ny);
      G += o.r;
      const a2 = act(s2);
      const target = o.done ? o.r : o.r + (kind === 'q' ? Math.max(...Q[s2]) : Q[s2][a2]);
      Q[s][a] += alpha * (target - Q[s][a]);
      x = o.nx; y = o.ny; a = a2;
      if (o.done) break;
    }
    returns.push(G);
  }
  const path: [number, number][] = [[0, 0]];
  let x = 0, y = 0;
  for (let t = 0; t < 40 && !(x === 7 && y === 0); t++) { const o = cstep(x, y, greedy(id(x, y))); x = o.nx; y = o.ny; path.push([x, y]); }
  const last = returns.slice(-100);
  return { returns, path, avgLast: last.reduce((s, v) => s + v, 0) / last.length, minRow: Math.min(...path.slice(1, -1).map((p) => p[1])) };
}
export const MSR_CLIFF = { q: msrTrainCliff('q'), sarsa: msrTrainCliff('sarsa') };
