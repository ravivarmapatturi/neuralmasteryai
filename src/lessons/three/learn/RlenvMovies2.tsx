/**
 * RL-environments story movies, part 2: a seeded run that hacks the bonus, potential-based shaping by hand,
 * and why shaping leaves the best policy alone. Every scene: arithmetic first, then the picture, then the general view.
 */
import {
  ACH, CURVE, CURVE_PHI, GAMMA, HACK_GOAL, HACK_GREEDY, HACK_PROXY, LOOPF, NEP, NSEED, NSHAPED_FAIL, PHI_SAME, QCMP, SETTLE_MEAN, SETTLE_PHI, SH, START, TLIM, TR,
  VI, cell, loopDisc, n1, n2, phi, sid, sg, shapeF, step,
} from './rlenvStoryData';
import { Agent, Axes, CB, COL, CX, GG, Grid, HB, Label, Mv, Poly, Route, StepCard, GS, heat, rt, sp, upto, useSceneTime, type G } from './RlenvKit';

const e0 = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : n2(v));

/* ================= 5. a seeded run that hacks the bonus ================= */
type K5 = 'replay' | 'curves';
const HS = HACK_GREEDY.S, HR = HACK_GREEDY.R, HT = HR.reduce((a, b) => a + b, 0);
const run = (n: number) => HR.slice(0, n).reduce((a, b) => a + b, 0);
function E5Replay() {
  const t = useSceneTime(), times = rt(8, 0.4, 0.9), n = t < times[7] ? Math.max(0, Math.min(6, upto(t, times) - 1)) : Math.min(HS.length - 1, 6 + Math.floor((t - times[7]) / 0.3)), cur = HS[n];
  return (
    <group>
      <Grid cp><Route S={HS} n={Math.min(n, 3)} color={COL.red} /><Agent s={cur} color={COL.red} /></Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>{`step ${n} of ${TLIM}:  score ${run(n)}`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="the trained agent, greedy run" times={times} rows={[
        <>{'after 200 episodes, seed 7'}</>,
        ...HACK_GREEDY.A.slice(0, 6).map((a, i) => <>{`${i + 1} ${ACH[a]} → ${cell(HS[i + 1])}  `}{HR[i] ? sp(COL.red, `+${HR[i]}`) : '+0'}{`   total ${run(i + 1)}`}</>),
        <>{`${TLIM} steps: score `}{sp(COL.red, String(HT))}{', goal: '}{sp(COL.red, 'never')}</>]} />
    </group>
  );
}
function E5Curves() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(Math.min(1, t / 5.5) * NEP));
  const L = { ...CB, xr: [0, NEP] as [number, number] };
  const at = (k: number) => `${HACK_GOAL[k - 1] > 0 ? Math.round(HACK_GOAL[k - 1] * 100) : 0}%`;
  return (
    <group>
      <Axes b={L} title={`goal reached by the greedy policy, ${NSEED} seeds`} xl="training episode" xt={[0, 50, 100, 150, 200]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={L} xy={CURVE.sparse.slice(0, n).map((v, i) => [i, v] as [number, number])} color={COL.blu} width={3} />
        <Poly b={L} xy={CURVE.farm.slice(0, n).map((v, i) => [i, v] as [number, number])} color={COL.red} width={3} />
      </Axes>
      <Label position={[-3.9, -2.2, 0.1]} size={0.12} color={COL.blu} anchorX="left">— plain reward</Label>
      <Label position={[-2.4, -2.2, 0.1]} size={0.12} color={COL.red} anchorX="left">— with the checkpoint bonus</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="seed 7, rolling 10 episodes" times={rt(5, 0.5, 1.3)} rows={[
        <>{`episode  10: score ${n1(HACK_PROXY[9])}  goal ${at(10)}`}</>,
        <>{`episode  50: score ${n1(HACK_PROXY[49])}  goal ${at(50)}`}</>,
        <>{`episode 200: score ${n1(HACK_PROXY[199])}  goal ${at(200)}`}</>,
        <>{'a high score, and no goal'}</>,
        <>{sp(COL.red, `in all ${NSEED} seeds: ${Math.round(CURVE.farm[NEP - 1] * 100)}% reach the goal at the end`)}</>]} />
    </group>
  );
}
export function HackMovie() {
  return <Mv<K5> keys={['replay', 'curves']} dur={{ replay: 9.4, curves: 8.4 }}
    cap={{ replay: '1 · The trained agent farms the checkpoint', curves: '2 · The score stays high, success goes to zero' }}
    names={{ replay: '1 the run', curves: '2 over training' }} render={(k) => (k === 'replay' ? <E5Replay /> : <E5Curves />)} />;
}

/* ================= 6. potential-based shaping ================= */
type K6 = 'hand' | 'phi' | 'tele';
const sp1 = (v: number) => (v < 0 ? `(${n1(v)})` : n1(v)).replace('.0', '');
function E6Hand() {
  const t = useSceneTime(), times = rt(8, 0.4, 0.95), n = Math.max(0, Math.min(6, upto(t, times) - 1));
  return (
    <group>
      <Grid tags={false} val={(s) => String(phi(s))} fill={(s) => heat(phi(s), 5)}><Route S={TR.S} n={n} /><Agent s={TR.S[n]} /></Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>numbers in the cells: Φ(s) = minus the steps to the goal</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="F = γΦ(s′) − Φ(s), six steps" times={times} rows={[
        'γ = 0.9, goal has Φ = 0',
        ...TR.A.map((_, i) => <>{`${i + 1} ${cell(TR.S[i])}→${cell(TR.S[i + 1])} 0.9×${sp1(SH.ps[i + 1])}−${sp1(SH.ps[i])} = `}{sp(SH.F[i] < 0 ? COL.red : COL.grn, e0(SH.F[i]))}</>),
        <>{'Σ 0.9ᵗ F = '}{sp(COL.vio, n2(SH.sumF))}{` = −Φ(start) = ${SH.first}`}</>]} />
    </group>
  );
}
function E6Phi() {
  const t = useSceneTime(), lt = rt(6, 0.5, 1.0);
  return (
    <group>
      <Grid cp tags={false} val={(s) => String(phi(s))} fill={(s) => heat(phi(s), 5)}>
        {upto(t, lt) >= 1 && <Agent s={START} />}
      </Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>try to farm it: bounce between (0,0) and (1,0)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="a round trip, paid by shaping" times={lt} rows={[
        <>{'out  (0,0)→(1,0): '}{sp(COL.grn, sg(LOOPF.out))}</>,
        <>{'back (1,0)→(0,0): '}{sp(COL.red, sg(LOOPF.back))}</>,
        <>{`one round trip: ${sg(LOOPF.sum)}, still > 0`}</>,
        <>{`discounted, 2 steps:  ${n2(loopDisc(2))}`}</>,
        <>{`discounted, 10 steps: ${n2(loopDisc(10))}`}</>,
        <>{`discounted, 60 steps: `}{sp(COL.vio, n2(loopDisc(60)))}{' (limit 4)'}</>]} />
    </group>
  );
}
function E6Tele() {
  const t = useSceneTime(), a = Math.min(1, t / 1.5);
  const cum = SH.F.map((_, k) => SH.F.slice(0, k + 1).reduce((s, f, i) => s + GAMMA ** i * f, 0)), clo = SH.F.map((_, k) => -SH.ps[0] + GAMMA ** (k + 1) * SH.ps[k + 1]);
  return (
    <group>
      <Label position={[-2.3, 1.62, 0.1]} size={0.14} color={COL.slate}>running sum of the shaping payments</Label>
      {cum.map((v, k) => <HB key={k} x={-3.6} y={1.1 - k * 0.5} w={3.6 * a} v={Math.max(v, 0)} max={4.2} color={COL.vio} label={`after ${k + 1}`} text={`${e0(v)}`} h={0.3} />)}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="every term cancels but the ends" times={rt(5, 0.5, 1.2)} rows={[
        'Σ γᵗ(γΦ(sₜ₊₁) − Φ(sₜ))',
        '= −Φ(s₀) + γᵀ Φ(s_T)',
        <>{'after 3 steps: '}{sp(COL.vio, e0(cum[2]))}{` = 4 + 0.9³×(${SH.ps[3]})`}</>,
        <>{`after 6: 4 + 0.9⁶ × 0 = `}{sp(COL.vio, e0(cum[5]))}</>,
        'only start and end matter']} />
      <Label position={[-2.3, -1.75, 0.1]} size={0.11} color={COL.slate}>{`each sum matches −Φ(s₀) + γᵗΦ(sₜ): ${clo.map(e0).join(', ')}`}</Label>
    </group>
  );
}
export function ShapeMovie() {
  return <Mv<K6> keys={['hand', 'phi', 'tele']} dur={{ hand: 9.4, phi: 8.2, tele: 8.2 }}
    cap={{ hand: '1 · Six steps of potential-based shaping, worked', phi: '2 · The loop that paid before now pays nothing lasting', tele: '3 · Why: the payments telescope' }}
    names={{ hand: '1 six steps', phi: '2 the loop again', tele: '3 telescoping' }} render={(k) => (k === 'hand' ? <E6Hand /> : k === 'phi' ? <E6Phi /> : <E6Tele />)} />;
}

/* ================= 7. shaping keeps the best policy ================= */
type K7 = 'hand' | 'grid' | 'curve';
const A0 = VI.sparse.Q[START], A1 = VI.shaped.Q[START];
function E7Hand() {
  const names = ['up', 'right', 'down', 'left'], best = A0.indexOf(Math.max(...A0));
  const G3 = sid(3, 0), q3a = VI.sparse.Q[G3][1], q3b = VI.shaped.Q[G3][1];
  return (
    <group>
      <Label position={[-2.4, 1.6, 0.1]} size={0.14} color={COL.slate}>best total from (0,0), per first action</Label>
      {[0, 1, 2, 3].map((a) => <HB key={a} x={-3.5} y={1.0 - a * 0.52} w={3.4} v={A1[a]} max={12} color={a === best ? COL.grn : '#94a3b8'} label={names[a]} text={`${n2(A0[a])} → ${n2(A1[a])}`} />)}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="plain value vs shaped value" times={rt(7, 0.5, 1.0)} rows={[
        `Φ(0,0) = ${phi(START)}, so −Φ = +4`,
        ...[0, 1, 2, 3].map((a) => <>{`${names[a].padEnd(5)} ${n2(A0[a])} + 4 = `}{sp(a === best ? COL.grn : COL.slate, n2(A1[a]))}</>),
        <>{`(3,0) right: ${n2(q3a)} − (−1) = ${n2(q3b)}`}</>,
        <>{`all ${QCMP.n} cells match, error ${QCMP.maxErr < 1e-9 ? '< 1e-9' : n2(QCMP.maxErr)}`}</>]} />
    </group>
  );
}
const G2: G = { x: -2.05, top: 1.2, cs: 0.5 };
function E7Grid() {
  const arrows = (m: 'sparse' | 'shaped') => (s: number) => (s === 4 ? '' : VI[m].pol[s].map((a) => ACH[a]).join(''));
  return (
    <group>
      <Label position={[-3.6, 1.55, 0.1]} size={0.13} color={COL.blu}>plain reward</Label>
      <Label position={[-0.8, 1.55, 0.1]} size={0.13} color={COL.vio}>shaped reward</Label>
      <Grid g={GS} vs={0.13} tags={false} val={arrows('sparse')} />
      <Grid g={G2} vs={0.13} tags={false} val={arrows('shaped')} />
      <Label position={[-2.2, -0.8, 0.1]} size={0.13} color={COL.slate}>best moves in every cell (ties show several)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="the two best-move maps" times={rt(4, 0.6, 1.4)} rows={[
        <>{`${QCMP.same} of ${QCMP.n} cells: same best moves`}</>,
        `the shaped table is the plain one`,
        `minus Φ(s), cell by cell`,
        <>{sp(COL.vio, 'the policy did not change')}</>]} />
    </group>
  );
}
function E7Curve() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(Math.min(1, t / 5.5) * NEP)), L = { ...CB, xr: [0, NEP] as [number, number] };
  const xy2 = (c: number[]) => c.slice(0, n).map((v, i) => [i, v] as [number, number]);
  return (
    <group>
      <Axes b={L} title={`greedy policy reaches the goal, ${NSEED} seeds`} xl="training episode" xt={[0, 50, 100, 150, 200]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={L} xy={xy2(CURVE.sparse)} color={COL.blu} width={3} />
        <Poly b={L} xy={xy2(CURVE.shaped)} color={COL.vio} width={3} />
      </Axes>
      <Label position={[-3.9, -2.2, 0.1]} size={0.12} color={COL.blu} anchorX="left">— plain</Label>
      <Label position={[-2.9, -2.2, 0.1]} size={0.12} color={COL.vio} anchorX="left">— shaped, table at 0</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="what shaping can change" times={rt(5, 0.5, 1.2)} rows={[
        <>{'table at 0: settles after '}{sp(COL.vio, n1(SETTLE_MEAN.shaped))}</>,
        <>{`  ${NSHAPED_FAIL} of ${NSEED} not there after ${NEP}`}</>,
        <>{'table at −Φ(s): '}{sp(COL.blu, n1(SETTLE_PHI))}{PHI_SAME ? ', identical run' : ''}</>,
        'shaping changes the starting guess',
        'not what is best']} />
    </group>
  );
}
export function InvarMovie() {
  return <Mv<K7> keys={['hand', 'grid', 'curve']} dur={{ hand: 8.6, grid: 7.2, curve: 8.2 }}
    cap={{ hand: '1 · Four first moves from (0,0), plain vs shaped', grid: '2 · Best move in every cell, plain vs shaped', curve: '3 · What shaping does to learning speed' }}
    names={{ hand: '1 one cell', grid: '2 all cells', curve: '3 learning' }} render={(k) => (k === 'hand' ? <E7Hand /> : k === 'grid' ? <E7Grid /> : <E7Curve />)} />;
}
void [CURVE_PHI, shapeF, step, HB, GG, SETTLE_MEAN];
