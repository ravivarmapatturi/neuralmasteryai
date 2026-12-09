/**
 * Lasso: (1) the one-feature solutions of lasso, ridge and best subset as functions of the least-squares coefficient;
 * (2) the full lasso path on 60 samples × 6 features (true weights 3, −2, 1.5, 0, 0, 0), solved by real coordinate descent with warm starts.
 */
import { useState } from 'react';
import Movie3D, { lerp, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { enterLam, LASSO_COEF, LASSO_LMAX, LASSO_PATH, soft } from './ml1Math';
import { at, Curve, f2, Frame, Pills, Poly, type Box } from './ml1Plot';

const RULES = ['lasso', 'ridge', 'best subset'] as const;
type Rule = (typeof RULES)[number];
const ruleF = (r: Rule, l: number) => (z: number) => (r === 'lasso' ? soft(z, l) : r === 'ridge' ? z / (1 + l) : Math.abs(z) > Math.sqrt(2 * l) ? z : 0);
const RC: Record<Rule, string> = { lasso: '#ea580c', ridge: '#2563eb', 'best subset': '#7c3aed' };

function ThreshScene({ rule }: { rule: Rule }) {
  const t = useSceneTime();
  const l = lerp(0, 1, seg(t, 0.3, 3.5));
  const b: Box = { x0: -2.6, y0: -2.1, w: 4.2, h: 4.0, xr: [-3, 3], yr: [-3, 3] };
  return (
    <group>
      <Frame b={b} xl="least-squares coefficient z" yl="new weight" />
      <Curve b={b} f={(z) => z} color="#cbd5e1" width={1.2} />
      <Curve b={b} f={ruleF(rule, l)} color={RC[rule]} n={240} width={3} z={0.06} />
      {rule === 'lasso' && l > 0.05 && <mesh position={[(at(b, -l, 0)[0] + at(b, l, 0)[0]) / 2, at(b, 0, 0)[1], 0.03]}><boxGeometry args={[at(b, l, 0)[0] - at(b, -l, 0)[0], 0.08, 0.04]} /><meshStandardMaterial color="#fca5a5" /></mesh>}
      <Label position={[3.1, 1.6, 0]} size={0.16} color={RC[rule]}>{`λ = ${f2(l)}`}</Label>
      <Label position={[3.1, 1.15, 0]} size={0.13} color="#334155">{rule === 'lasso' ? 'sign(z)·max(|z| − λ, 0)' : rule === 'ridge' ? 'z / (1 + λ)' : 'z if |z| > √(2λ), else 0'}</Label>
      <Label position={[3.1, 0.7, 0]} size={0.12} color="#475569">{rule === 'lasso' ? 'shift towards 0, then clip: exact zeros' : rule === 'ridge' ? 'scale down: never exactly 0' : 'keep or kill, no shrinking'}</Label>
      <Label position={[3.1, 0.25, 0]} size={0.12} color="#475569">{`z = 0.6 → ${f2(ruleF(rule, l)(0.6))}`}</Label>
    </group>
  );
}
export function ThresholdMovie() {
  const [r, setR] = useState<Rule>('lasso');
  return (
    <Movie3D key={r} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'One standardised feature: what each penalty does to the least-squares coefficient as λ grows'}
      controls={<Pills label="Penalty" opts={RULES} value={r} set={setR} />}>
      <ThreshScene rule={r} />
    </Movie3D>
  );
}

const COL = ['#ea580c', '#2563eb', '#16a34a', '#7c3aed', '#db2777', '#64748b'];
function PathScene() {
  const t = useSceneTime();
  const k = Math.max(2, Math.floor(seg(t, 0.3, 5) * LASSO_PATH.length));
  const b: Box = { x0: -4.2, y0: -2.1, w: 6.2, h: 4.0, xr: [0, 2.5], yr: [-2.4, 3.2] };
  const X = (lam: number) => Math.log10(LASSO_LMAX / lam);
  const cur = LASSO_PATH[k - 1];
  return (
    <group>
      <Frame b={b} xl="← strong penalty      log₁₀(λmax / λ)      weak penalty →" yl="weight" />
      <Poly b={b} xy={[[0, 0], [2.5, 0]]} color="#cbd5e1" width={1} />
      {LASSO_COEF.map((_, j) => <Poly key={`p${j}`} b={b} xy={LASSO_PATH.slice(0, k).map((s) => [X(s.lam), s.w[j]])} color={COL[j]} width={2.4} />)}
      {LASSO_COEF.map((c, j) => (
        <Label key={`l${j}`} position={[3.3, 1.9 - j * 0.42, 0]} size={0.13} color={COL[j]}>{`x${j + 1} (true ${c}): ${f2(cur.w[j])}${Math.abs(cur.w[j]) < 1e-9 ? '  ·  zero' : ''}`}</Label>
      ))}
      <Label position={[3.3, -0.8, 0]} size={0.13} color="#334155">{`λ = ${cur.lam.toFixed(3)}`}</Label>
      <Label position={[3.3, -1.2, 0]} size={0.12} color="#475569">{`non-zero: ${cur.w.filter((v) => Math.abs(v) > 1e-9).length} of 6`}</Label>
    </group>
  );
}
export function LassoPathMovie() {
  return (
    <Movie3D duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Lasso path: lowering λ lets features enter one at a time, strongest first'}>
      <PathScene />
    </Movie3D>
  );
}
export const ENTER = LASSO_COEF.map((_, j) => enterLam(j));
