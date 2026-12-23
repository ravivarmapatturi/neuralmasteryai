/**
 * Continual-learning story movies, part 2: replay, the EWC penalty by hand, the Fisher numbers of the real network.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: contStoryData.ts.
 */
import { Arr, Axes, BarV, Clip, CX, Dot, Label, Land, LB, Mv, Outline, R, Seg, StepCard, COL, bx, by, sp, toS, tt, useSceneTime, type Bx } from './ContKit';
import { EH, END, LA, LB as LBf, PATH, R as RUN, RH, RK, STEPS, TA, TH0, acc, closed, n2, n3, th1, REPLAY_K, REPLAY_W, MATS, NTEST } from './contStoryData';

const e1 = (v: number) => { const s = v.toExponential(1); return s.replace('e-', ' × 10⁻').replace('e+', ' × 10').replace('-', '−'); };

/* ================= 4. replay ================= */
type F4 = 'hand' | 'path' | 'buffer';
function F4Hand() {
  const t = useSceneTime(), k = 0.8, th = RH.th;
  const arr = (v: P, c: string, w: number, at: number, from = th) => t >= at && <Arr a={toS(LB, from)} b={toS(LB, [from[0] - k * v[0], from[1] - k * v[1]])} color={c} width={w} />;
  return (
    <group>
      <Land>
        <Clip b={LB} pts={PATH.naive.slice(0, RK + 1)} color="#94a3b8" width={2} />
        <Dot p={toS(LB, th)} r={0.08} color={COL.ink} z={0.15} />
        {arr(RH.b, COL.red, 3, 4.6)}
        {arr(RH.wa, COL.grn, 3, 5.8)}
        {arr(RH.tot, COL.ink, 3.6, 7.0)}
      </Land>
      <Label position={[-1.2, -2.15, 0.1]} size={0.11} color={COL.slate}>arrows show minus the gradient, where each term would push the weights</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="one step with a replay buffer" times={[0.4, 1.3, 2.2, 3.1, 4.0, 5.2, 6.4, 7.6]} rows={[
        `θ after 10 steps on B = (${n2(th[0])}, ${n2(th[1])})`,
        <>{sp(COL.red, `∇L_B = (${n2(RH.b[0])}, ${n2(RH.b[1])})`)}</>,
        `∇L_A = (4×${n2(th[0] - 1)}, 0.05×${n2(th[1] - 1)})`,
        `     = (${n2(RH.a[0])}, ${n2(RH.a[1])})`,
        <>{sp(COL.grn, `× ${REPLAY_W} = (${n2(RH.wa[0])}, ${n2(RH.wa[1])})`)}</>,
        `sum = (${n2(RH.tot[0])}, ${n2(RH.tot[1])})`,
        `θ₁ step: plain ${n3(RH.nxtNaive[0] - th[0])}, replay ${n3(RH.nxtReplay[0] - th[0])}`,
        <>{sp(COL.grn, 'the buffer turns θ₁ back toward A')}</>]} />
    </group>
  );
}
type P = [number, number];
function F4Path() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(tt(t, 0.6, 5.2) * STEPS) + 1);
  return (
    <group>
      <Land>
        <Clip b={LB} pts={PATH.naive.slice(0, n)} color={COL.red} width={2.6} />
        <Clip b={LB} pts={PATH.replay.slice(0, n)} color={COL.grn} width={3.2} />
        <Dot p={toS(LB, PATH.naive[n - 1])} r={0.08} color={COL.red} z={0.15} />
        <Dot p={toS(LB, PATH.replay[n - 1])} r={0.08} color={COL.grn} z={0.15} />
      </Land>
      <Label position={[-1.9, -2.15, 0.1]} size={0.12} color={COL.slate}>red: plain training    green: replay at weight 0.25</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="after 150 steps" times={[0.6, 1.8, 3.0, 5.4, 6.4]} rows={[
        <>{sp(COL.red, 'plain ')}{`θ = (${n2(END.naive[0])}, ${n2(END.naive[1])})`}</>,
        `       L_A = ${n3(LA(END.naive))}   L_B = ${n3(LBf(END.naive))}`,
        <>{sp(COL.grn, 'replay')}{` θ = (${n2(END.replay[0])}, ${n2(END.replay[1])})`}</>,
        `       L_A = ${n3(LA(END.replay))}   L_B = ${n3(LBf(END.replay))}`,
        'a different point on the trade-off']} />
    </group>
  );
}
const BB: Bx = { x0: -4.6, y0: -1.5, w: 5.3, h: 3.0, xr: [0, 6], yr: [0, 1.2] };
function F4Buffer() {
  const t = useSceneTime(), g = tt(t, 3.4, 5.0), M = MATS.replay.cil;
  return (
    <group>
      <Axes b={BB} title="old tasks after training A, B, C, against buffer size" xl="stored examples per old class" xt={[]} yt={[0, 0.5, 1]} ts={0.11}>
        {RUN.replay.map((r, i) => (
          <group key={r.k}>
            <BarV x={bx(BB, i + 0.3)} y0={BB.y0} w={0.36} h={acc(r.m.cil[2][0]) * BB.h / 1.2 * g} color="#d97706" />
            <BarV x={bx(BB, i + 0.7)} y0={BB.y0} w={0.36} h={acc(r.m.cil[2][1]) * BB.h / 1.2 * g} color="#0d9488" />
            {g > 0.9 && <Label position={[bx(BB, i + 0.3), BB.y0 + acc(r.m.cil[2][0]) * BB.h / 1.2 + 0.13, 0.1]} size={0.1} color={COL.ink}>{n2(acc(r.m.cil[2][0]))}</Label>}
            {g > 0.9 && <Label position={[bx(BB, i + 0.7), BB.y0 + acc(r.m.cil[2][1]) * BB.h / 1.2 + 0.13, 0.1]} size={0.1} color={COL.ink}>{n2(acc(r.m.cil[2][1]))}</Label>}
            <Label position={[bx(BB, i + 0.5), BB.y0 - 0.2, 0.1]} size={0.12} color={COL.slate}>{String(r.k)}</Label>
          </group>
        ))}
      </Axes>
      <Label position={[-3.9, 1.95, 0.1]} size={0.12} color="#d97706">■ task A</Label>
      <Label position={[-2.7, 1.95, 0.1]} size={0.12} color="#0d9488">■ task B</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title={`buffer of ${REPLAY_K} per class`} times={[0.5, 1.4, 2.3, 5.2, 6.2]} rows={[
        `${REPLAY_K} per class × 4 old classes = ${REPLAY_K * 4}`,
        `${REPLAY_K * 4} of the 240 examples = ${Math.round(((REPLAY_K * 4) / 240) * 100)}%`,
        `each step: 40 new + ${REPLAY_K * 4} stored = ${40 + REPLAY_K * 4}`,
        <>{`A after C: ${n2(acc(RUN.naive.cil[2][0]))} → `}{sp(COL.grn, n2(acc(M[2][0])))}{` (${M[2][0]}/${NTEST})`}</>,
        <>{`B after C: ${n2(acc(RUN.naive.cil[2][1]))} → `}{sp(COL.grn, n2(acc(M[2][1])))}{` (${M[2][1]}/${NTEST})`}</>]} />
    </group>
  );
}
export function ReplayMovie() {
  return <Mv<F4> keys={['hand', 'path', 'buffer']} dur={{ hand: 9.4, path: 8, buffer: 8 }}
    cap={{ hand: '1 · One step: B’s gradient plus a quarter of A’s', path: '2 · Where the weights end up', buffer: '3 · In the real network: more stored examples, less forgetting' }}
    names={{ hand: '1 one step', path: '2 the path', buffer: '3 real network' }} render={(k) => (k === 'hand' ? <F4Hand /> : k === 'path' ? <F4Path /> : <F4Buffer />)} />;
}

/* ================= 5. the EWC penalty by hand ================= */
type F5 = 'hand' | 'path';
function F5Hand() {
  const t = useSceneTime(), c = toS(LB, TH0), m = toS(LB, [TH0[0], th1[1]]), p = toS(LB, th1);
  return (
    <group>
      <Land labels={false}>
        <Dot p={c} r={0.08} color={COL.amb} z={0.15} />
        <Label position={[c[0] + 0.1, c[1] + 0.18, 0.12]} size={0.11} color={COL.amb} anchorX="left">θ* (after A)</Label>
        <Dot p={p} r={0.08} color={COL.red} z={0.15} />
        {t >= 3.4 && <Seg a={p} b={m} color={COL.red} width={6} z={0.12} />}
        {t >= 3.4 && <Label position={[(p[0] + m[0]) / 2, p[1] - 0.2, 0.12]} size={0.11} color={COL.red}>stiff: F = 4</Label>}
        {t >= 5.0 && <Seg a={m} b={c} color={COL.blu} width={1.4} z={0.12} />}
        {t >= 5.0 && <Label position={[m[0] + 0.1, (m[1] + c[1]) / 2, 0.12]} size={0.11} color={COL.blu} anchorX="left">soft: F = 0.05</Label>}
      </Land>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="the EWC penalty, worked by hand" times={[0.4, 1.3, 2.3, 3.4, 5.0, 6.0, 7.0, 7.9]} rows={[
        'F = A’s curvature = (4, 0.05),  λ = 1',
        `θ − θ* = (${n3(th1[0])} − 1, ${n3(th1[1])} − 1)`,
        `       = (${n3(EH.d[0])}, ${n3(EH.d[1])})`,
        <>{`term 1 = ½×4×(${n3(EH.d[0])})² = `}{sp(COL.red, n3(EH.t[0]))}</>,
        <>{`term 2 = ½×0.05×(${n3(EH.d[1])})² = `}{sp(COL.blu, n3(EH.t[1]))}</>,
        `penalty = ${n3(EH.t[0])} + ${n3(EH.t[1])} = ${n3(EH.pen)}`,
        `pull-back = λF(θ − θ*) = (${n3(EH.pull[0])}, ${n3(EH.pull[1])})`,
        `θ₁'s spring is ${TA.h[0] / TA.h[1]}× stiffer than θ₂'s`]} />
    </group>
  );
}
function F5Path() {
  const t = useSceneTime(), n = Math.max(2, Math.floor(tt(t, 0.6, 5.2) * STEPS) + 1), c1 = closed(1);
  return (
    <group>
      <Land>
        <Clip b={LB} pts={PATH.naive.slice(0, n)} color={COL.red} width={2.6} />
        <Clip b={LB} pts={PATH.ewc.slice(0, n)} color={COL.blu} width={3.2} />
        <Dot p={toS(LB, PATH.naive[n - 1])} r={0.08} color={COL.red} z={0.15} />
        <Dot p={toS(LB, PATH.ewc[n - 1])} r={0.08} color={COL.blu} z={0.15} />
        {t >= 5.6 && <Outline x={bx(LB, c1[0]) - 0.1} y={by(LB, c1[1]) - 0.1} w={0.2} h={0.2} color={COL.vio} width={2} z={0.16} />}
      </Land>
      <Label position={[-1.9, -2.15, 0.1]} size={0.12} color={COL.slate}>red: plain    blue: EWC    square: A and B together</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="after 150 steps" times={[0.6, 1.8, 3.2, 5.6, 6.6]} rows={[
        <>{sp(COL.blu, 'EWC ')}{`θ = (${n2(END.ewc[0])}, ${n2(END.ewc[1])})`}</>,
        `     L_A = ${n3(LA(END.ewc))}   L_B = ${n3(LBf(END.ewc))}`,
        <>{sp(COL.red, 'plain')}{` L_A = ${n3(LA(END.naive))}   L_B = ${n3(LBf(END.naive))}`}</>,
        <>{sp(COL.vio, 'together')}{` θ = (${n2(c1[0])}, ${n2(c1[1])})`}</>,
        'for bowls the penalty is exact']} />
    </group>
  );
}
export function EwcHandMovie() {
  return <Mv<F5> keys={['hand', 'path']} dur={{ hand: 9.4, path: 8 }}
    cap={{ hand: '1 · The penalty at one point, term by term', path: '2 · Plain training against EWC' }}
    names={{ hand: '1 the penalty', path: '2 the paths' }} render={(k) => (k === 'hand' ? <F5Hand /> : <F5Path />)} />;
}

/* ================= 6. the Fisher numbers of the real network ================= */
type F6 = 'hand' | 'bars';
const NL = (x: number, y: number, lo = -1, hi = 1) => ({ x, y, lo, hi, w: 4.6 });
function Num({ L, star, now, color, name, show, F }: { L: ReturnType<typeof NL>; star: number; now: number; color: string; name: string; show: number; F: number }) {
  const px = (v: number) => L.x + ((v - L.lo) / (L.hi - L.lo)) * L.w, wd = Math.max(1.2, Math.min(7, 2 + Math.log10(F + 1e-9) * 1.2 + 6));
  return (
    <group>
      <Label position={[L.x, L.y + 0.72, 0.1]} size={0.12} color={COL.ink} anchorX="left">{`${name}   F = ${F >= 0.001 ? n3(F) : e1(F)}`}</Label>
      <R x={L.x} y={L.y - 0.01} w={L.w} h={0.02} color="#94a3b8" z={0.04} />
      <Dot p={[px(star), L.y]} r={0.09} color={COL.amb} z={0.15} />
      <Label position={[px(star), L.y - 0.28, 0.1]} size={0.1} color={COL.amb}>{`after A ${n2(star)}`}</Label>
      {show > 0.02 && <Seg a={[px(star), L.y + 0.12]} b={[px(star + (now - star) * show), L.y + 0.12]} color={color} width={wd} z={0.12} />}
      {show > 0.02 && <Dot p={[px(star + (now - star) * show), L.y]} r={0.09} color={COL.red} z={0.16} />}
      {show > 0.98 && <Label position={[px(now), L.y + 0.42, 0.1]} size={0.1} color={COL.red}>{`after B ${n2(now)}`}</Label>}
    </group>
  );
}
function F6Hand() {
  const t = useSceneTime(), [a, b] = RUN.fisher.ex, big = a.big, lam = RUN.bestLam, dA = a.now - a.star, dB = b.now - b.star;
  const penA = 0.5 * lam * a.F * dA ** 2, penB = 0.5 * lam * b.F * dB ** 2;
  return (
    <group>
      <Label position={[-2.4, 1.75, 0.1]} size={0.13} color={COL.slate}>two weights of the real network; spring thickness is how much A needs each</Label>
      <Num L={NL(-4.7, 0.7)} star={a.star} now={a.now} color={COL.red} name={a.name} show={tt(t, 6.6, 7.8)} F={a.F} />
      <Num L={NL(-4.7, -0.6)} star={b.star} now={b.now} color={COL.blu} name={b.name} show={tt(t, 8.6, 9.6)} F={b.F} />
      <StepCard position={[CX, 0.05, 0]} tone="rose" title="Fisher F of one weight, by hand" times={[0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 6.2, 8.3, 9.4]} rows={[
        `F = mean over A's ${RUN.fisher.nEx} examples of g²`,
        `g = ∂ log p / ∂θ,   weight ${a.name}`,
        `g² = ${n2(big[0].g)}² = ${n2(big[0].g ** 2)},  ${n2(big[1].g)}² = ${n2(big[1].g ** 2)}`,
        `     ${n3(big[2].g)}² = ${n3(big[2].g ** 2)},  ${n3(big[3].g)}² = ${n3(big[3].g ** 2)}`,
        `the other ${RUN.fisher.nEx - 4} add up to ${n3(a.sumRest)}`,
        <>{`F = ${n3(a.sumSq)} / ${RUN.fisher.nEx} = `}{sp(COL.red, n3(a.F))}</>,
        `drift ${n3(a.now)} − (${n3(a.star)}) = ${n3(dA)}`,
        `penalty = ½×${lam}×${n3(a.F)}×${n3(dA)}² = ${n2(penA)}`,
        <>{`${b.name}: F = ${e1(b.F)} → penalty `}{sp(COL.blu, e1(penB))}</>]} />
    </group>
  );
}
const FB: Bx = { x0: -4.6, y0: -1.4, w: 5.4, h: 2.9, xr: [0, 40], yr: [0, 0.2] };
function F6Bars() {
  const t = useSceneTime(), g = tt(t, 0.6, 2.4), S = RUN.sortedF, tot = RUN.fisher.sumF, top10 = S.slice(0, 10).reduce((s, v) => s + v.F, 0), top40 = S.reduce((s, v) => s + v.F, 0);
  return (
    <group>
      <Axes b={FB} title="the 40 weights A cares most about (of 150)" xl="weights, most important first" xt={[]} yt={[0, 0.1, 0.2]} ts={0.11}>
        {S.map((s, i) => <BarV key={i} x={bx(FB, i + 0.5)} y0={FB.y0} w={0.11} h={Math.min(0.2, s.F) / 0.2 * FB.h * g} color={COL.red} />)}
      </Axes>
      <Label position={[-1.9, -2.0, 0.1]} size={0.12} color={COL.slate}>{`F is largest for a handful of weights; the rest of the net is nearly free`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="where A's importance sits" times={[0.8, 2.0, 3.2, 4.4, 5.4]} rows={[
        `all 150 weights: sum of F = ${n2(tot)}`,
        `top 10 carry ${n2(top10)} = ${Math.round((top10 / tot) * 100)}%`,
        `top 40 carry ${n2(top40)} = ${Math.round((top40 / tot) * 100)}%`,
        `the other 110 share ${Math.round((1 - top40 / tot) * 100)}%`,
        <>{sp(COL.red, 'EWC spends its springs on a few weights')}</>]} />
    </group>
  );
}
export function FisherMovie() {
  return <Mv<F6> keys={['hand', 'bars']} dur={{ hand: 11.2, bars: 7 }}
    cap={{ hand: '1 · Fisher F of one weight, and what it costs to move', bars: '2 · Which weights carry the importance' }}
    names={{ hand: '1 one weight', bars: '2 all weights' }} render={(k) => (k === 'hand' ? <F6Hand /> : <F6Bars />)} />;
}

