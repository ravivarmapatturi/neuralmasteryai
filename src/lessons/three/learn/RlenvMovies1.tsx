/**
 * RL-environments story movies, part 1: the environment interface, spaces, sparse vs dense reward, a farmable bonus.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rlenvStoryData.ts.
 */
import {
  ACT, B_FARM, CP, CURVE, FARM, FIRST_REACH, FIRST_REACH_DENSE, GAMMA, G_DENSE, G_SPARSE, NS, NSEED, OBS_NORM, OBS_ONEHOT, OBS_S, R_GOAL, RW_START, SETTLE_MEAN, START, TLIM, TR,
  TR_DENSE, W, H, cell, n1, n2, pc, sg, sid, xy, GOAL,
} from './rlenvStoryData';
import { Agent, Arr, Axes, CB, COL, CX, Grid, HB, Hi, Label, Mv, Node, Poly, R, Route, StepCard, bx, by, cen, rt, sp, upto, useSceneTime, GG } from './RlenvKit';

/* ================= 1. the environment interface ================= */
type K1 = 'hand' | 'api' | 'rules';
function E1Hand() {
  const t = useSceneTime(), times = rt(8, 0.4, 0.9), n = Math.max(0, upto(t, times) - 1), cur = TR.S[Math.min(n, 6)];
  return (
    <group>
      <Grid><Route S={TR.S} n={n} /><Agent s={cur} /></Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>orange dot = the agent, blue arrows = cells it has walked</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="one episode, call by call" times={times} rows={[
        <>{'reset()          → obs '}{sp(COL.blu, cell(TR.S[0]))}</>,
        ...TR.A.map((a, i) => <>{`${i + 1} step(${ACT[a]})`.padEnd(14)}{` → ${cell(TR.S[i + 1])}  r=${TR.R[i]}${TR.done[i] ? '  done' : ''}`}</>),
        <>{'return = 0.9⁵ × 10 = '}{sp(COL.grn, n2(G_SPARSE.ep))}</>]} />
    </group>
  );
}
function E1Api() {
  const t = useSceneTime(), f = (t * 0.4) % 1;
  return (
    <group>
      <Node x={-3.4} y={0.95} w={3.0} h={0.62} label="obs = env.reset()" color={COL.blu} fill="#eff6ff" size={0.16} />
      <Node x={-3.4} y={-0.05} w={3.0} h={0.62} label="a = policy(obs)" color={COL.org} fill="#fff7ed" size={0.16} />
      <Node x={-3.4} y={-1.05} w={3.0} h={0.62} label="env.step(a)" color={COL.grn} fill="#f0fdf4" size={0.16} />
      <Arr a={[-3.4, 0.64]} b={[-3.4, 0.26]} color={COL.slate} width={2.5} />
      <Arr a={[-3.4, -0.36]} b={[-3.4, -0.74]} color={COL.slate} width={2.5} />
      <Arr a={[-1.8, -1.05]} b={[-1.8, -0.05]} color={COL.vio} width={2.5} />
      <Label position={[-1.65, -0.45, 0.1]} size={0.12} color={COL.vio} anchorX="left">next obs, reward,</Label>
      <Label position={[-1.65, -0.65, 0.1]} size={0.12} color={COL.vio} anchorX="left">terminated, truncated</Label>
      <R x={-3.4 - 0.05} y={0.95 - f * 2.0 - 0.05} w={0.1} h={0.1} color={COL.org} z={0.2} />
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="the first call and one in the middle" times={rt(8, 0.4, 0.95)} rows={[
        <>{'reset() returns obs = '}{sp(COL.blu, cell(START))}</>,
        'step(up) from (0,0):',
        <>{'  obs        = '}{cell(TR.S[1])}</>,
        <>{'  reward     = '}{TR.R[0]}</>,
        '  terminated = False',
        '  truncated  = False',
        'step(right) from (3,0):',
        <>{'  obs (4,0)  reward 10  '}{sp(COL.grn, 'terminated = True')}</>]} />
    </group>
  );
}
function E1Rules() {
  return (
    <group>
      <Grid fill={(s) => (s === GOAL ? undefined : '#e0f2fe')} />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>blue cells: the agent chooses here; green: the episode ends</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="the world is tiny on purpose" times={rt(7, 0.4, 0.9)} rows={[
        `${W} × ${H} = ${NS} cells, start ${cell(START)}`,
        <>{sp(COL.grn, `goal ${cell(GOAL)}`)}{`: r = +${R_GOAL}, ends`}</>,
        '4 actions: up right down left',
        'into a wall: stay put, no cost',
        <>{`time limit ${TLIM} steps → `}{sp(COL.org, 'truncated')}</>,
        `discount γ = ${GAMMA}`,
        'every reward below is a design choice']} />
    </group>
  );
}
export function EnvMovie() {
  return <Mv<K1> keys={['hand', 'api', 'rules']} dur={{ hand: 9.2, api: 9.0, rules: 8.0 }}
    cap={{ hand: '1 · One episode, traced call by call', api: '2 · The loop every environment exposes', rules: '3 · The whole world on one page' }}
    names={{ hand: '1 one episode', api: '2 the interface', rules: '3 the rules' }} render={(k) => (k === 'hand' ? <E1Hand /> : k === 'api' ? <E1Api /> : <E1Rules />)} />;
}

/* ================= 2. spaces ================= */
type K2 = 'hand' | 'general';
function E2Hand() {
  const t = useSceneTime(), [x, y] = xy(OBS_S), sq = 0.27;
  return (
    <group>
      <Grid tags={false} val={(s) => String(s)} vs={0.2} fill={(s) => (s === OBS_S ? '#fed7aa' : undefined)}><Hi s={OBS_S} /></Grid>
      <Label position={[-4.85, -1.56, 0.1]} size={0.12} color={COL.slate} anchorX="left">the same cell as a one-hot list of 15 numbers</Label>
      {t >= 3.2 && OBS_ONEHOT.map((v, i) => <group key={i}><R x={-4.85 + i * (sq + 0.02)} y={-2.02} w={sq} h={sq} color={v ? COL.org : '#e2e8f0'} z={0.05} /><Label position={[-4.85 + i * (sq + 0.02) + sq / 2, -1.89, 0.1]} size={0.12} color={v ? '#fff' : COL.slate}>{String(v)}</Label></group>)}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title={`the cell (${x},${y}), three ways`} times={[0.4, 1.3, 2.2, 3.2, 4.1, 5.0, 5.9]} rows={[
        <>{`as a pair:    (x, y) = `}{sp(COL.blu, `(${x}, ${y})`)}</>,
        <>{`as an index:   ${y}×${W} + ${x} = `}{sp(COL.org, String(OBS_S))}</>,
        `one-hot: ${NS} numbers, one 1`,
        <>{'   the 1 sits at place '}{sp(COL.org, String(OBS_S))}</>,
        `scaled pair: (${x}/${W - 1}, ${y}/${H - 1})`,
        `           = (${n2(OBS_NORM[0])}, ${n2(OBS_NORM[1])})`,
        'action: 0 up  1 right  2 down  3 left']} />
    </group>
  );
}
function E2General() {
  const a = xy(sid(3, 1)), b = xy(sid(3, 2)), ia = sid(3, 1), ib = sid(3, 2);
  return (
    <group>
      <Label position={[-2.6, 1.55, 0.1]} size={0.14} color={COL.slate}>how many numbers does the policy receive?</Label>
      <HB x={-3.4} y={0.95} w={3.2} v={1} max={15} color={COL.vio} label="index" text="1" />
      <HB x={-3.4} y={0.4} w={3.2} v={2} max={15} color={COL.blu} label="pair" text="2" />
      <HB x={-3.4} y={-0.15} w={3.2} v={15} max={15} color={COL.org} label="one-hot" text="15" />
      <Label position={[-2.6, -0.85, 0.1]} size={0.12} color={COL.slate}>{`a table needs one row per cell: ${NS} × 4 actions = ${NS * 4} entries`}</Label>
      <Label position={[-2.6, -1.2, 0.1]} size={0.12} color={COL.slate}>a network reads numbers, so similar cells should look similar</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="do neighbours look like neighbours?" times={rt(6, 0.4, 1.0)} rows={[
        `(${a[0]},${a[1]}) and (${b[0]},${b[1]}) touch each other`,
        <>{`index: ${ia} vs ${ib}: gap `}{sp(COL.red, String(ib - ia))}</>,
        <>{`pair:  gap (0, ${n2(0.5)}) after scaling`}</>,
        <>{'one-hot: gap √2 = '}{sp(COL.red, n2(Math.SQRT2))}{', same as any pair'}</>,
        'Discrete(15) and Box(2) hold the same cell',
        'the choice decides what can be learned']} />
    </group>
  );
}
export function SpacesMovie() {
  return <Mv<K2> keys={['hand', 'general']} dur={{ hand: 8.4, general: 8.0 }}
    cap={{ hand: '1 · One cell written three ways', general: '2 · The encoding decides what the policy can generalise' }}
    names={{ hand: '1 one cell', general: '2 which encoding' }} render={(k) => (k === 'hand' ? <E2Hand /> : <E2General />)} />;
}

/* ================= 3. sparse and dense reward ================= */
type K3 = 'hand' | 'curve';
function E3Hand() {
  const t = useSceneTime(), n = Math.max(0, Math.min(6, Math.floor(t / 0.9)));
  return (
    <group>
      <Grid><Route S={TR.S} n={n} /><Agent s={TR.S[n]} /></Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>the same six moves, scored two ways</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="one episode, two rewards" times={rt(7, 0.5, 1.0)} rows={[
        <>{'sparse:  0 0 0 0 0 +10'}</>,
        <>{'  G = 0.9⁵ × 10 = '}{sp(COL.blu, n2(G_SPARSE.ep))}</>,
        <>{'dense: −1 −1 −1 −1 −1 +10'}</>,
        <>{`  G = −4.10 + 5.90 = `}{sp(COL.org, n2(G_DENSE.ep))}</>,
        <>{`best 4-step walk: ${n2(G_SPARSE.best)} sparse`}</>,
        <>{`                  ${n2(G_DENSE.best)} dense`}</>,
        <>{`a random walk finds the goal in ${TLIM} steps `}{sp(COL.red, pc(RW_START))}</>]} />
    </group>
  );
}
const LB1 = { ...CB, xr: [0, 200] as [number, number] };
function E3Curve() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(Math.min(1, t / 5.5) * 200));
  const xy2 = (c: number[]) => c.slice(0, n).map((v, i) => [i, v] as [number, number]);
  return (
    <group>
      <Axes b={LB1} title={`greedy policy reaches the goal, mean of ${NSEED} seeds`} xl="training episode" xt={[0, 50, 100, 150, 200]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={LB1} xy={xy2(CURVE.sparse)} color={COL.blu} width={3} />
        <Poly b={LB1} xy={xy2(CURVE.dense)} color={COL.org} width={3} />
      </Axes>
      <Label position={[-3.9, -2.2, 0.1]} size={0.12} color={COL.blu} anchorX="left">— sparse</Label>
      <Label position={[-2.7, -2.2, 0.1]} size={0.12} color={COL.org} anchorX="left">— dense</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="Q-learning, seeded, 20 runs" times={rt(5, 0.5, 1.2)} rows={[
        <>{'first goal by chance: '}{sp(COL.blu, n1(FIRST_REACH))}{' episodes'}</>,
        <>{'  dense reward:       '}{sp(COL.org, n1(FIRST_REACH_DENSE))}</>,
        <>{'policy settles after: '}{sp(COL.blu, n1(SETTLE_MEAN.sparse))}</>,
        <>{'  dense reward:       '}{sp(COL.org, n1(SETTLE_MEAN.dense))}</>,
        'the world is small; the gap grows with size']} />
    </group>
  );
}
export function SparseDenseMovie() {
  return <Mv<K3> keys={['hand', 'curve']} dur={{ hand: 8.6, curve: 8.0 }}
    cap={{ hand: '1 · The same episode scored sparse and dense', curve: '2 · What the dense signal buys in learning speed' }}
    names={{ hand: '1 one episode, two scores', curve: '2 learning curves' }} render={(k) => (k === 'hand' ? <E3Hand /> : <E3Curve />)} />;
}

/* ================= 4. a bonus that can be farmed ================= */
type K4 = 'hand' | 'bars';
function E4Hand() {
  const t = useSceneTime(), f = (t * 0.5) % 1;
  const A = cen(GG, START), B = cen(GG, CP);
  return (
    <group>
      <Grid cp>
        {t >= 3.0 && <Route S={[0, 1, 2, 3, 4]} n={4} color={COL.blu} />}
        {t >= 6.2 && <><Arr a={[A[0] + 0.15, A[1] + 0.12]} b={[B[0] - 0.15, B[1] + 0.12]} color={COL.red} width={3} z={0.16} /><Arr a={[B[0] - 0.15, B[1] - 0.12]} b={[A[0] + 0.15, A[1] - 0.12]} color={COL.red} width={3} z={0.16} /></>}
        {t >= 6.2 && <Agent s={f < 0.5 ? START : CP} color={COL.red} />}
      </Grid>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>blue: walk to the goal.  red: bounce on the checkpoint.</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title={`a +${B_FARM} bonus for entering the checkpoint`} times={[0.4, 1.3, 2.2, 3.1, 4.4, 5.6, 7.0, 8.0]} rows={[
        `goal path: +${B_FARM} at step 1, +${R_GOAL} at step 4`,
        <>{`  ${B_FARM} + 0.9³ × ${R_GOAL} = ${B_FARM} + 7.29`}</>,
        <>{'  = '}{sp(COL.blu, n2(FARM.goalPath))}</>,
        `loop: +${B_FARM} at steps 1, 3, 5, ...`,
        `  ${B_FARM}(1 + 0.9² + 0.9⁴ + ...)`,
        <>{`  = ${B_FARM} / (1 − 0.81) = `}{sp(COL.red, n2(FARM.loop))}</>,
        <>{`${n2(FARM.loop)} > ${n2(FARM.goalPath)}`}</>,
        <>{sp(COL.red, 'the loop pays more than winning')}</>]} />
    </group>
  );
}
function E4Bars() {
  const t = useSceneTime(), a = Math.min(1, t / 1.5), m = FARM.loop;
  return (
    <group>
      <Label position={[-2.3, 1.6, 0.1]} size={0.14} color={COL.slate}>discounted value of each plan</Label>
      <HB x={-3.5} y={0.95} w={3.6 * a} v={FARM.goalPath} max={m} color={COL.blu} label="goal path" text={n2(FARM.goalPath)} />
      <HB x={-3.5} y={0.4} w={3.6 * a} v={FARM.loop} max={m} color={COL.red} label="loop forever" text={n2(FARM.loop)} />
      <HB x={-3.5} y={-0.15} w={3.6 * a} v={FARM.loop20} max={m} color={COL.red} label={`loop ${TLIM} steps`} text={n2(FARM.loop20)} />
      <Label position={[-2.3, -0.85, 0.1]} size={0.12} color={COL.slate}>{`and in plain points: loop ${FARM.loopRaw20} in ${TLIM} steps, goal path ${FARM.pathRaw}`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="why this is general" times={rt(5, 0.5, 1.1)} rows={[
        'the bonus was meant as a hint',
        'it can be collected again and again',
        <>{`${n2(FARM.loop20)} > ${n2(FARM.goalPath)} even with the clock`}</>,
        <>{sp(COL.red, 'the designer pays for what is measured')}</>,
        'not for what was meant']} />
    </group>
  );
}
export function FarmMovie() {
  return <Mv<K4> keys={['hand', 'bars']} dur={{ hand: 9.6, bars: 8.0 }}
    cap={{ hand: '1 · Two plans, scored with the bonus', bars: '2 · The plan with the larger score wins' }}
    names={{ hand: '1 two plans by hand', bars: '2 the comparison' }} render={(k) => (k === 'hand' ? <E4Hand /> : <E4Bars />)} />;
}
void [B_FARM, sg, by, bx, H, TR_DENSE, OBS_ONEHOT, Grid];
