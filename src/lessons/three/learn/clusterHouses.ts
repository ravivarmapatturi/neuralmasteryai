/**
 * Running example for the unsupervised chapters: 150 houses from three neighbourhoods, described by size (m²) and
 * price per m² (₹ thousand). The neighbourhood is NOT given to the algorithms; it is only used to check them.
 * Seeded Gaussian blobs; k-means (Lloyd) with a fixed bad start and with k-means++; inertia for the elbow.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(21);
const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
export const AREAS = [
  { name: 'old town', size: 70, ppm: 95, ss: 12, sp: 8 },
  { name: 'suburbs', size: 160, ppm: 55, ss: 22, sp: 7 },
  { name: 'new towers', size: 105, ppm: 72, ss: 10, sp: 6 },
];
export const PTS = AREAS.flatMap((a, k) => Array.from({ length: 50 }, () => ({ size: a.size + a.ss * gauss(), ppm: a.ppm + a.sp * gauss(), area: k })));
/** standardize so both features count equally in the distance */
const ms = PTS.reduce((s, p) => s + p.size, 0) / PTS.length, mp = PTS.reduce((s, p) => s + p.ppm, 0) / PTS.length;
const ss = Math.sqrt(PTS.reduce((s, p) => s + (p.size - ms) ** 2, 0) / PTS.length), sp = Math.sqrt(PTS.reduce((s, p) => s + (p.ppm - mp) ** 2, 0) / PTS.length);
export const Z = PTS.map((p) => [(p.size - ms) / ss, (p.ppm - mp) / sp] as [number, number]);
export const toRaw = (z: [number, number]) => ({ size: z[0] * ss + ms, ppm: z[1] * sp + mp });
const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

export function lloyd(init: [number, number][], maxIt = 12) {
  let cents = init.map((c) => [...c] as [number, number]);
  const steps: { cents: [number, number][]; assign: number[]; inertia: number }[] = [];
  for (let it = 0; it < maxIt; it++) {
    const assign = Z.map((z) => cents.reduce((b, c, k) => (d2(z, c) < d2(z, cents[b]) ? k : b), 0));
    const inertia = Z.reduce((s, z, i) => s + d2(z, cents[assign[i]]), 0);
    steps.push({ cents: cents.map((c) => [...c] as [number, number]), assign, inertia });
    const next = cents.map((c, k) => { const m = Z.filter((_, i) => assign[i] === k); return m.length ? [m.reduce((s, z) => s + z[0], 0) / m.length, m.reduce((s, z) => s + z[1], 0) / m.length] as [number, number] : c; });
    if (next.every((c, k) => d2(c, cents[k]) < 1e-12)) break;
    cents = next;
  }
  return steps;
}
/** k-means++: first centre random, then each next one picked with probability ∝ squared distance to the nearest centre */
export function plusplus(k: number, seed = 3): [number, number][] {
  const rr = rng(seed), c: [number, number][] = [Z[Math.floor(rr() * Z.length)]];
  while (c.length < k) { const ds = Z.map((z) => Math.min(...c.map((q) => d2(z, q)))), tot = ds.reduce((a, b) => a + b, 0); let u = rr() * tot, i = 0; while (u > ds[i]) { u -= ds[i]; i++; } c.push(Z[i]); }
  return c;
}
/** a deliberately bad start: all three centres among the suburbs */
export const BAD_INIT: [number, number][] = [Z[50], Z[51], Z[52]];
export const RUN_BAD = lloyd(BAD_INIT), RUN_PP = lloyd(plusplus(3));
export const KS = [1, 2, 3, 4, 5, 6] as const;
export const ELBOW = KS.map((k) => { const best = [1, 2, 3, 4, 5].map((s) => lloyd(plusplus(k, s), 30)).map((run) => run[run.length - 1].inertia); return { k, inertia: Math.min(...best) }; });
/** how many points share a cluster with the majority of their true neighbourhood */
export function purity(assign: number[]) { let ok = 0; for (let k = 0; k < 6; k++) { const ids = assign.map((a, i) => (a === k ? i : -1)).filter((i) => i >= 0); if (!ids.length) continue; const cnt = [0, 0, 0]; ids.forEach((i) => cnt[PTS[i].area]++); ok += Math.max(...cnt); } return ok / PTS.length; }

/** agglomerative clustering (average linkage) on 12 houses, 4 from each neighbourhood: the merge order for a dendrogram */
export const SMALL = [0, 7, 14, 21, 50, 57, 64, 71, 100, 107, 114, 121];
export const MERGES = (() => {
  type Cl = { id: number; members: number[]; h: number };
  let cls: Cl[] = SMALL.map((p, i) => ({ id: i, members: [p], h: 0 }));
  const out: { a: number; b: number; id: number; h: number }[] = [];
  let next = SMALL.length;
  const dist = (x: Cl, y: Cl) => { let s = 0; for (const i of x.members) for (const j of y.members) s += Math.sqrt(d2(Z[i], Z[j])); return s / (x.members.length * y.members.length); };
  while (cls.length > 1) {
    let bi = 0, bj = 1, bd = Infinity;
    for (let i = 0; i < cls.length; i++) for (let j = i + 1; j < cls.length; j++) { const d = dist(cls[i], cls[j]); if (d < bd) { bd = d; bi = i; bj = j; } }
    const m = { id: next++, members: [...cls[bi].members, ...cls[bj].members], h: bd };
    out.push({ a: cls[bi].id, b: cls[bj].id, id: m.id, h: bd });
    cls = cls.filter((_, k) => k !== bi && k !== bj).concat(m);
  }
  return out;
})();
export const toZ = (size: number, ppm: number): [number, number] => [(size - ms) / ss, (ppm - mp) / sp];
