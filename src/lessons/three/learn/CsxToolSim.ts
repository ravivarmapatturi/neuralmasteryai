/** Toy developer-tooling mechanics: a real shell pipeline, real Git object hashing (SHA-1), merge vs rebase, bisect. */

/* ---------- a shell pipeline over a real toy log ---------- */
export const LOG = [
  'step 100 loss 2.31 lr 3e-4',
  'step 200 loss 1.92 lr 3e-4',
  'WARN dataloader slow',
  'step 300 loss 1.71 lr 3e-4',
  'step 400 loss nan lr 3e-4',
  'step 500 loss 1.55 lr 3e-4',
  'INFO checkpoint saved',
  'step 600 loss 1.48 lr 3e-4',
  'step 700 loss 1.62 lr 3e-4',
  'ERROR CUDA out of memory',
];
/** grep "loss" | awk '{print $4}' | grep -v nan | sort -n | head -3 */
export function pipeline() {
  const s1 = LOG.filter((l) => l.includes('loss'));
  const s2 = s1.map((l) => l.split(/\s+/)[3]);
  const s3 = s2.filter((v) => v !== 'nan');
  const s4 = [...s3].sort((a, b) => Number(a) - Number(b));
  const s5 = s4.slice(0, 3);
  return [
    { cmd: 'cat train.log', out: LOG },
    { cmd: 'grep loss', out: s1 },
    { cmd: "awk '{print $4}'", out: s2 },
    { cmd: 'grep -v nan', out: s3 },
    { cmd: 'sort -n', out: s4 },
    { cmd: 'head -3', out: s5 },
  ];
}

/* ---------- permissions: octal digit = r*4 + w*2 + x ---------- */
export function permBits(mode: string) {
  return mode.split('').map((d) => { const n = Number(d); return [(n & 4) > 0, (n & 2) > 0, (n & 1) > 0]; });
}

/* ---------- SHA-1 (as Git uses it), small and synchronous ---------- */
export function sha1(msg: string): string {
  const bytes = new TextEncoder().encode(msg);
  const l = bytes.length, words = (((l + 8) >> 6) + 1) * 16, w = new Array<number>(words).fill(0);
  for (let i = 0; i < l; i++) w[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  w[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
  w[words - 1] = l * 8;
  let [a, b, c, d, e] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
  const rol = (x: number, n: number) => (x << n) | (x >>> (32 - n));
  for (let i = 0; i < words; i += 16) {
    const W = w.slice(i, i + 16);
    for (let t = 16; t < 80; t++) W[t] = rol(W[t - 3] ^ W[t - 8] ^ W[t - 14] ^ W[t - 16], 1);
    let [A, B, C, D, E] = [a, b, c, d, e];
    for (let t = 0; t < 80; t++) {
      const f = t < 20 ? (B & C) | (~B & D) : t < 40 ? B ^ C ^ D : t < 60 ? (B & C) | (B & D) | (C & D) : B ^ C ^ D;
      const k = t < 20 ? 0x5a827999 : t < 40 ? 0x6ed9eba1 : t < 60 ? 0x8f1bbcdc : 0xca62c1d6;
      const tmp = (rol(A, 5) + f + E + k + W[t]) | 0;
      E = D; D = C; C = rol(B, 30); B = A; A = tmp;
    }
    a = (a + A) | 0; b = (b + B) | 0; c = (c + C) | 0; d = (d + D) | 0; e = (e + E) | 0;
  }
  return [a, b, c, d, e].map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
/** Git's blob id: sha1("blob <bytes>\0<content>"). */
export const blobId = (content: string) => sha1(`blob ${new TextEncoder().encode(content).length}\0${content}`);
const short = (h: string) => h.slice(0, 7);

/** Two snapshots: commit 2 edits train.py only, so config.yaml's blob is reused. Tree/commit ids hash a simplified text form. */
export const FILES_1 = { 'train.py': 'lr = 3e-4\n', 'config.yaml': 'batch: 64\n' };
export const FILES_2 = { 'train.py': 'lr = 1e-4\n', 'config.yaml': 'batch: 64\n' };
export function snapshot(files: Record<string, string>, parent: string | null, msg: string) {
  const blobs = Object.entries(files).map(([name, body]) => ({ name, id: short(blobId(body)), body: body.trim() }));
  const tree = short(sha1(blobs.map((b) => `${b.name} ${b.id}`).join('\n')));
  const commit = short(sha1(`tree ${tree}\nparent ${parent ?? '-'}\n\n${msg}`));
  return { blobs, tree, commit, parent, msg };
}
export function twoCommits() {
  const c1 = snapshot(FILES_1, null, 'baseline');
  const c2 = snapshot(FILES_2, c1.commit, 'lower lr');
  return { c1, c2, reused: c1.blobs.filter((b) => c2.blobs.some((x) => x.id === b.id)).map((b) => b.name) };
}

/** main: A-B-C; feature branched at A with F1, F2. Merge adds M (two parents); rebase replays F1, F2 onto C with new ids. */
export type Integrate = 'merge' | 'rebase';
export function history(how: Integrate) {
  const c = (msg: string, parent: string) => short(sha1(`parent ${parent}\n${msg}`));
  const A = c('A', '-'), B = c('B', A), C = c('C', B);
  const F1 = c('F1', A), F2 = c('F2', F1);
  if (how === 'merge') {
    const M = short(sha1(`parent ${C}\nparent ${F2}\nmerge`));
    return { main: [A, B, C], feature: [F1, F2], extra: [M], oldFeature: [F1, F2] };
  }
  const F1r = c('F1', C), F2r = c('F2', F1r);
  return { main: [A, B, C], feature: [F1r, F2r], extra: [], oldFeature: [F1, F2] };
}

/** Bisect: commits 0..49, first bad commit `bad`. Returns each probe. */
export function bisect(bad: number, n = 50) {
  let good = 0, hi = n - 1; // 0 known good, n-1 known bad
  const probes: { at: number; isBad: boolean; lo: number; hi: number }[] = [];
  while (hi - good > 1) {
    const mid = Math.floor((good + hi) / 2), isBad = mid >= bad;
    probes.push({ at: mid, isBad, lo: good, hi });
    if (isBad) hi = mid; else good = mid;
  }
  return { probes, found: hi };
}
