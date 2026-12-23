/**
 * RL-fundamentals story movies, part 3: Q-learning and SARSA, exploration, on- against off-policy, from tables to PPO and GRPO.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rlfStoryData.ts.
 */
import { ACT, ALPHA, CUR_EPS, CUR_Q, CUR_S, EG_DRAWS, EG_Q, EPS, EPS_LIST, GAMMA, GROUP, LIVE, OFF, RISK, ROUTE_Q, ROUTE_S, RUN_Q, R_CLIFF, SEEDS, START, V_BEH, epsProbs, move, n2, n3, nz, sid } from './rlfStoryData';
import { Agent, Arr, Axes, COL, CX, GL, GR, Hi, Hop, Label, Mv, Node, Outline, Poly, R, Route, StepCard, World, bx, by, cell, heat, sp, upto, useSceneTime, type Bx } from './RlfKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const arg = (v: number[]) => v.reduce((b, x, i) => (x > v[b] ? i : b), 0);

/* ================= 9. Q-learning and SARSA ================= */
type Q9 = 'hand' | 'targets' | 'rule';
const U = RUN_Q.upd, qMax = Math.max(...U.qn), aMax = arg(U.qn);
const newQ = U.q + ALPHA * (U.target.q - U.q), newS = U.q + ALPHA * (U.target.sarsa - U.q);
const ACOL = [COL.blu, COL.grn, COL.red, COL.vio];
function Q9Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const shown = up >= 8 ? nz(newS, 3) : up >= 6 ? nz(newQ, 3) : nz(U.q, 3);
  return (
    <group>
      <World val={(s) => (s === U.s ? shown : undefined)} valColor={() => (up >= 8 ? COL.red : up >= 6 ? COL.grn : COL.ink)} vs={0.15}>
        <Hi s={U.s} color={COL.org} /><Hi s={U.s2} color={COL.vio} />
        {up >= 1 && <Hop a={U.s} b={U.s2} color={COL.org} />}
        {up >= 4 && <Hop a={U.s2} b={move(U.s2, aMax).s2} color={COL.grn} width={2.6} />}
        {up >= 4 && <Hop a={U.s2} b={move(U.s2, U.a2).s2} color={COL.red} width={2.6} />}
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>orange: step taken; green: best next; red: next taken</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="one update, two targets" times={T8} rows={[
        <>{`s = ${cell(U.s)}  a = ${ACT[U.a]}  r = ${U.r}  s' = `}{sp(COL.vio, cell(U.s2))}</>,
        `Q(s, a) now = ${nz(U.q, 3)}`,
        `Q(s', ·) = (${U.qn.map((v) => nz(v, 3)).join(', ')})`,
        <>{'next move taken: '}{sp(COL.red, ACT[U.a2])}{' (explore)'}</>,
        <>{sp(COL.grn, 'Q-learning')}{`: target 0 + 0.9 × ${nz(qMax, 3)} = ${nz(U.target.q, 3)}`}</>,
        `Q ← ${nz(U.q, 3)} + 0.5 (${nz(U.target.q, 3)} − ${nz(U.q, 3)}) = ${nz(newQ, 3)}`,
        <>{sp(COL.red, 'SARSA')}{`: target 0 + 0.9 × (${nz(U.qn[U.a2], 3)}) = ${nz(U.target.sarsa, 3)}`}</>,
        `Q ← ${nz(U.q, 3)} + 0.5 (${nz(U.target.sarsa, 3)} − ${nz(U.q, 3)}) = ${nz(newS, 3)}`]} />
    </group>
  );
}
const QB: Bx = { x0: -4.5, y0: -1.2, w: 4.6, h: 2.6, xr: [0.4, 4.6], yr: [-42, 18] };
function Q9Targets() {
  const t = useSceneTime(), g = Math.min(1, Math.max(0, (t - 0.4) / 2));
  return (
    <group>
      <Axes b={QB} title={`Q(s', a) in cell ${cell(U.s2)}`} xt={[]} yt={[-40, -20, 0]} ts={0.1}>
        {U.qn.map((v, a) => (
          <group key={a}>
            <R x={bx(QB, a + 1) - 0.28} y={Math.min(by(QB, 0), by(QB, v * g))} w={0.56} h={Math.max(0.01, Math.abs(by(QB, v * g) - by(QB, 0)))} color={ACOL[a]} z={0.06} />
            <Label position={[bx(QB, a + 1), by(QB, 0) + (v >= 0 ? 0.18 : 0.2), 0.1]} size={0.12} color={ACOL[a]}>{ACT[a]}</Label>
            {g > 0.95 && <Label position={[bx(QB, a + 1), v < -1 ? by(QB, v) - 0.14 : by(QB, v) + 0.34, 0.1]} size={0.11} color={COL.ink}>{nz(v, 3)}</Label>}
          </group>
        ))}
        {t >= 3 && <Outline x={bx(QB, aMax + 1) - 0.34} y={by(QB, 0) - 0.04} w={0.68} h={by(QB, qMax) - by(QB, 0) + 0.46} color={COL.grn} width={3} z={0.12} />}
        {t >= 4.5 && <Outline x={bx(QB, U.a2 + 1) - 0.34} y={by(QB, U.qn[U.a2]) - 0.3} w={0.68} h={by(QB, 0) - by(QB, U.qn[U.a2]) + 0.6} color={COL.red} width={3} z={0.12} />}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="which number is the target?" times={[0.4, 1.5, 3.0, 4.5, 5.6, 6.6]} rows={[
        `Q(s', up, right, down, left):`,
        `(${U.qn.map((v) => nz(v, 3)).join(', ')})`,
        <>{sp(COL.grn, 'Q-learning')}{' takes the best: '}{nz(qMax, 3)}</>,
        <>{sp(COL.red, 'SARSA')}{' takes the one used: '}{nz(U.qn[U.a2], 3)}</>,
        `targets ${nz(U.target.q, 3)} and ${nz(U.target.sarsa, 3)}`,
        'same experience, different lesson']} />
    </group>
  );
}
function Q9Rule() {
  return (
    <group>
      <Node x={-4.0} y={0} w={1.9} h={0.9} label={`Q(s,a)\n${nz(U.q, 3)}`} color={COL.ink} fill="#f8fafc" size={0.14} />
      <Node x={-1.1} y={0.85} w={2.5} h={0.8} label={`Q-learning target ${nz(U.target.q, 3)}`} color={COL.grn} fill="#f0fdf4" size={0.12} />
      <Node x={-1.1} y={-0.85} w={2.5} h={0.8} label={`SARSA target ${nz(U.target.sarsa, 3)}`} color={COL.red} fill="#fef2f2" size={0.12} />
      <Arr a={[-3.05, 0.2]} b={[-2.35, 0.7]} color={COL.grn} width={2.6} />
      <Arr a={[-3.05, -0.2]} b={[-2.35, -0.7]} color={COL.red} width={2.6} />
      <Label position={[-1.1, 1.55, 0.1]} size={0.12} color={COL.grn}>{`moves Q up to ${nz(newQ, 3)}`}</Label>
      <Label position={[-1.1, -1.55, 0.1]} size={0.12} color={COL.red}>{`moves Q down to ${nz(newS, 3)}`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="the rule, in words and numbers" times={[0.4, 1.5, 2.6, 3.7, 4.8, 5.9]} rows={[
        'δ = target − Q(s, a)',
        `Q-learning: δ = ${nz(U.target.q, 3)} − ${nz(U.q, 3)} = ${nz(U.target.q - U.q, 3)}`,
        `SARSA:      δ = ${nz(U.target.sarsa, 3)} − ${nz(U.q, 3)} = ${nz(U.target.sarsa - U.q, 3)}`,
        'Q ← Q + α δ,   α = 0.5',
        'target = r + γ max Q(s′, ·)   [Q-learning]',
        'target = r + γ Q(s′, a′)        [SARSA]']} />
    </group>
  );
}
export function QSarsaMovie() {
  return <Mv<Q9> keys={['hand', 'targets', 'rule']} dur={{ hand: 9.4, targets: 8.0, rule: 8.0 }}
    cap={{ hand: '1 · One step, updated by Q-learning and by SARSA', targets: '2 · Two targets from one row of numbers', rule: '3 · The rule: a TD error times a step size' }}
    names={{ hand: '1 one update', targets: '2 the two targets', rule: '3 the rule' }} render={(k) => (k === 'hand' ? <Q9Hand /> : k === 'targets' ? <Q9Targets /> : <Q9Rule />)} />;
}

/* ================= 10. exploration ================= */
type E10 = 'hand' | 'eps' | 'curve';
const gA = arg(EG_Q), P1 = epsProbs(EG_Q, EPS), nExp = EG_DRAWS.filter((d) => d.explore).length;
const PB: Bx = { x0: -4.4, y0: -0.9, w: 3.6, h: 1.9, xr: [0, 4], yr: [0, 1.2] };
function E10Hand() {
  const t = useSceneTime(), up = upto(t, T8), d = EG_DRAWS;
  return (
    <group>
      <Axes b={PB} title="move probabilities at S, ε = 0.1" xt={[]} yt={[0, 0.5, 1]} ts={0.1}>
        {up >= 3 && P1.map((p, a) => (
          <group key={a}>
            <R x={bx(PB, a + 0.5) - 0.3} y={by(PB, 0)} w={0.6} h={Math.max(0.01, by(PB, p) - by(PB, 0))} color={ACOL[a]} z={0.06} />
            <Label position={[bx(PB, a + 0.5), by(PB, p) + 0.14, 0.1]} size={0.12} color={COL.ink}>{nz(p, 3)}</Label>
          </group>
        ))}
        {[0, 1, 2, 3].map((a) => <Label key={a} position={[bx(PB, a + 0.5), by(PB, 0) - 0.14, 0.1]} size={0.12} color={ACOL[a]}>{ACT[a]}</Label>)}
      </Axes>
      {d.map((x, i) => (up >= 6 + (i < 1 ? 0 : 0) && t >= 4.9 + i * 0.35 ? (
        <group key={i}>
          <R x={-4.3 + i * 0.6} y={-1.62} w={0.48} h={0.28} color={x.explore ? '#fecaca' : '#bbf7d0'} z={0.06} />
          <Label position={[-4.06 + i * 0.6, -1.48, 0.1]} size={0.1} color={COL.ink}>{nz(x.u, 2)}</Label>
        </group>
      ) : null))}
      <Label position={[-2.6, -1.84, 0.1]} size={0.11} color={COL.slate}>seeded draws u: green = take the greedy move, red = explore (u below ε)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="explore or exploit at the start" times={T8} rows={[
        `Q(S) = (${EG_Q.map((v) => nz(v, 2)).join(', ')})`,
        <>{'greedy move: '}{sp(ACOL[gA], ACT[gA])}</>,
        `P(${ACT[gA]}) = 1 − 0.1 + 0.1/4 = ${nz(P1[gA], 3)}`,
        'each other move: 0.1/4 = 0.025',
        `check: ${nz(P1[gA], 3)} + 3 × 0.025 = 1`,
        `draw u = ${nz(d[0].u, 3)} ≥ 0.1 → greedy: ${ACT[d[0].a]}`,
        `draw u = ${nz(d[1].u, 3)} < 0.1 → explore: ${ACT[d[1].a]}`,
        `${d.length} draws: ${nExp} explored`]} />
    </group>
  );
}
function E10Eps() {
  const t = useSceneTime(), ls = [0, 0.1, 0.3, 1];
  return (
    <group>
      {ls.map((e, i) => {
        const b: Bx = { x0: -4.7 + i * 1.5, y0: -0.7, w: 1.3, h: 1.6, xr: [0, 4], yr: [0, 1.15] }, p = epsProbs(EG_Q, e);
        return (
          <Axes key={e} b={b} title={`ε = ${e}`} xt={[]} yt={i === 0 ? [0, 1] : []} ts={0.1} grid={false}>
            {t >= 0.5 + i * 0.6 && p.map((v, a) => <R key={a} x={bx(b, a + 0.5) - 0.12} y={by(b, 0)} w={0.24} h={Math.max(0.01, by(b, v) - by(b, 0))} color={ACOL[a]} z={0.06} />)}
            {t >= 0.5 + i * 0.6 && <Label position={[bx(b, 2), by(b, 0) - 0.2, 0.1]} size={0.1} color={COL.ink}>{e === 0 ? '1 / 0' : e === 1 ? '0.25 each' : `${nz(p[gA], 3)} / ${nz(e / 4, 3)}`}</Label>}
          </Axes>
        );
      })}
      <Label position={[-2.6, -1.25, 0.1]} size={0.12} color={COL.slate}>bars: up, right, down, left. Text: greedy move / each other move.</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="the dial: how often to explore" times={[0.5, 1.1, 1.7, 2.3, 3.4, 4.4]} rows={[
        'ε = 0   : always the best known move',
        <>{'ε = 0.1 : '}{nz(epsProbs(EG_Q, 0.1)[gA], 3)}{' / 0.025 ×3'}</>,
        <>{'ε = 0.3 : '}{nz(epsProbs(EG_Q, 0.3)[gA], 3)}{' / 0.075 ×3'}</>,
        'ε = 1   : ¼ each, pure random',
        'too low: may never try the better route',
        'too high: keeps falling off the cliff']} />
    </group>
  );
}
const lo = Math.min(...CUR_EPS.flatMap((c) => c.sm)) - 3;
const XB: Bx = { x0: -4.6, y0: -1.2, w: 5.4, h: 2.5, xr: [0, CUR_Q.sm.length], yr: [Math.floor(lo / 10) * 10, 10] };
const EC = [COL.slate, COL.blu, COL.red];
function E10Curve() {
  const t = useSceneTime(), n = Math.max(2, Math.round(Math.min(1, Math.max(0, (t - 0.4) / 4.6)) * CUR_Q.sm.length));
  return (
    <group>
      <Axes b={XB} title={`return per episode, Q-learning, mean of ${SEEDS} seeded runs`} xl="episodes" xt={[0, 100, 200, 300]} yt={[-30, -20, -10, 0]} ts={0.11}>
        {CUR_EPS.map((c, i) => <Poly key={c.eps} b={XB} xy={c.sm.slice(0, n).map((v, e) => [e, v] as [number, number])} color={EC[i]} width={3} />)}
      </Axes>
      {EPS_LIST.map((e, i) => <Label key={e} position={[-4.0 + i * 1.3, -1.85, 0.1]} size={0.12} color={EC[i]}>{`ε = ${e}`}</Label>)}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="cost now, route later" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4]} rows={[
        'ε    learning   learned route',
        ...CUR_EPS.map((c) => `${String(c.eps).padEnd(4)} ${n2(c.avgLast).padStart(6)}     ${n2(c.greedyG0).padStart(6)}`),
        `best route found: ${CUR_EPS.map((c) => c.routes.row1).join(', ')} of ${SEEDS}`,
        `best possible: ${nz(RISK.edge0[START])}`,
        'learning = last 50 episodes',
      ]} />
    </group>
  );
}
export function ExploreMovie() {
  return <Mv<E10> keys={['hand', 'eps', 'curve']} dur={{ hand: 9.4, eps: 7.2, curve: 9.0 }}
    cap={{ hand: '1 · ε-greedy at one cell, with seeded draws', eps: '2 · The dial ε from greedy to random', curve: '3 · Exploring costs reward now and finds the better route' }}
    names={{ hand: '1 one cell', eps: '2 the dial', curve: '3 learning curves' }} render={(k) => (k === 'hand' ? <E10Hand /> : k === 'eps' ? <E10Eps /> : <E10Curve />)} />;
}

/* ================= 11. on-policy and off-policy ================= */
type O11 = 'hand' | 'routes' | 'offline';
const EV = RISK.edgeE, K = { up: sid(3, 2), right: sid(4, 1), left: sid(2, 1), cell: sid(3, 1) };
const bR = GAMMA * EV[K.right], bU = GAMMA * EV[K.up], bL = GAMMA * EV[K.left];
const pG = 1 - EPS + EPS / 4, pO = EPS / 4;
function O11Hand() {
  const t = useSceneTime();
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(EV[s], 6) : undefined)} val={(s) => (LIVE.includes(s) ? nz(EV[s], 2) : undefined)} vs={0.15}>
        <Hi s={K.cell} />
        {t >= 3 && <Hop a={K.cell} b={sid(3, 0)} color={COL.red} width={3} />}
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>V of the edge route when 10% of moves are random</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="what SARSA prices in" times={T8} rows={[
        'edge route, 10% random moves',
        `at (3,1): right ${nz(pG, 3)}, others ${nz(pO, 3)} each`,
        `right: 0.9 × ${n3(EV[K.right])} = ${n3(bR)}`,
        `up: ${n3(bU)}   left: ${n3(bL)}`,
        <>{sp(COL.red, `down: ${R_CLIFF}`)}{' (the cliff)'}</>,
        `V = ${nz(pG, 3)}×${n3(bR)} + ${nz(pO, 3)}×(${n3(bU + bL - 50)}) = ${n3(EV[K.cell])}`,
        `the cliff alone: ${nz(pO, 3)} × 50 = 1.25 per visit`,
        `V(S): edge ${n3(RISK.edgeE[START])}, row 2 ${n3(RISK.safeE[START])}`]} />
    </group>
  );
}
function O11Routes() {
  const t = useSceneTime(), n = Math.round(Math.min(1, Math.max(0, (t - 0.4) / 3)) * 8);
  return (
    <group>
      <World>
        <Route S={ROUTE_Q.S} upTo={Math.min(n, ROUTE_Q.S.length - 1)} color={COL.org} width={3.4} />
        <Route S={ROUTE_S.S} upTo={Math.min(n, ROUTE_S.S.length - 1)} color={COL.grn} width={3.4} />
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>orange: Q-learning route; green: SARSA route (one seeded run each)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="two routes" times={[0.4, 1.5, 2.6, 3.7, 4.8, 5.9, 7.0]} rows={[
        <>{sp(COL.org, 'Q-learning')}{`: ${ROUTE_Q.steps} steps, G = ${nz(ROUTE_Q.G0)}`}</>,
        <>{sp(COL.grn, 'SARSA')}{`     : ${ROUTE_S.steps} steps, G = ${nz(ROUTE_S.G0)}`}</>,
        `edge route, of ${SEEDS} runs:`,
        `  Q-learning ${CUR_Q.routes.row1}, SARSA ${CUR_S.routes.row1}`,
        'while learning (last 50 ep.):',
        `  Q-learning ${n2(CUR_Q.avgLast)}, SARSA ${n2(CUR_S.avgLast)}`,
        'SARSA keeps away from the edge']} />
    </group>
  );
}
const polOf = (Q: number[][]) => (s: number) => (LIVE.includes(s) ? [arg(Q[s])] : []);
function O11Offline() {
  const q = OFF.q, s = OFF.s, last = s.route.S[s.route.S.length - 1];
  return (
    <group>
      <Label position={[-3.5, 1.55, 0.1]} size={0.14} color={COL.org}>Q-learning</Label>
      <World g={GL} tag={false} coords={false} arrows={polOf(q.Q)} />
      <Label position={[-0.5, 1.55, 0.1]} size={0.14} color={COL.grn}>SARSA</Label>
      <World g={GR} tag={false} coords={false} arrows={polOf(s.Q)} arrowColor="#15803d" />
      <Label position={[-2.6, -0.95, 0.1]} size={0.13} color={COL.slate}>greedy move per cell, learned from random-move data only</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="learning from random data" times={[0.4, 1.5, 2.6, 3.7, 4.8, 5.9, 7.0]} rows={[
        'data: 2000 episodes of random moves',
        <>{sp(COL.org, 'Q-learning')}{`: ${q.agree} of ${LIVE.length} cells best`}</>,
        `  route ${q.route.steps} steps, G = ${nz(q.route.G0)}`,
        <>{sp(COL.grn, 'SARSA')}{`: ${s.agree} of ${LIVE.length} cells best`}</>,
        s.route.done ? `  route ${s.route.steps} steps, G = ${nz(s.route.G0)}` : `  route stuck at ${cell(last)}`,
        'Q-learning targets the best move',
        'SARSA targets the moves in the data']} />
    </group>
  );
}
export function OnOffMovie() {
  return <Mv<O11> keys={['hand', 'routes', 'offline']} dur={{ hand: 9.4, routes: 8.4, offline: 8.4 }}
    cap={{ hand: '1 · The cliff, priced into SARSA’s values by hand', routes: '2 · Two algorithms, two routes', offline: '3 · Off-policy: Q-learning learns from random data' }}
    names={{ hand: '1 price of risk', routes: '2 two routes', offline: '3 other people’s data' }} render={(k) => (k === 'hand' ? <O11Hand /> : k === 'routes' ? <O11Routes /> : <O11Offline />)} />;
}

/* ================= 12. from tables to PPO and GRPO ================= */
type B12 = 'hand' | 'group';
const bi = GROUP.eps.reduce((b, e, i) => (e.G > GROUP.eps[b].G ? i : b), 0), BE = GROUP.eps[bi];
function B12Hand() {
  const t = useSceneTime();
  return (
    <group>
      <World>
        <Route S={BE.S} color={COL.org} />
        <Agent s={BE.S[0]} color={COL.blu} />
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>one sampled episode of the ε = 0.3 behaviour</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="an advantage, by hand" times={T8} rows={[
        'behaviour: ε = 0.3 around greedy',
        `episode from S: ${BE.len} steps to goal`,
        `G = 0.9^${BE.len - 1} × 10 = ${n3(BE.G)}`,
        `V(S) of this behaviour = ${n3(V_BEH[START])}`,
        'advantage A = G − V(S)',
        <>{`A = ${n3(BE.G)} − (${n3(V_BEH[START])}) = `}{sp(COL.grn, n3(BE.G - V_BEH[START]))}</>,
        'A > 0: better than usual → make it likelier',
        t >= 6.7 ? 'PPO: scales a clipped update by A' : ' ']} />
    </group>
  );
}
const GB: Bx = { x0: -4.5, y0: -1.2, w: 4.6, h: 2.5, xr: [0.4, 4.6], yr: [-55, 28] };
function B12Group() {
  const t = useSceneTime(), g = Math.min(1, Math.max(0, (t - 0.4) / 2));
  return (
    <group>
      <Axes b={GB} title="four episodes from S: return G" xt={[1, 2, 3, 4]} yt={[-50, -25, 0]} ts={0.11} xl="episode">
        {GROUP.eps.map((e, i) => (
          <group key={i}>
            <R x={bx(GB, i + 1) - 0.28} y={Math.min(by(GB, 0), by(GB, e.G * g))} w={0.56} h={Math.max(0.01, Math.abs(by(GB, e.G * g) - by(GB, 0)))} color={e.G >= GROUP.mean ? COL.grn : COL.red} z={0.06} />
            {t >= 3 && <Label position={[bx(GB, i + 1), by(GB, 0) + 0.2, 0.1]} size={0.11} color={COL.ink}>{`A ${n2(GROUP.adv[i])}`}</Label>}
          </group>
        ))}
        {t >= 2.5 && <Arr a={[bx(GB, 0.4), by(GB, GROUP.mean)]} b={[bx(GB, 4.6), by(GB, GROUP.mean)]} color={COL.vio} width={2} />}
      </Axes>
      <Label position={[-2.2, -1.85, 0.1]} size={0.12} color={COL.vio}>purple line: the group mean</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="a group, no critic needed" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4]} rows={[
        'same start, 4 samples',
        `G = (${GROUP.eps.map((e) => nz(e.G, 3)).join(', ')})`,
        `mean = ${n3(GROUP.mean)}`,
        `std = ${n3(GROUP.sd)}`,
        'A = (G − mean) / std',
        `A = (${GROUP.adv.map((a) => n2(a)).join(', ')})`,
        'GRPO-style: the group is the baseline']} />
    </group>
  );
}
export function BridgeMovie() {
  return <Mv<B12> keys={['hand', 'group']} dur={{ hand: 9.4, group: 8.4 }}
    cap={{ hand: '1 · How much better than usual was this episode?', group: '2 · Or compare the episode with its own group' }}
    names={{ hand: '1 advantage', group: '2 group advantage' }} render={(k) => (k === 'hand' ? <B12Hand /> : <B12Group />)} />;
}
