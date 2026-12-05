/**
 * Pretraining, for real but tiny: a character-level bigram model (a 15 x 15 table of logits) trained by
 * gradient descent on next-character prediction over a short corpus. Samples are drawn with a fixed seed.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { rng } from '../mech';

export const CORPUS = 'the cat sat on the mat. the dog sat on the log. a cat and a dog ran to the mat. the cat ran. ';
export const VOC = [...new Set(CORPUS)].sort();
const N = VOC.length;
const IDX: Record<string, number> = Object.fromEntries(VOC.map((c, i) => [c, i]));
const sm = (z: number[]) => { const m = Math.max(...z); const e = z.map((x) => Math.exp(x - m)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
export function trainBigram(steps: number, lr = 0.3) {
  const r0 = rng(5);
  let W = VOC.map(() => VOC.map(() => (r0() - 0.5) * 0.2));
  const lossOf = (Wm: number[][]) => { let s = 0; for (let i = 0; i < CORPUS.length - 1; i++) s -= Math.log(sm(Wm[IDX[CORPUS[i]]])[IDX[CORPUS[i + 1]]]); return s / (CORPUS.length - 1); };
  const snaps: { W: number[][]; L: number }[] = [{ W: W.map((r) => [...r]), L: lossOf(W) }];
  for (let st = 1; st <= steps; st++) {
    const G = VOC.map(() => VOC.map(() => 0));
    for (let i = 0; i < CORPUS.length - 1; i++) { const a = IDX[CORPUS[i]], b = IDX[CORPUS[i + 1]]; sm(W[a]).forEach((p, k) => { G[a][k] += p - (k === b ? 1 : 0); }); }
    W = W.map((row, a) => row.map((x, k) => x - (lr * G[a][k] * N) / (CORPUS.length - 1)));
    snaps.push({ W: W.map((r) => [...r]), L: lossOf(W) });
  }
  return snaps;
}
export function sample(W: number[][], seed = 1, n = 42) {
  const r = rng(seed); let c = 't', out = 't';
  for (let i = 0; i < n; i++) { const p = sm(W[IDX[c]]); let u = r(), k = 0; for (; k < N; k++) { u -= p[k]; if (u < 0) break; } c = VOC[Math.min(k, N - 1)]; out += c; }
  return out;
}
const show = (s: string) => s.replace(/ /g, '·');
const f3 = (v: number) => v.toFixed(3);

/* ---------- 1. raw text becomes (input, next char) pairs ---------- */
function PairsScene() {
  const t = useSceneTime();
  const k = Math.min(20, Math.floor(seg(t, 0.3, 7) * 21));
  const cs = CORPUS.slice(0, 24).split('');
  return (
    <group>
      {cs.map((c, i) => (
        <group key={i} position={[-4.4 + i * 0.38, 1.6, 0]}>
          <RoundedBox args={[0.34, 0.42, 0.1]} radius={0.04}><meshStandardMaterial color={i === k ? '#dbeafe' : i === k + 1 ? '#dcfce7' : '#ffffff'} /></RoundedBox>
          <Label position={[0, 0, 0.07]} size={0.15} color="#0f172a">{c === ' ' ? '·' : c}</Label>
        </group>
      ))}
      <Label position={[-4.4 + k * 0.38, 2.1, 0]} size={0.12} color="#2563eb">input</Label>
      <Label position={[-4.4 + (k + 1) * 0.38, 1.05, 0]} size={0.12} color="#15803d">target</Label>
      <group position={[0, -0.5, 0]}>
        {Array.from({ length: Math.min(k + 1, 8) }, (_, j) => { const i = Math.max(0, k - Math.min(k, 7)) + j; return <Label key={i} position={[-1.2, 0.8 - j * 0.32, 0]} size={0.14} color="#334155" anchorX="left">{`"${show(cs[i])}" → "${show(cs[i + 1])}"`}</Label>; })}
      </group>
      <Label position={[2.8, -0.2, 0]} size={0.15} color="#475569">{`${CORPUS.length - 1} training pairs from one line of text,`}</Label>
      <Label position={[2.8, -0.5, 0]} size={0.15} color="#475569">no human labels needed</Label>
    </group>
  );
}
export function PairsMovie() {
  return (
    <Movie3D duration={7.5} camera={[0, 0.2, 9.6]} caption={() => 'Self-supervised: the text is its own label. Every position predicts the next character (or token)'}>
      <PairsScene />
    </Movie3D>
  );
}

/* ---------- 2. the model: a table of logits ---------- */
function TableScene({ trained }: { trained: boolean }) {
  const snaps = useMemo(() => trainBigram(200), []);
  const W = trained ? snaps[200].W : snaps[0].W;
  const row = IDX['t'];
  const p = sm(W[row]);
  return (
    <group>
      {W.map((r, a) => sm(r).map((v, b) => (
        <mesh key={`${a}-${b}`} position={[-4.1 + b * 0.24, 1.6 - a * 0.24, 0]}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshBasicMaterial color={a === row ? `hsl(220, 80%, ${95 - v * 60}%)` : `hsl(30, 80%, ${96 - v * 55}%)`} />
        </mesh>
      )))}
      {VOC.map((c, i) => <Label key={`c${i}`} position={[-4.1 + i * 0.24, 1.9, 0]} size={0.1} color="#475569">{c === ' ' ? '·' : c}</Label>)}
      {VOC.map((c, i) => <Label key={`r${i}`} position={[-4.35, 1.6 - i * 0.24, 0]} size={0.1} color={i === row ? '#1d4ed8' : '#475569'}>{c === ' ' ? '·' : c}</Label>)}
      <Label position={[-2.4, -2.15, 0]} size={0.13} color="#475569">row = current char, column = next char (darker = more likely)</Label>
      {p.map((v, k) => (
        <group key={k} position={[0.6 + k * 0.29, -1.2, 0]}>
          <mesh position={[0, (v * 3) / 2, 0]}><boxGeometry args={[0.2, Math.max(0.02, v * 3), 0.15]} /><meshStandardMaterial color="#2563eb" /></mesh>
          <Label position={[0, -0.18, 0]} size={0.11} color="#334155">{VOC[k] === ' ' ? '·' : VOC[k]}</Label>
        </group>
      ))}
      <Label position={[2.6, 2.0, 0]} size={0.15} color="#1d4ed8">{`after "t": ${trained ? 'h is most likely' : 'almost uniform'}`}</Label>
    </group>
  );
}
export function TableMovie() {
  const [trained, setTrained] = useState(false);
  return (
    <Movie3D key={String(trained)} duration={1} camera={[0, 0.2, 9.6]} caption={() => (trained ? 'After training, each row has learned which characters usually follow' : 'Random start: every next character is about equally likely')}
      controls={<div className="lsn-pills" role="group" aria-label="Model"><button type="button" aria-pressed={!trained} onClick={() => setTrained(false)}>Random init</button><button type="button" aria-pressed={trained} onClick={() => setTrained(true)}>After training</button></div>}>
      <TableScene trained={trained} />
    </Movie3D>
  );
}

/* ---------- 3. training: loss falls, samples improve ---------- */
const CHECK = [0, 5, 20, 60, 200];
function TrainScene() {
  const t = useSceneTime();
  const snaps = useMemo(() => trainBigram(200), []);
  const k = Math.min(200, Math.floor(seg(t, 0.3, 8) * 201));
  const L0 = snaps[0].L;
  const pts: Vec3[] = snaps.slice(0, k + 1).map((s, i) => [0.4 + (i / 200) * 4.2, -1.8 + (s.L / L0) * 2.2, 0]);
  return (
    <group>
      <Line points={[[0.4, -1.8, 0], [4.6, -1.8, 0]]} color="#334155" lineWidth={1.5} />
      <Line points={[[0.4, -1.8, 0], [0.4, 0.6, 0]]} color="#334155" lineWidth={1.5} />
      {pts.length > 1 && <Line points={pts} color="#dc2626" lineWidth={3} />}
      <Label position={[2.5, -2.15, 0]} size={0.13} color="#334155">training step 0 → 200</Label>
      <Label position={[2.5, 0.9, 0]} size={0.16} color="#b91c1c">{`step ${k}: loss ${f3(snaps[k].L)}`}</Label>
      {CHECK.filter((c) => c <= k).map((c, i) => (
        <Label key={c} position={[-4.5, 2.0 - i * 0.45, 0]} size={0.14} color={c === 200 ? '#15803d' : '#334155'} anchorX="left">{`step ${String(c).padStart(3, ' ')}: ${show(sample(snaps[c].W))}`}</Label>
      ))}
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={8.5} camera={[0, 0.2, 9.6]} caption={() => 'Gradient descent on next-character loss: samples go from noise to word-shaped text'}>
      <TrainScene />
    </Movie3D>
  );
}

/* ---------- 4. scale ---------- */
function ScaleScene({ logN }: { logN: number }) {
  const Np = 10 ** logN, D = 20 * Np, C = 6 * Np * D;
  const gpuDays = C / (312e12 * 0.4) / 86400; // A100, 40% utilisation
  const fmt = (v: number) => (v >= 1e12 ? `${(v / 1e12).toFixed(1)} T` : v >= 1e9 ? `${(v / 1e9).toFixed(1)} B` : `${(v / 1e6).toFixed(0)} M`);
  return (
    <group>
      <group position={[-2.2, 0.6, 0]}>
        <Label position={[0, 1.2, 0]} size={0.2} color="#334155">{`parameters N = ${fmt(Np)}`}</Label>
        <Label position={[0, 0.7, 0]} size={0.18} color="#2563eb">{`compute-optimal tokens D ≈ 20·N = ${fmt(D)}`}</Label>
        <Label position={[0, 0.2, 0]} size={0.18} color="#c2410c">{`training compute C ≈ 6·N·D = ${C.toExponential(1)} FLOPs`}</Label>
        <Label position={[0, -0.3, 0]} size={0.18} color="#b91c1c">{`≈ ${gpuDays < 1 ? (gpuDays * 24).toFixed(1) + ' GPU-hours' : Math.round(gpuDays).toLocaleString('en-US') + ' A100 GPU-days'}`}</Label>
      </group>
      <group position={[2.9, -0.4, 0]}>
        <Label position={[0, 1.6, 0]} size={0.14} color="#334155">real models (tokens trained on):</Label>
        <Label position={[0, 1.25, 0]} size={0.13} color="#475569">GPT-3 175 B: 0.3 T tokens</Label>
        <Label position={[0, 0.95, 0]} size={0.13} color="#475569">Chinchilla 70 B: 1.4 T (= 20 × N)</Label>
        <Label position={[0, 0.65, 0]} size={0.13} color="#475569">Llama 3 8 B: 15 T (far past "optimal")</Label>
        <Label position={[0, 0.25, 0]} size={0.12} color="#475569">over-training small models makes them</Label>
        <Label position={[0, 0.0, 0]} size={0.12} color="#475569">cheaper to serve for the same quality</Label>
      </group>
    </group>
  );
}
export function ScaleMovie() {
  const [logN, setLogN] = useState(9);
  return (
    <Movie3D key={logN} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Scaling laws: loss falls predictably as parameters, data and compute grow together'}
      controls={<label className="m3d-range">model size <b>{(10 ** logN / 1e9).toFixed(logN < 9 ? 2 : 0)} B parameters</b><input type="range" min={8} max={11.3} step={0.1} value={logN} onChange={(e) => setLogN(Number(e.target.value))} /></label>}>
      <ScaleScene logN={logN} />
    </Movie3D>
  );
}

/* ---------- 5. data pipeline ---------- */
function DataScene() {
  const t = useSceneTime();
  const st = Math.min(4, Math.floor(seg(t, 0.3, 6) * 5));
  const stages = [
    { n: 'crawl the web', v: '100%', c: '#f1f5f9', e: '#475569' },
    { n: 'language + quality filters', v: '~30%', c: '#dbeafe', e: '#2563eb' },
    { n: 'deduplicate (exact + near)', v: '~15%', c: '#ede9fe', e: '#7c3aed' },
    { n: 'remove PII / toxic / benchmark leaks', v: '~13%', c: '#ffedd5', e: '#c2410c' },
    { n: 'mix: web + code + books + papers + math, tokenize', v: 'training set', c: '#dcfce7', e: '#15803d' },
  ];
  return (
    <group>
      {stages.map((s, i) => (
        <group key={i} position={[0, 1.8 - i * 0.85, i <= st ? 0.1 : 0]}>
          <RoundedBox args={[6.4 - i * 0.6, 0.55, 0.2]} radius={0.06}><meshStandardMaterial color={s.c} transparent opacity={i <= st ? 1 : 0.3} /></RoundedBox>
          <Line points={[[-(3.2 - i * 0.3), -0.27, 0.11], [3.2 - i * 0.3, -0.27, 0.11], [3.2 - i * 0.3, 0.27, 0.11], [-(3.2 - i * 0.3), 0.27, 0.11], [-(3.2 - i * 0.3), -0.27, 0.11]]} color={s.e} lineWidth={i === st ? 3 : 1.2} />
          <Label position={[0, 0, 0.15]} size={0.15} color="#0f172a">{`${s.n}  (${s.v})`}</Label>
        </group>
      ))}
      <Label position={[0, -2.25, 0]} size={0.13} color="#475569">percentages are illustrative; data quality and mixture matter as much as size</Label>
    </group>
  );
}
export function DataMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Most of the work in pretraining is the data: filter, deduplicate, clean and mix'}>
      <DataScene />
    </Movie3D>
  );
}
