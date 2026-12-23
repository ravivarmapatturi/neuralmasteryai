/**
 * Advanced-RL story movies, part 3: continuous actions, model-based planning, offline RL, RLHF, the closing board.
 * Every movie: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: arlStoryData.ts.
 */
import {
  Arr, Axes, COL, Card, GL, GR, Hi, Label, LineChart, Mv, Node, Route, Seg, StepCard, CX, Tri, VBars, World, bx, by, hdur, heat, nPass, timesFor, tt, useSceneTime, type Bx,
} from './ArlKit';
import { Curve } from './ProbKit';
import {
  ACTN, CAND_SCORE, CANDS, DYNA_AT, DYNA_HAND, DYNA_MAXV, DYNA_NZ, DYNA_PIC, DYNA_RES, DQ, EDGE, GAMMA, GP, GP_AVG, GP_IT, GUESS, KL_ROWS, LIVE, LOG, OFF_LOGGER, OFF_NAIVE, OFF_SAFE, OFF_ZERO, OV_GEN,
  PG_VAR, PPO_STOP, PPO_UP, REF_Q, RM, RMFIT, SEEN, START, TARGET_A, UNSEEN_CLIFF, DQN_RES, FIT1, FIT2, f, f1, f3, gpdf, isTerm, pc, xy, AC_RES,
} from './arlStoryData';

const cellOf = (s: number) => { const [x, y] = xy(s); return `(${x},${y})`; };
const sg = (v: number, d = 2) => `${v >= 0 ? '+' : ''}${f(v, d)}`;
const sig = (s: number) => f(s, 2);

/* ================= 8. continuous actions ================= */
function GpHand() {
  const t = useSceneTime(), N = 9, n = nPass(t, timesFor(N)), b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.9, xr: [-4, 4], yr: [0, 0.8] };
  const rows = [
    `a ∈ ℝ is a torque; reward r = −(a − ${TARGET_A})²`,
    `policy N(μ, σ²), μ = ${GP.mu}, σ = ${GP.sig}`,
    `sample a = μ + σ ε = ${GP.mu} + ${GP.sig}×(${f(GP.eps)}) = ${f(GP.a)}`,
    `r = −(${f(GP.a)} − ${TARGET_A})² = ${f(GP.r)}`,
    `baseline b = E[r] = −(${TARGET_A}² + ${GP.sig}²) = ${f(GP.b)}`,
    `A = r − b = ${f(GP.A)}`,
    `∇μ logπ = (a − μ)/σ² = ${f(GP.gMu)}`,
    `μ ← ${GP.mu} + ${GP.alpha}×(${f(GP.A)})×(${f(GP.gMu)}) = ${f(GP.mu2, 3)}`,
    `log σ ← ${f(GP.ls2, 3)}  (∇ = (a−μ)²/σ² − 1 = ${f(GP.gLs, 3)})`,
  ];
  return (
    <group>
      <Axes b={b} title="the policy over actions" xl="action a" xt={[-4, -2, 0, 2, 4]} yt={[]} ts={0.1}>
        <Curve b={b} f={(x) => gpdf(x, GP.mu, GP.sig)} color="#94a3b8" />
        {n >= 8 && <Curve b={b} f={(x) => gpdf(x, GP.mu2, GP.sig2)} color={COL.org} />}
        <Seg a={[bx(b, TARGET_A), by(b, 0)]} b={[bx(b, TARGET_A), by(b, 0.8)]} color={COL.grn} width={1.6} dashed />
        {n >= 3 && <Seg a={[bx(b, GP.a), by(b, 0)]} b={[bx(b, GP.a), by(b, 0.25)]} color={COL.red} width={3} z={0.15} />}
      </Axes>
      <Label position={[bx(b, TARGET_A) + 0.08, by(b, 0.74), 0.1]} size={0.1} color={COL.grn} anchorX="left">best action 1.5</Label>
      {n >= 3 && <Label position={[bx(b, GP.a), by(b, 0.31), 0.1]} size={0.11} color={COL.red}>{`a = ${f(GP.a)}`}</Label>}
      <Label position={[b.x0 + 0.2, b.y0 + b.h - 0.16, 0.1]} size={0.11} color={COL.slate} anchorX="left">grey: before · orange: after one update</Label>
      <Card title="a Gaussian policy, one update" rows={rows} tone="amber" />
    </group>
  );
}
function GpPic() {
  const b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.9, xr: [-1, 3], yr: [0, 1.15] }, its = [0, 25, 100, GP_IT], cols = ['#94a3b8', COL.blu, COL.vio, COL.grn];
  const rows = [
    '20 seeded runs, 16 actions per iteration',
    ...its.map((i) => `iteration ${String(i).padStart(3, ' ')}:  μ = ${f(GP_AVG[i].mu)},  σ = ${f(GP_AVG[i].sig)}`),
    'the bell moves, then narrows',
    'σ is learnt: exploring shrinks by itself',
  ];
  return (
    <group>
      <Axes b={b} title="average policy at four iterations (each scaled to height 1)" xl="action a" xt={[-1, 0, 1, 1.5, 2, 3]} yt={[]} ts={0.1}>
        {its.map((i, k) => <Curve key={i} b={b} f={(x) => gpdf(x, GP_AVG[i].mu, GP_AVG[i].sig) * GP_AVG[i].sig * Math.sqrt(2 * Math.PI)} color={cols[k]} width={2.6} />)}
        <Seg a={[bx(b, TARGET_A), by(b, 0)]} b={[bx(b, TARGET_A), by(b, 1.15)]} color={COL.grn} width={1.2} dashed />
      </Axes>
      {its.map((i, k) => <Label key={i} position={[b.x0 + 0.2, b.y0 + b.h - 0.16 - k * 0.2, 0.1]} size={0.11} color={cols[k]} anchorX="left">{`— iteration ${i}`}</Label>)}
      <Card title="the policy over time" rows={rows} tone="teal" />
    </group>
  );
}
function GpGen() {
  const b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.8, xr: [0, GP_IT], yr: [0, 1.8] };
  const rows = [
    'N(μ, σ²): the net outputs μ and log σ',
    <>∇μ = (a − μ)/σ² · A</>,
    <>∇log σ = ((a − μ)²/σ² − 1) · A</>,
    `after ${GP_IT} iterations: μ = ${f(GP_AVG[GP_IT].mu)}, σ = ${f(GP_AVG[GP_IT].sig)}`,
    `best action: ${TARGET_A}`,
    'bounded action? squash with tanh',
    'SAC keeps σ from collapsing: entropy bonus',
  ];
  return (
    <group>
      <LineChart b={b} title="mean over 20 seeded runs" xl="iteration" xt={[0, 100, 200, 300]} yt={[0, 0.5, 1, 1.5]} h0={TARGET_A} legend="tl" lines={[
        { name: 'μ  (target 1.5)', color: COL.blu, xy: GP_AVG.map((g, i) => [i, g.mu] as [number, number]).filter((_, i) => i % 3 === 0) }, { name: 'σ', color: COL.org, xy: GP_AVG.map((g, i) => [i, g.sig] as [number, number]).filter((_, i) => i % 3 === 0) }]} />
      <Card title="Gaussian policy gradient" rows={rows} tone="violet" />
    </group>
  );
}
export function GaussMovie() {
  return <Tri dur={[hdur(9), hdur(7, 3), hdur(7, 3)]} caps={['1 · One sampled action, one update of μ and σ', '2 · The bell moves and narrows', '3 · μ and σ over 300 iterations']} scenes={[<GpHand key="a" />, <GpPic key="b" />, <GpGen key="c" />]} />;
}

/* ================= 9. model-based: Dyna ================= */
function DynaHand() {
  const t = useSceneTime(), H = DYNA_HAND, np = H.plan.length, N = 5 + np, n = nPass(t, timesFor(N, 0.5, 0.78)), changed = H.plan.filter((u) => Math.abs(u.qn - u.q) > 1e-9).length;
  const ua = (u: typeof H.real) => `${cellOf(u.s)} ${ACTN[u.a]}`;
  const rows = [
    `real step ${H.step}: ${ua(H.real)}, r = ${H.real.r}`,
    `Q = 0 + 0.5 × (${H.real.r} − 0) = ${f1(H.real.qn)}`,
    'store (s, a) → (r, s′) in the model',
    `imagine ${np} replays of stored steps:`,
    ...H.plan.map((u, i) => `${i + 1}. ${ua(u)}: ${f1(u.q)} → ${f1(u.qn)}`),
    `${changed} of ${np} changed Q; the rest: 0 → 0`,
  ];
  const w = 1.5;
  return (
    <group>
      <Node x={-4.3} y={1.0} w={w} h={0.55} label="real world" color={COL.slate} />
      <Node x={-1.9} y={-0.7} w={w} h={0.55} label="Q table" color={COL.grn} />
      <Node x={0.1} y={1.0} w={w} h={0.55} label="model" color={COL.vio} />
      {n >= 1 && <Arr a={[-4.3, 0.7]} b={[-2.5, -0.4]} color={COL.slate} width={2.4} />}
      {n >= 1 && <Label position={[-3.9, 0.15, 0.1]} size={0.11} color={COL.slate}>real update</Label>}
      {n >= 3 && <Arr a={[-3.5, 1.0]} b={[-0.7, 1.0]} color={COL.vio} width={2} />}
      {n >= 3 && <Label position={[-2.1, 1.25, 0.1]} size={0.1} color={COL.vio}>store</Label>}
      {n >= 4 && <Arr a={[0.1, 0.7]} b={[-1.3, -0.4]} color={COL.vio} width={2.4} />}
      {n >= 4 && <Label position={[-0.1, 0.1, 0.1]} size={0.11} color={COL.vio}>imagined updates</Label>}
      <Label position={[-1.9, -1.3, 0.1]} size={0.12} color={COL.ink}>{`updates so far: ${n >= 1 ? 1 : 0} real, ${n >= 4 ? Math.min(np, n - 4) : 0} imagined`}</Label>
      <Card title="Dyna: imagined updates" rows={rows} tone="violet" from={0.5} gap={0.78} />
    </group>
  );
}
function DynaPic() {
  const rows = [
    `both runs: same seed, ${DYNA_AT} real steps`,
    'value shown = max over actions of Q',
    `no planning: ${DYNA_NZ[0]} of ${LIVE.length} cells above 0`,
    `20 imagined per step: ${DYNA_NZ[1]} of ${LIVE.length}`,
    `largest value: ${f1(DYNA_MAXV[0])} against ${f1(DYNA_MAXV[1])}`,
    DYNA_NZ[1] > DYNA_NZ[0] ? 'imagination spreads reward faster' : 'on this seed they look alike',
  ];
  return (
    <group>
      <Label position={[GL.x + 1.35, GL.top + 0.2, 0.1]} size={0.12} color={COL.ink}>n = 0 imagined updates</Label>
      <Label position={[GR.x + 1.35, GR.top + 0.2, 0.1]} size={0.12} color={COL.ink}>n = 20 imagined updates</Label>
      {[GL, GR].map((g, k) => <World key={k} g={g} tag={false} vs={0.1} val={(s) => (isTerm(s) ? undefined : f1(Math.max(...DYNA_PIC[k][s])))} fill={(s) => (isTerm(s) ? undefined : heat(Math.max(...DYNA_PIC[k][s]), 10))} />)}
      <Label position={[-2.6, -1.25, 0.1]} size={0.11} color={COL.slate}>green = positive value, red = negative; 0.0 = nothing learnt yet</Label>
      <Card title="the same real steps" rows={rows} tone="teal" />
    </group>
  );
}
function DynaGen() {
  const ps = tt(useSceneTime(), 0.5, 2.0), b: Bx = { x0: -5.0, y0: -1.1, w: 5.4, h: 2.7, xr: [0, 1], yr: [0, 500] }, R0 = DYNA_RES[0];
  const rows = [
    `${R0.seeds} seeded runs, cap ${R0.cap} real steps`,
    'real steps until the greedy route is optimal',
    `median: ${DYNA_RES.map((r) => r.med).join(' → ')}  (n = 0, 5, 20)`,
    `solved within the cap: ${DYNA_RES.map((r) => `${r.solved}/${r.seeds}`).join(', ')}`,
    'planning roughly halves the real data needed',
    'n = 20 added little over n = 5 here',
    'a model that is wrong gets exploited',
  ];
  return (
    <group>
      <VBars b={b} title="median real steps to the optimal route" groups={DYNA_RES.map((r) => ({ label: `n = ${r.n}`, vals: [r.med], sub: `${r.solved}/${r.seeds} solved` }))} cols={[COL.vio]} yt={[0, 100, 200, 300, 400, 500]} p={ps} vs={0.13} fmt={(v) => String(Math.round(v))} />
      <Card title="how much does planning save" rows={rows} tone="violet" />
    </group>
  );
}
export function DynaMovie() {
  return <Tri dur={[hdur(5 + DYNA_HAND.plan.length, 2.4), hdur(6, 3), hdur(7, 3)]} caps={['1 · One real step, then imagined ones', `2 · After ${DYNA_AT} real steps`, '3 · 40 seeded runs: real steps needed']} scenes={[<DynaHand key="a" />, <DynaPic key="b" />, <DynaGen key="c" />]} />;
}

/* ================= 10. offline ================= */
const seenNames = (s: number) => ACTN.filter((_, a) => SEEN[s][a]).join(', ');
function OffHand() {
  const t = useSceneTime(), N = 8, n = nPass(t, timesFor(N)), S = START, qUp = OFF_SAFE.Q[S][0];
  const rows = [
    `log: ${LOG.length} steps from a cautious policy`,
    `${UNSEEN_CLIFF} moves into the cliff never appear`,
    `at S the log has: ${seenNames(S)}`,
    `fit Q on logged actions: Q(S, up) = ${f(qUp)}`,
    `unseen (S, right): the net guesses ${GUESS}`,
    `(our assumption: an optimistic guess)`,
    `naive max: max(${f(qUp)}, ${GUESS}) = ${GUESS} → right`,
    `real result of that move: ${f1(OFF_NAIVE.G0)}`,
  ];
  return (
    <group>
      <Label position={[-2.65, 1.8, 0.1]} size={0.13} color={COL.slate}>arrows: the moves that appear in the log</Label>
      <World g={{ x: -4.85, top: 1.5, cs: 0.88 }} arrows={(s) => (isTerm(s) ? [] : ACTN.map((_, a) => a).filter((a) => SEEN[s][a]))} arrowColor="#2563eb" tag vs={0.14}>
        {n >= 3 && <Hi g={{ x: -4.85, top: 1.5, cs: 0.88 }} s={S} />}
      </World>
      {n >= 5 && <Label position={[-4.4, -1.55, 0.1]} size={0.12} color={COL.red}>no arrow right of S: nothing says it is a cliff</Label>}
      <Card title="a log that skips the danger" rows={rows} tone="rose" />
    </group>
  );
}
function OffPic() {
  const pol = (R: typeof OFF_NAIVE) => (s: number) => (isTerm(s) ? [] : [R.pol(s)]);
  const rows = [
    'same log, two ways to take the max',
    `naive: greedy move at S = ${ACTN[OFF_NAIVE.pol(START)]}`,
    `  walks into the cliff: ${f1(OFF_NAIVE.G0)}`,
    'limited to actions in the log:',
    `  route has ${OFF_SAFE.route.length - 1} moves, return ${f(OFF_SAFE.G0, 3)}`,
    'unseen actions get no vote',
  ];
  return (
    <group>
      <Label position={[GL.x + 1.35, GL.top + 0.2, 0.1]} size={0.12} color={COL.red}>naive max</Label>
      <Label position={[GR.x + 1.35, GR.top + 0.2, 0.1]} size={0.12} color={COL.grn}>max over logged actions</Label>
      <World g={GL} tag={false} arrows={pol(OFF_NAIVE)} arrowColor={COL.red}><Route g={GL} S={OFF_NAIVE.route} color={COL.red} /></World>
      <World g={GR} tag={false} arrows={pol(OFF_SAFE)} arrowColor={COL.grn}><Route g={GR} S={OFF_SAFE.route} color={COL.grn} /></World>
      <Label position={[-2.6, -1.25, 0.1]} size={0.11} color={COL.slate}>arrow = the move each policy would take from that cell</Label>
      <Card title="two readings of the same Q" rows={rows} tone="teal" />
    </group>
  );
}
function OffGen() {
  const ps = tt(useSceneTime(), 0.5, 2.0), b: Bx = { x0: -5.0, y0: -1.1, w: 5.6, h: 2.7, xr: [0, 1], yr: [-55, 10] };
  const rows = [
    'return of the greedy policy from S',
    `logging policy: ${f(OFF_LOGGER, 3)}`,
    `naive, unseen guess ${GUESS}: ${f1(OFF_NAIVE.G0)}`,
    `naive, unseen guess 0: ${f(OFF_ZERO.G0, 3)}`,
    `limited to the log: ${f(OFF_SAFE.G0, 3)}`,
    'guess 0 is safe here: every logged reward ≥ 0',
    'the failure needs an optimistic extrapolation',
  ];
  return (
    <group>
      <VBars b={b} title="true return of each policy" groups={[{ label: 'logger', vals: [OFF_LOGGER] }, { label: `naive ${GUESS}`, vals: [OFF_NAIVE.G0] }, { label: 'naive 0', vals: [OFF_ZERO.G0] }, { label: 'limited', vals: [OFF_SAFE.G0] }]} cols={[COL.blu]} yt={[-50, -25, 0]} p={ps} vs={0.13} />
      <Card title="what offline RL must avoid" rows={rows} tone="amber" />
    </group>
  );
}
export function OfflineMovie() {
  return <Tri dur={[hdur(8), hdur(6, 3), hdur(7, 3)]} caps={['1 · A log with no cliff steps in it', '2 · Two readings of the same Q table', '3 · Four policies, true returns']} scenes={[<OffHand key="a" />, <OffPic key="b" />, <OffGen key="c" />]} />;
}

/* ================= 11. RLHF ================= */
function RlHand() {
  const t = useSceneTime(), N = 9, n = nPass(t, timesFor(N)), w = 1.55;
  const rows = [
    'a human prefers reply A to reply B',
    `reward model: r(A) = ${RM.rc}, r(B) = ${RM.rr}`,
    `P(A ≻ B) = σ(${RM.rc} − ${RM.rr}) = σ(${f1(RM.gap)}) = ${f3(RM.p)}`,
    `loss = −ln ${f3(RM.p)} = ${f3(RM.loss)}`,
    `gradient on the gap: −(1 − p) = ${f(RM.dgap)}`,
    `policy writes y: π(y) = ${RM.pi}, π_ref(y) = ${RM.pref}`,
    `KL term: β ln(π/π_ref) = ${RM.beta}×${f3(RM.lr)} = ${f3(RM.beta * RM.lr)}`,
    `reward for RL = ${RM.rc} − ${f3(RM.beta * RM.lr)} = ${f3(RM.shaped)}`,
    'then PPO or GRPO on that reward',
  ];
  return (
    <group>
      <Node x={-4.3} y={1.2} w={w} h={0.55} label="human: A ≻ B" color={COL.slate} />
      <Node x={-2.1} y={1.2} w={w} h={0.55} label="reward model" color={COL.vio} />
      <Node x={0.1} y={1.2} w={w} h={0.55} label="loss" color={COL.red} />
      {n >= 2 && <Arr a={[-3.5, 1.2]} b={[-2.9, 1.2]} color={COL.slate} />}
      {n >= 3 && <Arr a={[-1.3, 1.2]} b={[-0.7, 1.2]} color={COL.vio} />}
      {n >= 2 && <Label position={[-2.1, 0.78, 0.1]} size={0.11} color={COL.vio}>{`r(A)=${RM.rc}  r(B)=${RM.rr}`}</Label>}
      {n >= 4 && <Label position={[0.1, 0.78, 0.1]} size={0.11} color={COL.red}>{`${f3(RM.loss)}`}</Label>}
      <Node x={-4.3} y={-0.4} w={w} h={0.55} label="policy  π" color={COL.org} />
      <Node x={-2.1} y={-0.4} w={w} h={0.55} label="reference π_ref" color={COL.slate} />
      <Node x={0.1} y={-0.4} w={w} h={0.55} label="RL reward" color={COL.grn} />
      {n >= 6 && <Label position={[-3.2, -0.95, 0.1]} size={0.11} color={COL.ink}>{`π ${RM.pi}  vs  π_ref ${RM.pref}`}</Label>}
      {n >= 7 && <Arr a={[-1.3, -0.4]} b={[-0.7, -0.4]} color={COL.slate} />}
      {n >= 8 && <Label position={[0.1, -0.95, 0.1]} size={0.12} color={COL.grn}>{`${f3(RM.shaped)}`}</Label>}
      <Label position={[-2.1, -1.5, 0.1]} size={0.11} color={COL.slate}>top row: learn what people prefer · bottom row: use it without drifting</Label>
      <Card title="reward model, then a KL penalty" rows={rows} tone="violet" />
    </group>
  );
}
function RlPic() {
  const t = useSceneTime(), N = 6, n = nPass(t, timesFor(N, 0.5, 0.9)), w = 1.55;
  const rows = [
    '1. fine-tune on good examples → π_ref',
    `2. fit a reward model on ${RMFIT.nTrain} preference pairs`,
    `   its weights: (${f(RMFIT.w[0])}, ${f(RMFIT.w[1])}) on (helpful, length)`,
    `   picks the preferred reply: ${pc(RMFIT.train)} train, ${pc(RMFIT.test)} held out`,
    '3. RL on r(y) − β KL(π ‖ π_ref)',
    'the reward model is the weak link',
  ];
  return (
    <group>
      <Node x={-4.3} y={0.6} w={w} h={0.7} label="1. SFT" color={COL.blu} />
      <Node x={-2.1} y={0.6} w={w} h={0.7} label="2. reward model" color={COL.vio} />
      <Node x={0.1} y={0.6} w={w} h={0.7} label="3. RL" color={COL.grn} />
      {n >= 2 && <Arr a={[-3.5, 0.6]} b={[-2.9, 0.6]} color={COL.slate} />}
      {n >= 5 && <Arr a={[-1.3, 0.6]} b={[-0.7, 0.6]} color={COL.slate} />}
      {n >= 1 && <Label position={[-4.3, 0.05, 0.1]} size={0.1} color={COL.blu}>demonstrations</Label>}
      {n >= 2 && <Label position={[-2.1, 0.05, 0.1]} size={0.1} color={COL.vio}>pairs A ≻ B</Label>}
      {n >= 5 && <Label position={[0.1, 0.05, 0.1]} size={0.1} color={COL.grn}>PPO or GRPO</Label>}
      {n >= 4 && <Label position={[-2.1, -0.4, 0.1]} size={0.11} color={COL.vio}>{`${pc(RMFIT.test)} held-out accuracy`}</Label>}
      {n >= 5 && <Seg a={[-4.3, 0.2]} b={[-4.3, -0.9]} color={COL.slate} width={1.6} dashed />}
      {n >= 5 && <Seg a={[-4.3, -0.9]} b={[0.1, -0.9]} color={COL.slate} width={1.6} dashed />}
      {n >= 5 && <Label position={[-2.1, -1.1, 0.1]} size={0.11} color={COL.slate}>π_ref kept as the anchor of the KL term</Label>}
      <Card title="the three stages" rows={rows} tone="blue" from={0.5} gap={0.9} />
    </group>
  );
}
function RlGen() {
  const ps = tt(useSceneTime(), 0.5, 2.0), bA: Bx = { x0: -5.2, y0: -1.0, w: 3.0, h: 2.6, xr: [0, 1], yr: [-2.5, 4.2] }, bB: Bx = { x0: -1.8, y0: -1.0, w: 2.5, h: 2.6, xr: [0, 1], yr: [-0.6, 0.6] };
  const hack = CANDS.findIndex((c) => c.name.startsWith('padded')), kk = (b: number) => KL_ROWS.find((r) => r.beta === b)!;
  const rows = [
    '4 replies: RM score blue, truth green',
    `"padded": length 12, RM saw |l| ≤ ${f1(RMFIT.maxL)}`,
    `its score ${f(CAND_SCORE[hack])} beats every honest reply`,
    `β = 10: ${pc(kk(10).pi[hack])} on it, true ${f(kk(10).trueQ)}`,
    `β = 1: ${pc(kk(1).pi[hack])} on it, true ${f(kk(1).trueQ)}`,
    `β = 0.05: ${pc(kk(0.05).pi[hack])} on it, true ${f(kk(0.05).trueQ)}`,
    'small β = trust the reward model fully',
  ];
  return (
    <group>
      <VBars b={bA} title="reward model vs truth" groups={CANDS.map((c, i) => ({ label: c.name.split(',')[0], sub: c.name.split(',')[1], vals: [CAND_SCORE[i], c.h] }))} cols={[COL.blu, COL.grn]} yt={[-2, 0, 2]} p={ps} vs={0.1} ls={0.1} />
      <VBars b={bB} title="true value of π" groups={KL_ROWS.map((r) => ({ label: `β ${r.beta}`, vals: [r.trueQ] }))} cols={[COL.vio]} yt={[-0.5, 0, 0.5]} p={ps} vs={0.1} ls={0.1} />
      <Seg a={[bx(bB, 0), by(bB, REF_Q)]} b={[bx(bB, 1), by(bB, REF_Q)]} color={COL.slate} width={1.4} dashed z={0.12} />
      <Label position={[bB.x0 + bB.w - 0.05, by(bB, REF_Q) - 0.12, 0.12]} size={0.09} color={COL.slate} anchorX="right">reference</Label>
      <Card title="trusting the reward model" rows={rows} tone="rose" />
    </group>
  );
}
export function RlhfMovie() {
  return <Tri dur={[hdur(9), hdur(6, 3.2), hdur(7, 3)]} caps={['1 · One preference pair, one shaped reward', '2 · The three stages', '3 · A small KL weight trusts the reward model too much']} scenes={[<RlHand key="a" />, <RlPic key="b" />, <RlGen key="c" />]} />;
}

/* ================= 12. the closing board ================= */
type KB = 'map' | 'num';
function BoardScene({ k }: { k: KB }) {
  const t = useSceneTime();
  const fixes: [string, string, string][] = [
    ['too many states', 'function approximation, DQN', COL.blu], ['max of noisy estimates', 'Double DQN, twin critics', COL.red], ['continuous actions', 'Gaussian policy gradient', COL.org],
    ['noisy gradients', 'baseline, actor-critic', COL.grn], ['steps too big', 'PPO clip', COL.vio], ['data is costly or fixed', 'Dyna, offline RL', COL.amb], ['reward is a preference', 'reward model + KL', '#db2777'],
  ];
  const nums = [
    `one linear update moved ${LIVE.length} cells`, `DQN target y = ${f(DQ.yTg)} (frozen net)`, `max of 10 noisy Q: +${f(OV_GEN[3].single)}; Double ${sg(OV_GEN[3].dbl)}`, `baseline: std ${f(PG_VAR[1].none.sd)} → ${f(PG_VAR[1].base.sd)}`,
    `actor-critic reached goal ${Math.round(AC_RES[2].goal * 20)}/20 vs ${Math.round(AC_RES[0].goal * 20)}/20`, `PPO clip stops at step ${PPO_STOP}, r = ${f(PPO_UP[PPO_STOP].ratio)}`, `Dyna median ${DYNA_RES[0].med} → ${DYNA_RES[1].med} real steps`, `naive offline ${f1(OFF_NAIVE.G0)}, limited ${f(OFF_SAFE.G0)}`,
  ];
  const topics = ['linear Q update', 'DQN target network', 'overestimation', 'baseline', 'actor-critic', 'PPO clip', 'Dyna planning', 'offline RL'];
  const rows = k === 'map' ? fixes.map(([a, b]) => `${a} → ${b}`) : nums;
  return (
    <group>
      {k === 'map' && fixes.map(([a, b, c], i) => {
        const on = t >= 0.5 + i * 0.85, y = 1.7 - i * 0.55;
        return on ? (
          <group key={i}>
            <Node x={-3.7} y={y} w={2.3} h={0.42} label={a} color={c} size={0.12} />
            <Arr a={[-2.5, y]} b={[-2.0, y]} color={c} />
            <Node x={-0.3} y={y} w={3.1} h={0.42} label={b} color={c} size={0.12} />
          </group>
        ) : null;
      })}
      {k === 'num' && topics.map((a, i) => (t >= 0.5 + i * 0.85 ? <Node key={i} x={-3.3} y={1.7 - i * 0.46} w={3.0} h={0.38} label={a} color={['#2563eb', '#dc2626', '#ea580c', '#16a34a', '#7c3aed', '#d97706', '#0d9488', '#db2777'][i]} size={0.12} /> : null))}
      {k === 'num' && <Label position={[-3.3, -2.0, 0.1]} size={0.11} color={COL.slate}>every number here was computed, not typed</Label>}
      <StepCard position={[CX, 0.1, 0]} tone={k === 'map' ? 'blue' : 'green'} title={k === 'map' ? 'one fix per broken assumption' : 'the numbers worth remembering'} times={timesFor(rows.length)} rows={rows} />
    </group>
  );
}
export function BoardMovie() {
  return <Mv<KB> keys={['map', 'num']} dur={{ map: hdur(7, 2.6), num: hdur(8, 2.6) }} cap={{ map: '1 · What broke, and the fix for it', num: '2 · The numbers behind each fix' }} names={{ map: '1 the map', num: '2 the numbers' }} render={(k) => <BoardScene k={k} />} />;
}
void Hi; void GAMMA; void f3; void sig; void DQN_RES; void FIT1; void FIT2; void EDGE; void Seg;
