/**
 * Human and adversarial evaluation, computed: (1) Cohen's kappa from two 2x2 rater tables; (2) required raters per
 * group vs effect size; (3) an Elo tournament over 2,000 simulated pairwise battles.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { at, Curve, Frame, Pills, Poly, type Box } from './ml1Plot';
import { MISC_ELO_TRUE, MISC_KAPPA_TABLES, miscElo, miscKappa, miscPowerN } from './MiscHumanEvalMath';

function KappaScene({ k }: { k: number }) {
  const t = useSceneTime();
  const T = MISC_KAPPA_TABLES[k].t, s = miscKappa(T), g = seg(t, 0.2, 1.8);
  const cell = (r: number, c: number) => {
    const v = T[r][c], h = (v / 90) * 2.2 * g + 0.02, agree = r === c;
    const x = -3.2 + c * 1.3, z = 0;
    const y = 0.7 - r * 1.3;
    return (
      <group key={`c${r}${c}`}>
        <mesh position={[x, y, z + h / 2]}><boxGeometry args={[1.1, 1.1, h]} /><meshStandardMaterial color={agree ? '#16a34a' : '#ef4444'} /></mesh>
        <Label position={[x, y, h + 0.1]} size={0.16} color="#0f172a">{String(v)}</Label>
      </group>
    );
  };
  return (
    <group>
      <Label position={[-2.55, 1.75, 0]} size={0.13} color="#334155">rater B: good / bad</Label>
      <Label position={[-4.35, 0.05, 0]} size={0.12} color="#334155" anchorX="left">A</Label>
      {[0, 1].flatMap((r) => [0, 1].map((c) => cell(r, c)))}
      <Label position={[-2.55, -1.55, 0]} size={0.13} color="#334155">{MISC_KAPPA_TABLES[k].name}</Label>
      <MsrBars b={{ x0: 0.6, y0: -1.5, w: 3.6, h: 2.9, xr: [0, 3], yr: [0, 1] }} vals={[s.po, s.pe, s.kappa].map((v) => v * seg(t, 1.5, 2.8))}
        colors={['#2563eb', '#94a3b8', '#a855f7']} labels={['raw agree', 'chance', 'kappa']} tops={[s.po, s.pe, s.kappa].map((v) => v.toFixed(2))} />
    </group>
  );
}
export function MiscKappaMovie() {
  const [k, setK] = useState<number>(0);
  return (
    <Movie3D key={k} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'Kappa = (raw agreement − chance agreement) / (1 − chance)'}
      controls={<Pills label="Task" opts={[0, 1] as number[]} value={k} set={setK} name={(v) => MISC_KAPPA_TABLES[v].name} />}>
      <KappaScene k={k} />
    </Movie3D>
  );
}

const PB: Box = { x0: -4.0, y0: -1.7, w: 5.0, h: 3.4, xr: [0.52, 0.72], yr: [0, 1000] };
const P1S = [0.55, 0.6, 0.7];
function PowerScene({ p }: { p: number }) {
  const t = useSceneTime();
  const n = miscPowerN(p), g = seg(t, 0.2, 2.4);
  return (
    <group>
      <Frame b={PB} title="raters per group (α 0.05, power 0.8, baseline 0.50)" xl="target proportion p₁" />
      <Curve b={PB} f={(x) => miscPowerN(x)} from={0.535} to={0.535 + 0.185 * g} color="#2563eb" width={2.6} />
      {g > 0.95 && <mesh position={at(PB, p, n, 0.08)}><sphereGeometry args={[0.11, 16, 12]} /><meshStandardMaterial color="#dc2626" /></mesh>}
      <Label position={[-4.15, -1.7, 0]} size={0.12} color="#475569" anchorX="right">0</Label>
      <Label position={[-4.15, 1.7, 0]} size={0.12} color="#475569" anchorX="right">1000</Label>
      <Label position={[2.9, 0.8, 0]} size={0.15} color="#0f172a">{`p₁ = ${p} vs 0.50`}</Label>
      <Label position={[2.9, 0.3, 0]} size={0.15} color="#dc2626">{`need ${n} per group`}</Label>
      <Label position={[2.9, -0.3, 0]} size={0.12} color="#475569">{`n = ((1.96 + 0.84) / h)²`}</Label>
      <Label position={[2.9, -0.65, 0]} size={0.12} color="#475569">h = Cohen's effect size</Label>
    </group>
  );
}
export function MiscPowerMovie() {
  const [p, setP] = useState<number>(0.55);
  return (
    <Movie3D key={p} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Halving the effect you want to detect roughly quadruples the raters you need'}
      controls={<Pills label="Effect" opts={P1S} value={p} set={setP} name={(v) => `${v} vs 0.50`} />}>
      <PowerScene p={p} />
    </Movie3D>
  );
}

const ECOL = ['#2563eb', '#16a34a', '#ea580c', '#a855f7'];
const EB: Box = { x0: -4.2, y0: -1.7, w: 5.6, h: 3.5, xr: [0, 2000], yr: [740, 1330] };
function EloScene({ k }: { k: number }) {
  const t = useSceneTime();
  const snaps = miscElo(2000, k), m = Math.max(1, Math.floor(seg(t, 0.2, 4.5) * (snaps.length - 1)));
  const last = snaps[m];
  return (
    <group>
      <Frame b={EB} title={`Elo ratings, K = ${k}`} xl="pairwise battles" />
      {ECOL.map((c, i) => <Poly key={`el${i}`} b={EB} xy={snaps.slice(0, m + 1).map((s, j) => [j * 50, s[i]] as [number, number])} color={c} width={2.4} />)}
      {ECOL.map((c, i) => (
        <Label key={`et${i}`} position={[3.0, 1.4 - i * 0.4, 0]} size={0.13} color={c}>{`system ${'ABCD'[i]}: ${Math.round(last[i])} (true ${MISC_ELO_TRUE[i]})`}</Label>
      ))}
      <Label position={[3.0, -0.4, 0]} size={0.12} color="#475569">{`after ${m * 50} battles`}</Label>
      <Label position={[3.0, -0.75, 0]} size={0.12} color="#475569">true gaps: 100 points each</Label>
    </group>
  );
}
export function MiscEloMovie() {
  const [k, setK] = useState<number>(16);
  return (
    <Movie3D key={k} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Win/loss pairs become a ranking; only gaps matter, not absolute values'}
      controls={<Pills label="K factor" opts={[16, 48] as number[]} value={k} set={setK} name={(v) => `K = ${v}`} />}>
      <EloScene k={k} />
    </Movie3D>
  );
}
