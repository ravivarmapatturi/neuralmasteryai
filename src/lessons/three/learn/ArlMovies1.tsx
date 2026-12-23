/**
 * Advanced-RL story movies, part 1: linear function approximation, DQN, overestimation and Double DQN.
 * Every movie: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: arlStoryData.ts.
 */
import {
  Arr, Axes, COL, Card, Dot, GG, GL, GR, Hi, Label, LineChart, Outline, R, Seg, Tri, VBars, World, bx, by, hdur, heat, nPass, tt, timesFor, useSceneTime, type Bx,
} from './ArlKit';
import { Node } from './SeqKit';
import {
  BUF, BUF_SHOW, DQ, DQN_RES, FA, FIT1, FIT2, GAMMA, LIVE, OV, OV_EXACT2, OV_GEN, OV_N, OV_TRIALS, OV_TRIALS_MEAN, PIC_CONS, PIC_RAND, SPREAD, VI, VSTAR_SPAN, WA, epsOf, f, f1, f3, isTerm, qw, xy,
} from './arlStoryData';

const cellOf = (s: number) => { const [x, y] = xy(s); return `(${x},${y})`; };
const vec = (v: number[], d = 3) => `(${v.map((x) => f(x, d).replace(/0+$/, '').replace(/\.$/, '')).join(', ')})`;
const EP_COL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0d9488', '#db2777'];

/* ================= 1. from a table to weights ================= */
function FaHand() {
  const t = useSceneTime(), N = 8, n = nPass(t, timesFor(N)), wq = n >= N ? FA.wNew : WA, q = (s: number) => qw(wq, s, 1);
  const rows = [
    <>Q(s,a) = w[a] · φ(s),  φ = (1, x/4, y/2)</>,
    `s = ${cellOf(FA.s)}:  φ = (1, 0.75, 0.5)`,
    `w_right = ${vec(WA[1], 1)} → Q(s,right) = ${f1(FA.q)}`,
    `s′ = ${cellOf(FA.s2)}:  Q(s′,·) = ${vec(FA.qn, 1)}`,
    `target = 0 + ${GAMMA} × ${f1(FA.mx)} = ${f(FA.target)}`,
    `δ = ${f(FA.target)} − ${f1(FA.q)} = ${f(FA.delta)}`,
    `Δw = α δ φ = ${FA.alpha}×${f(FA.delta)}×φ = ${vec(FA.step)}`,
    `w_right = ${vec(FA.wNew[1])}`,
  ];
  return (
    <group>
      <Label position={[-2.65, 1.8, 0.1]} size={0.13} color={COL.slate}>Q(cell, right) of the linear model (hand-picked weights)</Label>
      <World g={GG} tag={false} vs={0.14} val={(s) => (isTerm(s) ? undefined : f(q(s)))} fill={(s) => (isTerm(s) ? undefined : heat(q(s), 10))}>
        {n >= 2 && <Hi s={FA.s} />}{n >= 4 && <Hi s={FA.s2} color={COL.blu} />}
      </World>
      {n >= 8 && <Label position={[-2.65, -1.55, 0.1]} size={0.12} color={COL.org}>after the update every cell moved, not only the two we used</Label>}
      <Card title="one semi-gradient update" rows={rows} tone="blue" />
    </group>
  );
}
function FaPic() {
  const dq = (s: number) => qw(FA.wNew, s, 1) - qw(WA, s, 1), cs = [FA.s, FA.s2, 0, 10];
  const rows = [
    'a table would change only (3,1)',
    <>linear: Δ(cell) = αδ · φ(s)·φ(cell)</>,
    ...cs.map((c) => `${cellOf(c)}: ${f(FA.alpha * FA.delta, 3)} × ${f(FA.alpha * FA.delta === 0 ? 0 : dq(c) / (FA.alpha * FA.delta))} = ${f(dq(c), 3)}`),
    'one visit, eleven cells learn',
  ];
  return (
    <group>
      <Label position={[GL.x + 1.35, GL.top + 0.2, 0.1]} size={0.12} color={COL.ink}>Q(cell, right) before</Label>
      <Label position={[GR.x + 1.35, GR.top + 0.2, 0.1]} size={0.12} color={COL.ink}>change Δ</Label>
      <World g={GL} tag={false} vs={0.1} val={(s) => (isTerm(s) ? undefined : f(qw(WA, s, 1)))} fill={(s) => (isTerm(s) ? undefined : heat(qw(WA, s, 1), 10))}><Hi g={GL} s={FA.s} w={2.6} /></World>
      <World g={GR} tag={false} vs={0.1} val={(s) => (isTerm(s) ? undefined : f(dq(s), 3))} fill={(s) => (isTerm(s) ? undefined : heat(dq(s) * 8, 1))}><Hi g={GR} s={FA.s} w={2.6} /></World>
      <Label position={[-2.6, -1.25, 0.1]} size={0.11} color={COL.slate}>cells share features, so an update on one cell leaks into its neighbours</Label>
      <Card title="why it generalises" rows={rows} tone="teal" />
    </group>
  );
}
function FaGen() {
  const [wx, wy] = xy(FIT1.worst);
  const rows = [
    'table: one number per cell, 11 per action',
    'linear in (1, x, y): 3 weights per action',
    `best fit of V*: rmse ${f(FIT1.rmse)} (V* spans ${f1(VSTAR_SPAN)})`,
    `worst cell (${wx},${wy}) is off by ${f(FIT1.maxErr)}`,
    `add x², xy, y²: 6 weights, rmse ${f(FIT2.rmse, 3)}`,
    'the features decide what can be learnt',
  ];
  return (
    <group>
      <Label position={[GL.x + 1.35, GL.top + 0.2, 0.1]} size={0.12} color={COL.ink}>true V* (value iteration)</Label>
      <Label position={[GR.x + 1.35, GR.top + 0.2, 0.1]} size={0.12} color={COL.ink}>best linear fit</Label>
      <World g={GL} tag={false} vs={0.1} val={(s) => (isTerm(s) ? undefined : f1(VI.V[s]))} fill={(s) => (isTerm(s) ? undefined : heat(VI.V[s], 10))} />
      <World g={GR} tag={false} vs={0.1} val={(s) => (isTerm(s) ? undefined : f1(FIT1.pred[s]))} fill={(s) => (isTerm(s) ? undefined : heat(FIT1.pred[s], 10))}><Hi g={GR} s={FIT1.worst} w={2.6} /></World>
      <Label position={[-2.6, -1.25, 0.1]} size={0.11} color={COL.slate}>orange box = the cell the linear fit gets most wrong</Label>
      <Card title="a table versus weights" rows={rows} tone="violet" />
    </group>
  );
}
export function FaMovie() {
  return <Tri dur={[hdur(8), hdur(6, 3.4), hdur(6, 3.2)]} caps={['1 · One weight update, by hand', '2 · One update moves every cell', '3 · What 3 weights can and cannot represent']} scenes={[<FaHand key="a" />, <FaPic key="b" />, <FaGen key="c" />]} />;
}

/* ================= 2. DQN ================= */
function DqnHand() {
  const t = useSceneTime(), N = 9, n = nPass(t, timesFor(N)), tx = DQ.tx;
  const rows = [
    'stored transition: (s, a, r, s′, done)',
    `${cellOf(tx.s)}, right, ${tx.r}, ${cellOf(tx.s2)}, not done`,
    `online net: Q(s, right) = ${f(DQ.qOn)}`,
    'target net: a frozen older copy of w',
    `Q̄(s′,·) = ${vec(DQ.nextTg, 1)}`,
    `y = ${tx.r} + ${GAMMA} × ${f1(Math.max(...DQ.nextTg))} = ${f(DQ.yTg)}`,
    `(the online net would say ${f3(DQ.yOn)})`,
    `δ = y − Q = ${f3(DQ.delta)},  loss δ² = ${f3(DQ.loss)}`,
    'every C steps: w̄ ← w',
  ];
  return (
    <group>
      <Label position={[-2.4, 1.85, 0.1]} size={0.12} color={COL.slate}>replay buffer: oldest → newest</Label>
      {BUF_SHOW.map((_, i) => {
        const x = -5.0 + i * 0.5 + 0.25, hot = n >= 2 && i === DQ.idx;
        return (
          <group key={i}>
            <R x={x - 0.21} y={1.35} w={0.42} h={0.36} color={hot ? '#fed7aa' : '#ffffff'} z={0.05} />
            <Outline x={x - 0.21} y={1.35} w={0.42} h={0.36} color={hot ? COL.org : '#94a3b8'} width={hot ? 3 : 1.4} z={0.08} />
            <Label position={[x, 1.53, 0.1]} size={0.1} color={COL.slate}>{String(i)}</Label>
          </group>
        );
      })}
      {n >= 2 && DQ.idx >= 0 && <Arr a={[-5.0 + DQ.idx * 0.5 + 0.25, 1.3]} b={[-3.9, 0.55]} color={COL.org} width={2} />}
      {n >= 4 && DQ.idx >= 0 && <Arr a={[-5.0 + DQ.idx * 0.5 + 0.25, 1.3]} b={[-1.3, 0.55]} color={COL.org} width={2} />}
      <Node x={-3.9} y={0.25} w={2.1} h={0.55} label="online net  w" color={COL.blu} />
      <Node x={-1.3} y={0.25} w={2.1} h={0.55} label="target net  w̄" color={COL.amb} />
      {n >= 3 && <Label position={[-3.9, -0.2, 0.1]} size={0.13} color={COL.blu}>{`Q(s,right) = ${f(DQ.qOn)}`}</Label>}
      {n >= 5 && <Label position={[-1.3, -0.2, 0.1]} size={0.13} color={COL.amb}>{`max Q̄(s′,·) = ${f1(Math.max(...DQ.nextTg))}`}</Label>}
      {n >= 6 && <Label position={[-1.3, -0.5, 0.1]} size={0.15} color={COL.red}>{`y = ${f(DQ.yTg)}`}</Label>}
      {n >= 8 && <Label position={[-2.6, -1.25, 0.1]} size={0.14} color={COL.ink}>{`move Q(s,right) toward y: δ = ${f3(DQ.delta)}`}</Label>}
      {n >= 9 && <Seg a={[-2.85, 0.25]} b={[-2.35, 0.25]} color={COL.slate} width={2} dashed />}
      <Card title="one DQN target" rows={rows} tone="amber" />
    </group>
  );
}
function Strip({ y, hi, color, name }: { y: number; hi: number[]; color: string; name: string }) {
  const w = 0.1, x0 = -5.1;
  return (
    <group>
      <Label position={[-2.0, y + 0.42, 0.1]} size={0.12} color={color}>{name}</Label>
      {BUF.map((tx, i) => {
        const on = hi.includes(i);
        return <R key={i} x={x0 + i * w} y={y - (on ? 0.2 : 0.12)} w={w * 0.86} h={on ? 0.4 : 0.24} color={EP_COL[(tx.ep ?? 0) % EP_COL.length]} opacity={on ? 1 : 0.35} z={0.05} />;
      })}
    </group>
  );
}
function DqnPic() {
  const rows = [
    'the buffer keeps recent transitions',
    '(colour = which episode made it)',
    `8 in a row: ${epsOf(PIC_CONS)} episode${epsOf(PIC_CONS) > 1 ? 's' : ''}`,
    `8 random picks: ${epsOf(PIC_RAND)} episodes`,
    `400 draws of 8, 400-step buffer:`,
    `  in a row ${f1(SPREAD.cons)} episodes, random ${f1(SPREAD.rand)}`,
    'random batches look more independent',
  ];
  return (
    <group>
      <Strip y={0.9} hi={PIC_CONS} color={COL.red} name="a batch of 8 consecutive transitions" />
      <Strip y={-0.3} hi={PIC_RAND} color={COL.grn} name="a batch of 8 random transitions from the buffer" />
      <Label position={[-2.0, -1.15, 0.1]} size={0.11} color={COL.slate}>the 60 stored transitions of one seeded run, left to right in time</Label>
      <Card title="why a replay buffer" rows={rows} tone="teal" />
    </group>
  );
}
function DqnGen() {
  const ps = tt(useSceneTime(), 0.5, 2.0), b1: Bx = { x0: -5.2, y0: -1.0, w: 2.5, h: 2.4, xr: [0, 1], yr: [0, 1] }, b2: Bx = { x0: -2.3, y0: -1.0, w: 3.1, h: 2.4, xr: [0, 1], yr: [0, 25] };
  const cols = ['#64748b'], nm = ['neither', 'replay', 'target', 'both'];
  const rows = [
    '20 seeded runs each, 6000 steps',
    'order: neither, replay, target, both',
    `reached the goal, of 20: ${DQN_RES.map((r) => Math.round(r.goal * 20)).join(', ')}`,
    'mean largest |Q| (true max 10):',
    `  ${DQN_RES.map((r) => f1(r.qmax)).join(', ')}`,
    'every variant inflates Q past 10',
    'replay helped a little; target did not cure it',
  ];
  return (
    <group>
      <VBars b={b1} title="reached the goal" groups={DQN_RES.map((r, i) => ({ label: nm[i], vals: [r.goal] }))} cols={cols.map(() => COL.grn)} fmt={(v) => `${Math.round(v * 20)}/20`} p={ps} yt={[0, 0.5, 1]} vs={0.11} ls={0.1} />
      <VBars b={b2} title="largest |Q| (red: true max 10)" groups={DQN_RES.map((r, i) => ({ label: nm[i], vals: [r.qmax] }))} cols={[COL.vio]} fmt={(v) => f1(v)} p={ps} yt={[0, 10, 20]} vs={0.11} ls={0.1} />
      <Seg a={[bx(b2, 0), by(b2, 10)]} b={[bx(b2, 1), by(b2, 10)]} color={COL.red} width={1.6} dashed z={0.12} />
      <Card title="do the DQN tricks help here?" rows={rows} tone="violet" />
    </group>
  );
}
export function DqnMovie() {
  return <Tri dur={[hdur(9), hdur(7, 3), hdur(7, 3)]} caps={['1 · One transition, one target', '2 · Why train on random picks', '3 · 20 seeded runs: what the tricks buy']} scenes={[<DqnHand key="a" />, <DqnPic key="b" />, <DqnGen key="c" />]} />;
}

/* ================= 3. overestimation, Double DQN ================= */
function OvHand() {
  const t = useSceneTime(), N = 8, n = nPass(t, timesFor(N)), b: Bx = { x0: -5.0, y0: -1.2, w: 5.4, h: 2.9, xr: [0, 1], yr: [-1.6, 1.8] };
  const rows = [
    'next cell: 3 actions, true Q = 0 each',
    `online net says  ${vec(OV.onl, 2)}`,
    `target net says  ${vec(OV.tgt, 2)}`,
    `DQN: y = ${GAMMA} × max target = ${GAMMA} × ${f(Math.max(...OV.tgt))} = ${f3(OV.dqn)}`,
    `Double: online picks action ${OV.aStar + 1} (${f(OV.onl[OV.aStar])})`,
    `target net values it at ${f(OV.tgt[OV.aStar])}`,
    `y = ${GAMMA} × ${f(OV.tgt[OV.aStar])} = ${f3(OV.dbl)}`,
    'truth is 0: one draw can miss either way',
  ];
  const groups = [0, 1, 2].map((a) => ({ label: `action ${a + 1}`, vals: [n >= 2 ? OV.onl[a] : NaN, n >= 3 ? OV.tgt[a] : NaN] }));
  const slot = b.w / 3, cx = (a: number) => b.x0 + a * slot + slot / 2;
  return (
    <group>
      <VBars b={b} title="estimates of the same three actions" groups={groups} cols={[COL.blu, COL.amb]} yt={[-1, 0, 1]} names={['online net', 'target net']} vs={0.11} legendRight />
      {n >= 4 && <Label position={[cx(OV.aTg), b.y0 - 0.42, 0.12]} size={0.12} color={COL.red}>▲ DQN: max of target</Label>}
      {n >= 5 && <Label position={[cx(OV.aStar), b.y0 - 0.62, 0.12]} size={0.12} color={COL.grn}>▲ Double: online picks</Label>}
      <Card title="max versus Double DQN" rows={rows} tone="rose" />
    </group>
  );
}
function OvPic() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.3, w: 6.5, h: 2.9, xr: [0, 24], yr: [-3, 3] }, m = Math.max(1, Math.ceil(tt(t, 0.4, 4.4) * 24));
  const rows = [
    '24 trials, 3 actions, true Q = 0',
    'each dot: one noisy estimate, N(0,1)',
    'red dot: the max of that trial',
    `mean of the 24 red dots: +${f(OV_TRIALS_MEAN)}`,
    'above 0 though nothing is worth > 0',
    `two actions, exact: 1/√π = ${f3(OV_EXACT2)}`,
  ];
  return (
    <group>
      <Axes b={b} title="max over noisy estimates, trial by trial" xl="trial" xt={[0, 6, 12, 18, 24]} yt={[-3, -2, -1, 0, 1, 2, 3]} ts={0.1}>
        <Seg a={[bx(b, 0), by(b, 0)]} b={[bx(b, 24), by(b, 0)]} color={COL.ink} width={1.6} dashed z={0.1} />
        {OV_TRIALS.slice(0, m).map((tr, i) => tr.v.map((v, j) => <Dot key={`${i}${j}`} p={[bx(b, i + 0.5), by(b, v)]} r={j === tr.top ? 0.075 : 0.045} color={j === tr.top ? COL.red : '#94a3b8'} z={j === tr.top ? 0.14 : 0.1} />))}
        {tt(t, 4.6, 5.2) > 0 && <Seg a={[bx(b, 0), by(b, OV_TRIALS_MEAN)]} b={[bx(b, 24), by(b, OV_TRIALS_MEAN)]} color={COL.red} width={2.2} z={0.13} />}
      </Axes>
      <Label position={[b.x0 + b.w - 0.08, by(b, 0) - 0.14, 0.12]} size={0.1} color={COL.ink} anchorX="right">truth 0</Label>
      <Card title="the max of noise is biased up" rows={rows} tone="rose" />
    </group>
  );
}
function OvGen() {
  const ps = tt(useSceneTime(), 0.5, 2.0), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.8, xr: [0, 1], yr: [-0.3, 1.9] };
  const rows = [
    `${OV_N} trials per size K, noise N(0,1)`,
    `one net, max:  ${OV_GEN.map((g) => f(g.single)).join('  ')}`,
    'select with one net, value with the other:',
    `  ${OV_GEN.map((g) => f(g.dbl)).join('  ')}`,
    `K=2: exact ${f3(OV_EXACT2)}, seeded ${f3(OV_GEN[0].single)}`,
    'bias grows with the number of actions',
    'Double: ≈ 0 on average, can undershoot',
  ];
  return (
    <group>
      <VBars b={b} title="mean value the target gets (truth = 0)" groups={OV_GEN.map((g) => ({ label: `K = ${g.K}`, vals: [g.single, g.dbl] }))} cols={[COL.red, COL.grn]} yt={[0, 0.5, 1, 1.5]} p={ps} names={['max of one net', 'Double']} vs={0.12} />
      <Card title="bias grows with K" rows={rows} tone="green" />
    </group>
  );
}
export function OverMovie() {
  return <Tri dur={[hdur(8), hdur(6, 3.6), hdur(7, 3)]} caps={['1 · One target, two ways', '2 · Why a max of noise sits above zero', '3 · The bias grows with K; Double removes it']} scenes={[<OvHand key="a" />, <OvPic key="b" />, <OvGen key="c" />]} />;
}
void LIVE; void LineChart; void FIT2;
