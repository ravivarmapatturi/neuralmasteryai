/**
 * Bandit story movies, part 3: contextual bandits, non-stationary arms, A/B test vs bandit, the closing board.
 * Every movie: the arithmetic on one concrete example, then the picture, then the general view. Numbers: bandStoryData.ts.
 */
import type { ReactNode } from 'react';
import { Axes, COL, CX, Dot, Label, Mv, Poly, R, Seg, StepCard, bx, by, hdur, n2, sp, timesFor, tt, useSceneTime, type Bx } from './BandKit';
import { POL_COL, POL_NAME } from './BandKit';
import {
  AB_REGRET, AB_SPLIT, ARM_COL, CK, CTX, CTX_BEST_AWARE, CTX_BEST_BLIND, CTX_BLIND, CTX_MEANS, DR, DRIFT_MEAN, DRIFT_NEW, DRIFT_TRACK, ETC, GAP, P, STY, SWAP, at, n2 as f2, sharePct,
} from './bandStoryData';

type Tone = 'slate' | 'blue' | 'teal' | 'amber' | 'violet' | 'green' | 'rose';
const frac = (v: number, d: number) => `${v}/${d}`;

/** a general line chart: series of [x, y] points drawn progressively */
function Lines({ series, xmax, ymax, title, xl, xt, yt, vline, rows, tone, times }: {
  series: { name: string; color: string; xy: [number, number][] }[]; xmax: number; ymax: number; title: string; xl: string; xt: number[]; yt: number[]; vline?: number; rows: ReactNode[]; tone: Tone; times?: number[];
}) {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, xmax], yr: [0, ymax] }, p = tt(t, 0.5, 5);
  return (
    <group>
      <Axes b={b} title={title} xl={xl} xt={xt} yt={yt} ts={0.1}>
        {vline !== undefined && <Seg a={[bx(b, vline), b.y0]} b={[bx(b, vline), b.y0 + b.h]} color={COL.slate} width={1.2} dashed />}
        {series.map((s) => {
          const m = Math.max(2, Math.floor(p * s.xy.length));
          return (
            <group key={s.name}>
              <Poly b={b} xy={s.xy.slice(0, m)} color={s.color} width={3} />
              <Label position={[b.x0 + 0.25, b.y0 + b.h - 0.17 - series.indexOf(s) * 0.2, 0.1]} size={0.1} color={s.color} anchorX="left">{`— ${s.name}`}</Label>
            </group>
          );
        })}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone={tone} title={title} {...(times ? { times } : { from: 0.6, gap: 0.9 })} rows={rows} />
    </group>
  );
}

/** grouped bars: items = [x centre, value, colour, label] inside a value axis 0..1 */
function Bars({ items, title, ymax = 1, yt = [0, 0.5, 1], x1 = 6, extra }: { items: { x: number; v: number; color: string; label: string; v2?: number }[]; title: string; ymax?: number; yt?: number[]; x1?: number; extra?: ReactNode }) {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, x1], yr: [0, ymax] };
  return (
    <Axes b={b} title={title} yt={yt} ts={0.1}>
      {items.map((it, i) => {
        const g = tt(t, 0.4 + i * 0.3, 1.2 + i * 0.3), h = (by(b, it.v) - b.y0) * g;
        return (
          <group key={i}>
            <R x={bx(b, it.x) - 0.3} y={b.y0} w={0.6} h={Math.max(0.004, h)} color={it.color} opacity={0.7} z={0.05} />
            {it.v2 !== undefined && <R x={bx(b, it.x) - 0.3} y={b.y0 + h} w={0.6} h={(by(b, it.v + it.v2) - by(b, it.v)) * g} color="#a78bfa" opacity={0.55} z={0.05} />}
            <Label position={[bx(b, it.x), b.y0 + h + (it.v2 !== undefined ? (by(b, it.v + it.v2) - by(b, it.v)) * g : 0) + 0.14, 0.1]} size={0.11} color={COL.ink}>{n2(it.v + (it.v2 ?? 0))}</Label>
            <Label position={[bx(b, it.x), b.y0 - 0.17, 0.1]} size={0.1} color={COL.slate}>{it.label}</Label>
          </group>
        );
      })}
      {extra}
    </Axes>
  );
}

/* ================= 9. contextual ================= */
type K9 = 'hand' | 'pic' | 'gen';
function CtxHand() {
  const t = useSceneTime(), times = timesFor(10, 0.5, 0.8), sh = (k: number) => t >= times[k];
  const { fan, cook, th, A, b } = CTX, big = sh(8);
  const items = [
    { x: 1.2, v: sh(6) ? fan.mean : 0, v2: sh(6) ? fan.bonus : 0, color: '#2563eb', label: 'fan (1, 0)' },
    { x: 3.6, v: sh(8) ? cook.mean : 0, v2: sh(8) ? cook.bonus : 0, color: '#d97706', label: 'cook (0, 1)' },
  ];
  return (
    <group>
      <Bars items={items} title="LinUCB score for this article: mean (colour) + bonus (violet)" ymax={1.5} yt={[0, 0.5, 1, 1.5]} x1={4.8} />
      {big && <Label position={[-2.2, -1.75, 0.1]} size={0.12} color={COL.org}>the cook is the more uncertain user, so the bonus is larger</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="LinUCB for one article, by hand" times={times} rows={[
        'contexts: fan x=(1,0), cook x=(0,1)', `seen: ${CTX.obs.map((o) => `${o.x[0] ? 'fan' : 'cook'} r=${o.r}`).join(', ')}`, `A = I + Σ x xᵀ = diag(${A.join(', ')})`, `b = Σ r x = (${b.join(', ')})`,
        `θ = A⁻¹b = (${frac(b[0], A[0])}, ${frac(b[1], A[1])}) = (${n2(th[0])}, ${n2(th[1])})`, 'score = xᵀθ + α√(xᵀA⁻¹x), α = 1', `fan: ${n2(fan.mean)} + √(1/${A[0]}) = ${n2(fan.total)}`, `  bonus ${n2(fan.bonus)}`, `cook: ${n2(cook.mean)} + √(1/${A[1]}) = ${n2(cook.total)}`, <>one article, scored per user</>]} />
    </group>
  );
}
function CtxPic() {
  const items = [0, 1].flatMap((c) => [0, 1, 2].map((a) => ({ x: c * 3.3 + a * 0.9 + 0.7, v: CTX_MEANS[c][a], color: ARM_COL[a], label: `${['fan', 'cook'][c]} a${a + 1}` })));
  const best = CTX_MEANS.map((m) => m.indexOf(Math.max(...m)));
  return (
    <group>
      <Bars items={items} title="true click rate of each article, per user type" x1={6.6} />
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="the best article depends on who" from={0.6} gap={0.9} rows={[
        `fan: ${CTX_MEANS[0].map((v) => n2(v)).join(', ')} → article ${best[0] + 1}`, `cook: ${CTX_MEANS[1].map((v) => n2(v)).join(', ')} → article ${best[1] + 1}`, `ignore the user, half and half:`, `averages ${CTX_BLIND.map((v) => n2(v)).join(', ')}`, `best single article: ${n2(CTX_BEST_BLIND)}`, <>{sp(COL.vio, 'the same arms, a different winner per context')}</>]} />
    </group>
  );
}
function CtxGen() {
  const items = [{ x: 1, v: CTX_BEST_BLIND, color: '#94a3b8', label: 'ignore context' }, { x: 3, v: CTX_BEST_AWARE, color: '#16a34a', label: 'use context' }, { x: 5, v: CTX_BEST_AWARE - CTX_BEST_BLIND, color: '#dc2626', label: 'lost per round' }];
  return (
    <group>
      <Bars items={items} title="best achievable click rate per round" x1={6} />
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="why context pays" from={0.6} gap={0.9} rows={[
        `no context: ${n2(CTX_BEST_BLIND)} per round`, `with context: (${n2(Math.max(...CTX_MEANS[0]))} + ${n2(Math.max(...CTX_MEANS[1]))}) / 2 = ${n2(CTX_BEST_AWARE)}`, `gap ${n2(CTX_BEST_AWARE - CTX_BEST_BLIND)} per round, forever`, `over 1000 rounds: ${f2((CTX_BEST_AWARE - CTX_BEST_BLIND) * 1000, 0)} clicks`, <>θ per arm, A grows with data</>, 'the action does not change the next context']} />
    </group>
  );
}
export function ContextMovie() {
  return <Mv<K9> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(10, 2.4), pic: hdur(6, 3), gen: hdur(6, 3) }}
    cap={{ hand: '1 · A score per user from a few past rewards', pic: '2 · The winner changes with the user', gen: '3 · What ignoring the user costs' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <CtxHand /> : k === 'pic' ? <CtxPic /> : <CtxGen />)} />;
}

/* ================= 10. non-stationary ================= */
type K10 = 'hand' | 'pic' | 'gen';
function DriftHand() {
  const t = useSceneTime(), times = timesFor(9, 0.5, 0.85), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [100, 103], yr: [0, 0.7] };
  const k = times.slice(2, 5).filter((tm) => t >= tm).length;
  const pa: [number, number][] = [[100, DRIFT_MEAN] as [number, number], ...STY.map((s, i) => [101 + i, s.avg] as [number, number])].slice(0, k + 1);
  const pc: [number, number][] = [[100, DRIFT_MEAN] as [number, number], ...STY.map((s, i) => [101 + i, s.con] as [number, number])].slice(0, k + 1);
  return (
    <group>
      <Axes b={b} title="Q of arm 3 after the mean falls to 0.2" xl="pull number n of arm 3" xt={[100, 101, 102, 103]} yt={[0, 0.2, 0.4, 0.6]} ts={0.11}>
        <Seg a={[bx(b, 100), by(b, DRIFT_NEW)]} b={[bx(b, 103), by(b, DRIFT_NEW)]} color={COL.ink} width={1.3} dashed />
        <Poly b={b} xy={pa} color={COL.blu} width={3} /><Poly b={b} xy={pc} color={COL.org} width={3} />
        <Label position={[bx(b, 103) - 0.05, by(b, STY[2].avg) + 0.16, 0.1]} size={0.11} color={COL.blu} anchorX="right">{`1/n: ${n2(STY[2].avg)}`}</Label>
        <Label position={[bx(b, 103) - 0.05, by(b, STY[2].con) - 0.2, 0.1]} size={0.11} color={COL.org} anchorX="right">{`α = 0.1: ${n2(STY[2].con)}`}</Label>
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="three bad pulls, two step sizes" times={times} rows={[
        `Q = ${n2(DRIFT_MEAN)} after 100 pulls; mean drops to 0.2`, 'next three pulls pay r = 0, 0, 0', ...STY.map((s, i) => { const p = i ? STY[i - 1].avg : DRIFT_MEAN; return `1/n: n=${101 + i}  ${f2(p, 3)}+(0−${f2(p, 3)})/${101 + i} = ${f2(s.avg, 3)}`; }),
        ...STY.slice(0, 2).map((s, i) => { const p = i ? STY[i - 1].con : DRIFT_MEAN; return `α=0.1: ${f2(p, 3)}+0.1(0−${f2(p, 3)}) = ${f2(s.con, 3)}`; }), <>after 3: {sp(COL.blu, f2(STY[2].avg, 3))} vs {sp(COL.org, f2(STY[2].con, 3))} (truth 0.2)</>]} />
    </group>
  );
}
function DriftPic() {
  const D = DRIFT_TRACK, pts = (a: number[]) => a.map((v, i) => [i + 1, v] as [number, number]);
  return <Lines series={[{ name: 'sample average (1/n)', color: COL.blu, xy: pts(D.avg) }, { name: 'constant α = 0.1', color: COL.org, xy: pts(D.con) }]} xmax={D.N} ymax={1} title="one arm, mean 0.6 then 0.2 at pull 150" xl="pull number n of this arm" xt={[0, 100, 150, 200, 300]} yt={[0, 0.5, 1]} vline={D.CH} tone="amber"
    rows={[`at n=150: 1/n says ${n2(D.avg[149])}, α says ${n2(D.con[149])}`, `at n=200: ${n2(D.avg[199])} vs ${n2(D.con[199])}`, `at n=300: ${n2(D.avg[299])} vs ${n2(D.con[299])}`, 'truth after 150: 0.2', <>{sp(COL.blu, '1/n averages old and new together')}</>, <>{sp(COL.org, 'α = 0.1 forgets old rewards')}</>]} />;
}
function DriftGen() {
  const xy = (c: number[]) => CK.map((t, j) => [t, c[j]] as [number, number]);
  return <Lines series={[{ name: 'step 1/n', color: COL.blu, xy: xy(DR.one_over_n) }, { name: 'step 0.1', color: COL.org, xy: xy(DR.alpha01) }]} xmax={1000} ymax={140} title="ε-greedy when best and worst swap at t=500" xl="pull number t" xt={[0, 250, 500, 750, 1000]} yt={[0, 50, 100]} vline={SWAP} tone="amber"
    rows={[`regret at t=500: ${f2(at(DR.one_over_n, 500), 1)} vs ${f2(at(DR.alpha01, 500), 1)}`, `regret at t=1000: ${f2(at(DR.one_over_n, 1000), 1)} vs ${f2(at(DR.alpha01, 1000), 1)}`, '200 seeded runs each, ε = 0.1', 'regret is against the best arm of the moment', <>{sp(COL.org, 'the constant step pays a little before, wins after')}</>]} />;
}
export function DriftMovie() {
  return <Mv<K10> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(9, 2.4), pic: hdur(6, 3.6), gen: hdur(5, 3.8) }}
    cap={{ hand: '1 · The world changes: which estimate notices?', pic: '2 · One arm over 300 pulls', gen: '3 · 200 runs of a drifting bandit' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <DriftHand /> : k === 'pic' ? <DriftPic /> : <DriftGen />)} />;
}

/* ================= 11. A/B vs bandit ================= */
type K11 = 'hand' | 'pic' | 'gen';
const ABI = [
  { name: 'even split', v: AB_REGRET, color: '#94a3b8' }, { name: 'test, commit', v: ETC.regret, color: '#7c3aed' },
  { name: 'ε = 0.1', v: at(P.eps01.mean, 1000), color: POL_COL.eps01 }, { name: 'UCB', v: at(P.ucb.mean, 1000), color: POL_COL.ucb }, { name: 'Thompson', v: at(P.ts.mean, 1000), color: POL_COL.ts },
];
function AbBars({ upto }: { upto: number }) {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, 5], yr: [0, 150] };
  return (
    <Axes b={b} title="regret after 1000 pulls" yt={[0, 50, 100, 150]} ts={0.1}>
      {ABI.slice(0, upto).map((it, i) => {
        const h = (by(b, it.v) - b.y0) * tt(t, 0.4 + i * 0.4, 1.4 + i * 0.4);
        return (
          <group key={i}>
            <R x={bx(b, i + 0.5) - 0.38} y={b.y0} w={0.76} h={Math.max(0.004, h)} color={it.color} opacity={0.75} z={0.05} />
            <Label position={[bx(b, i + 0.5), b.y0 + h + 0.14, 0.1]} size={0.11} color={COL.ink}>{f2(it.v, 1)}</Label>
            <Label position={[bx(b, i + 0.5), b.y0 - 0.17, 0.1]} size={0.09} color={COL.slate}>{it.name}</Label>
          </group>
        );
      })}
    </Axes>
  );
}
function AbHand() {
  return (
    <group>
      <AbBars upto={2} />
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="the cost of testing, by hand" from={0.5} gap={0.85} rows={[
        `A/B: split 1000 pulls ${AB_SPLIT.join(', ')}`, `regret = ${f2(GAP[0], 1)}×${AB_SPLIT[0]} + ${f2(GAP[1], 1)}×${AB_SPLIT[1]} + 0×${AB_SPLIT[2]}`, `= ${f2(GAP[0] * AB_SPLIT[0], 1)} + ${f2(GAP[1] * AB_SPLIT[1], 1)} = ${f2(AB_REGRET, 1)}`,
        `test 100 each, then commit:`, `test phase: (0.3+0.1+0)×100 = ${f2(ETC.test, 0)}`, `winner wrong in ${sharePct(ETC.wrong)}% of ${ETC.N} runs`, `then 700 pulls × its gap`, <>average total {sp(COL.vio, f2(ETC.regret, 1))}</>]} />
    </group>
  );
}
function AbPic() {
  return (
    <group>
      <AbBars upto={5} />
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="same 1000 pulls, five plans" from={0.6} gap={0.9} rows={[...ABI.map((i) => `${i.name}: ${f2(i.v, 1)}`), <>{sp(COL.vio, 'a bandit stops testing losers early')}</>]} />
    </group>
  );
}
function AbGen() {
  const m = (GAP[0] + GAP[1] + GAP[2]) / 3, xy = CK.map((t) => [t, m * t] as [number, number]), ts = CK.map((t, j) => [t, P.ts.mean[j]] as [number, number]);
  return <Lines series={[{ name: 'even split', color: '#64748b', xy }, { name: 'Thompson', color: POL_COL.ts, xy: ts }]} xmax={1000} ymax={140} title="regret while running" xl="pull number t" xt={[0, 250, 500, 750, 1000]} yt={[0, 50, 100]} tone="violet"
    rows={[`even split loses ${f2(m, 4)} per pull`, `t=100: ${f2(m * 100, 1)} vs ${f2(at(P.ts.mean, 100), 1)} (Thompson)`, `t=1000: ${f2(m * 1000, 1)} vs ${f2(at(P.ts.mean, 1000), 1)}`, 'A/B: clean comparison, fixed horizon', 'bandit: earns while learning, a biased tally', <>{sp(COL.vio, 'testing a decision vs running a decision')}</>]} />;
}
export function AbMovie() {
  return <Mv<K11> keys={['hand', 'pic', 'gen']} dur={{ hand: hdur(8, 2.4), pic: hdur(6, 3.4), gen: hdur(6, 3.8) }}
    cap={{ hand: '1 · What an even test costs vs a short test', pic: '2 · Five plans for the same 1000 pulls', gen: '3 · Regret over time: even split vs bandit' }}
    names={{ hand: '1 by hand', pic: '2 the picture', gen: '3 the general view' }} render={(k) => (k === 'hand' ? <AbHand /> : k === 'pic' ? <AbPic /> : <AbGen />)} />;
}

/* ================= 12. board ================= */
type K12 = 'regret' | 'arm3';
const KEYS = ['greedy', 'eps01', 'ucb', 'ts'] as const;
function BoardScene({ k }: { k: K12 }) {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.9, xr: [0, 4], yr: [0, k === 'regret' ? 100 : 1] };
  return (
    <group>
      <Axes b={b} title={k === 'regret' ? 'average regret after 1000 pulls' : 'share of pulls on the best arm (arm 3)'} yt={k === 'regret' ? [0, 25, 50, 75, 100] : [0, 0.5, 1]} ts={0.1}>
        {KEYS.map((key, i) => {
          const v = k === 'regret' ? at(P[key].mean, 1000) : P[key].share[2], h = (by(b, v) - b.y0) * tt(t, 0.4 + i * 0.4, 1.4 + i * 0.4);
          return (
            <group key={key}>
              <R x={bx(b, i + 0.5) - 0.4} y={b.y0} w={0.8} h={Math.max(0.004, h)} color={POL_COL[key]} opacity={0.75} z={0.05} />
              <Label position={[bx(b, i + 0.5), b.y0 + h + 0.14, 0.1]} size={0.12} color={COL.ink}>{k === 'regret' ? f2(v, 1) : `${sharePct(v)}%`}</Label>
              <Label position={[bx(b, i + 0.5), b.y0 - 0.17, 0.1]} size={0.11} color={COL.slate}>{POL_NAME[key]}</Label>
            </group>
          );
        })}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="slate" title={k === 'regret' ? 'the scoreboard' : 'who found the best arm'} from={0.6} gap={0.9} rows={k === 'regret'
        ? [...KEYS.map((key) => `${POL_NAME[key]}: ${f2(at(P[key].mean, 1000), 1)}`), `t=100: ${KEYS.map((key) => f2(at(P[key].mean, 100), 1)).join(' / ')}`, '200 seeded runs each']
        : [...KEYS.map((key) => `${POL_NAME[key]}: ${sharePct(P[key].share[2])}%, stuck ${sharePct(P[key].stuck)}%`), 'stuck = arm 3 got < 10% of pulls', 'arms: true means 0.3, 0.5, 0.6']} />
    </group>
  );
}
export function BoardMovie() {
  return <Mv<K12> keys={['regret', 'arm3']} dur={{ regret: hdur(6, 3), arm3: hdur(6, 3) }}
    cap={{ regret: '1 · Average regret, four policies', arm3: '2 · Who found the best arm' }}
    names={{ regret: '1 regret', arm3: '2 best arm share' }} render={(k) => <BoardScene k={k} />} />;
}
void ARM_COL; void Dot; void CTX;
