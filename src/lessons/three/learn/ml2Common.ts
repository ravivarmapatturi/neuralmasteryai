/** Shared toy-data + algorithm helpers for the ml2 Learn companions (pure, deterministic, node-verifiable). */
export type P2 = [number, number];

export function rng(seed: number) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
export function randn(r: () => number) {
  const u = Math.max(1e-12, r()), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
export function blobs(centers: P2[], sds: number[], n: number, seed: number): { X: P2[]; y: number[] } {
  const r = rng(seed); const X: P2[] = []; const y: number[] = [];
  centers.forEach((c, k) => { for (let i = 0; i < n; i++) { X.push([c[0] + sds[k] * randn(r), c[1] + sds[k] * randn(r)]); y.push(k); } });
  return { X, y };
}
export function moons(n: number, noise: number, seed: number): { X: P2[]; y: number[] } {
  const r = rng(seed); const X: P2[] = []; const y: number[] = [];
  for (let i = 0; i < n; i++) { const t = Math.PI * (i / (n - 1)); X.push([Math.cos(t) + noise * randn(r), Math.sin(t) + noise * randn(r)]); y.push(0); }
  for (let i = 0; i < n; i++) { const t = Math.PI * (i / (n - 1)); X.push([1 - Math.cos(t) + noise * randn(r), 0.5 - Math.sin(t) + noise * randn(r)]); y.push(1); }
  return { X, y };
}
export const d2 = (a: P2, b: P2) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const dist = (a: P2, b: P2) => Math.sqrt(d2(a, b));

export type KM = { C: P2[]; lab: number[]; inertia: number };
/** Lloyd's algorithm from given initial centres; returns every iteration. */
export function lloyd(X: P2[], init: P2[], iters = 20): KM[] {
  let C = init.map((c) => [...c] as P2); const out: KM[] = [];
  for (let it = 0; it < iters; it++) {
    const lab = X.map((x) => { let b = 0; C.forEach((c, k) => { if (d2(x, c) < d2(x, C[b])) b = k; }); return b; });
    const inertia = X.reduce((s, x, i) => s + d2(x, C[lab[i]]), 0);
    out.push({ C: C.map((c) => [...c] as P2), lab, inertia });
    const nC = C.map((c, k) => { const m = X.filter((_, i) => lab[i] === k); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] as P2 : c; });
    if (nC.every((c, k) => d2(c, C[k]) < 1e-12)) break;
    C = nC;
  }
  return out;
}
/** k-means++ seeding (deterministic given seed). */
export function kppInit(X: P2[], k: number, seed: number): P2[] {
  const r = rng(seed); const C: P2[] = [X[Math.floor(r() * X.length)]];
  while (C.length < k) {
    const w = X.map((x) => Math.min(...C.map((c) => d2(x, c)))); const tot = w.reduce((a, b) => a + b, 0);
    let u = r() * tot, i = 0; while (u > w[i] && i < X.length - 1) { u -= w[i]; i++; }
    C.push(X[i]);
  }
  return C;
}
/** k-means++ with n_init restarts, keeping the lowest inertia (like scikit-learn). */
export function kmeans(X: P2[], k: number, seed = 1, nInit = 10): KM {
  let best: KM | null = null;
  for (let s = 0; s < nInit; s++) { const r = lloyd(X, kppInit(X, k, seed + 97 * s), 100).at(-1)!; if (!best || r.inertia < best.inertia) best = r; }
  return best!;
}

export function silhouette(X: P2[], lab: number[]) {
  const ks = [...new Set(lab.filter((l) => l >= 0))];
  let s = 0, n = 0;
  X.forEach((x, i) => {
    if (lab[i] < 0) return;
    const mean = (k: number) => { let t = 0, c = 0; X.forEach((y, j) => { if (j !== i && lab[j] === k) { t += dist(x, y); c++; } }); return c ? t / c : 0; };
    const a = mean(lab[i]); const b = Math.min(...ks.filter((k) => k !== lab[i]).map(mean));
    s += (b - a) / Math.max(a, b); n++;
  });
  return s / n;
}
/** Adjusted Rand index (noise label -1 treated as its own group). */
export function ari(a: number[], b: number[]) {
  const n = a.length; const c2 = (x: number) => (x * (x - 1)) / 2;
  const tab = new Map<string, number>(), ra = new Map<number, number>(), rb = new Map<number, number>();
  a.forEach((x, i) => { const k = `${x},${b[i]}`; tab.set(k, (tab.get(k) ?? 0) + 1); ra.set(x, (ra.get(x) ?? 0) + 1); rb.set(b[i], (rb.get(b[i]) ?? 0) + 1); });
  const sij = [...tab.values()].reduce((s, v) => s + c2(v), 0);
  const sa = [...ra.values()].reduce((s, v) => s + c2(v), 0), sb = [...rb.values()].reduce((s, v) => s + c2(v), 0);
  const exp = (sa * sb) / c2(n), mx = (sa + sb) / 2;
  return (sij - exp) / (mx - exp);
}
export function dbscan(X: P2[], eps: number, minPts: number): { lab: number[]; core: boolean[] } {
  const nb = X.map((x) => X.map((_, j) => j).filter((j) => dist(x, X[j]) <= eps));
  const core = nb.map((l) => l.length >= minPts); const lab = new Array(X.length).fill(-1); let c = 0;
  X.forEach((_, i) => {
    if (!core[i] || lab[i] >= 0) return;
    const q = [i]; lab[i] = c;
    while (q.length) { const p = q.pop()!; if (!core[p]) continue; for (const j of nb[p]) if (lab[j] < 0) { lab[j] = c; q.push(j); } }
    c++;
  });
  return { lab, core };
}
/** Fit data into a box: returns mapper from data to scene coords. */
export function fitBox(X: P2[], cx: number, cy: number, w: number, h: number) {
  const xs = X.map((p) => p[0]), ys = X.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min(w / (x1 - x0 || 1), h / (y1 - y0 || 1));
  return (p: P2): [number, number, number] => [cx + (p[0] - (x0 + x1) / 2) * s, cy + (p[1] - (y0 + y1) / 2) * s, 0];
}
export const r3 = (v: number, d = 3) => Number(v.toFixed(d));
