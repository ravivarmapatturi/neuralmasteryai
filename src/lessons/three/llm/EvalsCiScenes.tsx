/**
 * Evals in CI and online: a golden set run on every PR, a regression gate using a paired bootstrap
 * confidence interval, and an online A/B test with a two-proportion interval. All computed here.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { pass: '#bbf7d0', passInk: '#166534', fail: '#fecaca', failInk: '#b91c1c', ink: '#0f172a', soft: '#475569', a: '#bfdbfe', aInk: '#1d4ed8', b: '#e9d5ff', bInk: '#6d28d9', grey: '#e2e8f0', warn: '#fde68a', warnInk: '#92400e' };
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), Math.max(0.02, h), 0.1]} radius={Math.min(0.04, w / 2.2, h / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- golden set: 50 cases, main branch vs two pull requests ---------- */
export const N = 50;
const bits = (s: string) => s.replace(/\s/g, '').split('').map((c) => c === '1');
export const MAIN = bits('11111 11011 11111 10111 11111 11101 11111 01111 11111 11110');
/** PR 1 rewrites the refund prompt (breaks and fixes are counted by gate()) */
export const PR1 = bits('10101 11011 01101 10111 11011 11101 11110 01111 11011 11111');
/** PR 2 is a wording tweak: a few cases flip each way */
export const PR2 = bits('11111 01011 11111 11111 11101 11101 11111 01111 10111 11111');
export const PRS = [{ name: 'PR #41: new refund prompt', s: PR1 }, { name: 'PR #42: wording tweak', s: PR2 }];
export const mean = (xs: boolean[]) => xs.filter(Boolean).length / xs.length;

/** paired bootstrap: resample case indices with replacement, recompute PR − main each time */
export const B = 2000;
export function bootstrap(pr: boolean[], seed = 11) {
  const r = mulberry32(seed);
  const diffs: number[] = [];
  for (let b = 0; b < B; b++) {
    let d = 0;
    for (let i = 0; i < N; i++) { const j = Math.floor(r() * N); d += Number(pr[j]) - Number(MAIN[j]); }
    diffs.push(d / N);
  }
  diffs.sort((x, y) => x - y);
  return { diffs, lo: diffs[Math.floor(0.025 * B)], hi: diffs[Math.ceil(0.975 * B) - 1], diff: mean(pr) - mean(MAIN) };
}
export const TOLERANCE = -0.02; // allowed drop before we call it a regression
/** block if the whole 95% interval is below 0 (surely worse); warn if it reaches below the tolerance; else pass */
export function gate(pr: boolean[]) {
  const b = bootstrap(pr);
  const verdict = b.hi < 0 ? 'block' : b.lo < TOLERANCE ? 'warn' : 'pass';
  return { ...b, verdict, broke: pr.filter((x, i) => !x && MAIN[i]).length, fixed: pr.filter((x, i) => x && !MAIN[i]).length };
}

function GateScene({ k }: { k: number }) {
  const t = useSceneTime();
  const pr = PRS[k].s;
  const g = gate(pr);
  const n = Math.round(seg(t, 0.2, 1.6) * N);
  const bins = Array.from({ length: 18 }, (_, i) => -0.26 + i * 0.02);
  const counts = bins.map((lo) => g.diffs.filter((d) => d >= lo - 0.01 && d < lo + 0.01).length);
  const maxC = Math.max(...counts);
  const X = (d: number) => 0.4 + ((d + 0.26) / 0.36) * 4.0;
  const hg = ease(seg(t, 1.8, 3));
  return (
    <group>
      <Label position={[-4.6, 2.05, 0]} size={0.13} color={C.ink} anchorX="left">{`golden set, ${N} cases: main vs ${PRS[k].name}`}</Label>
      {Array.from({ length: N }, (_, i) => {
        const x = -4.4 + (i % 10) * 0.42, y = 1.55 - Math.floor(i / 10) * 0.42;
        const on = i < n;
        const broke = MAIN[i] && !pr[i], fixed = !MAIN[i] && pr[i];
        return <Block key={'g' + i} pos={[x, y, 0]} w={0.34} h={0.34} color={!on ? C.grey : broke ? C.fail : fixed ? C.pass : pr[i] ? '#f1f5f9' : C.warn} />;
      })}
      <Label position={[-4.6, -0.75, 0]} size={0.12} color={C.soft} anchorX="left">{`red = broke (${g.broke}) · green = fixed (${g.fixed}) · amber = fails on both`}</Label>
      <Label position={[-4.6, -1.1, 0]} size={0.13} color={C.ink} anchorX="left">{`main ${Math.round(mean(MAIN) * 100)}% → PR ${Math.round(mean(pr) * 100)}% (Δ ${(g.diff * 100).toFixed(0)} pts)`}</Label>
      <Label position={[2.35, 2.05, 0]} size={0.13} color={C.ink}>{`${B} bootstrap resamples of Δ`}</Label>
      {bins.map((lo, i) => {
        const h = (counts[i] / maxC) * 2.4 * hg;
        return <Block key={'h' + i} pos={[X(lo), -0.9 + h / 2, 0]} w={0.17} h={h} color={lo >= g.lo - 0.001 && lo <= g.hi + 0.001 ? C.b : C.grey} />;
      })}
      <Line points={[[X(0), -0.95, 0.1], [X(0), 1.7, 0.1]]} color={C.ink} lineWidth={1.5} />
      <Line points={[[X(TOLERANCE), -0.95, 0.1], [X(TOLERANCE), 1.7, 0.1]]} color={C.failInk} lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
      <Label position={[X(0) + 0.05, 1.85, 0]} size={0.11} color={C.ink} anchorX="left">0</Label>
      <Label position={[X(TOLERANCE) - 0.05, 1.85, 0]} size={0.11} color={C.failInk} anchorX="right">{`tolerance ${TOLERANCE * 100}`}</Label>
      {[-0.2, -0.1, 0, 0.06].map((d) => <Label key={'x' + d} position={[X(d), -1.12, 0]} size={0.11} color={C.soft}>{`${Math.round(d * 100)}`}</Label>)}
      {t > 3 && (
        <>
          <Label position={[2.35, -1.5, 0]} size={0.14} color={C.bInk}>{`95% CI of Δ: [${(g.lo * 100).toFixed(0)}, ${(g.hi * 100).toFixed(0)}] pts`}</Label>
          <Block pos={[0, -2.2, 0]} w={5.6} h={0.5} color={g.verdict === 'block' ? C.fail : g.verdict === 'warn' ? C.warn : C.pass} />
          <Label position={[0, -2.2, 0.08]} size={0.15} color={g.verdict === 'block' ? C.failInk : g.verdict === 'warn' ? C.warnInk : C.passInk}>
            {g.verdict === 'block' ? 'CI gate: BLOCK merge, regression is real' : g.verdict === 'warn' ? 'CI gate: pass with warning, change is within noise' : 'CI gate: pass'}
          </Label>
        </>
      )}
    </group>
  );
}
export function GateMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={3.4} camera={[0, 0.2, 9.6]} caption={(t) => (t < 1.8 ? 'Every pull request runs the golden set' : 'Bootstrap the score difference to see if it is bigger than noise')}
      controls={<div className="lsn-pills" role="group" aria-label="Pull request">{PRS.map((p, i) => <button key={p.name} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{p.name}</button>)}</div>}>
      <GateScene k={k} />
    </Movie3D>
  );
}

/* ---------- online: canary and A/B test ---------- */
export const RATE_A = 0.62, RATE_B = 0.634;
/** two-proportion difference with a normal-approximation 95% interval */
export function abInterval(n: number) {
  const se = Math.sqrt((RATE_A * (1 - RATE_A)) / n + (RATE_B * (1 - RATE_B)) / n);
  const d = RATE_B - RATE_A;
  return { d, se, lo: d - 1.96 * se, hi: d + 1.96 * se };
}
export const SIZES = [1000, 10000, 50000];
function AbScene({ n }: { n: number }) {
  const t = useSceneTime();
  const iv = abInterval(n);
  const X = (d: number) => (d / 0.06) * 4;
  const g = ease(seg(t, 0.3, 1.5));
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color={C.ink}>{`canary passed; now A/B: ${n.toLocaleString()} users per arm, metric = thumbs-up rate`}</Label>
      <Block pos={[-2.2, 1.2, 0]} w={3.6} h={0.55} color={C.a} />
      <Label position={[-2.2, 1.2, 0.08]} size={0.14} color={C.aInk}>{`A (current): ${(RATE_A * 100).toFixed(1)}%`}</Label>
      <Block pos={[2.2, 1.2, 0]} w={3.6} h={0.55} color={C.b} />
      <Label position={[2.2, 1.2, 0.08]} size={0.14} color={C.bInk}>{`B (new prompt): ${(RATE_B * 100).toFixed(1)}%`}</Label>
      <Line points={[[-4.2, -0.3, 0], [4.2, -0.3, 0]]} color="#94a3b8" lineWidth={1.5} />
      <Line points={[[X(0), -0.6, 0], [X(0), 0.4, 0]]} color={C.ink} lineWidth={2} />
      {[-0.04, -0.02, 0, 0.02, 0.04].map((d) => <Label key={'t' + d} position={[X(d), -0.7, 0]} size={0.12} color={C.soft}>{`${d > 0 ? '+' : ''}${(d * 100).toFixed(0)} pts`}</Label>)}
      <Line points={[[X(iv.d - (iv.d - iv.lo) * g), -0.05, 0.1], [X(iv.d + (iv.hi - iv.d) * g), -0.05, 0.1]]} color={iv.lo > 0 ? C.passInk : C.warnInk} lineWidth={6} />
      <mesh position={[X(iv.d), -0.05, 0.15]}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color={C.bInk} /></mesh>
      <Label position={[0, -1.3, 0]} size={0.15} color={C.ink}>{`difference +${(iv.d * 100).toFixed(1)} pts, 95% CI [${(iv.lo * 100).toFixed(2)}, ${(iv.hi * 100).toFixed(2)}]`}</Label>
      <Label position={[0, -1.75, 0]} size={0.15} color={iv.lo > 0 ? C.passInk : C.warnInk}>{iv.lo > 0 ? 'interval excludes 0: B is better, roll out' : 'interval includes 0: not enough evidence yet, keep running'}</Label>
    </group>
  );
}
export function AbMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Online, real users decide: the interval shrinks as the sample grows'}
      controls={<div className="lsn-pills" role="group" aria-label="Sample size">{SIZES.map((s, j) => <button key={s} type="button" aria-pressed={i === j} onClick={() => setI(j)}>{`${s.toLocaleString()} per arm`}</button>)}</div>}>
      <AbScene n={SIZES[i]} />
    </Movie3D>
  );
}
