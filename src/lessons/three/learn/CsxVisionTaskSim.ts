/** Vision tasks toys: IoU tracking association (page's boxes), greedy vs optimal assignment, stereo depth error, OKS. */
export type Box = [number, number, number, number];
export function iou(a: Box, b: Box) {
  const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = ix * iy, area = (r: Box) => (r[2] - r[0]) * (r[3] - r[1]);
  return inter / (area(a) + area(b) - inter);
}
export const TRACKS: Record<string, Box> = { car_7: [100, 100, 200, 180], car_9: [300, 120, 380, 190] };
export type Frame = 'normal motion' | 'car_7 moves fast';
export function detections(f: Frame): Box[] {
  return [[305, 125, 388, 196], f === 'normal motion' ? [108, 104, 210, 186] : [180, 100, 280, 180], [500, 50, 540, 90]];
}
export const IOU_MIN = 0.3;
/** Exhaustive one-to-one assignment (what Hungarian computes) for 2 tracks × 3 detections. */
export function associate(f: Frame) {
  const names = Object.keys(TRACKS), dets = detections(f);
  const M = names.map((n) => dets.map((d) => iou(TRACKS[n], d)));
  let best: number[] = [], bestS = -1;
  for (let a = 0; a < dets.length; a++) for (let b = 0; b < dets.length; b++) if (a !== b) { const s = M[0][a] + M[1][b]; if (s > bestS) { bestS = s; best = [a, b]; } }
  const matches = names.map((n, r) => ({ track: n, det: best[r], iou: M[r][best[r]], ok: M[r][best[r]] >= IOU_MIN }));
  const used = new Set(matches.filter((m) => m.ok).map((m) => m.det));
  return { M, matches, newTracks: dets.map((_, i) => i).filter((i) => !used.has(i)) };
}
/** The page's greedy trap: A–1 0.6, A–2 0.5, B–1 0.55, B–2 0. */
export const TRAP = [[0.6, 0.5], [0.55, 0]];
export function greedy(M: number[][]) {
  const pairs: [number, number][] = []; const rows = new Set<number>(), cols = new Set<number>();
  const all = M.flatMap((r, i) => r.map((v, j) => ({ i, j, v }))).sort((a, b) => b.v - a.v);
  for (const e of all) if (!rows.has(e.i) && !cols.has(e.j) && e.v > 0) { pairs.push([e.i, e.j]); rows.add(e.i); cols.add(e.j); }
  return { pairs, total: pairs.reduce((s, [i, j]) => s + M[i][j], 0) };
}
export function optimal(M: number[][]) {
  const a = M[0][0] + M[1][1], b = M[0][1] + M[1][0];
  return a >= b ? { pairs: [[0, 0], [1, 1]] as [number, number][], total: a } : { pairs: [[0, 1], [1, 0]] as [number, number][], total: b };
}

/** Stereo: Z = fB/d; one pixel of disparity error gives ≈ Z²/(fB) metres. */
export const F_PX = 700;
export const depth = (d: number, B: number) => (F_PX * B) / d;
export const depthErr = (Z: number, B: number) => (Z * Z) / (F_PX * B);
