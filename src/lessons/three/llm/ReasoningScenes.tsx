/**
 * Reasoning on one word problem (bat and ball), self-consistency as a seeded simulation of sampled chains
 * with a stated per-chain accuracy, and tree-of-thought as a real search on a Game-of-24 puzzle
 * (an exact solvability check plays the role of the LLM's "can this still reach 24?" evaluator).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { rng } from '../mech';

/* ---------- the word problem ---------- */
export const PROBLEM = 'A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much is the ball?';
export const check = (ball: number) => { const bat = ball + 1.0; return { bat, total: bat + ball, ok: Math.abs(bat + ball - 1.1) < 1e-9 }; };
export const DIRECT = 0.1;
/** chain-of-thought: write ball = x, bat = x + 1.00, solve x + (x + 1.00) = 1.10 */
export const COT_STEPS = (() => { const x = (1.1 - 1.0) / 2; return { x, lines: ['let ball = x, so bat = x + 1.00', 'x + (x + 1.00) = 1.10', `2x = 1.10 − 1.00 = ${(1.1 - 1.0).toFixed(2)}`, `x = ${x.toFixed(2)}`, `check: ${(x + 1).toFixed(2)} + ${x.toFixed(2)} = ${(2 * x + 1).toFixed(2)} ✓`] }; })();

/* ---------- self-consistency ---------- */
export const ANSWERS = ['0.05', '0.10', '0.15', '0.01'];
/** how wrong chains spread over wrong answers (the intuitive 0.10 is the common mistake) */
export const WRONG_SPLIT = [0.6, 0.25, 0.15];
export function sampleAnswer(r: () => number, p: number) {
  if (r() < p) return 0;
  const u = r(); let c = 0;
  for (let i = 0; i < WRONG_SPLIT.length; i++) { c += WRONG_SPLIT[i]; if (u < c) return i + 1; }
  return 3;
}
/** plurality vote; ties broken by the first-sampled answer among the tied ones */
export function vote(ans: number[]) {
  const n = [0, 0, 0, 0]; ans.forEach((a) => n[a]++);
  const m = Math.max(...n);
  return { counts: n, winner: ans.find((a) => n[a] === m) as number };
}
export function voteAccuracy(p: number, N: number, trials = 2000, seed = 7) {
  const r = rng(seed + N * 131 + Math.round(p * 1000));
  let ok = 0;
  for (let t = 0; t < trials; t++) { const a = Array.from({ length: N }, () => sampleAnswer(r, p)); if (vote(a).winner === 0) ok++; }
  return ok / trials;
}
export const NS = [1, 3, 5, 9, 15, 25];
export const PS = [0.3, 0.5, 0.7];
export const CURVES = PS.map((p) => NS.map((N) => voteAccuracy(p, N)));
export const TRIAL_SEEDS = [4, 2, 7, 11];
export function trialChains(trial: number, p = 0.5, N = 5) { const r = rng(1000 + TRIAL_SEEDS[trial]); return Array.from({ length: N }, () => sampleAnswer(r, p)); }

/* ---------- tree of thought on Game of 24 ---------- */
export const START = [4, 7, 8, 8];
const EPS = 1e-6;
export function children(nums: number[]) {
  const out: { nums: number[]; op: string }[] = [];
  for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) {
    if (i === j) continue;
    const a = nums[i], b = nums[j], rest = nums.filter((_, k) => k !== i && k !== j);
    const cand: [number, string][] = [[a - b, `${a}−${b}`], [a / b, `${a}/${b}`]];
    if (i < j) cand.push([a + b, `${a}+${b}`], [a * b, `${a}×${b}`]);
    cand.forEach(([v, op]) => { if (Number.isFinite(v)) out.push({ nums: [...rest, v], op: `${op}=${+v.toFixed(3)}` }); });
  }
  return out;
}
export function solvable(nums: number[]): boolean {
  if (nums.length === 1) return Math.abs(nums[0] - 24) < EPS;
  return children(nums).some((c) => solvable(c.nums));
}
/** breadth-first tree search: generate every thought, keep only those the evaluator calls possible (max `beam` per level) */
export function treeSearch(beam = 3) {
  let frontier = [{ nums: START, path: [] as string[] }];
  const levels: { generated: number; kept: number; keptNodes: { nums: number[]; path: string[] }[] }[] = [];
  for (let d = 0; d < 3; d++) {
    const gen = frontier.flatMap((f) => children(f.nums).map((c) => ({ nums: c.nums, path: [...f.path, c.op] })));
    const good = gen.filter((g) => solvable(g.nums));
    const seen = new Set<string>();
    const uniq = good.filter((g) => { const k = [...g.nums].map((v) => +v.toFixed(4)).sort((a, b) => a - b).join(','); if (seen.has(k)) return false; seen.add(k); return true; });
    frontier = uniq.slice(0, beam);
    levels.push({ generated: gen.length, kept: frontier.length, keptNodes: frontier });
  }
  return { levels, solution: frontier.find((f) => Math.abs(f.nums[0] - 24) < EPS)?.path ?? [] };
}
export const TREE = treeSearch(3);
/** without pruning: every possible thought at every level */
export function fullCount() { let f = [START], total = 0; for (let d = 0; d < 3; d++) { f = f.flatMap((n) => children(n).map((c) => c.nums)); total += f.length; } return total; }

const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const ANS_FILL = ['#bbf7d0', '#fecaca', '#fed7aa', '#e9d5ff'];

/* ---------- 1. direct vs chain-of-thought ---------- */
function CotScene({ cot }: { cot: boolean }) {
  const t = useSceneTime();
  const d = check(DIRECT);
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155" maxWidth={8.6}>{PROBLEM}</Label>
      {!cot ? (
        <group>
          <group position={[0, 0.7, 0]} scale={0.3 + 0.7 * seg(t, 0.2, 0.7)}>
            <RoundedBox args={[3.6, 0.7, 0.12]} radius={0.08}><meshStandardMaterial color="#fee2e2" /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.18} color="#b91c1c">{`Answer: $${DIRECT.toFixed(2)}`}</Label>
          </group>
          <Label position={[0, -0.4, 0]} size={0.15} color="#334155">{`check: bat = ${d.bat.toFixed(2)}, total = ${d.bat.toFixed(2)} + ${DIRECT.toFixed(2)} = ${d.total.toFixed(2)} ≠ 1.10 ✗`}</Label>
          <Label position={[0, -1.0, 0]} size={0.14} color="#475569">the first token after "Answer:" must already be the number: no room to work it out</Label>
        </group>
      ) : (
        COT_STEPS.lines.map((l, i) => (
          <group key={l} position={[0, 1.2 - i * 0.68, 0]} scale={0.3 + 0.7 * seg(t, 0.2 + i * 0.5, 0.6 + i * 0.5)}>
            <RoundedBox args={[5.4, 0.52, 0.1]} radius={0.07}><meshStandardMaterial color={i === 4 ? '#dcfce7' : '#eef2ff'} /></RoundedBox>
            <Label position={[-2.95, 0, 0.1]} size={0.13} color="#64748b" anchorX="right">{`step ${i + 1}`}</Label>
            <Label position={[0, 0, 0.1]} size={0.16} color={i === 4 ? '#15803d' : '#1e293b'}>{l}</Label>
          </group>
        ))
      )}
    </group>
  );
}
export function CotMovie({ initialCot = false }: { initialCot?: boolean }) {
  const [cot, setCot] = useState(initialCot);
  return (
    <Movie3D key={String(cot)} duration={cot ? 3 : 1} camera={[0, 0.2, 9.6]} caption={() => (cot ? 'Chain-of-thought: each written step becomes context for the next token' : 'Direct answer: the intuitive (wrong) number')}
      controls={<div className="lsn-pills" role="group" aria-label="Prompt"><button type="button" aria-pressed={!cot} onClick={() => setCot(false)}>Answer directly</button><button type="button" aria-pressed={cot} onClick={() => setCot(true)}>Let's think step by step</button></div>}>
      <CotScene cot={cot} />
    </Movie3D>
  );
}

/* ---------- 2. five sampled chains vote ---------- */
function VoteScene({ seed }: { seed: number }) {
  const t = useSceneTime();
  const ch = trialChains(seed);
  const v = vote(ch);
  return (
    <group>
      {ch.map((a, i) => (
        <group key={`c${i}`} position={[-2.6, 1.5 - i * 0.75, 0]} scale={0.3 + 0.7 * seg(t, 0.1 + i * 0.25, 0.4 + i * 0.25)}>
          <RoundedBox args={[3.4, 0.55, 0.1]} radius={0.07}><meshStandardMaterial color={ANS_FILL[a]} /></RoundedBox>
          <Label position={[0, 0, 0.1]} size={0.14} color="#0f172a">{`chain ${i + 1} (T = 0.7) → $${ANSWERS[a]}`}</Label>
        </group>
      ))}
      {ANSWERS.map((a, j) => {
        const h = v.counts[j] * 0.6 * seg(t, 1.5, 2.2);
        return (
          <group key={a} position={[1.2 + j * 0.95, -1.5, 0]}>
            <mesh position={[0, Math.max(0.02, h) / 2, 0]}><boxGeometry args={[0.6, Math.max(0.02, h), 0.25]} /><meshStandardMaterial color={ANS_FILL[j]} /></mesh>
            <Label position={[0, h + 0.2, 0]} size={0.15} color="#0f172a">{String(v.counts[j])}</Label>
            <Label position={[0, -0.25, 0]} size={0.13} color="#334155">{`$${a}`}</Label>
          </group>
        );
      })}
      <Label position={[2.6, 2.0, 0]} size={0.14} color="#334155">votes per final answer</Label>
      <Label position={[0, -2.35, 0]} size={0.15} color={v.winner === 0 ? '#15803d' : '#b91c1c'}>{`majority answer: $${ANSWERS[v.winner]} ${v.winner === 0 ? '✓' : '✗'}   (each chain is right with probability 50%)`}</Label>
    </group>
  );
}
export function VoteMovie() {
  const [seed, setSeed] = useState(0);
  return (
    <Movie3D key={seed} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Self-consistency: sample several reasoning chains, keep only their final answers, take the most common'}
      controls={<div className="lsn-pills" role="group" aria-label="Trial">{[0, 1, 2, 3].map((s) => <button key={s} type="button" aria-pressed={seed === s} onClick={() => setSeed(s)}>{`Trial ${s + 1}`}</button>)}</div>}>
      <VoteScene seed={seed} />
    </Movie3D>
  );
}

/* ---------- 3. accuracy vs number of samples ---------- */
const CCOL = ['#dc2626', '#d97706', '#16a34a'];
function CurveScene() {
  const t = useSceneTime();
  const X = (i: number) => -3.6 + (i / (NS.length - 1)) * 6.4;
  const Y = (a: number) => -1.7 + a * 3.4;
  return (
    <group>
      <Line points={[[-3.8, -1.7, 0], [3.0, -1.7, 0]]} color="#334155" lineWidth={1.5} />
      <Line points={[[-3.8, -1.7, 0], [-3.8, 1.8, 0]]} color="#334155" lineWidth={1.5} />
      {[0, 0.5, 1].map((a) => <Label key={a} position={[-4.15, Y(a), 0]} size={0.12} color="#64748b">{pct(a)}</Label>)}
      {NS.map((n, i) => <Label key={n} position={[X(i), -1.95, 0]} size={0.13} color="#334155">{String(n)}</Label>)}
      <Label position={[-0.3, -2.3, 0]} size={0.13} color="#334155">number of sampled chains N</Label>
      {CURVES.map((c, k) => {
        const m = Math.max(1, Math.floor(seg(t, 0.2, 2.2) * NS.length));
        const pts: Vec3[] = c.slice(0, m).map((a, i) => [X(i), Y(a), 0]);
        return (
          <group key={PS[k]}>
            {pts.length > 1 && <Line points={pts} color={CCOL[k]} lineWidth={3} />}
            {pts.map((p, i) => <mesh key={`p${i}`} position={p}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color={CCOL[k]} /></mesh>)}
            <Label position={[3.75, Y(c[c.length - 1]), 0]} size={0.13} color={CCOL[k]}>{`p = ${PS[k]}: ${pct(c[c.length - 1])}`}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.05, 0]} size={0.14} color="#334155">majority-vote accuracy, 2,000 simulated questions per point</Label>
    </group>
  );
}
export function SCCurveMovie() {
  return (
    <Movie3D duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'Voting helps when the right answer is the most common one; it hurts when a single wrong answer is'}>
      <CurveScene />
    </Movie3D>
  );
}

/* ---------- 4. tree of thought ---------- */
function TreeScene() {
  const t = useSceneTime();
  const L = TREE.levels;
  return (
    <group>
      <group position={[-3.6, 1.6, 0]}>
        <RoundedBox args={[1.6, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color="#dbeafe" /></RoundedBox>
        <Label position={[0, 0, 0.1]} size={0.15} color="#1d4ed8">{START.join(' ')}</Label>
      </group>
      {L.map((lv, d) => {
        const g = seg(t, 0.3 + d * 1.0, 1.1 + d * 1.0);
        const y = 0.75 - d * 1.15;
        return (
          <group key={`l${d}`} scale={0.3 + 0.7 * g}>
            <Label position={[-3.6, y, 0]} size={0.13} color="#475569">{`depth ${d + 1}: ${lv.generated} thoughts`}</Label>
            <Label position={[-3.6, y - 0.3, 0]} size={0.13} color="#b91c1c">{`${lv.generated - lv.kept} pruned, ${lv.kept} kept`}</Label>
            {lv.keptNodes.map((n, i) => {
              const on = TREE.solution.slice(0, d + 1).join() === n.path.join();
              return (
                <group key={n.path.join('|')} position={[-1.0 + i * 1.95, y - 0.15, 0]}>
                  <RoundedBox args={[1.8, 0.62, 0.1]} radius={0.06}><meshStandardMaterial color={on ? '#bbf7d0' : '#f1f5f9'} /></RoundedBox>
                  <Label position={[0, 0.12, 0.1]} size={0.12} color="#334155">{n.path[d]}</Label>
                  <Label position={[0, -0.14, 0.1]} size={0.13} color={on ? '#15803d' : '#0f172a'}>{`left: ${n.nums.map((v) => +v.toFixed(2)).join(' ')}`}</Label>
                </group>
              );
            })}
          </group>
        );
      })}
      <Label position={[0.9, -2.35, 0]} size={0.14} color="#15803d">{`solution: ${TREE.solution.join(', ')}  ·  without pruning: ${fullCount()} thoughts`}</Label>
    </group>
  );
}
export function TreeMovie() {
  return (
    <Movie3D duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'Tree of thought: propose many next steps, let an evaluator prune dead ends, expand only the promising ones'}>
      <TreeScene />
    </Movie3D>
  );
}
