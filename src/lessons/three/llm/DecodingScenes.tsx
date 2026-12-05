/**
 * Decoding with a real (tiny) language model: a bigram model counted from a 4-sentence corpus.
 * Greedy, temperature, top-k, top-p, sampling and beam search are all computed here.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { rng } from '../mech';

export const CORPUS = 'the cat sat on the mat . the dog sat on the sofa . a cat ran on the floor . the cat sat on a hat .';
const words = CORPUS.split(' ');
export const V = [...new Set(words)];
const counts: Record<string, Record<string, number>> = {};
for (let i = 0; i < words.length - 1; i++) { (counts[words[i]] ??= {})[words[i + 1]] = (counts[words[i]][words[i + 1]] ?? 0) + 1; }
/** next-token distribution after `w` (add-0.1 smoothing so every word stays possible) */
export function nextProbs(w: string) {
  const c = counts[w] ?? {};
  const raw = V.map((v) => (c[v] ?? 0) + 0.1);
  const z = raw.reduce((a, b) => a + b, 0);
  return raw.map((r) => r / z);
}
export const logitsOf = (p: number[]) => p.map((x) => Math.log(x));
export function softmaxT(z: number[], T: number) { const m = Math.max(...z); const e = z.map((x) => Math.exp((x - m) / T)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); }
export function topK(p: number[], k: number) { const keep = [...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, k); const q = p.map((x, i) => (keep.includes(i) ? x : 0)); const s = q.reduce((a, b) => a + b, 0); return q.map((x) => x / s); }
export function topP(p: number[], P: number) {
  const order = [...p.keys()].sort((a, b) => p[b] - p[a]);
  const keep: number[] = []; let c = 0;
  for (const i of order) { keep.push(i); c += p[i]; if (c >= P) break; }
  const q = p.map((x, i) => (keep.includes(i) ? x : 0)); const s = q.reduce((a, b) => a + b, 0);
  return q.map((x) => x / s);
}
export const entropy = (p: number[]) => -p.reduce((s, x) => s + (x > 0 ? x * Math.log2(x) : 0), 0);
export function sample(p: number[], u: number) { let c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }
export function generate(start: string, n: number, mode: 'greedy' | 'sample', T = 1, seed = 3) {
  const r = rng(seed); const out = [start];
  for (let i = 0; i < n; i++) {
    const p = softmaxT(logitsOf(nextProbs(out[out.length - 1])), T);
    out.push(V[mode === 'greedy' ? p.indexOf(Math.max(...p)) : sample(p, r())]);
  }
  return out;
}
const f2 = (v: number) => v.toFixed(2);

/* ---------- shared: a probability bar chart over the vocabulary ---------- */
function ProbBars({ p, ref0, y0 = -1.7, hl = -1, title }: { p: number[]; ref0?: number[]; y0?: number; hl?: number; title?: string }) {
  const t = useSceneTime();
  const g = ease(seg(t, 0.1, 0.9));
  const mx = Math.max(...p, ...(ref0 ?? [0]));
  return (
    <group>
      {title && <Label position={[0, y0 + 3.55, 0]} size={0.17} color="#334155">{title}</Label>}
      {V.map((w, i) => {
        const h = Math.max(0.01, (p[i] / mx) * 2.8 * g);
        const x = -4.4 + i * 0.8;
        return (
          <group key={w} position={[x, y0, 0]}>
            {ref0 && <mesh position={[0.17, Math.max(0.01, (ref0[i] / mx) * 2.8) / 2, -0.05]}><boxGeometry args={[0.16, Math.max(0.01, (ref0[i] / mx) * 2.8), 0.1]} /><meshStandardMaterial color="#e2e8f0" /></mesh>}
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.42, h, 0.22]} /><meshPhysicalMaterial color={i === hl ? '#f59e0b' : p[i] === 0 ? '#e2e8f0' : '#8b5cf6'} clearcoat={0.6} /></mesh>
            {p[i] > 0.005 && <Label position={[0, h + 0.15, 0.05]} size={0.11} color="#0f172a">{f2(p[i])}</Label>}
            <Label position={[0, -0.2, 0]} size={0.13} color={i === hl ? '#b45309' : '#334155'}>{w}</Label>
          </group>
        );
      })}
    </group>
  );
}

/* ---------- 1. the generation loop ---------- */
function LoopScene() {
  const t = useSceneTime();
  const seq = useMemo(() => generate('the', 8, 'greedy'), []);
  const k = Math.min(8, Math.floor(seg(t, 0.5, 8.5) * 9));
  const p = nextProbs(seq[k]);
  return (
    <group>
      {seq.slice(0, k + 1).map((w, i) => (
        <group key={i} position={[-4.2 + i * 1.0, 2.0, 0]}>
          <RoundedBox args={[0.9, 0.4, 0.2]} radius={0.06}><meshPhysicalMaterial color={i === k ? '#fde68a' : '#f8fafc'} clearcoat={0.6} /></RoundedBox>
          <Label position={[0, 0, 0.13]} size={0.15} color="#0f172a">{w}</Label>
        </group>
      ))}
      <ProbBars p={p} hl={p.indexOf(Math.max(...p))} y0={-1.75} title={`model reads "${seq[k]}" → probabilities for the next word`} />
    </group>
  );
}
export function LoopMovie() {
  return (
    <Movie3D duration={9} camera={[0, 0.2, 9.6]} caption={() => 'Generate one token, append it, feed the longer text back in, repeat: autoregressive generation'}>
      <LoopScene />
    </Movie3D>
  );
}

/* ---------- 2. greedy repeats itself ---------- */
function GreedyScene({ mode }: { mode: 'greedy' | 'sample' }) {
  const seq = useMemo(() => generate('the', 15, mode, 1, 7), [mode]);
  return (
    <group>
      {seq.map((w, i) => (
        <group key={i} position={[-4.2 + (i % 8) * 1.2, 1.2 - Math.floor(i / 8) * 0.9, 0]}>
          <RoundedBox args={[1.05, 0.42, 0.2]} radius={0.06}><meshPhysicalMaterial color={mode === 'greedy' ? '#fee2e2' : '#dcfce7'} clearcoat={0.6} /></RoundedBox>
          <Label position={[0, 0, 0.13]} size={0.16} color="#0f172a">{w}</Label>
        </group>
      ))}
      <Label position={[0, -1.4, 0]} size={0.18} color={mode === 'greedy' ? '#b91c1c' : '#15803d'}>{mode === 'greedy' ? 'greedy always takes the top word: it loops "the cat sat on the cat sat …"' : 'sampling draws from the distribution: varied, still plausible'}</Label>
    </group>
  );
}
export function GreedyMovie() {
  const [mode, setMode] = useState<'greedy' | 'sample'>('greedy');
  return (
    <Movie3D key={mode} duration={1} camera={[0, 0.2, 9.6]} caption={() => (mode === 'greedy' ? 'Greedy decoding: pick the most likely token every time' : 'Sampling: pick randomly in proportion to the probabilities')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Decoding">
          <button type="button" aria-pressed={mode === 'greedy'} onClick={() => setMode('greedy')}>Greedy</button>
          <button type="button" aria-pressed={mode === 'sample'} onClick={() => setMode('sample')}>Sampling</button>
        </div>
      }>
      <GreedyScene mode={mode} />
    </Movie3D>
  );
}

/* ---------- 3. temperature ---------- */
const BASE = nextProbs('the');
function TempScene({ T }: { T: number }) {
  const p = softmaxT(logitsOf(BASE), T);
  return (
    <group>
      <ProbBars p={p} ref0={BASE} title={`after "the": softmax(logits / ${T.toFixed(2)})  ·  grey = T 1.0  ·  entropy ${entropy(p).toFixed(2)} bits`} />
    </group>
  );
}
export function TempMovie() {
  const [T, setT] = useState(1);
  return (
    <Movie3D key={T} duration={1} camera={[0, 0.2, 9.6]} caption={() => (T < 0.7 ? 'Low temperature: the top word takes almost everything (predictable, repetitive)' : T > 1.3 ? 'High temperature: probabilities flatten (creative, but rare nonsense words gain weight)' : 'Temperature 1: the model’s own distribution')}
      controls={
        <label className="m3d-range">temperature T <b>{T.toFixed(2)}</b>
          <input type="range" min={0.1} max={2.5} step={0.05} value={T} onChange={(e) => setT(Number(e.target.value))} />
        </label>
      }>
      <TempScene T={T} />
    </Movie3D>
  );
}

/* ---------- 4. top-k and top-p ---------- */
function CutScene({ kind, k, P }: { kind: 'k' | 'p'; k: number; P: number }) {
  const p0 = softmaxT(logitsOf(BASE), 1.4);
  const q = kind === 'k' ? topK(p0, k) : topP(p0, P);
  const kept = q.filter((x) => x > 0).length;
  // cumulative strip for top-p
  const order = [...p0.keys()].sort((a, b) => p0[b] - p0[a]);
  let c = 0;
  return (
    <group>
      <ProbBars p={q} ref0={p0} y0={-2.2} title={kind === 'k' ? `top-k = ${k}: keep the ${k} most likely words, renormalise (grey = before)` : `top-p = ${P.toFixed(2)}: keep the smallest set whose total ≥ ${P.toFixed(2)} → ${kept} words`} />
      {kind === 'p' && (
        <group position={[-4.4, 1.75, 0]}>
          {order.map((i) => {
            const w = p0[i] * 8.8, x = c * 8.8; c += p0[i];
            const inK = q[i] > 0;
            return (
              <group key={i}>
                <mesh position={[x + w / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, w - 0.02), 0.32, 0.12]} /><meshStandardMaterial color={inK ? '#8b5cf6' : '#e2e8f0'} /></mesh>
                {w > 0.55 && <Label position={[x + w / 2, 0, 0.08]} size={0.11} color={inK ? '#ffffff' : '#64748b'}>{V[i]}</Label>}
              </group>
            );
          })}
          <Line points={[[P * 8.8, -0.3, 0.1], [P * 8.8, 0.3, 0.1]]} color="#dc2626" lineWidth={3} />
          <Label position={[P * 8.8, 0.45, 0.1]} size={0.12} color="#dc2626">{`cut at ${P.toFixed(2)}`}</Label>
        </group>
      )}
    </group>
  );
}
export function CutMovie() {
  const [kind, setKind] = useState<'k' | 'p'>('p');
  const [k, setK] = useState(3);
  const [P, setP] = useState(0.8);
  return (
    <Movie3D key={`${kind}${k}${P}`} duration={1} camera={[0, 0.2, 9.6]} caption={() => (kind === 'k' ? 'Top-k: a fixed number of candidates, however flat or peaked the distribution is' : 'Top-p (nucleus): sort by probability, keep words until their total reaches p')}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Cut-off">
            <button type="button" aria-pressed={kind === 'k'} onClick={() => setKind('k')}>Top-k</button>
            <button type="button" aria-pressed={kind === 'p'} onClick={() => setKind('p')}>Top-p</button>
          </div>
          {kind === 'k'
            ? <label className="m3d-range">k <b>{k}</b><input type="range" min={1} max={8} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} /></label>
            : <label className="m3d-range">p <b>{P.toFixed(2)}</b><input type="range" min={0.3} max={0.99} step={0.01} value={P} onChange={(e) => setP(Number(e.target.value))} /></label>}
        </div>
      }>
      <CutScene kind={kind} k={k} P={P} />
    </Movie3D>
  );
}

/* ---------- 5. sampling = a dart on the probability strip ---------- */
function DartScene({ seed }: { seed: number }) {
  const t = useSceneTime();
  const p = topP(softmaxT(logitsOf(BASE), 1.0), 0.9);
  const r = useMemo(() => rng(seed), [seed]);
  const draws = useMemo(() => Array.from({ length: 40 }, () => r()), [r]);
  const n = Math.min(40, Math.floor(seg(t, 0.3, 6) * 40));
  const hist = V.map((_, i) => draws.slice(0, n).filter((u) => sample(p, u) === i).length);
  let c = 0;
  const u = draws[Math.max(0, n - 1)];
  return (
    <group>
      <group position={[-4.4, 1.6, 0]}>
        {V.map((w, i) => { const wd = p[i] * 8.8, x = c * 8.8; c += p[i]; return wd > 0.01 && (
          <group key={w}>
            <mesh position={[x + wd / 2, 0, 0]}><boxGeometry args={[Math.max(0.01, wd - 0.02), 0.4, 0.12]} /><meshStandardMaterial color={i === sample(p, u) ? '#f59e0b' : '#c4b5fd'} /></mesh>
            {wd > 0.5 && <Label position={[x + wd / 2, 0, 0.08]} size={0.12} color="#0f172a">{w}</Label>}
          </group>
        ); })}
        <mesh position={[u * 8.8, 0.45, 0.1]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.1, 0.25, 12]} /><meshBasicMaterial color="#dc2626" /></mesh>
        <Label position={[u * 8.8, 0.75, 0.1]} size={0.12} color="#dc2626">{`u = ${u.toFixed(2)}`}</Label>
      </group>
      {V.map((w, i) => hist[i] > 0 && (
        <group key={`h${w}`} position={[-4.0 + i * 0.75, -1.8, 0]}>
          <mesh position={[0, hist[i] * 0.09 / 2, 0]}><boxGeometry args={[0.4, hist[i] * 0.09, 0.2]} /><meshPhysicalMaterial color="#8b5cf6" clearcoat={0.6} /></mesh>
          <Label position={[0, hist[i] * 0.09 + 0.15, 0]} size={0.11} color="#0f172a">{String(hist[i])}</Label>
          <Label position={[0, -0.2, 0]} size={0.12} color="#334155">{w}</Label>
        </group>
      ))}
      <Label position={[0, 0.6, 0]} size={0.15} color="#334155">{`${n} draws: wider slices are hit more often, but any kept word can come out`}</Label>
    </group>
  );
}
export function DartMovie() {
  const [seed, setSeed] = useState(11);
  return (
    <Movie3D key={seed} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Sampling: draw a random number u in [0, 1) and take the word whose slice it lands in'}
      controls={<button type="button" className="lsn-btn" onClick={() => setSeed((s) => s + 1)}>Draw again with a new random seed</button>}>
      <DartScene seed={seed} />
    </Movie3D>
  );
}

/* ---------- 6. beam search ---------- */
export function beam(start: string, width: number, steps: number) {
  let beams: { seq: string[]; lp: number }[] = [{ seq: [start], lp: 0 }];
  const levels = [beams];
  for (let s = 0; s < steps; s++) {
    const cand = beams.flatMap((b) => { const p = nextProbs(b.seq[b.seq.length - 1]); return V.map((w, i) => ({ seq: [...b.seq, w], lp: b.lp + Math.log(p[i]) })); });
    beams = cand.sort((a, b) => b.lp - a.lp).slice(0, width);
    levels.push(beams);
  }
  return levels;
}
function BeamScene({ width }: { width: number }) {
  const t = useSceneTime();
  const levels = useMemo(() => beam('the', width, 4), [width]);
  const k = Math.min(4, Math.floor(seg(t, 0.3, 5) * 5));
  const at = (d: number, j: number): Vec3 => [-4.0 + d * 2.1, 1.6 - j * (3.2 / Math.max(1, width - 1 || 1)), 0];
  return (
    <group>
      {levels.slice(1, k + 1).map((lv, dd) => lv.map((b, j) => {
        const d = dd + 1;
        const pj = levels[d - 1].findIndex((pb) => pb.seq.join(' ') === b.seq.slice(0, -1).join(' '));
        if (pj < 0) return null;
        const a = at(d - 1, pj), c = at(d, j);
        return <Line key={`l${d}-${j}`} points={[[a[0] + 0.85, a[1], -0.02], [c[0] - 0.85, c[1], -0.02]]} color="#94a3b8" lineWidth={1.6} />;
      }))}
      {levels.slice(0, k + 1).map((lv, d) => lv.map((b, j) => {
        const pos: Vec3 = at(d, j);
        return (
          <group key={`${d}-${j}`}>
            <group position={pos}>
              <RoundedBox args={[1.7, 0.46, 0.18]} radius={0.06}><meshPhysicalMaterial color={d === k && j === 0 ? '#fde68a' : '#f8fafc'} clearcoat={0.6} /></RoundedBox>
              <Label position={[0, 0.07, 0.12]} size={0.13} color="#0f172a">{b.seq.slice(-2).join(' ')}</Label>
              <Label position={[0, -0.13, 0.12]} size={0.1} color="#64748b">{`log p = ${b.lp.toFixed(2)}`}</Label>
            </group>
          </group>
        );
      }))}
      {k === 4 && <Label position={[0, 2.3, 0]} size={0.16} color="#15803d">{`best: "${levels[4][0].seq.join(' ')}" (log p ${levels[4][0].lp.toFixed(2)})`}</Label>}
    </group>
  );
}
export function BeamMovie() {
  const [width, setWidth] = useState(3);
  return (
    <Movie3D key={width} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => `Beam search keeps the ${width} most likely partial sentences at every step (sum of log-probabilities)`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Beam width">
          {[1, 2, 3, 4].map((w) => <button key={w} type="button" aria-pressed={width === w} onClick={() => setWidth(w)}>{`beam width ${w}${w === 1 ? ' (= greedy)' : ''}`}</button>)}
        </div>
      }>
      <BeamScene width={width} />
    </Movie3D>
  );
}
