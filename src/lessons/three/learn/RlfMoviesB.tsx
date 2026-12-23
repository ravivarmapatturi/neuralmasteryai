/**
 * RL-fundamentals story movies, part 2: the Bellman equation, value iteration, policy iteration, Monte Carlo against TD(0).
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: rlfStoryData.ts.
 */
import { CELL, LIVE, MCTD, MCTD_ALPHA, MCTD_CURVE, MCTD_EPS, MCTD_RUNS, MC_STEPS, PI, Q_RAND, R_CLIFF, START, TD_STEPS, V_RAND, VI, G_T, n2, n3, nz, qOf, sid } from './rlfStoryData';
import { Arr, Axes, COL, CX, GL, GR, Hi, Hop, Label, Mv, Poly, R, StepCard, World, bx, by, heat, sp, upto, useSceneTime, type Bx } from './RlfKit';

const T8 = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7];
const nbr = [sid(3, 2), sid(4, 1), sid(3, 0), sid(2, 1)]; // up, right, down, left of the cell above the cliff
const cols = [COL.blu, COL.grn, COL.red, COL.vio];
const dn = ['up   ', 'right', 'down ', 'left '];

/* ================= 5. Bellman ================= */
type B5 = 'hand' | 'opt';
const sumRand = Q_RAND.reduce((a, b) => a + b, 0);
function B5Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const MX = 32;
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(V_RAND[s], MX) : undefined)} val={(s) => (LIVE.includes(s) ? nz(V_RAND[s], 1) : undefined)} vs={0.15}>
        <Hi s={CELL} />
        {nbr.map((s, k) => (up >= k + 2 ? <Hop key={s} a={CELL} b={s} color={cols[k]} width={2.6} trim={0.36} /> : null))}
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>V of the random policy, in every cell (red = bad)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="Bellman at (3,1), random policy" times={T8} rows={[
        'V = ¼ Σ over 4 moves [r + γ V(next)]',
        <>{sp(cols[0], dn[0])}{`: 0.9 × (${n3(V_RAND[nbr[0]])}) = ${n3(Q_RAND[0])}`}</>,
        <>{sp(cols[1], dn[1])}{`: 0.9 × (${n3(V_RAND[nbr[1]])}) = ${n3(Q_RAND[1])}`}</>,
        <>{sp(cols[2], dn[2])}{`: cliff, ${R_CLIFF}`}</>,
        <>{sp(cols[3], dn[3])}{`: 0.9 × (${n3(V_RAND[nbr[3]])}) = ${n3(Q_RAND[3])}`}</>,
        `sum = ${n3(sumRand)}`,
        <>{`V(3,1) = ${n3(sumRand)} / 4 = `}{sp(COL.ink, n3(sumRand / 4))}</>,
        `the solved table says ${n3(V_RAND[CELL])}`]} />
    </group>
  );
}
const qStar = qOf(VI.V, CELL);
function B5Opt() {
  const t = useSceneTime(), up = upto(t, T8);
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(VI.V[s], 10) : undefined)} val={(s) => (LIVE.includes(s) ? nz(VI.V[s], 2) : undefined)} vs={0.15}>
        <Hi s={CELL} />
        {nbr.map((s, k) => (up >= k + 2 ? <Hop key={s} a={CELL} b={s} color={k === 1 ? COL.grn : '#94a3b8'} width={k === 1 ? 3.4 : 2.2} trim={0.36} /> : null))}
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>V* of the best policy, in every cell</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="Bellman, best moves only" times={T8} rows={[
        'V*(s) = max over moves [r + γ V*(next)]',
        `up   : 0.9 × ${nz(VI.V[nbr[0]])} = ${nz(qStar[0], 3)}`,
        <>{sp(COL.grn, 'right')}{`: 0.9 × ${nz(VI.V[nbr[1]])} = ${nz(qStar[1], 3)}`}</>,
        `down : cliff, ${R_CLIFF}`,
        `left : 0.9 × ${nz(VI.V[nbr[3]])} = ${nz(qStar[3], 3)}`,
        <>{'max = '}{sp(COL.grn, nz(Math.max(...qStar), 3))}{', so V*(3,1) = '}{nz(VI.V[CELL])}</>,
        'same equation in all 11 cells',
        'next: solve all of them together']} />
    </group>
  );
}
export function BellmanMovie() {
  return <Mv<B5> keys={['hand', 'opt']} dur={{ hand: 9.0, opt: 9.0 }}
    cap={{ hand: '1 · Bellman: a cell’s value is the average of its next cells', opt: '2 · Best policy: take the max instead of the average' }}
    names={{ hand: '1 average over moves', opt: '2 best move only' }} render={(k) => (k === 'hand' ? <B5Hand /> : <B5Opt />)} />;
}

/* ================= 6. value iteration ================= */
type I6 = 'hand' | 'sweeps' | 'greedy';
const TH = [1.3, 3.1, 4.9, 5.8, 6.3, 6.7, 7.3];
const V1 = (k: number, s: number) => VI.hist[k][s];
function I6Hand() {
  const t = useSceneTime(), k = upto(t, TH);
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(V1(k, s), 10) : undefined)} val={(s) => (LIVE.includes(s) ? nz(V1(k, s), 2) : undefined)} vs={0.15} />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>{`table after sweep ${k}`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="value iteration, sweep by sweep" times={T8} rows={[
        'start: V = 0 in every cell',
        <>{'sweep 1  V(4,1): down → '}{sp(COL.grn, '10 + 0.9×0 = 10')}</>,
        'sweep 1  V(3,1): 0, 0, −50, 0 → 0',
        `sweep 2  V(3,1): right 0.9 × 10 = ${nz(V1(2, sid(3, 1)))}`,
        `sweep 3  V(2,1): 0.9 × ${nz(V1(2, sid(3, 1)))} = ${nz(V1(3, sid(2, 1)))}`,
        `sweep 4  V(1,1) = ${nz(V1(4, sid(1, 1)))}`,
        `sweeps 5, 6: V(0,1) = ${nz(V1(5, sid(0, 1)))}, V(0,0) = ${nz(V1(6, START))}`,
        'sweep 7: nothing changes, done']} />
    </group>
  );
}
const dlt = VI.hist.map((h, k) => (k ? Math.max(...h.map((v, s) => Math.abs(v - VI.hist[k - 1][s]))) : 0));
const TS = [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8];
function I6Sweeps() {
  const t = useSceneTime(), k = upto(t, TS);
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(V1(k, s), 10) : undefined)} val={(s) => (LIVE.includes(s) ? nz(V1(k, s), 2) : undefined)} arrows={(s) => (k === 7 && LIVE.includes(s) ? [VI.pol[s]] : [])} arrowColor="#1d4ed8" vs={0.15} />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>{k === 7 ? 'sweep 7: no change; blue arrows = best move per cell' : `sweep ${k}: value spreads one cell back from the goal`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="largest change per sweep" times={TS} rows={dlt.slice(1).map((d, i) => <>{`sweep ${i + 1}: `}{sp(d === 0 ? COL.grn : COL.ink, nz(d, 3))}</>)} />
    </group>
  );
}
const qS = qOf(VI.V, START);
function I6Greedy() {
  const t = useSceneTime();
  const q3 = qStar;
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(VI.V[s], 10) : undefined)} val={(s) => (LIVE.includes(s) ? nz(VI.V[s], 2) : undefined)} arrows={(s) => (LIVE.includes(s) ? [VI.pol[s]] : [])} vs={0.13}>
        {t >= 3 && <Hi s={CELL} />}
        {t >= 4.9 && <Hi s={START} color={COL.vio} />}
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>the best policy reads the answer off V*</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="from V* to a policy" times={[0.4, 1.5, 3.0, 4.0, 4.9, 6.0]} rows={[
        'policy = argmax over moves of Q*',
        'Q* = r + γ V*(next cell)',
        `(3,1): ${q3.map((v) => nz(v, 3)).join(', ')}`,
        <>{'  best = '}{sp(COL.grn, 'right')}</>,
        `(0,0): ${qS.map((v) => nz(v, 3)).join(', ')}`,
        <>{'  best = up; V*(0,0) = '}{sp(COL.grn, nz(VI.V[START]))}</>]} />
    </group>
  );
}
export function ValueIterMovie() {
  return <Mv<I6> keys={['hand', 'sweeps', 'greedy']} dur={{ hand: 9.4, sweeps: 8.4, greedy: 8.2 }}
    cap={{ hand: '1 · The first sweeps worked by hand', sweeps: '2 · Every cell, every sweep, until nothing changes', greedy: '3 · The policy is read off the finished table' }}
    names={{ hand: '1 sweeps by hand', sweeps: '2 all cells', greedy: '3 read the policy' }} render={(k) => (k === 'hand' ? <I6Hand /> : k === 'sweeps' ? <I6Sweeps /> : <I6Greedy />)} />;
}

/* ================= 7. policy iteration ================= */
type P7 = 'hand' | 'r1' | 'r2' | 'r3' | 'r4';
function P7Hand() {
  const t = useSceneTime(), up = upto(t, T8);
  const p1 = PI[0].pol;
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(V_RAND[s], 32) : undefined)} val={(s) => (LIVE.includes(s) ? nz(V_RAND[s], 1) : undefined)} arrows={(s) => (up >= 8 && LIVE.includes(s) ? [p1[s]] : s === CELL && up >= 7 ? [p1[s]] : [])} vs={0.14}>
        <Hi s={CELL} />
      </World>
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>numbers: V of the random policy; arrows: the improved policy</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="improve the policy at (3,1)" times={T8} rows={[
        'V is known; ask Q for each move',
        <>{sp(cols[0], dn[0])}{`: 0.9 × (${n3(V_RAND[nbr[0]])}) = ${n3(Q_RAND[0])}`}</>,
        <>{sp(cols[1], dn[1])}{`: 0.9 × (${n3(V_RAND[nbr[1]])}) = ${n3(Q_RAND[1])}`}</>,
        <>{sp(cols[2], dn[2])}{`: cliff, ${R_CLIFF}`}</>,
        <>{sp(cols[3], dn[3])}{`: 0.9 × (${n3(V_RAND[nbr[3]])}) = ${n3(Q_RAND[3])}`}</>,
        <>{'largest: '}{sp(COL.grn, `right ${n3(Q_RAND[1])}`)}</>,
        'new policy at (3,1): right only',
        'repeat in all 11 cells']} />
    </group>
  );
}
function P7Round({ k }: { k: number }) {
  const t = useSceneTime(), r = PI[k - 1], last = k === PI.length;
  const M = Math.max(...LIVE.map((s) => Math.abs(r.V[s]))) || 1;
  const zero = Math.abs(r.V[START]) < 5e-4;
  return (
    <group>
      <World fill={(s) => (LIVE.includes(s) ? heat(r.V[s], M) : undefined)} val={(s) => (LIVE.includes(s) ? nz(r.V[s], 1) : undefined)} arrows={(s) => (t >= 3.0 && LIVE.includes(s) ? [r.pol[s]] : [])} vs={0.14} />
      <Label position={[-2.6, -1.62, 0.1]} size={0.13} color={COL.slate}>numbers: V of the policy going in; arrows: the improved policy</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title={`round ${k} of ${PI.length}`} times={[0.4, 1.4, 2.4, 3.0, 4.2, 5.4]} rows={[
        k === 1 ? 'policy in: random, ¼ each move' : `policy in: the arrows of round ${k - 1}`,
        `evaluate: ${r.evalSweeps} sweeps → V`,
        zero ? <>{'V(0,0) = '}{sp(COL.red, '0')}{', it loops, never arrives'}</> : <>{'V(0,0) = '}{sp(COL.ink, n3(r.V[START]))}</>,
        'improve: greedy on Q, every cell',
        k === 1 ? `cells now with one move: ${r.changed} of ${LIVE.length}` : `cells whose move changed: ${r.changed} of ${LIVE.length}`,
        last ? <>{sp(COL.grn, 'no change: this is the best policy')}</> : `round ${k + 1} evaluates these arrows`]} />
    </group>
  );
}
export function PolicyIterMovie() {
  return <Mv<P7> keys={['hand', 'r1', 'r2', 'r3', 'r4']} dur={{ hand: 9.4, r1: 7.4, r2: 7.4, r3: 7.4, r4: 7.4 }}
    cap={{ hand: '1 · One improvement step, worked by hand', r1: '2 · Round 1: evaluate the random policy, improve', r2: '3 · Round 2: evaluate the new policy, improve', r3: '4 · Round 3', r4: '5 · Round 4: nothing changes, so it is the best policy' }}
    names={{ hand: '1 one improvement', r1: '2 round 1', r2: '3 round 2', r3: '4 round 3', r4: '5 round 4' }} render={(k) => (k === 'hand' ? <P7Hand /> : <P7Round k={Number(k.slice(1))} />)} />;
}

/* ================= 8. Monte Carlo against TD(0) ================= */
type M8 = 'hand' | 'eps' | 'curve';
const BEST = MCTD.mcFirst.length;
function M8Hand() {
  const t = useSceneTime();
  const mcV = (s: number) => { const st = MC_STEPS.find((m) => m.s === s); return st && t >= 3.1 ? nz(st.after, 2) : undefined; };
  const tdV = (s: number) => { const st = TD_STEPS.find((m) => m.s === s); return st && st.after !== 0 && t >= 5.8 ? nz(st.after, 2) : undefined; };
  return (
    <group>
      <Label position={[-3.5, 1.55, 0.1]} size={0.14} color={COL.blu}>Monte Carlo</Label>
      <World g={GL} tag={false} coords={false} fill={(s) => (mcV(s) ? heat(Number(mcV(s)), 10) : undefined)} val={mcV} vs={0.11} />
      <Label position={[-0.5, 1.55, 0.1]} size={0.14} color={COL.org}>TD(0)</Label>
      <World g={GR} tag={false} coords={false} fill={(s) => (tdV(s) ? heat(Number(tdV(s)), 10) : undefined)} val={tdV} vs={0.11} />
      <Label position={[-2.6, -0.95, 0.1]} size={0.13} color={COL.slate}>V after one episode, starting from all zeros (non-zero cells shown)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="one episode, step size 0.5" times={T8} rows={[
        'the route of step 1, γ = 0.9',
        'Monte Carlo: wait for the end',
        <>{`V(0,0) ← 0 + 0.5 (${nz(G_T[0])} − 0) = `}{sp(COL.blu, nz(MC_STEPS[0].after, 3))}</>,
        <>{`V(4,1) ← 0 + 0.5 (${nz(G_T[5])} − 0) = `}{sp(COL.blu, nz(MC_STEPS[5].after, 3))}</>,
        'TD(0): update after every step',
        `step 1: V(0,0) ← 0 + 0.5 (0 + 0.9×0 − 0) = ${nz(TD_STEPS[0].after)}`,
        <>{`step 6: V(4,1) ← 0 + 0.5 (10 + 0 − 0) = `}{sp(COL.org, nz(TD_STEPS[5].after))}</>,
        'MC moved all 6 cells, TD only 1']} />
    </group>
  );
}
const EB: Bx = { x0: -4.6, y0: -1.2, w: 5.4, h: 2.5, xr: [0.4, BEST + 0.6], yr: [0, 6.5] };
function M8Eps() {
  const t = useSceneTime(), n = upto(t, Array.from({ length: BEST }, (_, i) => 0.6 + i * 0.8));
  const tru = MC_STEPS[0].G;
  return (
    <group>
      <Axes b={EB} title="V(0,0) after k episodes (true value 5.9049)" xl="episodes of the same route" xt={Array.from({ length: BEST }, (_, i) => i + 1)} yt={[0, 2, 4, 6]} ts={0.11}>
        <Arr a={[bx(EB, EB.xr[0]), by(EB, tru)]} b={[bx(EB, EB.xr[1]), by(EB, tru)]} color={COL.grn} width={1.5} />
        {Array.from({ length: BEST }, (_, i) => (i < n ? (
          <group key={i}>
            <R x={bx(EB, i + 1) - 0.3} y={by(EB, 0)} w={0.28} h={Math.max(0.01, by(EB, MCTD.mcFirst[i]) - by(EB, 0))} color={COL.blu} z={0.06} />
            <R x={bx(EB, i + 1) + 0.02} y={by(EB, 0)} w={0.28} h={Math.max(0.01, by(EB, MCTD.tdFirst[i]) - by(EB, 0))} color={COL.org} z={0.06} />
          </group>
        ) : null))}
      </Axes>
      <Label position={[-3.6, -1.85, 0.1]} size={0.12} color={COL.blu}>blue: Monte Carlo</Label>
      <Label position={[-1.6, -1.85, 0.1]} size={0.12} color={COL.org}>orange: TD(0)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="V(0,0) after k episodes" times={Array.from({ length: BEST }, (_, i) => 0.6 + i * 0.8)} rows={MCTD.mcFirst.map((m, i) => <>{`k=${i + 1}  `}{sp(COL.blu, `MC ${nz(m, 3)}`)}{'  '}{sp(COL.org, `TD ${nz(MCTD.tdFirst[i], 3)}`)}</>)} />
    </group>
  );
}
const CB: Bx = { x0: -4.6, y0: -1.2, w: 5.4, h: 2.5, xr: [0, MCTD_EPS], yr: [0, 22] };
const cross = MCTD_CURVE.mc.findIndex((m, e) => e > 0 && MCTD_CURVE.td[e] < m);
function M8Curve() {
  const t = useSceneTime(), n = Math.max(2, Math.round(Math.min(1, Math.max(0, (t - 0.4) / 4.6)) * MCTD_EPS));
  const pts = (a: number[]) => a.slice(0, n + 1).map((v, e) => [e, v] as [number, number]);
  const rows = [0, 20, 50, 100, 150, 200];
  return (
    <group>
      <Axes b={CB} title={`error of V, random policy, mean of ${MCTD_RUNS} seeded runs`} xl="episodes" xt={[0, 50, 100, 150, 200]} yt={[0, 10, 20]} ts={0.11} yl="RMS error">
        <Poly b={CB} xy={pts(MCTD_CURVE.mc)} color={COL.blu} width={3} />
        <Poly b={CB} xy={pts(MCTD_CURVE.td)} color={COL.org} width={3} />
      </Axes>
      <Label position={[-1.7, 0.75, 0.1]} size={0.12} color={COL.blu}>Monte Carlo</Label>
      <Label position={[-1.7, 0.45, 0.1]} size={0.12} color={COL.org}>TD(0)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title={`step size ${MCTD_ALPHA}, ${MCTD_RUNS} seeded runs`} times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4, 7.2]} rows={[
        'episode   MC      TD',
        ...rows.map((e) => `  ${String(e).padStart(3)}    ${n2(MCTD_CURVE.mc[e]).padStart(5)}   ${n2(MCTD_CURVE.td[e]).padStart(5)}`),
        cross > 0 ? `TD is lower from episode ${cross}` : 'MC stays lower'].slice(0, 8)} />
    </group>
  );
}
export function McTdMovie() {
  return <Mv<M8> keys={['hand', 'eps', 'curve']} dur={{ hand: 9.0, eps: 8.0, curve: 9.0 }}
    cap={{ hand: '1 · One episode: MC and TD(0) update by hand', eps: '2 · The same route again and again', curve: '3 · On a random policy: error against episodes' }}
    names={{ hand: '1 one episode', eps: '2 repeated', curve: '3 random policy' }} render={(k) => (k === 'hand' ? <M8Hand /> : k === 'eps' ? <M8Eps /> : <M8Curve />)} />;
}
