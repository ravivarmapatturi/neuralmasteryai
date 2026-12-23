/**
 * RL-environments story movies, part 3: termination vs truncation, normalising, vectorised environments, curriculum,
 * a reward model from preferences, and the closing board. Every scene: arithmetic first, then the picture, then the general view.
 */
import {
  ACH, BEHAV, BT1, BT_FIT, CTL, CURR_CURVE, CURR_NEVER, CURR_P, CURR_SETTLE, CURR_STAGES, GAMMA, NEP, NSEED, OBSX, PLAIN_CURVE, PLAIN_NEVER, PLAIN_SETTLE, PREF, RET6, RW6, SETTLE_MEAN,
  SHIFT, START, STD6, STEP_COST, TLIM, TT, VEC, VI, cell, followPolicy, n1, n2, n3, pc, sid, xy, GOAL, B_FARM, R_GOAL, disc,
} from './rlenvStoryData';
import { Agent, Arr, Axes, CB, COL, CX, Grid, HB, Hi, Label, Mv, Poly, R, Route, StepCard, heat, rt, sp, upto, useSceneTime, type G } from './RlenvKit';

/* ================= 8. termination vs truncation ================= */
type K8 = 'hand' | 'general';
function E8Hand() {
  const t = useSceneTime(), [x2] = xy(TT.s2);
  return (
    <group>
      <Grid val={(s) => (s === GOAL ? '' : n1(VI.sparse.V[s]))} valColor={() => COL.slate}>
        <Hi s={TT.s} color={COL.org} />
        {t >= 3.0 && <Arr a={[-4.85 + (2 + 0.5) * 0.88 + 0.1, 1.5 - 2 * 0.88 - 0.44]} b={[-4.85 + (x2 + 0.5) * 0.88 - 0.1, 1.5 - 2 * 0.88 - 0.44]} color={COL.org} width={3} z={0.16} />}
        <Agent s={t >= 3.0 ? TT.s2 : TT.s} />
      </Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>numbers: the best total from each cell (10 at (3,0))</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title={`the last step of the ${TLIM}`} times={rt(8, 0.4, 0.95)} rows={[
        `step ${TLIM}: at (2,0), action right`,
        `new obs (3,0), r = ${TT.r}`,
        <>{'terminated = False, '}{sp(COL.org, 'truncated = True')}</>,
        'target = r + γ(1 − terminated) max Q',
        <>{`  = ${TT.r} + 0.9 × ${n1(TT.qNext)} = `}{sp(COL.grn, n2(TT.boot))}</>,
        `ending it: target = r = ${n2(TT.wrong)}`,
        <>{sp(COL.red, 'teaches: stepping toward the goal is worthless')}</>,
        'only at the clock, never in the middle']} />
    </group>
  );
}
function E8General() {
  const a = Math.min(1, useSceneTime() / 1.4);
  return (
    <group>
      <Label position={[-2.4, 1.6, 0.1]} size={0.14} color={COL.slate}>learning target for Q(2,0, right)</Label>
      <HB x={-3.5} y={0.95} w={3.4 * a} v={TT.boot} max={10} color={COL.grn} label="bootstrapped" text={n2(TT.boot)} />
      <HB x={-3.5} y={0.4} w={3.4 * a} v={TT.wrong} max={10} color={COL.red} label="as an ending" text={n2(TT.wrong)} />
      <Label position={[-2.4, -0.4, 0.1]} size={0.12} color={COL.slate}>{`seeded, ${NSEED} runs: Q(2,0,right) ends at ${n2(TT.meanRight)} vs ${n2(TT.meanWrong)}`}</Label>
      <Label position={[-2.4, -0.7, 0.1]} size={0.12} color={COL.slate}>{`policy settles after ${n1(SETTLE_MEAN.sparse)} episodes vs ${n1(TT.settleWrong)}`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="two different ways to stop" times={rt(6, 0.5, 1.1)} rows={[
        <>{sp(COL.grn, 'terminated')}{': the world ended'}</>,
        '  goal reached: nothing comes next',
        <>{sp(COL.org, 'truncated')}{': our clock ended'}</>,
        '  the world goes on, we just stop',
        'only terminated cuts the target',
        'a clock the agent can see: add it to obs']} />
    </group>
  );
}
export function TruncMovie() {
  return <Mv<K8> keys={['hand', 'general']} dur={{ hand: 9.4, general: 8.0 }}
    cap={{ hand: '1 · The same last step, two ways to learn from it', general: '2 · Terminated and truncated are different facts' }}
    names={{ hand: '1 the last step', general: '2 two flags' }} render={(k) => (k === 'hand' ? <E8Hand /> : <E8General />)} />;
}

/* ================= 9. normalising ================= */
type K9 = 'hand' | 'shift';
const sd = (v: number) => (v < 0 ? `(${n2(v)})` : n2(v));
function E9Hand() {
  const t = useSceneTime(), a = Math.min(1, t / 1.5), z = STD6.z;
  return (
    <group>
      <Label position={[-2.4, 1.62, 0.1]} size={0.13} color={COL.slate}>six episode returns, raw (blue) and standardised (violet)</Label>
      <R x={-4.7} y={0.83} w={4.6} h={0.015} color="#94a3b8" z={0.04} />
      <R x={-4.7} y={-0.82} w={4.6} h={0.015} color="#94a3b8" z={0.04} />
      {RET6.map((v, i) => <group key={i}><R x={-4.4 + i * 0.7} y={v >= 0 ? 0.84 : 0.84 + v * 0.08 * a} w={0.4} h={Math.max(0.02, Math.abs(v) * 0.08 * a)} color={COL.blu} z={0.06} /><R x={-4.4 + i * 0.7} y={z[i] >= 0 ? -0.81 : -0.81 + z[i] * 0.3 * a} w={0.4} h={Math.max(0.02, Math.abs(z[i]) * 0.3 * a)} color={COL.vio} z={0.06} /></group>)}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="standardise six returns" times={rt(8, 0.4, 0.95)} rows={[
        <>{`G = ${RET6.slice(0, 3).map(n2).join(', ')}, ...`}</>,
        <>{`mean = `}{sp(COL.blu, n2(STD6.m))}</>,
        <>{`std  = √${n2(STD6.v)} = `}{sp(COL.blu, n2(STD6.sd))}</>,
        <>{`z₁ = (${n2(RET6[0])} − ${sd(STD6.m)}) / ${n2(STD6.sd)} = `}{sp(COL.vio, n2(STD6.z[0]))}</>,
        <>{`z₂ = (${n2(RET6[1])} − ${sd(STD6.m)}) / ${n2(STD6.sd)} = `}{sp(COL.vio, n2(STD6.z[1]))}</>,
        <>{`z₃ = (${n2(RET6[2])} − ${sd(STD6.m)}) / ${n2(STD6.sd)} = `}{sp(COL.vio, n2(STD6.z[2]))}</>,
        <>{`obs x=3: (3 − ${n2(OBSX.m)}) / ${n2(OBSX.sd)} = `}{sp(COL.vio, n2((3 - OBSX.m) / OBSX.sd))}</>,
        'networks like inputs near −1 .. 1']} />
    </group>
  );
}
function E9Shift() {
  const a = Math.min(1, useSceneTime() / 1.4);
  const plainStay = STEP_COST / (1 - GAMMA);
  return (
    <group>
      <Label position={[-2.4, 1.62, 0.1]} size={0.13} color={COL.slate}>from (0,0): finish the task, or never finish</Label>
      <HB x={-3.6} y={1.05} w={3.4 * a} v={SHIFT.plainGoal} max={40} color={COL.grn} label="finish" text={n2(SHIFT.plainGoal)} />
      <HB x={-3.6} y={0.6} w={3.4 * a} v={0} max={40} color={COL.red} label="never end" text={n2(plainStay)} />
      <Label position={[-2.4, 0.2, 0.1]} size={0.12} color={COL.slate}>as designed: step cost −1</Label>
      <HB x={-3.6} y={-0.45} w={3.4 * a} v={SHIFT.goalPath} max={40} color={COL.grn} label="finish" text={n2(SHIFT.goalPath)} />
      <HB x={-3.6} y={-0.9} w={3.4 * a} v={SHIFT.stay} max={40} color={COL.red} label="never end" text={n2(SHIFT.stay)} />
      <Label position={[-2.4, -1.3, 0.1]} size={0.12} color={COL.slate}>{`after adding +${SHIFT.c} to every reward`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="scale is safe, a shift is not" times={rt(7, 0.5, 1.0)} rows={[
        `add ${SHIFT.c}: each step is now ${STEP_COST + SHIFT.c}, the goal ${R_GOAL + SHIFT.c}`,
        <>{`finish: 4+3.6+3.24+0.729×15 = `}{sp(COL.grn, n2(SHIFT.goalPath))}</>,
        <>{`bump a wall: 4 / (1−0.9) = `}{sp(COL.red, n2(SHIFT.stay))}</>,
        <>{`best first move: ${['up', 'right', 'down', 'left'][SHIFT.plainBest]} → `}{sp(COL.red, ['up', 'right', 'down', 'left'][SHIFT.shiftBest])}</>,
        'multiply by 0.1 or ÷ std: same winner',
        'subtracting a mean: a shift, careful',
        'running mean/std keeps updating']} />
    </group>
  );
}
export function NormMovie() {
  return <Mv<K9> keys={['hand', 'shift']} dur={{ hand: 9.4, shift: 8.6 }}
    cap={{ hand: '1 · Six returns brought to mean 0, spread 1', shift: '2 · Why scaling is safe and shifting is not' }}
    names={{ hand: '1 standardise', shift: '2 scale vs shift' }} render={(k) => (k === 'hand' ? <E9Hand /> : <E9Shift />)} />;
}

/* ================= 10. vectorised environments ================= */
type K10 = 'hand' | 'batch';
const MG = (i: number): G => ({ x: -4.9 + (i % 2) * 2.55, top: 1.55 - Math.floor(i / 2) * 1.5, cs: 0.34 });
function E10Hand() {
  const t = useSceneTime(), k = Math.min(5, Math.floor(t / 1.2)), pos = (i: number) => (VEC.rows[k].reset[i] ? START : VEC.rows[k].obs[i]);
  return (
    <group>
      {[0, 1, 2, 3].map((i) => <group key={i}><Label position={[MG(i).x + 0.85, MG(i).top + 0.15, 0.1]} size={0.12} color={COL.slate}>{`env ${i}`}</Label><Grid g={MG(i)} tags={false} vs={0.1}><Agent g={MG(i)} s={pos(i)} /></Grid></group>)}
      <Label position={[-2.6, -1.9, 0.1]} size={0.12} color={COL.slate}>{`after step ${k + 1}; env 0 reached the goal at step 4 and restarted`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="four copies, one call" times={rt(8, 0.5, 0.95)} rows={[
        `step 4:  a    = [${VEC.rows[3].a.join(',')}]`,
        `         obs  = [${VEC.rows[3].obs.join(',')}]`,
        `         r    = [${VEC.rows[3].r.join(',')}]`,
        `         done = [${VEC.rows[3].done.map((d) => (d ? 'T' : 'F')).join(',')}]`,
        <>{sp(COL.org, 'env 0 ended: returns obs 0 (reset)')}</>,
        '         final obs 4 goes into info',
        `step 5:  a    = [${VEC.rows[4].a.join(',')}]`,
        `         obs  = [${VEC.rows[4].obs.join(',')}]`]} />
    </group>
  );
}
function E10Batch() {
  const t = useSceneTime(), k = Math.min(VEC.rows.length, Math.floor(t / 0.8) + 1), cs = 0.62;
  return (
    <group>
      <Label position={[-2.4, 1.62, 0.1]} size={0.13} color={COL.slate}>obs index of each env at each step (rows = envs)</Label>
      {VEC.rows.map((_, c) => <Label key={c} position={[-3.9 + c * cs, 1.28, 0.1]} size={0.11} color={COL.slate}>{`t${c + 1}`}</Label>)}
      {[0, 1, 2, 3].map((i) => (
        <group key={i}>
          <Label position={[-4.35, 0.9 - i * 0.58, 0.1]} size={0.12} color={COL.slate}>{`env ${i}`}</Label>
          {VEC.rows.map((row, c) => (c < k ? <group key={c}><R x={-4.15 + c * cs} y={0.7 - i * 0.58} w={cs - 0.06} h={0.46} color={row.done[i] ? '#bbf7d0' : '#e0f2fe'} z={0.04} /><Label position={[-3.9 + c * cs - 0.03, 0.93 - i * 0.58, 0.1]} size={0.15} color={row.done[i] ? '#15803d' : COL.ink}>{String(row.obs[i])}</Label></group> : null))}
        </group>
      ))}
      <Label position={[-2.4, -1.55, 0.1]} size={0.12} color={COL.slate}>green = that env finished and restarts on its own</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="why run many copies" times={rt(6, 0.5, 1.0)} rows={[
        `one env, ${VEC.rows.length} steps: ${VEC.rows.length} transitions`,
        `${VEC.N} envs, ${VEC.rows.length} steps: ${VEC.N * VEC.rows.length} transitions`,
        'the policy runs once per step, on 4 rows',
        'auto-reset keeps every row busy',
        'rows start differently, so data differs',
        'envs finish at different times']} />
    </group>
  );
}
export function VecMovie() {
  return <Mv<K10> keys={['hand', 'batch']} dur={{ hand: 9.4, batch: 8.0 }}
    cap={{ hand: '1 · Four worlds stepped together, one of them resets', batch: '2 · The batch the learner receives' }}
    names={{ hand: '1 four worlds', batch: '2 the batch' }} render={(k) => (k === 'hand' ? <E10Hand /> : <E10Batch />)} />;
}

/* ================= 11. curriculum ================= */
type K11 = 'hand' | 'curve';
function E11Hand() {
  const t = useSceneTime(), a = [GOAL - 1, GOAL - 2, sid(3, 1)];
  return (
    <group>
      <Grid val={(s) => (s === GOAL ? '' : pc(RW6[s]))} vs={0.15} fill={(s) => (s === GOAL ? undefined : heat(RW6[s], 0.6))} tags={false}>{t > 2 && <Hi s={a[0]} color={COL.grn} />}</Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>{`chance a random walk reaches the goal in ${CTL} steps`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title={`a ${CTL}-step clock, three stages`} times={rt(7, 0.4, 1.0)} rows={[
        <>{`from (3,0): `}{sp(COL.grn, pc(RW6[sid(3, 0)]))}{`   from (0,0): `}{sp(COL.red, pc(RW6[START]))}</>,
        ...CURR_STAGES.map((g, i) => <>{`episodes ${i === 0 ? 1 : CURR_STAGES[i - 1].upto + 1}-${g.upto}: start ≤ ${g.maxd} from goal`}</>),
        <>{`  chance of a first win: ${pc(CURR_P(0))}, ${pc(CURR_P(15))}, ${pc(CURR_P(25))}`}</>,
        `then the real start (${pc(CURR_P(100))})`,
        'a reward the agent can reach teaches first',
        'then the start moves back']} />
    </group>
  );
}
function E11Curve() {
  const t = useSceneTime(), N = 100, n = Math.max(2, Math.floor(Math.min(1, t / 5.5) * N)), L = { ...CB, xr: [0, N] as [number, number] };
  const xy2 = (c: number[]) => c.slice(0, n).map((v, i) => [i, v] as [number, number]);
  return (
    <group>
      <Axes b={L} title={`greedy policy from the real start, ${NSEED} seeds`} xl="training episode" xt={[0, 25, 50, 75, 100]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={L} xy={xy2(PLAIN_CURVE)} color={COL.blu} width={3} />
        <Poly b={L} xy={xy2(CURR_CURVE)} color={COL.org} width={3} />
      </Axes>
      <Label position={[-3.9, -2.2, 0.1]} size={0.12} color={COL.blu} anchorX="left">— always the real start</Label>
      <Label position={[-1.6, -2.2, 0.1]} size={0.12} color={COL.org} anchorX="left">— curriculum</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="seeded, 6-step clock" times={rt(5, 0.5, 1.2)} rows={[
        <>{'settles after: curriculum '}{sp(COL.org, n1(CURR_SETTLE))}</>,
        <>{'                plain      '}{sp(COL.blu, n1(PLAIN_SETTLE))}</>,
        `not there after ${NEP}: ${CURR_NEVER} vs ${PLAIN_NEVER} of ${NSEED}`,
        'stage lengths were my choice',
        'it helps when the first win is rare']} />
    </group>
  );
}
export function CurrMovie() {
  return <Mv<K11> keys={['hand', 'curve']} dur={{ hand: 8.6, curve: 8.2 }}
    cap={{ hand: '1 · Starting close to the goal makes the first win likely', curve: '2 · Learning speed with and without the stages' }}
    names={{ hand: '1 three stages', curve: '2 learning' }} render={(k) => (k === 'hand' ? <E11Hand /> : <E11Curve />)} />;
}

/* ================= 12. a reward model from preferences ================= */
type K12 = 'hand' | 'fit';
function E12Hand() {
  const t = useSceneTime(), a = Math.min(1, Math.max(0, (t - 5.6) / 1.2));
  const ra = BT1.ra + (BT1.ra2 - BT1.ra) * a, rb = BT1.rb + (BT1.rb2 - BT1.rb) * a;
  return (
    <group>
      <Label position={[-2.3, 1.62, 0.1]} size={0.14} color={COL.slate}>the model's score for two behaviours</Label>
      <HB x={-3.9} y={0.95} w={3.4} v={ra} max={3} color={COL.grn} label="A" text={n2(ra)} />
      <HB x={-3.9} y={0.4} w={3.4} v={rb} max={3} color="#94a3b8" label="B" text={n2(rb)} />
      <Label position={[-2.3, -0.1, 0.1]} size={0.12} color={COL.slate}>{`A: ${BEHAV[0]}   B: ${BEHAV[1]}`}</Label>
      <Label position={[-2.3, -0.4, 0.1]} size={0.12} color={COL.slate}>a person said they prefer A</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="Bradley-Terry, one comparison" times={[0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.8]} rows={[
        `r(A) = ${n2(BT1.ra)}, r(B) = ${n2(BT1.rb)}`,
        `gap = ${n2(BT1.ra - BT1.rb)}`,
        <>{`P(A ≻ B) = 1/(1+e^−${n2(BT1.ra - BT1.rb)}) = `}{sp(COL.blu, n3(BT1.p))}</>,
        <>{`loss = −ln ${n3(BT1.p)} = `}{sp(COL.red, n3(BT1.loss))}</>,
        <>{`dloss/dr(A) = −(1 − p) = ${n3(BT1.gA)}`}</>,
        `step 1.0: r(A) ${n2(BT1.ra)} → ${n2(BT1.ra2)}`,
        `         r(B) ${n2(BT1.rb)} → ${n2(BT1.rb2)}`,
        <>{`p ${n3(BT1.p)} → ${n3(BT1.p2)}, loss → `}{sp(COL.grn, n3(BT1.loss2))}</>]} />
    </group>
  );
}
function E12Fit() {
  const t = useSceneTime(), k = Math.min(BT_FIT.hist.length - 1, Math.floor(Math.min(1, t / 5) * 200)), r = BT_FIT.hist[k].r;
  return (
    <group>
      <Label position={[-2.3, 1.62, 0.1]} size={0.13} color={COL.slate}>{`three behaviours, scores after ${k} gradient steps`}</Label>
      <R x={-4.6} y={0.0} w={4.6} h={0.015} color="#94a3b8" z={0.04} />
      {r.map((v, i) => <group key={i}><R x={-4.3 + i * 1.5} y={v >= 0 ? 0.015 : v * 0.7} w={0.9} h={Math.max(0.02, Math.abs(v) * 0.7)} color={[COL.grn, COL.blu, COL.red][i]} z={0.06} /><Label position={[-3.85 + i * 1.5, v >= 0 ? v * 0.7 + 0.16 : v * 0.7 - 0.16, 0.1]} size={0.12} color={COL.ink}>{n2(v)}</Label><Label position={[-3.85 + i * 1.5, -1.25, 0.1]} size={0.11} color={COL.slate}>{['4-step finish', '6-step finish', 'loop'][i]}</Label></group>)}
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="30 comparisons (invented labels)" times={rt(6, 0.5, 1.1)} rows={[
        ...PREF.map((q) => `${['4-step', '6-step', 'loop'][q.a]} beats ${['4-step', '6-step', 'loop'][q.b]}: ${q.wins}/10`),
        <>{`loss ${n3(BT_FIT.loss0)} → `}{sp(COL.grn, n3(BT_FIT.loss))}</>,
        <>{`P(1st ≻ 2nd) = ${n2(BT_FIT.pAB)}, data says 0.80`}</>,
        'train a policy on this score: it will hunt its gaps']} />
    </group>
  );
}
export function PrefMovie() {
  return <Mv<K12> keys={['hand', 'fit']} dur={{ hand: 9.2, fit: 8.4 }}
    cap={{ hand: '1 · One human comparison turned into a gradient step', fit: '2 · Thirty comparisons, three learned scores' }}
    names={{ hand: '1 one comparison', fit: '2 fit three scores' }} render={(k) => (k === 'hand' ? <E12Hand /> : <E12Fit />)} />;
}

/* ================= 13. the board ================= */
type K13 = 'board';
const DESIGNS = [
  { m: 'sparse' as const, name: 'sparse', col: COL.blu },
  { m: 'dense' as const, name: 'dense', col: COL.org },
  { m: 'farm' as const, name: 'bonus', col: COL.red },
  { m: 'shaped' as const, name: 'shaped', col: COL.vio },
];
const MB = (i: number): G => ({ x: -4.9 + (i % 2) * 2.55, top: 1.5 - Math.floor(i / 2) * 1.6, cs: 0.34 });
function E13Board() {
  const runs = DESIGNS.map((d) => followPolicy(VI[d.m].pol, d.m)), t = useSceneTime();
  return (
    <group>
      {DESIGNS.map((d, i) => <group key={d.m}><Label position={[MB(i).x + 0.85, MB(i).top + 0.18, 0.1]} size={0.13} color={d.col}>{d.name}</Label><Grid g={MB(i)} tags={false} cp={d.m === 'farm'} vs={0.1}>{t > 1 + i * 0.6 && <Route g={MB(i)} S={runs[i].S} n={6} color={d.col} />}</Grid></group>)}
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="four rewards, one world" times={rt(6, 0.5, 1.1)} rows={[
        ...DESIGNS.map((d, i) => <>{`${d.name.padEnd(7)}`}{runs[i].reached ? sp(COL.grn, `goal in ${runs[i].A.length} steps`) : sp(COL.red, `never ends: score ${disc(runs[i].R) > 0 ? '' : ''}${runs[i].R.slice(0, TLIM).reduce((a, b) => a + b, 0)} in ${TLIM}`)}</>),
        `bonus +${B_FARM} vs goal +${R_GOAL}`,
        'same world, different habits']} />
    </group>
  );
}
export function BoardMovie() {
  return <Mv<K13> keys={['board']} dur={{ board: 9.0 }} cap={{ board: 'The best behaviour under four reward designs' }} names={{ board: 'summary' }} render={() => <E13Board />} />;
}
void [ACH, Agent, Arr, Hi, upto, cell, n1];
