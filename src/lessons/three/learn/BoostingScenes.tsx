/**
 * Boosting, run for real. (1) Gradient boosting with depth-1 regression stumps on 40 points of sin(2πx) + noise,
 * for shrinkage 1, 0.3 and 0.1; (2) AdaBoost with decision stumps on the shared 2-D toy, point weights drawn as dot size.
 */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { ADA, BT, GB_LRS, GBS, sig, TRAIN2, truthR } from './ml1Math';
import { Curve, Dots, f2, f3, Frame, Heat, Pills, pc, Poly, type Box } from './ml1Plot';

const GBB: Box = { x0: -4.4, y0: -2.1, w: 5.0, h: 3.9, xr: [0, 1], yr: [-1.6, 1.6] };
const EB: Box = { x0: 1.6, y0: -1.7, w: 2.8, h: 2.4, xr: [0, 100], yr: [0, 0.55] };
function GBScene({ i }: { i: number }) {
  const t = useSceneTime();
  const G = GBS[i];
  const m = Math.round(seg(t, 0.3, 5.5) ** 2 * 100);
  const h = G.hist[m];
  return (
    <group>
      <Frame b={GBB} xl="x" yl="y" />
      <Curve b={GBB} f={truthR} color="#94a3b8" width={1.2} />
      <Dots b={GBB} pts={BT} r={0.055} colorOf={() => '#2563eb'} />
      <Curve b={GBB} f={(x) => G.pred(x, m)} n={200} color="#ea580c" width={2.6} z={0.08} />
      <Label position={[-1.9, 2.15, 0]} size={0.14} color="#334155">{`F_${m}(x) = F₀ + ${G.lr} · (sum of ${m} stumps)`}</Label>
      <Frame b={EB} title={`MSE: train ${f3(h.train)} · test ${f3(h.test)}`} xl="boosting round m" />
      <Poly b={EB} xy={G.hist.slice(0, m + 1).map((q) => [q.m, q.train])} color="#2563eb" />
      <Poly b={EB} xy={G.hist.slice(0, m + 1).map((q) => [q.m, q.test])} color="#ea580c" />
    </group>
  );
}
export function GradBoostMovie({ start = 1 }: { start?: number }) {
  const [i, setI] = useState(start);
  return (
    <Movie3D key={i} duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Each round fits a stump to the current residuals and adds a shrunken copy of it'}
      controls={<Pills label="Learning rate" opts={[0, 1, 2] as number[]} value={i} set={setI} name={(v) => `ν = ${GB_LRS[v]}`} />}>
      <GBScene i={i} />
    </Movie3D>
  );
}

const AB: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.75, xr: [-3, 3], yr: [-2, 2] };
function AdaScene() {
  const t = useSceneTime();
  const r = Math.max(1, Math.min(ADA.hs.length, Math.ceil(seg(t, 0.3, 6) * ADA.hs.length)));
  const f = useMemo(() => {
    const hs = ADA.hs.slice(0, r);
    return (x: number, y: number) => sig(3 * hs.reduce((s, h) => s + h.a * h.s * ((h.f === 0 ? x : y) >= h.t ? 1 : -1), 0));
  }, [r]);
  const H = ADA.hist[r - 1], hs = ADA.hs[r - 1];
  const w = r > 1 ? ADA.hist[r - 2].w : TRAIN2.map(() => 1 / TRAIN2.length);
  return (
    <group>
      <Frame b={AB} xl="x₁" yl="x₂" />
      <Heat b={AB} f={f} res={60} />
      <Dots b={AB} pts={TRAIN2} r={0.05} scaleOf={(i) => Math.min(3, 0.6 + Math.sqrt(w[i] * TRAIN2.length))} />
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{`round ${r}`}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#475569">{`stump: ${hs.f === 0 ? 'x₁' : 'x₂'} ≥ ${hs.t.toFixed(2)}`}</Label>
      <Label position={[3.0, 0.9, 0]} size={0.13} color="#475569">{`weighted error ${f2(H.err)} → α = ${f2(H.a)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.13} color="#334155">{`ensemble train accuracy ${pc(1 - H.trainErr)}`}</Label>
      <Label position={[3.0, -0.3, 0]} size={0.12} color="#475569">dot size = weight going into this round:</Label>
      <Label position={[3.0, -0.6, 0]} size={0.12} color="#475569">misclassified points grow</Label>
    </group>
  );
}
export function AdaMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'AdaBoost: up-weight the points the ensemble gets wrong, fit the next stump to them'}>
      <AdaScene />
    </Movie3D>
  );
}
