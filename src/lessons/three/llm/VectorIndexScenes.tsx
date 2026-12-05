/**
 * Vector indexes run for real on 200 seeded 2-D points (stand-ins for chunk embeddings):
 * flat brute force, IVF (k-means cells + nprobe), an HNSW-style 2-layer graph with greedy/beam search,
 * and product quantization (one 4-centroid codebook per coordinate). Every scan counts its distance computations
 * and measures recall@10 against brute force.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

type P = [number, number];
function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** 200 points in 6 loose blobs inside the unit square */
export const PTS: P[] = (() => {
  const r = rand(7);
  const g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
  const centres: P[] = [[0.2, 0.25], [0.5, 0.75], [0.8, 0.3], [0.25, 0.7], [0.75, 0.8], [0.5, 0.4]];
  return Array.from({ length: 200 }, (_, i) => { const c = centres[i % 6]; return [Math.min(0.98, Math.max(0.02, c[0] + g() * 0.09)), Math.min(0.98, Math.max(0.02, c[1] + g() * 0.09))] as P; });
})();
export const N = PTS.length, K = 10;
export const QUERY: P = [0.62, 0.55];

export function flat(q: P) {
  const order = PTS.map((p, i) => [d2(p, q), i] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { top: order.slice(0, K), dist: N };
}
const recall = (got: number[], truth: number[]) => got.filter((i) => truth.includes(i)).length / truth.length;

/* ---------- IVF ---------- */
export const NLIST = 8;
export const KM = (() => {
  // k-means++ seeding then 15 Lloyd iterations
  const r = rand(3);
  const cen: P[] = [PTS[Math.floor(r() * N)]];
  while (cen.length < NLIST) {
    const w = PTS.map((p) => Math.min(...cen.map((c) => d2(p, c))));
    let u = r() * w.reduce((a, b) => a + b, 0), i = 0;
    while (u > w[i]) { u -= w[i]; i++; }
    cen.push(PTS[i]);
  }
  let asg: number[] = [];
  for (let it = 0; it < 15; it++) {
    asg = PTS.map((p) => { let b = 0; cen.forEach((c, j) => { if (d2(p, c) < d2(p, cen[b])) b = j; }); return b; });
    cen.forEach((_, j) => { const m = PTS.filter((_, i) => asg[i] === j); if (m.length) cen[j] = [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length]; });
  }
  return { cen, asg };
})();
export function ivf(q: P, nprobe: number) {
  const cells = KM.cen.map((c, j) => [d2(c, q), j] as const).sort((a, b) => a[0] - b[0]).slice(0, nprobe).map((x) => x[1]);
  const cand = PTS.map((_, i) => i).filter((i) => cells.includes(KM.asg[i]));
  const top = cand.sort((a, b) => d2(PTS[a], q) - d2(PTS[b], q)).slice(0, K);
  return { top, cells, scanned: cand, dist: NLIST + cand.length };
}

/* ---------- HNSW-style graph: layer 1 = every 10th point, layer 0 = all points; each links to its M nearest (made symmetric) ---------- */
function knnGraph(ids: number[], m: number) {
  const adj = new Map<number, Set<number>>(ids.map((i) => [i, new Set<number>()]));
  ids.forEach((i) => ids.filter((j) => j !== i).sort((a, b) => d2(PTS[i], PTS[a]) - d2(PTS[i], PTS[b])).slice(0, m).forEach((j) => { adj.get(i)!.add(j); adj.get(j)!.add(i); }));
  return adj;
}
export const TOP_IDS = PTS.map((_, i) => i).filter((i) => i % 10 === 0);
export const G1 = knnGraph(TOP_IDS, 5);
/** entry point: the top-layer node farthest from the data centre (fixed for every query) */
export const ENTRY = TOP_IDS.reduce((b, i) => (d2(PTS[i], [0.5, 0.5]) > d2(PTS[b], [0.5, 0.5]) ? i : b), TOP_IDS[0]);
export const G0 = knnGraph(PTS.map((_, i) => i), 5);
export function hnsw(q: P, ef: number) {
  const seen = new Set<number>();
  const dist = (i: number) => { seen.add(i); return d2(PTS[i], q); };
  // greedy descent on the top layer from a fixed entry point
  let cur = ENTRY, cd = dist(cur);
  const path = [cur];
  for (;;) {
    let best = cur, bd = cd;
    G1.get(cur)!.forEach((j) => { const dj = dist(j); if (dj < bd) { bd = dj; best = j; } });
    if (best === cur) break;
    cur = best; cd = bd; path.push(cur);
  }
  // beam search (size ef) on layer 0 starting from the top-layer result
  const cand: [number, number][] = [[cd, cur]];
  let res: [number, number][] = [[cd, cur]];
  const vis = new Set([cur]);
  while (cand.length) {
    cand.sort((a, b) => a[0] - b[0]);
    const [dc, c] = cand.shift()!;
    if (res.length >= ef && dc > res[res.length - 1][0]) break;
    G0.get(c)!.forEach((j) => {
      if (vis.has(j)) return;
      vis.add(j);
      const dj = dist(j);
      if (res.length < ef || dj < res[res.length - 1][0]) { cand.push([dj, j]); res.push([dj, j]); res.sort((a, b) => a[0] - b[0]); res = res.slice(0, ef); }
    });
  }
  return { top: res.slice(0, K).map((x) => x[1]), path, visited: [...seen], dist: seen.size };
}

/* ---------- product quantization: split (x, y) into 2 sub-vectors, 4-centroid 1-D codebook each = 2 bits per sub-vector ---------- */
function km1(vals: number[], k: number) {
  let c = Array.from({ length: k }, (_, i) => (i + 0.5) / k);
  for (let it = 0; it < 20; it++) {
    const a = vals.map((v) => c.reduce((b, x, j) => (Math.abs(v - x) < Math.abs(v - c[b]) ? j : b), 0));
    c = c.map((x, j) => { const m = vals.filter((_, i) => a[i] === j); return m.length ? m.reduce((s, v) => s + v, 0) / m.length : x; });
  }
  return c;
}
export const BOOKS = [km1(PTS.map((p) => p[0]), 4), km1(PTS.map((p) => p[1]), 4)];
export const CODES = PTS.map((p) => p.map((v, s) => BOOKS[s].reduce((b, x, j) => (Math.abs(v - x) < Math.abs(v - BOOKS[s][b]) ? j : b), 0)));
export function pq(q: P) {
  // asymmetric distance: query exact, database via its codes (a 2 × 4 lookup table, then additions)
  const lut = BOOKS.map((bk, s) => bk.map((x) => (q[s] - x) ** 2));
  const top = PTS.map((_, i) => i).sort((a, b) => lut[0][CODES[a][0]] + lut[1][CODES[a][1]] - (lut[0][CODES[b][0]] + lut[1][CODES[b][1]]) || a - b).slice(0, K);
  return { top, dist: 8 };
}

/** averaged over 50 seeded random queries */
export const QS: P[] = (() => { const r = rand(11); return Array.from({ length: 50 }, () => [0.1 + r() * 0.8, 0.1 + r() * 0.8] as P); })();
export function bench(fn: (q: P) => { top: number[]; dist: number }) {
  let rc = 0, dc = 0;
  QS.forEach((q) => { const t = flat(q).top, r = fn(q); rc += recall(r.top, t); dc += r.dist; });
  return { recall: rc / QS.length, dist: dc / QS.length };
}
export const BENCH = [
  { name: 'flat', col: '#475569', ...bench(flat) },
  ...[1, 2, 3].map((p) => ({ name: `IVF nprobe ${p}`, col: '#b45309', ...bench((q) => ivf(q, p)) })),
  ...[10, 20, 40].map((e) => ({ name: `HNSW ef ${e}`, col: '#7c3aed', ...bench((q) => hnsw(q, e)) })),
];
/** PQ: recall of ranking by 4-bit codes (2 bits per coordinate) instead of 64-bit float pairs */
export const PQ_BENCH = bench(pq);
export const rec = (got: number[], q: P = QUERY) => recall(got, flat(q).top);
export const f2 = (v: number) => v.toFixed(2);

/* ================= drawing ================= */
const X = (u: number) => -4.4 + u * 4.5, Y = (v: number) => -2.35 + v * 4.5;
const CELL = ['#fde68a', '#bfdbfe', '#bbf7d0', '#fbcfe8', '#ddd6fe', '#fed7aa', '#a5f3fc', '#e9d5ff'];
const CELL_INK = ['#b45309', '#1d4ed8', '#15803d', '#be185d', '#6d28d9', '#c2410c', '#0e7490', '#7e22ce'];
function Dot({ p, color, r = 0.045, z = 0 }: { p: P; color: string; r?: number; z?: number }) {
  return <mesh position={[X(p[0]), Y(p[1]), z]}><sphereGeometry args={[r, 10, 8]} /><meshStandardMaterial color={color} /></mesh>;
}
function Frame() {
  return <Line points={[[X(0), Y(0), -0.05], [X(1), Y(0), -0.05], [X(1), Y(1), -0.05], [X(0), Y(1), -0.05], [X(0), Y(0), -0.05]]} color="#cbd5e1" lineWidth={1} />;
}
function Query() {
  return (
    <group>
      <mesh position={[X(QUERY[0]), Y(QUERY[1]), 0.1]}><boxGeometry args={[0.16, 0.16, 0.05]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[X(QUERY[0]) + 0.05, Y(QUERY[1]) + 0.22, 0.1]} size={0.12} color="#b91c1c">query</Label>
    </group>
  );
}
function Stats({ lines }: { lines: [string, string][] }) {
  return (
    <group position={[2.75, 1.5, 0]}>
      {lines.map(([txt, col], i) => <Label key={i} position={[0, -i * 0.42, 0]} size={i === 0 ? 0.15 : 0.13} color={col} maxWidth={3.6}>{txt}</Label>)}
    </group>
  );
}

/* ---------- 1. flat ---------- */
function FlatScene() {
  const t = useSceneTime();
  const { top } = flat(QUERY);
  const k = Math.floor(seg(t, 0.2, 3) * N);
  return (
    <group>
      <Frame />
      {PTS.map((p, i) => <Dot key={i} p={p} color={i < k ? (t > 3.1 && top.includes(i) ? '#16a34a' : '#93c5fd') : '#e2e8f0'} r={t > 3.1 && top.includes(i) ? 0.07 : 0.045} />)}
      <Query />
      <Stats lines={[['Flat (brute force) index', '#334155'], [`distances computed: ${k} / ${N}`, '#1d4ed8'], ['compares the query with every vector', '#475569'], [t > 3.1 ? 'green = the exact 10 nearest: recall 1.00' : 'scanning…', '#15803d'], ['cost grows linearly with N: 10M vectors = 10M distances per query', '#475569']]} />
    </group>
  );
}
export function FlatMovie() {
  return (
    <Movie3D duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'Brute force: exact, but every query touches every vector'}>
      <FlatScene />
    </Movie3D>
  );
}

/* ---------- 2. IVF ---------- */
function IvfScene({ np }: { np: number }) {
  const t = useSceneTime();
  const r = ivf(QUERY, np);
  const show = seg(t, 0.8, 1.6);
  return (
    <group>
      <Frame />
      {PTS.map((p, i) => { const c = KM.asg[i]; const on = r.cells.includes(c); const hit = t > 1.7 && r.top.includes(i); return <Dot key={i} p={p} color={hit ? '#16a34a' : on && show > 0 ? CELL_INK[c] : CELL[c]} r={hit ? 0.07 : 0.045} />; })}
      {KM.cen.map((c, j) => (
        <group key={j}>
          <mesh position={[X(c[0]), Y(c[1]), 0.08]}><octahedronGeometry args={[0.11]} /><meshStandardMaterial color={r.cells.includes(j) ? '#0f172a' : '#94a3b8'} /></mesh>
          {r.cells.includes(j) && <Label position={[X(c[0]), Y(c[1]) - 0.2, 0.1]} size={0.11} color="#0f172a">{`#${r.cells.indexOf(j) + 1}`}</Label>}
        </group>
      ))}
      <Query />
      <Stats lines={[[`IVF, ${NLIST} cells, nprobe = ${np}`, '#334155'], [`1) compare query with ${NLIST} centroids (◆)`, '#475569'], [`2) scan only the ${np} nearest cell${np > 1 ? 's' : ''}: ${r.scanned.length} points`, '#b45309'], [`distances: ${r.dist} instead of ${N}`, '#1d4ed8'], [`recall@10 = ${f2(rec(r.top))}`, rec(r.top) === 1 ? '#15803d' : '#b91c1c']]} />
    </group>
  );
}
export function IvfMovie() {
  const [np, setNp] = useState(1);
  return (
    <Movie3D key={np} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => 'IVF: k-means cells; search only the cells nearest the query'}
      controls={<div className="lsn-pills" role="group" aria-label="nprobe">{[1, 2, 3].map((v) => <button key={v} type="button" aria-pressed={np === v} onClick={() => setNp(v)}>{`nprobe ${v}`}</button>)}</div>}>
      <IvfScene np={np} />
    </Movie3D>
  );
}

/* ---------- 3. HNSW ---------- */
function HnswScene({ ef }: { ef: number }) {
  const t = useSceneTime();
  const r = useMemo(() => hnsw(QUERY, ef), [ef]);
  const edges0 = useMemo(() => { const e: [P, P][] = []; G0.forEach((s, i) => s.forEach((j) => { if (j > i) e.push([PTS[i], PTS[j]]); })); return e; }, []);
  const pk = Math.min(r.path.length, 1 + Math.floor(seg(t, 0.3, 1.6) * r.path.length));
  const vis = t > 1.7;
  return (
    <group>
      <Frame />
      {edges0.map(([a, b], i) => <Line key={`e${i}`} points={[[X(a[0]), Y(a[1]), -0.02], [X(b[0]), Y(b[1]), -0.02]]} color="#e2e8f0" lineWidth={0.8} />)}
      {PTS.map((p, i) => { const hit = t > 2.4 && r.top.includes(i); const v = vis && r.visited.includes(i); return <Dot key={i} p={p} color={hit ? '#16a34a' : TOP_IDS.includes(i) ? '#a78bfa' : v ? '#60a5fa' : '#e2e8f0'} r={hit ? 0.07 : TOP_IDS.includes(i) ? 0.065 : 0.045} />; })}
      {pk > 1 && <Line points={r.path.slice(0, pk).map((i) => [X(PTS[i][0]), Y(PTS[i][1]), 0.12] as [number, number, number])} color="#6d28d9" lineWidth={3} />}
      <Query />
      <Stats lines={[[`HNSW-style graph, ef = ${ef}`, '#334155'], [`top layer (purple, ${TOP_IDS.length} nodes): greedy hops ${r.path.length - 1}`, '#6d28d9'], [`bottom layer: beam search keeping ${ef} best`, '#1d4ed8'], [`distances: ${r.dist} instead of ${N}`, '#1d4ed8'], [`recall@10 = ${f2(rec(r.top))}`, rec(r.top) === 1 ? '#15803d' : '#b91c1c']]} />
    </group>
  );
}
export function HnswMovie() {
  const [ef, setEf] = useState(10);
  return (
    <Movie3D key={ef} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'HNSW: long hops on a sparse top layer, then a local beam search below'}
      controls={<div className="lsn-pills" role="group" aria-label="ef">{[10, 20, 40].map((v) => <button key={v} type="button" aria-pressed={ef === v} onClick={() => setEf(v)}>{`ef ${v}`}</button>)}</div>}>
      <HnswScene ef={ef} />
    </Movie3D>
  );
}

/* ---------- PQ ---------- */
function PqScene() {
  const t = useSceneTime();
  const g = seg(t, 0.4, 1.8);
  const r = pq(QUERY);
  return (
    <group>
      <Frame />
      {BOOKS[0].map((x, j) => <Line key={`bx${j}`} points={[[X(x), Y(0), -0.03], [X(x), Y(1), -0.03]]} color="#99f6e4" lineWidth={1} />)}
      {BOOKS[1].map((y, j) => <Line key={`by${j}`} points={[[X(0), Y(y), -0.03], [X(1), Y(y), -0.03]]} color="#99f6e4" lineWidth={1} />)}
      {PTS.map((p, i) => { const qp: P = [BOOKS[0][CODES[i][0]], BOOKS[1][CODES[i][1]]]; const hit = t > 2 && r.top.includes(i); return <Dot key={i} p={[p[0] + (qp[0] - p[0]) * g, p[1] + (qp[1] - p[1]) * g]} color={hit ? (rec([i]) > 0 ? '#16a34a' : '#dc2626') : '#5eead4'} r={hit ? 0.07 : 0.045} />; })}
      <Query />
      <Stats lines={[['Product quantization (toy)', '#334155'], ['x and y each get a 4-centroid codebook (teal lines)', '#0f766e'], ['each point is stored as 2 ids = 4 bits; it snaps to its code', '#475569'], [`ranking by codes: recall@10 = ${f2(rec(r.top))} for this query`, '#b91c1c'], ['many points share a code, so ties hide the true order', '#475569']]} />
    </group>
  );
}
export function PqMovie() {
  return (
    <Movie3D duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'PQ stores codebook ids instead of floats: tiny, but approximate'}>
      <PqScene />
    </Movie3D>
  );
}

/* ---------- 4. recall vs work ---------- */
function TradeScene() {
  const t = useSceneTime();
  const PX = (d: number) => -4.0 + (d / N) * 4.6, PY = (r: number) => -1.9 + (r - 0.5) * 7.2;
  return (
    <group>
      <Line points={[[PX(0), PY(0.5), 0], [PX(N), PY(0.5), 0]]} color="#94a3b8" lineWidth={1.2} />
      <Line points={[[PX(0), PY(0.5), 0], [PX(0), PY(1.02), 0]]} color="#94a3b8" lineWidth={1.2} />
      <Label position={[-1.7, -2.3, 0]} size={0.12} color="#475569">avg distance computations per query (50 queries) →</Label>
      {[0.5, 0.75, 1].map((r) => <Label key={r} position={[PX(0) - 0.12, PY(r), 0]} size={0.12} color="#475569" anchorX="right">{`${r}`}</Label>)}
      <Label position={[PX(0) + 0.1, PY(1.02) + 0.22, 0]} size={0.12} color="#475569" anchorX="left">recall@10 ↑</Label>
      {BENCH.map((b, i) => {
        const g = Math.max(0.001, seg(t, 0.2 + i * 0.2, 0.5 + i * 0.2));
        return (
          <group key={b.name}>
            <group scale={[g, g, 1]} position={[PX(b.dist), PY(b.recall), 0]}>
              <mesh><sphereGeometry args={[0.1, 12, 10]} /><meshStandardMaterial color={b.col} /></mesh>
              <Label position={[0, i % 2 ? -0.24 : 0.24, 0]} size={0.12} color={b.col}>{`${i + 1}`}</Label>
            </group>
            <Label position={[1.2, 1.7 - i * 0.42, 0]} size={0.13} color={b.col} anchorX="left">{`${i + 1}. ${b.name}: recall ${f2(b.recall)}, ${Math.round(b.dist)} distances`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function TradeMovie() {
  return (
    <Movie3D duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Every approximate index trades a little recall for much less work'}>
      <TradeScene />
    </Movie3D>
  );
}
