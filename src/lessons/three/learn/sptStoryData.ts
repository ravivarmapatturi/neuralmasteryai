/**
 * Speech-and-audio-tasks story data. Everything is computed here by plain loops. The inputs are small, made-up tables
 * (labelled in the lesson as made up): CTC posteriors, language-model log probabilities, 2-D speaker embeddings, trial scores,
 * frame samples, keyword posteriors, listener ratings and latency components. No random numbers. No browser imports.
 * The card rows (ROWS) live here as plain strings so a script can check their length.
 */
export const nz = (v: number, d = 3) => { const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d); return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−'); };
const rd = (v: number, d = 9) => Number(v.toFixed(d));
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const c3 = (v: number) => v.toLocaleString('en-US');

/* ---------- 1. three ASR designs: how many steps each takes for one clip ---------- */
export const ASR = (() => {
  const secs = 2, fps = 100, sub = 4, text = 'turn the lights off';
  const frames = secs * fps, T = frames / sub, U = text.length;
  return { secs, fps, sub, text, frames, T, U, blankOrRepeat: T - U, decSteps: U + 1, attW: (U + 1) * T, lattice: T * (U + 1), pathLen: T + U, win: 30 * fps, winSub: (30 * fps) / sub };
})();

/* ---------- 2. greedy versus beam on a 2-frame table (made-up posteriors) ---------- */
export const SYM = ['ε', 'a', 'b'];
export const POST = [[0.4, 0.4], [0.35, 0.35], [0.25, 0.25]]; // POST[symbol][frame]
const col = (t: number) => POST.map((r) => r[t]);
const collapse = (p: string[]) => { const o: string[] = []; let prev = ''; for (const s of p) { if (s !== prev && s !== 'ε') o.push(s); prev = s; } return o.join(''); };
export const PATHS = (() => {
  const out: { path: string; p: number; text: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push({ path: SYM[i] + SYM[j], p: rd(POST[i][0] * POST[j][1]), text: collapse([SYM[i], SYM[j]]) });
  return out;
})();
export const TEXTS = (() => {
  const m = new Map<string, number>();
  for (const q of PATHS) m.set(q.text, (m.get(q.text) ?? 0) + q.p);
  return [...m.entries()].map(([text, p]) => ({ text: text || '(empty)', p: rd(p), n: PATHS.filter((q) => q.text === (text === '(empty)' ? '' : text)).length })).sort((a, b) => b.p - a.p);
})();
export const GREEDY = (() => { const best = [0, 1].map((t) => col(t).indexOf(Math.max(...col(t)))); const path = best.map((i) => SYM[i]); return { path, p: rd(best.reduce((s, i, t) => s * POST[i][t], 1)), text: collapse(path) || '(empty)' }; })();
/** beam of width 2 over text prefixes: after each frame keep the 2 likeliest prefixes, merging paths that give the same text */
export const BEAM = (() => {
  const W = 2;
  let beam: { text: string; p: number }[] = [{ text: '', p: 1 }];
  const hist: { text: string; p: number }[][] = [];
  for (let t = 0; t < 2; t++) {
    const m = new Map<string, number>();
    for (const b of beam) for (let s = 0; s < 3; s++) { const text = collapse([...b.text.split(''), ...(t === 0 ? [SYM[s]] : [b.text.slice(-1) || 'ε', SYM[s]])]); const key = t === 0 ? text : collapse([...b.text.split('').slice(0, -1), b.text.slice(-1), SYM[s]]); m.set(t === 0 ? text : key, (m.get(t === 0 ? text : key) ?? 0) + b.p * POST[s][t]); }
    const all = [...m.entries()].map(([text, p]) => ({ text, p: rd(p) })).sort((a, b) => b.p - a.p);
    hist.push(all);
    beam = all.slice(0, W);
  }
  return { W, hist, best: beam[0] };
})();
export const PATH_COUNT = (T: number) => 3 ** T;
export const BIG_PATHS = { T: 50, digits: (3n ** 50n).toString().length };

/* ---------- 3. language-model fusion (made-up log probabilities, natural log) ---------- */
export const FUSE = (() => {
  const hyps = [
    { text: 'wreck a nice beach', words: 4, ac: -10.2, lm: -14.0 },
    { text: 'recognise speech', words: 2, ac: -10.9, lm: -9.5 },
  ];
  const lam = 0.5, beta = 0.5;
  const score = (h: { ac: number; lm: number; words: number }, l = lam, b = beta) => rd(h.ac + l * h.lm + b * h.words, 6);
  const rows = hyps.map((h) => ({ ...h, lmPart: rd(lam * h.lm, 6), wordPart: rd(beta * h.words, 6), total: score(h) }));
  const sweep = [0, 0.2, 0.4, 0.6, 0.8, 1].map((l) => { const a = score(hyps[0], l), b = score(hyps[1], l); return { l, a, b, win: a > b ? hyps[0].text : hyps[1].text }; });
  // the lambda where the two scores are equal: ac0 + l*lm0 + beta*w0 = ac1 + l*lm1 + beta*w1
  const flip = ((hyps[1].ac + beta * hyps[1].words) - (hyps[0].ac + beta * hyps[0].words)) / (hyps[0].lm - hyps[1].lm);
  return { hyps, lam, beta, rows, sweep, flip, noLm: [hyps[0].ac, hyps[1].ac] };
})();

/* ---------- 4. speaker embeddings (2-D toy, made up) and cosine ---------- */
export const EMB = { enrol: [4, 3], genuine: [3, 4], impostor: [-1, 5], second: [-1, 5], third: [2, -4] } as const;
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1];
const norm = (a: readonly number[]) => Math.hypot(a[0], a[1]);
export const cos2 = (a: readonly number[], b: readonly number[]) => rd(dot(a, b) / (norm(a) * norm(b)), 6);
export const COSV = (() => {
  const g = { dot: dot(EMB.enrol, EMB.genuine), na: norm(EMB.enrol), nb: norm(EMB.genuine), cos: cos2(EMB.enrol, EMB.genuine) };
  const i = { dot: dot(EMB.enrol, EMB.impostor), na: norm(EMB.enrol), nb: norm(EMB.impostor), cos: cos2(EMB.enrol, EMB.impostor) };
  const thr = 0.7;
  const scaled = cos2(EMB.enrol, [6, 8]);
  return { g, i, thr, scaled, ident: [EMB.enrol, EMB.second, EMB.third].map((e) => cos2(e, EMB.genuine)) };
})();

/* ---------- 5. equal error rate from two short lists of scores (made up) ---------- */
export const GEN = [0.91, 0.84, 0.77, 0.62, 0.48];
export const IMP = [0.55, 0.41, 0.33, 0.27, 0.12];
export const EER = (() => {
  const far = (t: number) => IMP.filter((s) => s >= t).length / IMP.length;
  const frr = (t: number) => GEN.filter((s) => s < t).length / GEN.length;
  const ths = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  const table = ths.map((t) => ({ t, far: far(t), frr: frr(t), fa: IMP.filter((s) => s >= t).length, fr: GEN.filter((s) => s < t).length }));
  const best = table.reduce((a, b) => (Math.abs(b.far - b.frr) < Math.abs(a.far - a.frr) ? b : a));
  return { table, best, far, frr };
})();

/* ---------- 6. voice activity detection: frame energy against a threshold (made-up samples) ---------- */
export const VAD = (() => {
  const frames = [
    [0.02, -0.01, 0.03, -0.02], [0.01, 0.02, -0.03, 0.02], [0.3, -0.45, 0.4, -0.35], [0.5, -0.4, 0.45, -0.55],
    [0.03, 0.02, -0.03, 0.04], [0.35, -0.3, 0.4, -0.25], [0.03, -0.02, 0.02, -0.01], [0.01, 0.02, -0.01, 0.02],
  ];
  const energy = frames.map((f) => rd(sum(f.map((v) => v * v)) / f.length));
  const floor = rd((energy[0] + energy[1]) / 2);
  const mult = 4, thr = rd(floor * mult);
  const raw = energy.map((e) => e > thr);
  const hang = 1;
  const smooth = raw.map((r, i) => r || (i >= 1 && raw.slice(Math.max(0, i - hang), i).some(Boolean)));
  return { frames, energy, floor, mult, thr, raw, smooth, hang };
})();

/* ---------- 7. keyword spotting: smooth the per-frame posterior over a window (made up) ---------- */
export const KWS = (() => {
  const real = [0.02, 0.05, 0.1, 0.45, 0.85, 0.92, 0.88, 0.3, 0.06, 0.03];
  const spike = [0.02, 0.03, 0.95, 0.04, 0.02, 0.03, 0.02, 0.02, 0.03, 0.02];
  const W = 3;
  const smooth = (p: number[]) => p.map((_, i) => (i < W - 1 ? NaN : rd(sum(p.slice(i - W + 1, i + 1)) / W)));
  const sr = smooth(real), ss = smooth(spike);
  const firstAbove = (s: number[], th: number) => s.findIndex((v) => v > th);
  return { real, spike, W, sr, ss, thr: 0.7, maxReal: Math.max(...sr.filter((v) => !Number.isNaN(v))), maxSpike: Math.max(...ss.filter((v) => !Number.isNaN(v))), fire: firstAbove(sr, 0.7),
    sweep: [0.5, 0.7, 0.9].map((th) => ({ th, at: firstAbove(sr, th), spikeAt: firstAbove(ss, th) })), perSec: 100 };
})();

/* ---------- 8. diarisation: cluster six segment embeddings (2-D, made up) and score with DER ---------- */
export const SEGS = [[1.0, 0.2], [0.9, 0.3], [-0.8, 1.0], [1.1, 0.1], [-0.9, 0.9], [-0.7, 1.1]];
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const DIST = SEGS.map((a) => SEGS.map((b) => rd(dist(a, b), 6)));
/** average-linkage agglomerative clustering; returns the merges (clusters, distance) and the clusters after stopping at threshold th */
function agglo(th: number) {
  let cl: number[][] = SEGS.map((_, i) => [i]);
  const merges: { a: number[]; b: number[]; d: number }[] = [];
  for (;;) {
    let best = { i: -1, j: -1, d: Infinity };
    for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) {
      const d = sum(cl[i].flatMap((x) => cl[j].map((y) => DIST[x][y]))) / (cl[i].length * cl[j].length);
      if (d < best.d) best = { i, j, d };
    }
    if (best.i < 0 || best.d > th) break;
    merges.push({ a: cl[best.i], b: cl[best.j], d: rd(best.d, 4) });
    cl = cl.filter((_, k) => k !== best.i && k !== best.j).concat([[...cl[best.i], ...cl[best.j]].sort((x, y) => x - y)]);
  }
  return { merges, clusters: cl.sort((a, b) => a[0] - b[0]) };
}
export const DIAR = (() => {
  const th = 1.0;
  const run = agglo(th);
  const [c1, c2] = run.clusters;
  const next = rd(sum(c1.flatMap((x) => c2.map((y) => DIST[x][y]))) / (c1.length * c2.length), 4);
  return { th, ...run, next, counts: [0.1, 0.3, 1.0, 3.0].map((t) => ({ t, k: agglo(t).clusters.length })) };
})();
export const DER = (() => { const ref = 50, miss = 3, fa = 2, conf = 4; return { ref, miss, fa, conf, der: rd((miss + fa + conf) / ref) }; })();

/* ---------- 9. audio classification: softmax versus per-class sigmoid (made-up logits) ---------- */
export const CLS = (() => {
  const names = ['dog bark', 'glass break', 'speech'];
  const logits = [2.0, -0.5, 1.2];
  const ex = logits.map(Math.exp), z = sum(ex);
  const soft = ex.map((e) => rd(e / z, 6));
  const sig = logits.map((l) => rd(1 / (1 + Math.exp(-l)), 6));
  const secs = 10, fps = 100, mels = 128, P = 16;
  const patches = Math.floor((secs * fps) / P) * (mels / P);
  return { names, logits, ex: ex.map((e) => rd(e, 6)), z: rd(z, 6), soft, sig, thr: 0.5, secs, fps, mels, P, patches, tf: Math.floor((secs * fps) / P), fq: mels / P };
})();

/* ---------- 10. enhancement: spectral subtraction on one frame of 5 bins (made-up magnitudes) ---------- */
export const ENH = (() => {
  const noisy = [2.0, 5.0, 1.0, 0.5, 3.0];
  const noise = [0.6, 0.7, 0.8, 0.7, 0.5];
  const raw = noisy.map((v, i) => rd(v - noise[i]));
  const floorFrac = 0.1;
  const clean = noisy.map((v, i) => rd(Math.max(v - noise[i], floorFrac * v)));
  const mask = noisy.map((v, i) => rd(clean[i] / v, 6));
  const eNoisy = rd(sum(noisy.map((v) => v * v))), eClean = rd(sum(clean.map((v) => v * v)));
  return { noisy, noise, raw, floorFrac, clean, mask, eNoisy, eClean };
})();

/* ---------- 11. TTS naturalness: mean opinion score from ratings (made up) ---------- */
const mos = (r: number[]) => { const n = r.length, m = sum(r) / n, sd = Math.sqrt(sum(r.map((v) => (v - m) ** 2)) / (n - 1)), ci = 1.96 * sd / Math.sqrt(n); return { n, m: rd(m, 6), sd: rd(sd, 6), ci: rd(ci, 6), lo: rd(m - ci, 6), hi: rd(m + ci, 6) }; };
export const MOS = (() => {
  const a = [4, 5, 4, 4, 3, 5, 4, 4, 5, 4], b = [3, 4, 3, 3, 4, 3, 2, 4, 3, 3];
  const A = mos(a), B = mos(b);
  return { a, b, A, B, overlap: A.lo <= B.hi && B.lo <= A.hi };
})();
const wer = (ref: string, hyp: string) => { const r = ref.split(' '), h = hyp.split(' '); const d = Array.from({ length: r.length + 1 }, (_, i) => Array.from({ length: h.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))); for (let i = 1; i <= r.length; i++) for (let j = 1; j <= h.length; j++) d[i][j] = Math.min(d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1); return { edits: d[r.length][h.length], n: r.length, wer: rd(d[r.length][h.length] / r.length) }; };
export const ROUND = { text: 'turn the kitchen lights off', heard: 'turn the kitchen light off', ...wer('turn the kitchen lights off', 'turn the kitchen light off') };

/* ---------- 12. streaming latency budget (made-up component times in ms) ---------- */
export const LAT = (() => {
  const chunkFrames = 16, frameMs = 10;
  const parts = [['wait for the chunk', chunkFrames * frameMs], ['encoder look-ahead', 40], ['model compute', 30], ['emit and decode', 10], ['network', 50]] as [string, number][];
  const total = sum(parts.map((p) => p[1]));
  const budget = 300;
  const cascade = [['ASR final', 200], ['LLM first token', 300], ['TTS first audio', 150]] as [string, number][];
  const nativeMs = 300;
  return { chunkFrames, frameMs, parts, total, budget, window: 30000, cascade, cascadeTotal: sum(cascade.map((p) => p[1])), nativeMs };
})();

/* ---------- card rows (plain strings, each at most 70 characters) ---------- */
const A_ = ASR, F_ = FUSE, C_ = COSV, E_ = EER, V_ = VAD, K_ = KWS, D_ = DIAR, N_ = ENH, M_ = MOS;
const sp = (a: number[]) => a.map((v) => nz(v, 2)).join(', ');
const gi = EER.best;
export const ROWS: Record<string, string[]> = {
  sum: [
    `${A_.frames} frames to ${A_.T} steps; beam found "${BEAM.best.text}" at ${nz(BEAM.best.p, 4)}`,
    `fusion: B ${nz(F_.rows[1].total, 2)} beats A ${nz(F_.rows[0].total, 2)}`,
    `cosine ${nz(C_.g.cos, 2)} accepted, ${nz(C_.i.cos, 2)} rejected; EER ${nz(E_.best.far * 100, 0)}%`,
    `VAD: frames ${V_.raw.map((r, i) => (r ? i : -1)).filter((i) => i >= 0).join(', ')}, hangover adds 4 and 6`,
    `keyword fires at frame ${K_.fire}; ${D_.clusters.length} speakers, DER ${nz(DER.der, 2)}`,
    `enhance: energy ${nz(N_.eNoisy, 2)} → ${nz(N_.eClean, 2)}; MOS ${nz(M_.A.m, 1)} v ${nz(M_.B.m, 1)}`,
    `latency ${LAT.total} ms of ${LAT.budget} ms`,
  ],
  asrH: [`${A_.secs} s × ${A_.fps} frames a second = ${A_.frames} frames`, `encoder keeps every ${A_.sub}th: ${A_.frames} ÷ ${A_.sub} = ${A_.T} steps (typical)`, `text "${A_.text}" has ${A_.U} symbols`, `CTC: ${A_.T} outputs, so ${A_.T} − ${A_.U} = ${A_.blankOrRepeat} are blank or repeats`, `encoder-decoder: ${A_.U} + 1 stop = ${A_.decSteps} steps`, `each step looks at ${A_.T} frames: ${A_.decSteps} × ${A_.T} = ${c3(A_.attW)} weights`, `transducer grid: ${A_.T} × ${A_.U + 1} = ${c3(A_.lattice)} cells`, `its path takes ${A_.T} + ${A_.U} = ${A_.pathLen} steps`],
  asrP: ['audio → encoder: the same first stage for all three', 'CTC: a softmax per frame, no memory of the text so far', 'encoder-decoder: a decoder asks "which frames now?"', 'transducer: frame step or text step, both see the text', 'only the text side differs'],
  asrG: ['CTC and transducer read frames as they arrive: streaming', `encoder-decoder (Whisper) takes a ${30} s window: ${c3(A_.win)} frames`, `${c3(A_.win)} ÷ ${A_.sub} = ${c3(A_.winSub)} encoder steps (same typical ratio)`, 'it must wait for the whole window before writing', 'streaming needs CTC or a transducer'],
  begH: ['table: 2 frames; each column adds up to 1 (made up)', `greedy: best per frame is ε, ε: ${nz(0.4)} × ${nz(0.4)} = ${nz(GREEDY.p, 2)}`, `its text is ${GREEDY.text}`, `text "a": aε + εa + aa = ${nz(0.35 * 0.4, 2)} + ${nz(0.4 * 0.35, 2)} + ${nz(0.35 * 0.35, 4)}`, `= ${nz(TEXTS[0].p, 4)}, more than ${nz(GREEDY.p, 2)}`, `beam of 2 keeps ${BEAM.hist[0].slice(0, 2).map((b) => `${b.text || 'ε'} ${nz(b.p, 2)}`).join(' and ')}`, `after frame 2 it finds "${BEAM.best.text}" at ${nz(BEAM.best.p, 4)}`],
  begP: TEXTS.map((t) => `${t.text}: ${t.n} path${t.n > 1 ? 's' : ''} add to ${nz(t.p, 4)}`).concat(['nine paths, five texts, total 1', 'greedy bet on one path and lost']),
  begG: ['width 1 beam = greedy; wider beams cost more', `${PATH_COUNT(2)} paths for 2 frames, ${PATH_COUNT(3)} for 3`, `3 symbols and ${BIG_PATHS.T} frames: ${BIG_PATHS.digits} digits of paths`, 'so a beam keeps only the best few prefixes', 'paths with the same text are merged, adding probabilities'],
  lmH: [`${F_.hyps[0].text}: acoustic ${nz(F_.hyps[0].ac, 1)}, LM ${nz(F_.hyps[0].lm, 1)} (made up)`, `${F_.hyps[1].text}: acoustic ${nz(F_.hyps[1].ac, 1)}, LM ${nz(F_.hyps[1].lm, 1)}`, `acoustics only: ${nz(F_.noLm[0], 1)} beats ${nz(F_.noLm[1], 1)}`, `score = acoustic + ${F_.lam} × LM + ${F_.beta} × words`, `A: ${nz(F_.hyps[0].ac, 1)} + (${nz(F_.rows[0].lmPart, 1)}) + ${nz(F_.rows[0].wordPart, 1)} = ${nz(F_.rows[0].total, 2)}`, `B: ${nz(F_.hyps[1].ac, 1)} + (${nz(F_.rows[1].lmPart, 2)}) + ${nz(F_.rows[1].wordPart, 1)} = ${nz(F_.rows[1].total, 2)}`, `B wins by ${nz(F_.rows[1].total - F_.rows[0].total, 2)}`],
  lmP: ['A: acoustic is better, language model is worse', 'B: the sentence people actually say', 'fusion adds the two scores with a weight', `the word bonus stops short texts winning by default`],
  lmG: F_.sweep.map((r) => `λ = ${nz(r.l, 1)}: A ${nz(r.a, 2)}, B ${nz(r.b, 2)} → ${r.win === F_.hyps[0].text ? 'A' : 'B'}`).concat([`they tie at λ = ${nz(F_.flip, 3)}`, 'λ and the bonus are tuned on held-out speech']),
  spkH: [`enrolled voice e = (${EMB.enrol.join(', ')}); real ones have hundreds of numbers`, `test clip g = (${EMB.genuine.join(', ')}): e·g = ${C_.g.dot}`, `|e| = ${nz(C_.g.na, 0)}, |g| = ${nz(C_.g.nb, 0)}`, `cosine = ${C_.g.dot} ÷ (${nz(C_.g.na, 0)} × ${nz(C_.g.nb, 0)}) = ${nz(C_.g.cos, 2)}`, `clip x = (${EMB.impostor.map((v) => nz(v, 0)).join(', ')}): x·e = ${C_.i.dot}, |x| = ${nz(C_.i.nb, 2)}`, `cosine = ${C_.i.dot} ÷ ${nz(C_.i.na * C_.i.nb, 2)} = ${nz(C_.i.cos, 2)}`, `threshold ${C_.thr} (made up): g accepted, x rejected`],
  spkP: [`e and g point the same way: ${nz(C_.g.cos, 2)}`, `e and x point apart: ${nz(C_.i.cos, 2)}`, `doubling g to (6, 8) leaves the cosine at ${nz(C_.scaled, 2)}`, 'cosine looks only at direction, not loudness or length'],
  spkG: [`verification: one cosine against one claim`, `identification: pick the largest of ${C_.ident.length}`, `g against 3 enrolled: ${C_.ident.map((v) => nz(v, 2)).join(', ')}`, `the largest is speaker 1: ${nz(C_.ident[0], 2)}`, 'closed set: someone outside the 3 still gets a name'],
  eerH: [`genuine: ${GEN.join(', ')}`, `impostor: ${IMP.join(', ')}`, `threshold ${E_.table[3].t}: impostors at or above: ${E_.table[3].fa} of 5`, `genuine below: ${E_.table[3].fr} of 5`, `false accept ${nz(E_.table[3].far, 1)}, false reject ${nz(E_.table[3].frr, 1)}`, 'equal at this threshold', `EER = ${nz(gi.far, 1)} = ${nz(gi.far * 100, 0)}%`],
  eerP: E_.table.map((r) => `t ${nz(r.t, 1)}: accepts ${r.fa}/5, rejects ${r.fr}/5`),
  eerG: [`t ${nz(E_.table[1].t, 1)}: easy to get in (FAR ${nz(E_.table[1].far, 1)}), FRR ${nz(E_.table[1].frr, 1)}`, `t ${nz(E_.table[5].t, 1)}: nobody wrong gets in, FRR ${nz(E_.table[5].frr, 1)}`, 'raising the threshold trades FAR for FRR', 'a bank picks a low-FAR point; a casual app may not', `only ${GEN.length + IMP.length} trials: real EERs use thousands`],
  vadH: [`frame = ${V_.frames[0].length} samples; energy = mean of squares`, `frame 0: (${V_.frames[0].map((v) => nz(v * v, 4)).join(' + ')}) ÷ 4 = ${nz(V_.energy[0], 5)}`, `frame 3: loud, energy ${nz(V_.energy[3], 4)}`, `noise floor = mean of frames 0, 1 = ${nz(V_.floor, 5)}`, `threshold = ${V_.mult} × floor = ${nz(V_.thr, 4)} (typical rule)`, `frame 4: ${nz(V_.energy[4], 5)}, below, so silence`, `speech frames: ${V_.raw.map((r, i) => (r ? i : -1)).filter((i) => i >= 0).join(', ')}`],
  vadP: [`energies, frames 0 to 7, against the line at ${nz(V_.thr, 4)}`, 'frames 2, 3, 5 cross the line', 'frame 4 is a short dip inside one word', `hangover of ${V_.hang} frame keeps speech on after a loud frame`, `smoothed speech frames: ${V_.smooth.map((r, i) => (r ? i : -1)).filter((i) => i >= 0).join(', ')}`],
  vadG: ['VAD cuts silence before ASR spends compute', 'it also stops text being invented on silence or music', 'steady loud noise fools energy; small models do better', 'floor and threshold adapt to the room'],
  kwsH: [`per-frame keyword probability (made up), ${K_.perSec} a second`, `window of ${K_.W} frames: average the last ${K_.W}`, `frame 4: (${K_.real[2]} + ${K_.real[3]} + ${K_.real[4]}) ÷ 3 = ${nz(K_.sr[4], 3)}`, `frame 5: (${K_.real[3]} + ${K_.real[4]} + ${K_.real[5]}) ÷ 3 = ${nz(K_.sr[5], 3)}`, `frame 6: ${nz(K_.sr[6], 3)}`, `fire when above ${K_.thr}: first at frame ${K_.fire}`, `one-frame spike ${K_.spike[2]}: best average ${nz(K_.maxSpike, 3)}, no fire`],
  kwsP: ['grey: raw probability. blue: 3-frame average', `the word lasts 3 frames above 0.8; the average passes ${K_.thr} at frame ${K_.fire}`, 'the spike is a click: raw high, average low'],
  kwsG: K_.sweep.map((s) => `threshold ${s.th}: ${s.at < 0 ? 'never fires, misses the word' : `fires at frame ${s.at}`}, spike ${s.spikeAt < 0 ? 'ignored' : 'fires'}`).concat(['low threshold: faster, more false alarms', 'high threshold: fewer false alarms, more misses']),
  diaH: [`6 segment embeddings in 2-D (made up), one per turn`, `d(0,1) = √(${nz(SEGS[0][0] - SEGS[1][0], 1)}² + (${nz(SEGS[0][1] - SEGS[1][1], 1)})²) = ${nz(DIST[0][1], 3)}`, `d(0,3) = ${nz(DIST[0][3], 3)}; d(0,2) = ${nz(DIST[0][2], 3)}`, ...D_.merges.map((m, i) => `merge ${i + 1}: {${m.a.join(',')}} + {${m.b.join(',')}} at ${nz(m.d, 3)}`), `next merge would be at ${nz(D_.next, 2)}, above ${D_.th} (a knob): stop`, `clusters: ${D_.clusters.map((c) => `{${c.join(',')}}`).join(' and ')}`],
  diaP: [`${D_.clusters.length} clusters: two speakers found without being told how many`, `speaker 1 turns: ${D_.clusters[0].join(', ')}`, `speaker 2 turns: ${D_.clusters[1].join(', ')}`, 'overlap would need one turn in both clusters'],
  diaG: D_.counts.map((c) => `stop at ${nz(c.t, 1)}: ${c.k} cluster${c.k > 1 ? 's' : ''}`).concat([`DER = (${DER.miss} + ${DER.fa} + ${DER.conf}) ÷ ${DER.ref} s = ${nz(DER.der, 2)} (made up)`, 'missed + false alarm + confusion, over speech time']),
  clsH: [`logits for 3 labels (made up): ${CLS.logits.map((v) => nz(v, 1)).join(', ')}`, `softmax: e^x = ${CLS.ex.map((v) => nz(v, 2)).join(', ')}`, `sum = ${nz(CLS.z, 2)}`, `probabilities: ${CLS.soft.map((v) => nz(v, 3)).join(', ')} (add to 1)`, `sigmoid each: ${CLS.sig.map((v) => nz(v, 3)).join(', ')}`, `above ${CLS.thr}: ${CLS.names.filter((_, i) => CLS.sig[i] > CLS.thr).join(' and ')}`],
  clsP: ['softmax: labels compete, exactly one wins', 'sigmoid: each label has its own yes/no', 'a clip with a dog and speech needs sigmoid'],
  clsG: [`${CLS.secs} s × ${CLS.fps} = ${c3(CLS.secs * CLS.fps)} frames of ${CLS.mels} mel bands`, `${CLS.P}×${CLS.P} patches: ${CLS.tf} × ${CLS.fq} = ${CLS.patches} (no overlap)`, 'each patch becomes one token for a transformer', 'a CNN reads the same spectrogram as an image'],
  enhH: [`noisy magnitudes: ${sp(N_.noisy)}`, `noise estimate from a pause: ${sp(N_.noise)}`, `subtract: ${N_.noisy.map((v, i) => nz(v - N_.noise[i], 1)).join(', ')}`, `bin 3 is ${nz(N_.raw[3], 1)}: below zero, so floor it`, `floor = ${N_.floorFrac} × ${nz(N_.noisy[3], 1)} = ${nz(N_.floorFrac * N_.noisy[3], 2)}`, `cleaned: ${sp(N_.clean)}`, `energy ${nz(N_.eNoisy, 2)} → ${nz(N_.eClean, 2)}`],
  enhP: ['grey: noisy. green: after subtraction', 'tall speech bins lose a little, bins of pure noise nearly vanish', `mask = cleaned ÷ noisy: ${sp(N_.mask)}`, 'a mask times the noisy frame gives the same result'],
  enhG: ['a network can predict the mask for each bin', 'trained on noisy and clean pairs', 'masks between 0 and 1 keep or silence each bin', 'a real-time call allows tens of ms of look-ahead'],
  mosH: [`system A ratings: ${M_.a.join(' ')}`, `mean = ${sum(M_.a)} ÷ ${M_.A.n} = ${nz(M_.A.m, 1)}`, `spread (s) = ${nz(M_.A.sd, 3)}`, `± 1.96 × ${nz(M_.A.sd, 3)} ÷ √${M_.A.n} = ${nz(M_.A.ci, 2)}`, `A: ${nz(M_.A.m, 1)}, from ${nz(M_.A.lo, 2)} to ${nz(M_.A.hi, 2)}`, `B ratings: ${M_.b.join(' ')}`, `B: ${nz(M_.B.m, 1)}, from ${nz(M_.B.lo, 2)} to ${nz(M_.B.hi, 2)}`],
  mosP: ['ratings are 1 to 5 from listeners (all made up)', `A and B ranges ${M_.overlap ? 'overlap' : 'do not overlap'}`, 'so B is clearly worse than A on these ten listeners', 'a normal-curve interval, rough for ten ratings'],
  mosG: [`ASR round trip: speak "${ROUND.text}"`, `then recognise it: "${ROUND.heard}"`, `WER = ${ROUND.edits} ÷ ${ROUND.n} = ${nz(ROUND.wer, 2)} (as on the audio fundamentals page)`, 'MOS measures naturalness, WER measures intelligibility', 'a voice can be clear and still sound robotic'],
  latH: [`chunk of ${LAT.chunkFrames} frames × ${LAT.frameMs} ms = ${LAT.chunkFrames * LAT.frameMs} ms of waiting`, ...LAT.parts.slice(1).map(([n, v]) => `${n}: ${v} ms (made up)`), `total = ${LAT.parts.map((p) => p[1]).join(' + ')} = ${LAT.total} ms`, `budget ${LAT.budget} ms: ${LAT.total <= LAT.budget ? `${LAT.budget - LAT.total} ms to spare` : 'over'}`],
  latP: LAT.parts.map(([n, v]) => `${n}: ${v} ms`).concat([`the chunk is the biggest piece: ${nz((LAT.chunkFrames * LAT.frameMs / LAT.total) * 100, 0)}%`]),
  latG: [`${LAT.window / 1000} s window encoder-decoder: ${c3(LAT.window)} ms to start`, `cascade: ${LAT.cascade.map((p) => p[1]).join(' + ')} = ${LAT.cascadeTotal} ms (made up)`, `speech-native: about ${LAT.nativeMs} ms (made up)`, 'smaller chunks cut delay but see less context'],
};

/** longest card row, for the check script */
export const maxRow = () => Math.max(...Object.values(ROWS).flat().map((r) => r.length));
