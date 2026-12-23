/**
 * Advanced-RL story movies, part 2: policy gradients, baselines, actor-critic, PPO clip.
 * Every movie: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: arlStoryData.ts.
 */
import { Arr, Axes, COL, Card, Dot, Label, LineChart, Node, Poly, R, Seg, Tri, VBars, bx, by, hdur, nPass, timesFor, tt, useSceneTime, type Bx } from './ArlKit';
import {
  AC, AC_RES, EPS_CLIP, G_ROUTE, GAMMA, PG, PG_ALPHA, PG_B, PG_CK, PG_EXACT0, PG_NOB, PG_RUNS, PG_SAMPLES, PG_VAR, PPO_ADV, PPO_CLIP30, PPO_DOWN, PPO_FREE, PPO_STOP, PPO_UP, ROUTE_NAME, f, f1, f3,
} from './arlStoryData';

const vec = (v: number[], d = 3) => `(${v.map((x) => f(x, d)).join(', ')})`;
const sg = (v: number, d = 2) => `${v >= 0 ? '+' : ''}${f(v, d)}`;

/* ================= 4. policy gradient ================= */
function PgHand() {
  const t = useSceneTime(), N = 9, n = nPass(t, timesFor(N)), b: Bx = { x0: -5.0, y0: -1.2, w: 5.2, h: 2.8, xr: [0, 1], yr: [0, 1] };
  const rows = [
    `at S pick a whole route: edge G=${f(G_ROUTE[0])}, top G=${f(G_ROUTE[1])}`,
    `logits θ = (0, 0)  →  π = (${f1(PG.pi[0])}, ${f1(PG.pi[1])})`,
    `sample (seed ${PG.seed}): ${ROUTE_NAME[PG.a]}, G = ${f(PG.G)}`,
    `∇logπ(a) = e_a − π = (${sg(PG.g[0], 1)}, ${sg(PG.g[1], 1)})`,
    `Δθ = α G ∇logπ = ${PG_ALPHA}×${f(PG.G)}×(${sg(PG.g[0], 1)}, ${sg(PG.g[1], 1)})`,
    `   = (${sg(PG.d[0], 3)}, ${sg(PG.d[1], 3)})`,
    `θ = (${f(PG.th2[0], 3)}, ${f(PG.th2[1], 3)})`,
    `π = (${f(PG.pi2[0])}, ${f(PG.pi2[1])})`,
    'a worse route was pushed UP: G > 0',
  ];
  const groups = [0, 1].map((a) => ({ label: ROUTE_NAME[a], vals: [PG.pi[a], n >= 8 ? PG.pi2[a] : NaN] }));
  return (
    <group>
      <VBars b={b} title="π over the two routes" groups={groups} cols={[COL.slate, COL.org]} yt={[0, 0.5, 1]} names={['before', 'after one update']} vs={0.12} />
      {n >= 3 && <Label position={[b.x0 + (b.w / 2) * 1.5, b.y0 - 0.42, 0.12]} size={0.12} color={COL.red}>▲ the sampled route</Label>}
      <Card title="REINFORCE, one sample" rows={rows} tone="amber" />
    </group>
  );
}
function PgPic() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.4, w: 6.5, h: 2.9, xr: [0, 24], yr: [-3.5, 3.5] }, m = Math.max(1, Math.ceil(tt(t, 0.4, 4.4) * 24));
  const rows = [
    'the push on the edge-route logit: G·∇logπ',
    `edge sampled: ${f(G_ROUTE[0])} × 0.5 = ${sg(G_ROUTE[0] * 0.5)}`,
    `top sampled: ${f(G_ROUTE[1])} × (−0.5) = ${sg(-G_ROUTE[1] * 0.5)}`,
    `exact mean: ½(${f(G_ROUTE[0] * 0.5)}) + ½(−${f(G_ROUTE[1] * 0.5)}) = ${sg(PG_EXACT0)}`,
    `running mean after ${PG_SAMPLES.length} draws: ${sg(PG_SAMPLES[PG_SAMPLES.length - 1].run)}`,
    `after ${PG.NS1} draws: ${sg(PG.sampled[0])}`,
    'one draw is noisy; the average is right',
  ];
  return (
    <group>
      <Axes b={b} title="single-sample gradients, one bar per draw" xl="draw" xt={[0, 6, 12, 18, 24]} yt={[-3, 0, 3]} ts={0.1}>
        <Seg a={[bx(b, 0), by(b, PG_EXACT0)]} b={[bx(b, 24), by(b, PG_EXACT0)]} color={COL.ink} width={1.6} dashed z={0.12} />
        {PG_SAMPLES.slice(0, m).map((s, i) => <R key={i} x={bx(b, i + 0.15)} y={s.g >= 0 ? by(b, 0) : by(b, s.g)} w={(b.w / 24) * 0.7} h={Math.abs(by(b, s.g) - by(b, 0))} color={s.a === 0 ? COL.blu : COL.amb} opacity={0.75} z={0.05} />)}
        <Poly b={b} xy={PG_SAMPLES.slice(0, m).map((s, i) => [i + 0.5, s.run] as [number, number])} color={COL.red} width={2.6} />
      </Axes>
      <Label position={[b.x0 + b.w / 2, b.y0 - 0.62, 0.12]} size={0.1} color={COL.slate}>blue = edge drawn · orange = top drawn · red = running mean · dashed = exact</Label>
      <Card title="the gradient is an average" rows={rows} tone="teal" />
    </group>
  );
}
function PgGen() {
  const b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.8, xr: [0, 300], yr: [0.4, 1] };
  const at = (c: number[], t: number) => c[PG_CK.indexOf(t)];
  const rows = [
    <>∇J = E[ ∇logπ(a) · G ]</>,
    `α = ${PG_ALPHA}, ${PG_RUNS} seeded runs, 300 updates`,
    `π(edge) after 50 updates: ${f(at(PG_NOB, 50))}`,
    `after 100: ${f(at(PG_NOB, 100))}`,
    `after 300: ${f(at(PG_NOB, 300))}`,
    'slow: both routes get pushed up',
  ];
  return (
    <group>
      <LineChart b={b} title="mean probability of the better route" xl="policy updates" xt={[0, 100, 200, 300]} yt={[0.5, 0.75, 1]} h0={1} lines={[{ name: 'plain REINFORCE', color: COL.amb, xy: PG_CK.map((c, i) => [c, PG_NOB[i]] as [number, number]) }]} />
      <Card title="learning by sampled gradients" rows={rows} tone="violet" />
    </group>
  );
}
export function PgMovie() {
  return <Tri dur={[hdur(9), hdur(7, 3.2), hdur(6, 3.2)]} caps={['1 · One sampled route, one update', '2 · Noisy draws, a correct average', '3 · 200 seeded runs: it works, slowly']} scenes={[<PgHand key="a" />, <PgPic key="b" />, <PgGen key="c" />]} />;
}

/* ================= 5. baseline and advantage ================= */
function BaseHand() {
  const t = useSceneTime(), N = 8, n = nPass(t, timesFor(N)), b: Bx = { x0: -5.0, y0: -1.2, w: 5.4, h: 2.8, xr: [0, 1], yr: [0, 1] };
  const rows = [
    `baseline b = V = ½×${f(G_ROUTE[0])} + ½×${f(G_ROUTE[1])}`,
    `b = ${f(PG.V)}`,
    `A = G − b = ${f(PG.G)} − ${f(PG.V)} = ${f(PG.A)}`,
    `same ∇logπ(top) = (${sg(PG.g[0], 1)}, ${sg(PG.g[1], 1)})`,
    `Δθ = ${PG_ALPHA}×(${f(PG.A)})×(${sg(PG.g[0], 1)}, ${sg(PG.g[1], 1)})`,
    `   = (${sg(PG.d2[0], 3)}, ${sg(PG.d2[1], 3)})`,
    `without b: top route 0.50 → ${f(PG.pi2[1])} (up)`,
    `with b: top route 0.50 → ${f(PG.pi3[1])} (down)`,
  ];
  const groups = [{ label: 'without baseline', vals: [PG.pi2[0], PG.pi2[1]] }, { label: 'with baseline', vals: [n >= 6 ? PG.pi3[0] : NaN, n >= 6 ? PG.pi3[1] : NaN] }];
  return (
    <group>
      <VBars b={b} title="π after the update on the same sample" groups={groups.map((g, i) => (i === 0 && n < 4 ? { ...g, vals: [NaN, NaN] } : g))} cols={[COL.blu, COL.amb]} yt={[0, 0.5, 1]} names={['edge route', 'top route']} vs={0.12} />
      <Card title="advantage = G − baseline" rows={rows} tone="green" />
    </group>
  );
}
function BasePic() {
  const ps = tt(useSceneTime(), 0.5, 2.0), b: Bx = { x0: -5.0, y0: -1.1, w: 5.8, h: 2.8, xr: [0, 1], yr: [0, 3] };
  const mid = PG_VAR[1];
  const rows = [
    'same average push with or without b',
    `π(edge) = 0.5: mean ${sg(mid.none.m)} both ways`,
    'spread (std) of one sample:',
    `  without b: ${f(mid.none.sd)}`,
    `  with b = V: ${f(mid.base.sd)}  (both draws agree)`,
    `π = 0.2: ${f(PG_VAR[0].none.sd)} against ${f(PG_VAR[0].base.sd)}`,
    'a baseline cuts noise, not the signal',
  ];
  return (
    <group>
      <VBars b={b} title="std of one gradient sample, exact" groups={PG_VAR.map((v) => ({ label: `π(edge) ${f(v.p0)}`, vals: [v.none.sd, v.base.sd] }))} cols={[COL.amb, COL.grn]} yt={[0, 1, 2, 3]} p={ps} names={['no baseline', 'baseline V']} vs={0.12} />
      <Card title="why the baseline helps" rows={rows} tone="teal" />
    </group>
  );
}
function BaseGen() {
  const b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.8, xr: [0, 300], yr: [0.4, 1] };
  const at = (c: number[], t: number) => f(c[PG_CK.indexOf(t)]);
  const first = (c: number[]) => { const i = c.findIndex((v) => v >= 0.9); return i < 0 ? 'not by 300' : `${PG_CK[i]}`; };
  const rows = [
    `${PG_RUNS} seeded runs, same seeds and α`,
    `after 50:  ${at(PG_NOB, 50)} → ${at(PG_B, 50)}`,
    `after 100: ${at(PG_NOB, 100)} → ${at(PG_B, 100)}`,
    `after 300: ${at(PG_NOB, 300)} → ${at(PG_B, 300)}`,
    `π ≥ 0.9 first seen by update: ${first(PG_NOB)} / ${first(PG_B)}`,
    'here each route has a fixed G: the mild case',
    'noisy returns widen the gap',
  ];
  return (
    <group>
      <LineChart b={b} title="mean probability of the better route" xl="policy updates" xt={[0, 100, 200, 300]} yt={[0.5, 0.75, 1]} h0={1} lines={[
        { name: 'no baseline', color: COL.amb, xy: PG_CK.map((c, i) => [c, PG_NOB[i]] as [number, number]) }, { name: 'baseline V', color: COL.grn, xy: PG_CK.map((c, i) => [c, PG_B[i]] as [number, number]) }]} />
      <Card title="same task, with a baseline" rows={rows} tone="green" />
    </group>
  );
}
export function BaselineMovie() {
  return <Tri dur={[hdur(8), hdur(7, 3), hdur(7, 3)]} caps={['1 · The same sample, now an advantage', '2 · The spread of the estimate', '3 · Learning curves with and without b']} scenes={[<BaseHand key="a" />, <BasePic key="b" />, <BaseGen key="c" />]} />;
}

/* ================= 6. actor-critic ================= */
const ACN = ['up', 'right', 'down', 'left'];
function AcHand() {
  const t = useSceneTime(), N = 9, n = nPass(t, timesFor(N)), b: Bx = { x0: -5.0, y0: -1.0, w: 4.3, h: 2.5, xr: [0, 1], yr: [0, 0.6] };
  const rows = [
    `critic V: (3,1) → ${AC.Vs},  (4,1) → ${AC.Vs2}  (hand-picked)`,
    `actor logits θ = ${vec(AC.th, 1)}`,
    `π = ${vec(AC.pi)}`,
    `take right, r = ${AC.r}, reach (4,1)`,
    `δ = r + γV(s′) − V(s) = 0 + ${GAMMA}×${AC.Vs2} − ${AC.Vs} = ${f1(AC.delta)}`,
    `actor: θ += α δ (e_a − π),  α = ${AC.alpha}`,
    `Δθ = ${f(AC.alpha * AC.delta)} × ${vec(AC.g)}`,
    `π(right): ${f(AC.pi[1])} → ${f(AC.pi2[1])}`,
    `critic: V(s) += ${AC.beta}×${f1(AC.delta)} → ${f(AC.Vn)}`,
  ];
  const groups = ACN.map((nm, a) => ({ label: nm, vals: [AC.pi[a], n >= 8 ? AC.pi2[a] : NaN] }));
  return (
    <group>
      <VBars b={b} title="actor: π(a | cell (3,1))" groups={groups} cols={[COL.slate, COL.org]} yt={[0, 0.2, 0.4, 0.6]} names={['before', 'after']} vs={0.11} />
      <Node x={0.3} y={0.9} w={1.2} h={0.5} label="critic V" color={COL.grn} />
      {n >= 1 && <Label position={[0.3, 0.45, 0.1]} size={0.12} color={COL.grn}>{n >= 9 ? `V(s) = ${f(AC.Vn)}` : `V(s) = ${AC.Vs}`}</Label>}
      {n >= 5 && <Label position={[0.3, 0.1, 0.1]} size={0.14} color={COL.red}>{`δ = ${f1(AC.delta)}`}</Label>}
      <Card title="one actor-critic step" rows={rows} tone="amber" />
    </group>
  );
}
function AcPic() {
  const t = useSceneTime(), N = 7, n = nPass(t, timesFor(N, 0.5, 0.8));
  const rows = [
    'actor picks an action from π(a | s)',
    'environment answers with r and s′',
    'critic scores the step:',
    '  δ = r + γ V(s′) − V(s)',
    'δ > 0: better than the critic expected',
    'actor: make that action likelier',
    'critic: move V(s) toward the target',
  ];
  return (
    <group>
      <Node x={-4.3} y={0.9} w={1.5} h={0.55} label="actor  π" color={COL.org} />
      <Node x={-2.1} y={0.9} w={1.5} h={0.55} label="environment" color={COL.slate} />
      <Node x={0.1} y={0.9} w={1.5} h={0.55} label="critic  V" color={COL.grn} />
      {n >= 1 && <Arr a={[-3.5, 0.9]} b={[-2.9, 0.9]} color={COL.org} />}
      {n >= 1 && <Label position={[-3.2, 1.2, 0.1]} size={0.1} color={COL.org}>action a</Label>}
      {n >= 2 && <Arr a={[-1.3, 0.9]} b={[-0.7, 0.9]} color={COL.slate} />}
      {n >= 2 && <Label position={[-1.0, 1.2, 0.1]} size={0.1} color={COL.slate}>r, s′</Label>}
      {n >= 3 && <Node x={0.1} y={-0.45} w={1.5} h={0.5} label={`δ = ${f1(AC.delta)}`} color={COL.red} />}
      {n >= 3 && <Arr a={[0.1, 0.62]} b={[0.1, -0.2]} color={COL.red} />}
      {n >= 6 && <Seg a={[-0.65, -0.45]} b={[-4.3, -0.45]} color={COL.red} width={2} />}
      {n >= 6 && <Arr a={[-4.3, -0.45]} b={[-4.3, 0.6]} color={COL.red} />}
      {n >= 6 && <Label position={[-2.4, -0.28, 0.1]} size={0.11} color={COL.red}>Δθ = α δ ∇logπ(a)</Label>}
      {n >= 7 && <Label position={[0.1, -0.95, 0.1]} size={0.11} color={COL.grn}>ΔV = β δ</Label>}
      <Label position={[-2.0, -1.5, 0.1]} size={0.12} color={COL.slate}>both heads learn from the same one-step error δ</Label>
      <Card title="the loop" rows={rows} tone="teal" from={0.5} gap={0.8} />
    </group>
  );
}
function AcGen() {
  const all = AC_RES.flatMap((r) => r.sm), lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.ceil(Math.max(...all) / 5) * 5, b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.8, xr: [0, 400], yr: [lo, hi] };
  const cols = [COL.red, COL.amb, COL.grn];
  const rows = [
    'cliff grid, 20 seeded runs, 400 episodes',
    'mean return, last 50 episodes:',
    `  ${AC_RES.map((r) => `${f1(r.last)}`).join(' | ')}`,
    'greedy route reaches the goal, of 20:',
    `  ${AC_RES.map((r) => Math.round(r.goal * 20)).join(' | ')}`,
    'greedy route ends in the cliff, of 20:',
    `  ${AC_RES.map((r) => Math.round(r.cliff * 20)).join(' | ')}`,
    'REINFORCE | + baseline | actor-critic',
  ];
  return (
    <group>
      <LineChart b={b} title="mean return per episode (smoothed over 20)" xl="episode" xt={[0, 100, 200, 300, 400]} yt={Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5)} legend="br" lines={AC_RES.map((r, i) => ({ name: r.name, color: cols[i], xy: r.sm.map((v, k) => [k + 1, v] as [number, number]).filter((_, k) => k % 4 === 0) }))} />
      <Card title="three ways to learn the policy" rows={rows} tone="green" />
    </group>
  );
}
export function AcMovie() {
  return <Tri dur={[hdur(9), hdur(7), hdur(8, 3)]} caps={['1 · One step: the TD error teaches both', '2 · The loop of an actor and a critic', '3 · Same grid, three learners']} scenes={[<AcHand key="a" />, <AcPic key="b" />, <AcGen key="c" />]} />;
}

/* ================= 7. PPO clip ================= */
const lo = (r: number, a: number) => Math.min(r * a, Math.min(1 + EPS_CLIP, Math.max(1 - EPS_CLIP, r)) * a);
function PpoPlot({ adv, xr, yr, dots, shown, title }: { adv: number; xr: [number, number]; yr: [number, number]; dots: { r: number; v: number; k: number }[]; shown: number; title: string }) {
  const b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.9, xr, yr }, steps = 80, pts = (fn: (r: number) => number) => Array.from({ length: steps + 1 }, (_, i) => { const r = xr[0] + ((xr[1] - xr[0]) * i) / steps; return [r, fn(r)] as [number, number]; });
  return (
    <Axes b={b} title={title} xl="ratio r = π_new / π_old" xt={[0.6, 0.8, 1, 1.2, 1.4, 1.6].filter((v) => v >= xr[0] && v <= xr[1])} yt={[]} ts={0.1}>
      <Poly b={b} xy={pts((r) => r * adv)} color="#94a3b8" width={1.6} />
      <Poly b={b} xy={pts((r) => lo(r, adv))} color={COL.blu} width={3} />
      <Seg a={[bx(b, 1 + EPS_CLIP), by(b, yr[0])]} b={[bx(b, 1 + EPS_CLIP), by(b, yr[1])]} color={COL.red} width={1.2} dashed />
      <Seg a={[bx(b, 1 - EPS_CLIP), by(b, yr[0])]} b={[bx(b, 1 - EPS_CLIP), by(b, yr[1])]} color={COL.red} width={1.2} dashed />
      <Label position={[bx(b, 1.2) + 0.12, b.y0 + 0.12, 0.1]} size={0.1} color={COL.red}>1.2</Label>
      <Label position={[bx(b, 0.8) - 0.12, b.y0 + 0.12, 0.1]} size={0.1} color={COL.red}>0.8</Label>
      {dots.slice(0, shown).map((d) => <group key={d.k}><Dot p={[bx(b, d.r), by(b, d.v)]} r={0.07} color={COL.org} z={0.15} /><Label position={[bx(b, d.r), by(b, d.v) + 0.18, 0.15]} size={0.1} color={COL.org}>{`k=${d.k}`}</Label></group>)}
      <Label position={[b.x0 + 0.1, b.y0 - 0.66, 0.1]} size={0.11} color="#64748b" anchorX="left">— grey: r·A (no clip)</Label>
      <Label position={[b.x0 + 2.4, b.y0 - 0.66, 0.1]} size={0.11} color={COL.blu} anchorX="left">— blue: min(rA, clip(r)A)</Label>
    </Axes>
  );
}
function PpoHand() {
  const t = useSceneTime(), N = 9, n = nPass(t, timesFor(N)), U = PPO_UP, last = U[PPO_STOP], A = PPO_ADV;
  const rows = [
    'ratio r = π_new(a) / π_old(a)',
    `batch: edge route sampled, A = ${sg(A)}`,
    `π_old(edge) = ${f(U[0].p)},  ε = ${EPS_CLIP}`,
    `step 1: π = ${f3(U[1].p)}, r = ${f3(U[1].ratio)}, rA = ${f3(U[1].unclipped)}`,
    `step 2: π = ${f3(U[2].p)}, r = ${f3(U[2].ratio)}, rA = ${f3(U[2].unclipped)}`,
    `step 3: π = ${f3(last.p)}, r = ${f3(last.ratio)}`,
    `rA = ${f3(last.unclipped)}, clip(r)A = ${f3(1.2 * A)}`,
    `objective = min = ${f3(last.clipped)}`,
    'flat above 1.2: gradient 0, updates stop',
  ];
  const dots = U.slice(0, PPO_STOP + 1).map((x) => ({ r: x.ratio, v: x.clipped, k: x.k }));
  return (
    <group>
      <PpoPlot adv={A} xr={[0.6, 1.6]} yr={[0.3, 0.95]} dots={dots} shown={n >= 8 ? dots.length : n >= 6 ? 4 : n >= 5 ? 3 : n >= 4 ? 2 : n >= 3 ? 1 : 0} title="objective of one sample with A > 0" />
      <Card title="the clip, step by step" rows={rows} tone="blue" />
    </group>
  );
}
function PpoPic() {
  const t = useSceneTime(), D = PPO_DOWN, stop = D.findIndex((x) => !x.active), A = -PPO_ADV, n = nPass(t, timesFor(7));
  const rows = [
    `top route sampled, A = ${sg(A)} (worse than V)`,
    `π_old(top) = ${f(D[0].p)}`,
    ...D.slice(1, stop + 1).map((x) => `step ${x.k}: π = ${f3(x.p)}, r = ${f3(x.ratio)}`),
    `clip(r) = 0.8 once r < 0.8: objective ${f3(D[stop].clipped)}`,
    'push stops: no gain from lowering it more',
    'the min keeps the pessimistic of the two',
  ];
  const dots = D.slice(0, stop + 1).map((x) => ({ r: x.ratio, v: x.clipped, k: x.k }));
  return (
    <group>
      <PpoPlot adv={A} xr={[0.4, 1.4]} yr={[-0.95, -0.2]} dots={dots} shown={Math.min(dots.length, Math.max(0, n - 1))} title="objective of one sample with A < 0" />
      <Card title="the same clip, a bad sample" rows={rows} tone="rose" />
    </group>
  );
}
function PpoGen() {
  const b: Bx = { x0: -5.0, y0: -1.2, w: 5.8, h: 2.8, xr: [0, 30], yr: [0.4, 1] }, F = PPO_FREE[30], C = PPO_CLIP30[30];
  const rows = [
    'same batch, 30 gradient steps',
    `free: π(edge) = ${f(F.p)}, r = ${f(F.ratio)}`,
    `clipped: π(edge) = ${f(C.p)}, r = ${f(C.ratio)}`,
    `clip stopped at step ${PPO_STOP}`,
    'it limits the step, never pulls back',
    'then collect fresh data from the new π',
    'GRPO uses this same clip',
  ];
  return (
    <group>
      <LineChart b={b} title="probability of the edge route" xl="gradient steps on one batch" xt={[0, 10, 20, 30]} yt={[0.5, 0.75, 1]} h0={1} legend="br" lines={[
        { name: 'no clip', color: COL.red, xy: PPO_FREE.map((x) => [x.k, x.p] as [number, number]) }, { name: 'PPO clip', color: COL.blu, xy: PPO_CLIP30.map((x) => [x.k, x.p] as [number, number]) }]} />
      <Card title="what the clip buys" rows={rows} tone="violet" />
    </group>
  );
}
export function PpoMovie() {
  return <Tri dur={[hdur(9), hdur(8, 3), hdur(7, 3)]} caps={['1 · A good sample: the gain flattens at r = 1.2', '2 · A bad sample: the push stops at r = 0.8', '3 · 30 steps on one batch, with and without clip']} scenes={[<PpoHand key="a" />, <PpoPic key="b" />, <PpoGen key="c" />]} />;
}
void f1;
