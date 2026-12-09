/**
 * CART with Gini impurity on the shared 2-D toy (80 training points, 600 test points).
 * (1) the root split search: every threshold on each feature scored by weighted Gini; (2) real trees of depth 1, 2, 4, 12.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { ROOT_GINI, ROOT_SCAN, TRAIN2, TREES, treePredict } from './ml1Math';
import { at, Dots, f3, Frame, Heat, Pills, pc, Poly, type Box } from './ml1Plot';

export const BEST = ROOT_SCAN.map((s) => s.reduce((a, b) => (b.imp < a.imp ? b : a)));
const DB: Box = { x0: -4.4, y0: -2.1, w: 4.5, h: 3.75, xr: [-3, 3], yr: [-2, 2] };
const GB: Box = { x0: 1.0, y0: -1.7, w: 3.4, h: 3.0, xr: [-3, 3], yr: [0.25, 0.5] };

function ScanScene({ f }: { f: 0 | 1 }) {
  const t = useSceneTime();
  const S = ROOT_SCAN[f];
  const k = Math.max(1, Math.min(S.length, Math.ceil(seg(t, 0.3, 4.5) * S.length)));
  const cur = S[k - 1];
  const done = k === S.length;
  const thr = done ? BEST[f].t : cur.t;
  const left = TRAIN2.filter((p) => (f === 0 ? p.x : p.y) < thr), right = TRAIN2.filter((p) => (f === 0 ? p.x : p.y) >= thr);
  const pos = (s: typeof TRAIN2) => s.filter((p) => p.c).length;
  const line: [number, number][] = f === 0 ? [[thr, -2], [thr, 2]] : [[-3, thr], [3, thr]];
  return (
    <group>
      <Frame b={DB} xl="x₁" yl="x₂" />
      <Dots b={DB} pts={TRAIN2} r={0.06} />
      <Poly b={DB} xy={line} color="#111827" width={2.4} z={0.08} />
      <Label position={at(DB, f === 0 ? thr : -2.2, f === 0 ? 1.75 : thr + 0.25)} size={0.12} color="#111827">{`${f === 0 ? 'x₁' : 'x₂'} < ${thr.toFixed(2)}`}</Label>
      <Frame b={GB} title={`weighted Gini of split on ${f === 0 ? 'x₁' : 'x₂'}`} xl="threshold" />
      <Poly b={GB} xy={S.slice(0, k).map((s) => [s.t, s.imp])} color="#ea580c" />
      <Label position={[2.7, -2.25, 0]} size={0.12} color="#475569">{`sides: ${pos(left)}/${left.length} and ${pos(right)}/${right.length} orange`}</Label>
      <Label position={[2.7, 1.95, 0]} size={0.13} color={done ? '#15803d' : '#334155'}>{done ? `best ${f3(BEST[f].imp)} (root Gini ${f3(ROOT_GINI)})` : `current ${f3(cur.imp)}`}</Label>
    </group>
  );
}
export function SplitMovie() {
  const [f, setF] = useState<0 | 1>(1);
  return (
    <Movie3D key={f} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Greedy split search: try every threshold, keep the one with the lowest weighted Gini'}
      controls={<Pills label="Feature" opts={[0, 1] as (0 | 1)[]} value={f} set={setF} name={(v) => (v === 0 ? 'split on x₁' : 'split on x₂')} />}>
      <ScanScene f={f} />
    </Movie3D>
  );
}

const TF = TREES.map((T) => treePredict(T.n));
const RB: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.75, xr: [-3, 3], yr: [-2, 2] };
function DepthScene({ i }: { i: number }) {
  const T = TREES[i];
  return (
    <group>
      <Frame b={RB} xl="x₁" yl="x₂" />
      <Heat b={RB} f={TF[i]} res={90} />
      <Dots b={RB} pts={TRAIN2} r={0.06} />
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{`max depth ${T.d}`}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#475569">{`${T.leaves} leaves (boxes)`}</Label>
      <Label position={[3.0, 0.7, 0]} size={0.13} color="#334155">{`train accuracy ${pc(T.train)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.13} color="#c2410c">{`test accuracy ${pc(T.test)}`}</Label>
      <Label position={[3.0, -0.4, 0]} size={0.12} color="#475569">every boundary is axis-aligned:</Label>
      <Label position={[3.0, -0.7, 0]} size={0.12} color="#475569">a staircase approximating the wave</Label>
    </group>
  );
}
export function DepthMovie({ start = 2 }: { start?: number }) {
  const [i, setI] = useState(start);
  return (
    <Movie3D key={i} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Each leaf is a box predicting its share of orange; deeper trees carve smaller boxes'}
      controls={<Pills label="Depth" opts={[0, 1, 2, 3] as number[]} value={i} set={setI} name={(v) => `depth ${TREES[v].d}`} />}>
      <DepthScene i={i} />
    </Movie3D>
  );
}
