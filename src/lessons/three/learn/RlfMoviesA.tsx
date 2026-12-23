/**
 * RL-fundamentals story movies, part 1: the agent loop, return and discount, policy, V and Q.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rlfStoryData.ts.
 */
import { ACT, EDGE, GAMMA, G_BY_GAMMA, G_T, LIVE, R_CLIFF, R_GOAL, TRAJ, V_EDGE, W, H, NS, Q_EDGE, CELL, START, move, n2, nz, sid, xy } from './rlfStoryData';
import { Agent, Arr, Axes, COL, CX, Hi, HB, Hop, Label, Mv, Node, R, Route, StepCard, World, bx, by, cen, cell, heat, sp, upto, useSceneTime, GG, type Bx } from './RlfKit';

const T7 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const fmt = (s: number, a: number, s2: number, r: number) => `${cell(s)} ${ACT[a].padEnd(5)} → ${cell(s2)}  r=${r}`;

/* ================= 1. the loop ================= */
type L1 = 'hand' | 'loop' | 'world';
function L1Hand() {
  const t = useSceneTime(), n = Math.min(6, Math.max(0, upto(t, T7) - 1));
  return (
    <group>
      <World>
        <Route S={TRAJ.S} upTo={n} />
        <Agent s={TRAJ.S[n]} />
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>orange dot = the agent, arrows = the cells it has walked</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="one episode, step by step" times={T7} rows={[
        <>{'start: s = '}{sp(COL.blu, cell(TRAJ.S[0]))}{', the S cell'}</>,
        ...TRAJ.A.map((a, i) => <>{`${i + 1}  ` + fmt(TRAJ.S[i], a, TRAJ.S[i + 1], TRAJ.R[i])}</>),
        <>{sp(COL.grn, 'goal reached, the episode ends')}</>].slice(0, 8)} />
    </group>
  );
}
function L1Loop() {
  const t = useSceneTime(), f = (t * 0.45) % 1, m = move(START, TRAJ.A[0]);
  const ya = 1.0, ye = -1.0;
  return (
    <group>
      <Node x={-3.2} y={ya} w={2.4} h={0.7} label="agent" color={COL.blu} fill="#eff6ff" size={0.2} />
      <Node x={-3.2} y={ye} w={2.4} h={0.7} label="environment" color={COL.grn} fill="#f0fdf4" size={0.2} />
      <Arr a={[-2.4, ya - 0.4]} b={[-2.4, ye + 0.4]} color={COL.org} width={3} />
      <Label position={[-2.25, 0.05, 0.1]} size={0.14} color={COL.org} anchorX="left">action a</Label>
      <Arr a={[-4.0, ye + 0.4]} b={[-4.0, ya - 0.4]} color={COL.vio} width={3} />
      <Label position={[-4.15, 0.22, 0.1]} size={0.14} color={COL.vio} anchorX="right">state s'</Label>
      <Label position={[-4.15, -0.08, 0.1]} size={0.14} color={COL.vio} anchorX="right">reward r</Label>
      <Label position={[-3.2, 1.75, 0.1]} size={0.13} color={COL.slate}>then repeat</Label>
      <R x={-3.2 + (f < 0.5 ? 0.8 : -0.8) - 0.06} y={(f < 0.5 ? 0.65 - f * 2 * 1.3 : -0.65 + (f - 0.5) * 2 * 1.3) - 0.06} w={0.12} h={0.12} color={f < 0.5 ? COL.org : COL.vio} z={0.2} />
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="the loop, with the first turn" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        <>{'agent sees   '}{sp(COL.blu, `s = ${cell(START)}`)}</>,
        <>{'agent picks  '}{sp(COL.org, `a = ${ACT[TRAJ.A[0]]}`)}</>,
        <>{'env moves it '}{sp(COL.vio, `s' = ${cell(m.s2)}`)}</>,
        <>{'env pays     '}{sp(COL.vio, `r = ${m.r}`)}</>,
        'agent learns from (s, a, r, s\')',
        'then s\' becomes the next s']} />
    </group>
  );
}
function L1World() {
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? '#e0f2fe' : undefined)} />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>blue cells: the agent must choose here</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="the world is tiny on purpose" times={[0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8]} rows={[
        `${W} × ${H} = ${NS} cells`,
        <>{sp(COL.grn, `goal +${R_GOAL}`)}{' : 1 cell, ends the episode'}</>,
        <>{sp(COL.red, `cliff ${R_CLIFF}`)}{' : 3 cells, ends it'}</>,
        `${LIVE.length} cells where a choice is made`,
        '4 actions: up right down left',
        `${LIVE.length} × 4 = ${LIVE.length * 4} state-action pairs`,
        'into a wall: stay put, r = 0']} />
    </group>
  );
}
export function LoopMovie() {
  return <Mv<L1> keys={['hand', 'loop', 'world']} dur={{ hand: 8.4, loop: 8.0, world: 8.0 }}
    cap={{ hand: '1 · One episode, step by step', loop: '2 · The loop between agent and environment', world: '3 · The world used in every step of this lesson' }}
    names={{ hand: '1 one episode', loop: '2 the loop', world: '3 the world' }} render={(k) => (k === 'hand' ? <L1Hand /> : k === 'loop' ? <L1Loop /> : <L1World />)} />;
}

/* ================= 2. return and discount ================= */
type R2 = 'hand' | 'weights' | 'gamma';
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅'];
const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 5.0, 6.0, 7.0];
function R2Hand() {
  const t = useSceneTime();
  const shown = (i: number) => (i === 0 ? t >= 3.1 : i === 5 ? t >= 5.0 : i === 4 ? t >= 6.0 : i >= 1 && i <= 3 ? t >= 7.0 : false);
  return (
    <group>
      <World val={(s) => { const i = TRAJ.S.indexOf(s); return i >= 0 && i < 6 && shown(i) ? nz(G_T[i], 4) : undefined; }} valColor={() => COL.grn} vs={0.15}>
        <Route S={TRAJ.S} />
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>green number = the return G from that cell on this route</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="return of the route, discount 0.9" times={T8} rows={[
        `rewards: r = (${TRAJ.R.join(', ')})`,
        `G${SUB[0]} = r1 + γ r2 + γ² r3 + …`,
        `   = 0 + 0.9·0 + … + 0.9⁵·${R_GOAL}`,
        <>{'0.9⁵ = 0.59049  →  '}{sp(COL.grn, `G${SUB[0]} = ${nz(G_T[0])}`)}</>,
        'or backwards: G = r + γ·G_next',
        `G${SUB[5]} = ${R_GOAL}`,
        `G${SUB[4]} = 0 + 0.9 × ${nz(G_T[5])} = ${nz(G_T[4])}`,
        `G${SUB[3]}, G${SUB[2]}, G${SUB[1]} = ${nz(G_T[3])}, ${nz(G_T[2])}, ${nz(G_T[1])}`]} />
    </group>
  );
}
const WB: Bx = { x0: -4.6, y0: -1.2, w: 5.4, h: 2.5, xr: [-0.5, 10.5], yr: [0, 1.05] };
function R2Weights() {
  const t = useSceneTime(), n = Math.floor(Math.min(1, Math.max(0, (t - 0.4) / 4.5)) * 11);
  return (
    <group>
      <Axes b={WB} title="what 1 reward is worth, k steps later: 0.9^k" xl="k, steps until the reward arrives" xt={[0, 2, 4, 6, 8, 10]} yt={[0, 0.5, 1]} ts={0.11}>
        {Array.from({ length: 11 }, (_, k) => {
          const w = GAMMA ** k, hh = by(WB, w) - by(WB, 0);
          return k < n ? <group key={k}><R x={bx(WB, k) - 0.18} y={by(WB, 0)} w={0.36} h={hh} color={k === 5 ? COL.grn : '#93c5fd'} z={0.06} />{(k <= 2 || k === 5 || k === 10) && <Label position={[bx(WB, k), by(WB, w) + 0.14, 0.1]} size={0.1} color={COL.ink}>{nz(w, 3)}</Label>}</group> : null;
        })}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="the discount weights" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4]} rows={[
        '0.9⁰ = 1       (now)',
        '0.9¹ = 0.9',
        '0.9² = 0.81',
        <>{sp(COL.grn, '0.9⁵ = 0.59049')}{'  ← our goal'}</>,
        `0.9¹⁰ = ${nz(GAMMA ** 10, 5)}`,
        `10 × 0.9⁵ = ${nz(R_GOAL * GAMMA ** 5)} = G${SUB[0]}`,
        `half-life: 0.9^k = ½ at k ≈ ${n2(Math.log(0.5) / Math.log(GAMMA))}`]} />
    </group>
  );
}
function R2Gamma() {
  const t = useSceneTime(), g = tt01(t, 0.5, 3.5);
  const cols = ['#f87171', COL.grn, COL.blu];
  return (
    <group>
      <Label position={[-2.6, 1.6, 0.1]} size={0.15} color={COL.ink}>G0 of the same route for three discounts</Label>
      {G_BY_GAMMA.map((d, i) => <HB key={d.g} x={-3.5} y={0.8 - i * 0.75} w={3.9} v={d.G0 * g} max={10} color={cols[i]} label={`γ = ${d.g}`} text={g > 0.95 ? nz(d.G0) : ''} h={0.34} />)}
      <Label position={[-2.6, -1.5, 0.1]} size={0.13} color={COL.slate}>small γ: only the next reward counts; γ = 1: all count equally</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="the discount sets the horizon" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4]} rows={[
        <>{sp(cols[0], 'γ = 0.5')}{`: 0.5⁵ × 10 = ${nz(G_BY_GAMMA[0].G0)}`}</>,
        <>{sp(cols[1], 'γ = 0.9')}{`: 0.9⁵ × 10 = ${nz(G_BY_GAMMA[1].G0)}`}</>,
        <>{sp(cols[2], 'γ = 1')}{`  : 1⁵ × 10 = ${nz(G_BY_GAMMA[2].G0)}`}</>,
        'looks ahead about 1/(1−γ) steps:',
        `γ = 0.5 → ${G_BY_GAMMA[0].horizon},  γ = 0.9 → ${G_BY_GAMMA[1].horizon}`,
        'γ = 1 → no limit, needs episodes to end']} />
    </group>
  );
}
const tt01 = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export function ReturnMovie() {
  return <Mv<R2> keys={['hand', 'weights', 'gamma']} dur={{ hand: 8.6, weights: 8.4, gamma: 7.6 }}
    cap={{ hand: '1 · The return of one route, worked by hand', weights: '2 · A reward is worth 0.9 less each step it is delayed', gamma: '3 · The discount sets how far ahead the agent looks' }}
    names={{ hand: '1 return by hand', weights: '2 discount weights', gamma: '3 other γ' }} render={(k) => (k === 'hand' ? <R2Hand /> : k === 'weights' ? <R2Weights /> : <R2Gamma />)} />;
}

/* ================= 3. policy ================= */
type P3 = 'hand' | 'random';
const T6 = [0.4, 1.5, 2.6, 3.7, 4.8, 5.9];
function P3Hand() {
  const t = useSceneTime(), all = t >= 5.9;
  return (
    <group>
      <World arrows={(s) => (all && LIVE.includes(s) ? [EDGE[s]] : s === CELL && t >= 0.4 ? [EDGE[s]] : [])}>
        <Hi s={CELL} />
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>{all ? 'the policy is one arrow per cell' : 'highlighted: the cell (3,1) just above the cliff'}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="a policy, at one cell" times={T6} rows={[
        <>{'state s = '}{sp(COL.org, cell(CELL))}</>,
        <>{'policy A: '}{sp(COL.blu, `π(right | s) = 1`)}</>,
        'π(up) = π(down) = π(left) = 0',
        'policy B (random): π(a | s) = ¼',
        'check: 4 × 0.25 = 1.00',
        'a policy = a table: state → action']} />
    </group>
  );
}
function P3Random() {
  return (
    <group>
      <World arrows={(s) => (LIVE.includes(s) ? [0, 1, 2, 3] : [])} arrowColor="#94a3b8" />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>policy B: every action in every cell equally likely</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="deterministic or random" times={[0.4, 1.5, 2.6, 3.7, 4.8]} rows={[
        'A: one arrow per cell, no luck',
        'B: four arrows, ¼ each',
        <>{'B from S falls at once: '}{sp(COL.red, 'right = cliff')}</>,
        'in between: ε-greedy (step 10)',
        'learning = changing this table']} />
    </group>
  );
}
export function PolicyMovie() {
  return <Mv<P3> keys={['hand', 'random']} dur={{ hand: 8.0, random: 7.0 }}
    cap={{ hand: '1 · A policy at one cell, then at every cell', random: '2 · A random policy is also a policy' }}
    names={{ hand: '1 one cell', random: '2 random policy' }} render={(k) => (k === 'hand' ? <P3Hand /> : <P3Random />)} />;
}

/* ================= 4. V and Q ================= */
type V4 = 'hand' | 'q';
const ROUTE_ORDER = [sid(4, 1), sid(3, 1), sid(2, 1), sid(1, 1), sid(0, 1), sid(0, 0)];
const T8b = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
function V4Hand() {
  const t = useSceneTime(), up = upto(t, T8b);
  const on = (s: number) => { const i = ROUTE_ORDER.indexOf(s); return i >= 0 ? up >= i + 2 : xy(s)[1] === 2 ? up >= 8 : false; };
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) && on(s) ? heat(V_EDGE[s], 10) : undefined)} val={(s) => (LIVE.includes(s) && on(s) ? nz(V_EDGE[s], 4) : undefined)} arrows={(s) => (LIVE.includes(s) ? [EDGE[s]] : [])} arrowColor="#94a3b8" vs={0.17} />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>grey arrows = the policy; numbers = V of that cell</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="V of the edge route" times={T8b} rows={[
        'policy: the route of step 1',
        <>{`V(4,1): down → goal: `}{sp(COL.grn, '10')}</>,
        `V(3,1) = 0 + 0.9 × 10 = ${nz(V_EDGE[sid(3, 1)])}`,
        `V(2,1) = 0.9 × ${nz(V_EDGE[sid(3, 1)])} = ${nz(V_EDGE[sid(2, 1)])}`,
        `V(1,1) = 0.9 × ${nz(V_EDGE[sid(2, 1)])} = ${nz(V_EDGE[sid(1, 1)])}`,
        `V(0,1) = 0.9 × ${nz(V_EDGE[sid(1, 1)])} = ${nz(V_EDGE[sid(0, 1)])}`,
        <>{`V(0,0) = 0.9 × ${nz(V_EDGE[sid(0, 1)])} = `}{sp(COL.grn, nz(V_EDGE[START]))}</>,
        'row above: 0.9 × the cell under it']} />
    </group>
  );
}
function V4Q() {
  const t = useSceneTime(), up = upto(t, [0.4, 1.5, 2.6, 3.7, 4.8, 5.9, 7.0]);
  const nbr = [sid(3, 2), sid(4, 1), sid(3, 0), sid(2, 1)], cols = [COL.blu, COL.grn, COL.red, COL.vio];
  const c0 = cen(GG, CELL);
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(V_EDGE[s], 10) : undefined)} val={(s) => { const k = nbr.indexOf(s); return k >= 0 && up >= k + 2 ? `Q ${nz(Q_EDGE[k], 3)}` : undefined; }} valColor={(s) => cols[nbr.indexOf(s)] ?? COL.ink} vs={0.14}>
        <Hi s={CELL} />
        {nbr.map((s, k) => (up >= k + 2 ? <Hop key={s} a={CELL} b={s} color={cols[k]} width={2.6} trim={0.36} /> : null))}
        {up >= 6 && <Label position={[c0[0], c0[1] + 0.02, 0.2]} size={0.16} color={COL.ink}>{`V ${nz(V_EDGE[CELL])}`}</Label>}
      </World>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="Q of the four moves at (3,1)" times={[0.4, 1.5, 2.6, 3.7, 4.8, 5.9, 7.0]} rows={[
        'Q(s, a) = r + γ V(next cell)',
        <>{sp(cols[0], 'up   ')}{`: 0 + 0.9 × ${nz(V_EDGE[nbr[0]])} = ${nz(Q_EDGE[0], 3)}`}</>,
        <>{sp(cols[1], 'right')}{`: 0 + 0.9 × ${nz(V_EDGE[nbr[1]])} = ${nz(Q_EDGE[1], 3)}`}</>,
        <>{sp(cols[2], 'down ')}{`: cliff, ${R_CLIFF}, ends`}</>,
        <>{sp(cols[3], 'left ')}{`: 0 + 0.9 × ${nz(V_EDGE[nbr[3]])} = ${nz(Q_EDGE[3], 3)}`}</>,
        <>{'policy picks right: '}{sp(COL.grn, `V(3,1) = Q(right) = ${nz(V_EDGE[CELL])}`)}</>,
        'V(s) = Σ π(a|s) · Q(s, a)']} />
    </group>
  );
}
export function ValueMovie() {
  return <Mv<V4> keys={['hand', 'q']} dur={{ hand: 8.4, q: 8.4 }}
    cap={{ hand: '1 · V: the return you can expect from each cell', q: '2 · Q: the same, but for each first move' }}
    names={{ hand: '1 V by hand', q: '2 Q of one cell' }} render={(k) => (k === 'hand' ? <V4Hand /> : <V4Q />)} />;
}
