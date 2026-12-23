/**
 * Continual-learning story movies, part 1: forgetting in two weights, a real network forgetting, the three settings.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: contStoryData.ts.
 */
import { Arr, BarV, Clip, CX, Dot, Label, Land, LB, Mv, Outline, Poly, R, Scatter, StepCard, COL, Axes, sp, toS, tt, useSceneTime, bx, by, type Bx } from './ContKit';
import { CLS_COL, END, GRID, HP, MATS, PATH, R as RUN, S1, STEPS, TASK_COL, TASK_NAME, TH0, WIN_B, acc, n2, n3, th1, LA, LB as LBf } from './contStoryData';

/* ================= 1. forgetting in two weights ================= */
type F1 = 'hand' | 'path';
function F1Hand() {
  const t = useSceneTime(), g = S1.g, a1 = tt(t, 5.0, 6.0);
  return (
    <group>
      <Land>
        <Dot p={toS(LB, TH0)} r={0.09} color={COL.amb} z={0.15} />
        <Label position={[bx(LB, TH0[0]) + 0.1, by(LB, TH0[1]) - 0.2, 0.12]} size={0.11} color={COL.amb} anchorX="left">after A</Label>
        {t >= 4.6 && <Arr a={toS(LB, TH0)} b={[bx(LB, TH0[0]) + (bx(LB, th1[0]) - bx(LB, TH0[0])) * a1, by(LB, TH0[1]) + (by(LB, th1[1]) - by(LB, TH0[1])) * a1]} color={COL.red} width={3} />}
        {t >= 6.0 && <Dot p={toS(LB, th1)} r={0.08} color={COL.red} z={0.15} />}
      </Land>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="one step on B, by hand" times={[0.4, 1.3, 2.2, 3.1, 3.9, 5.4, 6.4]} rows={[
        <>{'θ after A = (1.00, 1.00), '}{sp(COL.amb, 'L_A = 0')}</>,
        `∇L_B = (0.4×1.60, 3×2.20)`,
        `     = (${n2(g[0])}, ${n2(g[1])})`,
        `θ₁ = 1 − 0.1×${n2(g[0])} = ${n3(th1[0])}`,
        `θ₂ = 1 − 0.1×${n2(g[1])} = ${n3(th1[1])}`,
        <>{'L_B: '}{n3(S1.lb0)}{' → '}{n3(S1.lb1)}</>,
        <>{'L_A: 0 → '}{sp(COL.red, n3(S1.la1))}{' (one step)'}</>]} />
    </group>
  );
}
const P0 = (k: number) => ({ la: LA(PATH.naive[k]), lb: LBf(PATH.naive[k]) });
function F1Path() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(tt(t, 0.6, 5.2) * STEPS) + 1);
  const shown = PATH.naive.slice(0, n), last = shown[shown.length - 1];
  return (
    <group>
      <Land>
        <Clip b={LB} pts={shown} color={COL.red} width={3} />
        <Dot p={toS(LB, last)} r={0.09} color={COL.red} z={0.15} />
        <Dot p={toS(LB, TH0)} r={0.07} color={COL.amb} z={0.14} />
      </Land>
      <Label position={[-1.9, -2.15, 0.1]} size={0.12} color={COL.red}>{`step ${n - 1}:  L_A = ${n3(LA(last))}   L_B = ${n3(LBf(last))}`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="keep training on B only" times={[0.5, 1.4, 2.4, 3.4, 5.3, 6.2]} rows={[
        `step   1:  L_A = ${n3(P0(1).la)}`,
        `step  10:  L_A = ${n3(P0(10).la)}`,
        `step  50:  L_A = ${n3(P0(50).la)}`,
        `step 150:  L_A = ${n3(P0(150).la)}`,
        <>{'θ ends at B’s best point ('}{n2(END.naive[0])}{', '}{n2(END.naive[1])}{')'}</>,
        <>{sp(COL.red, 'nothing in L_B mentions A')}</>]} />
    </group>
  );
}
export function ForgetMovie() {
  return <Mv<F1> keys={['hand', 'path']} dur={{ hand: 8.2, path: 8.0 }}
    cap={{ hand: '1 · One step on task B, worked by hand', path: '2 · Many steps: the weights end at B’s best point' }}
    names={{ hand: '1 one step by hand', path: '2 many steps' }} render={(k) => (k === 'hand' ? <F1Hand /> : <F1Path />)} />;
}

/* ================= 2. a real network forgets ================= */
type F2 = 'hand' | 'curves' | 'map';
const fe = (v: number) => (v >= 100 ? String(Math.round(v)) : v.toFixed(1));
function ProbBars({ x0, p, y0 = -1.1, title, hi, show, colorWin }: { x0: number; p: number[]; y0?: number; title: string; hi: number; show: number; colorWin?: number }) {
  return (
    <group>
      <Label position={[x0 + 1.0, y0 + 2.3, 0.1]} size={0.13} color={COL.ink}>{title}</Label>
      <R x={x0 - 0.2} y={y0 - 0.04} w={2.4} h={0.03} color="#94a3b8" z={0.05} />
      {p.map((v, i) => (
        <group key={i}>
          <BarV x={x0 + 0.1 + i * 0.4} y0={y0} w={0.28} h={Math.max(0.02, v * 1.8 * show)} color={CLS_COL[i]} op={i === hi ? 1 : 0.55} />
          <Label position={[x0 + 0.1 + i * 0.4, y0 - 0.2, 0.1]} size={0.12} color={CLS_COL[i]}>{String(i)}</Label>
          {show > 0.9 && (v > 0.04) && <Label position={[x0 + 0.1 + i * 0.4, y0 + v * 1.8 + 0.16, 0.1]} size={0.1} color={COL.ink}>{v.toFixed(2)}</Label>}
        </group>
      ))}
      {colorWin !== undefined && show > 0.9 && <Outline x={x0 + 0.1 + colorWin * 0.4 - 0.19} y={y0 - 0.08} w={0.38} h={p[colorWin] * 1.8 + 0.14} color={COL.ink} width={2} z={0.12} />}
    </group>
  );
}
function F2Hand() {
  const t = useSceneTime(), y = HP.y, w = WIN_B;
  return (
    <group>
      <Label position={[-2.0, 1.75, 0.1]} size={0.13} color={COL.slate}>{`softmax: p = e^z / sum of e^z   (a class-${y} test point of task A)`}</Label>
      <ProbBars x0={-4.5} p={HP.pA} title="after training A" hi={y} show={tt(t, 3.8, 4.6)} colorWin={y} />
      <ProbBars x0={-1.8} p={HP.pB} title="after training B" hi={w} show={tt(t, 7.2, 8.0)} colorWin={w} />
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="one test point, before and after" times={[0.4, 1.3, 2.2, 3.1, 4.6, 5.5, 6.4, 7.3, 8.3]} rows={[
        `point (${n2(HP.x[0])}, ${n2(HP.x[1])}) is class ${y}`,
        `after A:  e^${n2(HP.zA[y])} = ${fe(HP.eA[y])}  (class ${y})`,
        `the other five add up to ${fe(HP.restA)}`,
        <>{`p(${y}) = ${fe(HP.eA[y])} / ${fe(HP.sA)} = `}{sp(COL.grn, n3(HP.pA[y]))}</>,
        `after B:  e^${n2(HP.zB[y])} = ${fe(HP.eB[y])}  (class ${y})`,
        `class ${w} alone: e^${n2(HP.zB[w])} = ${fe(HP.eB[w])}`,
        `all six add up to ${fe(HP.sB)}`,
        <>{`p(${y}) = ${fe(HP.eB[y])} / ${fe(HP.sB)} = `}{sp(COL.red, n3(HP.pB[y]))}</>,
        <>{`class ${w} wins with ${n3(HP.pB[w])}: `}{sp(COL.red, 'wrong')}</>]} />
    </group>
  );
}
const CB: Bx = { x0: -4.6, y0: -1.55, w: 5.5, h: 3.1, xr: [0, 1500], yr: [0, 1.15] };
function F2Curves() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(tt(t, 0.6, 6.2) * RUN.curve.length));
  const M = MATS.naive.cil.map((r) => r.map(acc));
  return (
    <group>
      <Axes b={CB} title="accuracy of each task while the net trains A, then B, then C" xl="training step" xt={[0, 500, 1000, 1500]} yt={[0, 0.5, 1]} ts={0.11}>
        {[500, 1000].map((s) => <group key={s}><Poly b={CB} xy={[[s, 0], [s, 1]]} color="#94a3b8" width={1.2} /></group>)}
        {['train A', 'train B', 'train C'].map((s, i) => <Label key={s} position={[bx(CB, 250 + 500 * i), by(CB, 1.08), 0.1]} size={0.11} color={TASK_COL[i]}>{s}</Label>)}
        {[0, 1, 2].map((j) => <Poly key={j} b={CB} xy={RUN.curve.slice(0, n).map((c) => [c.step, c.acc[j] / 80] as [number, number])} color={TASK_COL[j]} width={3} />)}
      </Axes>
      {[0, 1, 2].map((j) => <Label key={j} position={[-3.9 + j * 1.5, -2.22, 0.1]} size={0.12} color={TASK_COL[j]}>{`— task ${TASK_NAME[j]}`}</Label>)}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="task A, read off the curve" times={[0.5, 1.5, 3.2, 5.0, 6.4, 7.2]} rows={[
        `after training A:  A = ${n2(M[0][0])}`,
        `after training B:  A = ${n2(M[1][0])}`,
        `after training C:  A = ${n2(M[2][0])}`,
        `B itself:  ${n2(M[1][1])} → ${n2(M[2][1])}`,
        'no data from A after step 500',
        <>{sp(COL.red, 'nothing holds A’s answers in place')}</>]} />
    </group>
  );
}
const PN = 1.9;
function MapPanel({ x, y, g, upto, title }: { x: number; y: number; g: number[]; upto: number; title: string }) {
  const N = RUN.cfg.gridN, c = PN / N, b: Bx = { x0: x, y0: y, w: PN, h: PN, xr: [-RUN.cfg.gridR, RUN.cfg.gridR], yr: [-RUN.cfg.gridR, RUN.cfg.gridR] };
  const runs: { r: number; c0: number; c1: number; k: number }[] = [];
  for (let r = 0; r < N; r++) { let c0 = 0; for (let q = 1; q <= N; q++) if (q === N || g[r * N + q] !== g[r * N + c0]) { runs.push({ r, c0, c1: q, k: g[r * N + c0] }); c0 = q; } }
  const pts = RUN.train.slice(0, upto + 1).flat();
  return (
    <group>
      {runs.map((u, i) => <R key={i} x={x + u.c0 * c} y={y + (N - 1 - u.r) * c} w={(u.c1 - u.c0) * c} h={c} color={CLS_COL[u.k]} opacity={0.45} z={0.02} />)}
      <Outline x={x} y={y} w={PN} h={PN} color="#64748b" width={1.4} z={0.05} />
      <Scatter b={b} pts={pts} col={(p) => CLS_COL[p[2]]} r={0.028} />
      <Label position={[x + PN / 2, y + PN + 0.2, 0.1]} size={0.13} color={COL.ink}>{title}</Label>
    </group>
  );
}
function F2Map() {
  const t = useSceneTime(), N = RUN.cfg.gridN;
  const share = [0, 1, 2].map((i) => GRID(i).filter((k) => k < 2).length / (N * N));
  const sh = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <group>
      {[0, 1, 2].map((i) => t >= 0.4 + i * 1.4 && <MapPanel key={i} x={-4.9 + i * 2.15} y={-0.95} g={GRID(i)} upto={i} title={`after ${TASK_NAME[i]}`} />)}
      <Label position={[-2.0, -1.2, 0.1]} size={0.12} color={COL.slate}>colour of a patch = the class the network answers there</Label>
      <Label position={[-2.0, 1.65, 0.1]} size={0.13} color={COL.slate}>dots: the training examples seen so far</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="how much of the map says 0 or 1?" times={[0.6, 2.0, 3.4, 4.8, 5.8]} rows={[
        'a 20 × 20 grid of points on the map',
        `after A:  ${sh(share[0])} of the grid`,
        `after B:  ${sh(share[1])} of the grid`,
        `after C:  ${sh(share[2])} of the grid`,
        <>{sp(COL.red, 'A’s patch is eaten by B and C')}</>]} />
    </group>
  );
}
export function NetForgetMovie() {
  return <Mv<F2> keys={['hand', 'curves', 'map']} dur={{ hand: 10.2, curves: 8.6, map: 8 }}
    cap={{ hand: '1 · One test point: its probability collapses', curves: '2 · Accuracy of every task over the whole run', map: '3 · The map the network draws, after each task' }}
    names={{ hand: '1 one point', curves: '2 curves', map: '3 the map' }} render={(k) => (k === 'hand' ? <F2Hand /> : k === 'curves' ? <F2Curves /> : <F2Map />)} />;
}


/* ================= 3. three settings ================= */
type F3 = 'hand' | 'bars' | 'domain';
function F3Hand() {
  const t = useSceneTime(), z = HP.zB, y = HP.y, w = WIN_B, mask = tt(t, 4.6, 5.6), y0 = 0.0, sc = 0.16;
  return (
    <group>
      <Label position={[-2.1, 1.9, 0.1]} size={0.13} color={COL.slate}>the six scores z of the same test point, after training B</Label>
      <R x={-4.6} y={y0 - 0.01} w={5.0} h={0.02} color="#94a3b8" z={0.05} />
      {z.map((v, i) => {
        const keep = i < 2, op = keep ? 1 : 1 - 0.7 * mask;
        return (
          <group key={i}>
            <BarV x={-4.2 + i * 0.8} y0={y0} w={0.5} h={v * sc} color={CLS_COL[i]} op={op} />
            <Label position={[-4.2 + i * 0.8, y0 + (v >= 0 ? v * sc + 0.17 : v * sc - 0.17), 0.1]} size={0.11} color={COL.ink}>{n2(v)}</Label>
            <Label position={[-4.2 + i * 0.8, -1.55, 0.1]} size={0.13} color={CLS_COL[i]}>{`class ${i}`}</Label>
          </group>
        );
      })}
      {mask > 0.02 && <Label position={[-2.7, -1.9, 0.1]} size={0.12} color={COL.red}>{'class 2–5 hidden: the task id says “A”'}</Label>}
      {t >= 2.6 && t < 4.6 && <Outline x={-4.2 + w * 0.8 - 0.3} y={y0 - 0.05} w={0.6} h={z[w] * sc + 0.1} color={COL.ink} width={2.4} z={0.12} />}
      {t >= 6.2 && <Outline x={-4.2 + y * 0.8 - 0.3} y={y0 - 0.05} w={0.6} h={z[y] * sc + 0.1} color={COL.grn} width={2.4} z={0.12} />}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="same scores, two ways to read them" times={[0.4, 1.3, 2.4, 3.3, 4.4, 5.4, 6.4]} rows={[
        `z₀…z₂ = ${n2(z[0])}  ${n2(z[1])}  ${n2(z[2])}`,
        `z₃…z₅ = ${n2(z[3])}  ${n2(z[4])}  ${n2(z[5])}`,
        <>{'class-incremental: largest of six'}</>,
        <>{`→ class ${w}: `}{sp(COL.red, 'wrong')}{` (true ${y})`}</>,
        'task-incremental: told "task A",',
        `compare only z₀ = ${n2(z[0])}, z₁ = ${n2(z[1])}`,
        <>{`→ class ${y}: `}{sp(COL.grn, 'right')}</>]} />
    </group>
  );
}
const SB: Bx = { x0: -4.6, y0: -1.5, w: 5.3, h: 3.0, xr: [0, 3], yr: [0, 1.2] };
function F3Bars() {
  const t = useSceneTime();
  const cil = [acc(RUN.naive.cil[0][0]), acc(RUN.naive.cil[1][0])], til = [acc(RUN.naive.til[0][0]), acc(RUN.naive.til[1][0])], dil = [acc(RUN.dom.naive[0][0]), acc(RUN.dom.naive[1][0])];
  const G = [{ n: 'class-incremental', v: cil, c: COL.red }, { n: 'task-incremental', v: til, c: COL.grn }, { n: 'domain-incremental', v: dil, c: COL.vio }];
  const g1 = tt(t, 0.6, 1.6), g2 = tt(t, 3.2, 4.4);
  return (
    <group>
      <Axes b={SB} title="accuracy on task A: just after A, then after B" xt={[]} yt={[0, 0.5, 1]} ts={0.11}>
        {G.map((g, i) => (
          <group key={g.n}>
            <BarV x={bx(SB, i + 0.3)} y0={SB.y0} w={0.42} h={g.v[0] * SB.h / 1.2 * g1} color={g.c} op={0.4} />
            <BarV x={bx(SB, i + 0.7)} y0={SB.y0} w={0.42} h={g.v[1] * SB.h / 1.2 * g2} color={g.c} />
            {g1 > 0.9 && <Label position={[bx(SB, i + 0.3), SB.y0 + g.v[0] * SB.h / 1.2 + 0.14, 0.1]} size={0.11} color={COL.ink}>{n2(g.v[0])}</Label>}
            {g2 > 0.9 && <Label position={[bx(SB, i + 0.7), SB.y0 + g.v[1] * SB.h / 1.2 + 0.14, 0.1]} size={0.11} color={COL.ink}>{n2(g.v[1])}</Label>}
            <Label position={[bx(SB, i + 0.5), SB.y0 - 0.2, 0.1]} size={0.12} color={g.c}>{g.n}</Label>
          </group>
        ))}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="task A: before → after B" times={[0.8, 3.6, 4.6, 5.6, 6.8]} rows={[
        'counts out of 80 test examples',
        <>{`class-IL   ${n2(cil[0])} → `}{sp(COL.red, n2(cil[1]))}{`  (${RUN.naive.cil[1][0]}/80)`}</>,
        <>{`task-IL    ${n2(til[0])} → `}{sp(COL.grn, n2(til[1]))}{`  (${RUN.naive.til[1][0]}/80)`}</>,
        <>{`domain-IL  ${n2(dil[0])} → `}{sp(COL.vio, n2(dil[1]))}{`  (${RUN.dom.naive[1][0]}/80)`}</>,
        'chance: 0.17 / 0.50 / 0.50']} />
    </group>
  );
}
const DB = (x: number): Bx => ({ x0: x, y0: -0.9, w: 1.9, h: 1.9, xr: [-2.6, 2.6], yr: [-2.6, 2.6] });
function F3Domain() {
  const t = useSceneTime(), D = RUN.dom;
  return (
    <group>
      {[0, 1].map((d) => {
        const b = DB(-4.7 + d * 2.6);
        return t >= 0.4 + d * 1.6 && (
          <group key={d}>
            <Axes b={b} title={d ? 'domain 2: up and flipped' : 'domain 1'} xt={[]} yt={[]} grid={false}>
              <Scatter b={b} pts={D.pts[d]} col={(p) => (p[2] ? COL.blu : COL.red)} r={0.04} />
            </Axes>
            <Label position={[b.x0 + 0.95, b.y0 - 0.22, 0.1]} size={0.11} color={COL.slate}>{d ? 'class 0 right, 1 left' : 'class 0 left, 1 right'}</Label>
          </group>
        );
      })}
      <Label position={[-2.0, 1.75, 0.1]} size={0.13} color={COL.slate}>same two classes, same head; only the input changes</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="train on domain 1, then 2" times={[0.8, 2.4, 4.2, 5.6, 6.8]} rows={[
        <>{'after 1:  d1 '}{D.naive[0][0]}{'/80,  d2 '}{D.naive[0][1]}{'/80'}</>,
        <>{'after 2:  d1 '}{sp(COL.red, `${D.naive[1][0]}/80`)}{',  d2 '}{D.naive[1][1]}{'/80'}</>,
        `d1 = ${n2(acc(D.naive[1][0]))}: every answer is flipped`,
        <>{'both at once:  '}{D.joint[0]}{'/80 and '}{D.joint[1]}{'/80'}</>,
        'so one net can hold both']} />
    </group>
  );
}
export function SettingsMovie() {
  return <Mv<F3> keys={['hand', 'bars', 'domain']} dur={{ hand: 8.4, bars: 7.6, domain: 8 }}
    cap={{ hand: '1 · One test point read two ways', bars: '2 · The same forgetting, three settings', domain: '3 · Domain-incremental: the inputs change, the classes do not' }}
    names={{ hand: '1 one point', bars: '2 three settings', domain: '3 domain shift' }} render={(k) => (k === 'hand' ? <F3Hand /> : k === 'bars' ? <F3Bars /> : <F3Domain />)} />;
}
