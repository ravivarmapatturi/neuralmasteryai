/**
 * The three ideas behind XGBoost, LightGBM and CatBoost, each computed on a toy:
 * (1) second-order split gain and leaf weights on 10 points, for λ = 0, 1, 10;
 * (2) histogram split finding on 400 points: exact vs 64 / 16 / 4 bins;
 * (3) target statistics for a random 150-level categorical feature: greedy (leaks) vs ordered (CatBoost).
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { CAT, HB, HIST_RES, XG, XG_BASE, XG_LAMS, xgSplits } from './ml1Math';
import { Bar3, Dots, f2, f3, Frame, Pills, pc, Poly, type Box } from './ml1Plot';

export const XG_RES = XG_LAMS.map((l) => { const s = xgSplits(l); return { l, s, best: s.reduce((a, b) => (b.gain > a.gain ? b : a)) }; });
const DB: Box = { x0: -4.4, y0: 0.2, w: 4.0, h: 1.8, xr: [0.5, 10.5], yr: [0, 6.5] };
function GainScene({ i }: { i: number }) {
  const t = useSceneTime();
  const R = XG_RES[i];
  const a = seg(t, 0.2, 1.6);
  const mx = Math.max(...XG_RES[0].s.map((s) => s.gain));
  return (
    <group>
      <Frame b={DB} title={`10 targets, base prediction ${XG_BASE}`} xl="x" />
      <Dots b={DB} pts={XG} r={0.07} colorOf={() => '#2563eb'} />
      <Poly b={DB} xy={[[R.best.t, 0], [R.best.t, 6.5]]} color="#111827" width={1.6} />
      {R.s.map((s, k) => <Bar3 key={`g${k}`} x={0.6 + k * 0.42} y0={-1.9} h={Math.max(0, s.gain / mx) * 3.4 * a} w={0.3} color={s === R.best ? '#ea580c' : '#94a3b8'} bottom={k % 2 === 0 ? `${s.t}` : undefined} />)}
      <Label position={[2.3, 1.95, 0]} size={0.13} color="#334155">gain of each split x &lt; t</Label>
      <Label position={[-2.4, -0.6, 0]} size={0.14} color="#c2410c">{`λ = ${R.l}: best x < ${R.best.t}, gain ${f3(R.best.gain)}`}</Label>
      <Label position={[-2.4, -1.0, 0]} size={0.13} color="#475569">{`leaf weights −G/(H+λ): ${f3(R.best.wL)} and ${f3(R.best.wR)}`}</Label>
      <Label position={[-2.4, -1.4, 0]} size={0.12} color="#475569">g = ŷ − y, h = 1 for squared error</Label>
    </group>
  );
}
export function GainMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'XGBoost scores a split with G²/(H+λ) on each side minus the parent: λ shrinks gains and leaf weights'}
      controls={<Pills label="Lambda" opts={[0, 1, 2] as number[]} value={i} set={setI} name={(v) => `λ = ${XG_LAMS[v]}`} />}>
      <GainScene i={i} />
    </Movie3D>
  );
}

const HBX: Box = { x0: -4.4, y0: -2.1, w: 5.6, h: 3.8, xr: [0, 10], yr: [-1.8, 3.8] };
const HPTS = HB.filter((_, i) => i % 2 === 0);
function HistScene({ i }: { i: number }) {
  const R = HIST_RES[i];
  const edges = R.b === 0 ? [] : Array.from({ length: R.b - 1 }, (_, k) => ((k + 1) * 10) / R.b);
  return (
    <group>
      <Frame b={HBX} xl="feature value (true step at 6.3)" yl="y" />
      <Dots b={HBX} pts={HPTS} r={0.035} colorOf={() => '#2563eb'} />
      {edges.length <= 16 && edges.map((e, k) => <Poly key={`e${k}`} b={HBX} xy={[[e, -1.8], [e, 3.8]]} color="#cbd5e1" width={1} z={0.01} />)}
      <Poly b={HBX} xy={[[R.t, -1.8], [R.t, 3.8]]} color="#ea580c" width={2.6} z={0.08} />
      <Label position={[3.0, 1.7, 0]} size={0.16} color="#334155">{R.b === 0 ? 'exact (pre-sorted)' : `${R.b} bins`}</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#475569">{`${R.cands} candidate thresholds`}</Label>
      <Label position={[3.0, 0.7, 0]} size={0.13} color="#c2410c">{`best split at ${f2(R.t)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.13} color="#334155">{`removes ${pc(R.frac)} of the error`}</Label>
    </group>
  );
}
export function HistMovie() {
  const [i, setI] = useState(2);
  return (
    <Movie3D key={i} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Histogram splitting: only bin edges are tried, which is far cheaper and nearly as good'}
      controls={<Pills label="Bins" opts={[0, 1, 2, 3] as number[]} value={i} set={setI} name={(v) => (HIST_RES[v].b === 0 ? 'exact' : `${HIST_RES[v].b} bins`)} />}>
      <HistScene i={i} />
    </Movie3D>
  );
}

const CB: Box = { x0: -4.4, y0: -2.0, w: 5.2, h: 3.6, xr: [0, 1], yr: [-0.3, 1.3] };
const J = CAT.train.map((_, i) => ((i * 7919) % 100) / 100 * 0.24 - 0.12);
function CatScene({ ordered }: { ordered: boolean }) {
  const enc = ordered ? CAT.ordered : CAT.greedy;
  const pts = CAT.train.map((p, i) => ({ x: Math.min(1, enc[i]), y: p.y + J[i], c: p.y }));
  return (
    <group>
      <Frame b={CB} xl="encoded value of the category" yl="label" />
      <Dots b={CB} pts={pts} r={0.04} />
      <Label position={[3.0, 1.7, 0]} size={0.15} color="#334155">{ordered ? 'ordered target statistic' : 'greedy target mean'}</Label>
      <Label position={[3.0, 1.25, 0]} size={0.13} color="#c2410c">{`correlation with label (train): ${f2(ordered ? CAT.orderedCorr : CAT.greedyCorr)}`}</Label>
      <Label position={[3.0, 0.85, 0]} size={0.13} color="#475569">{`on new data: ${f2(CAT.testCorr)}`}</Label>
      <Label position={[3.0, 0.2, 0]} size={0.12} color="#475569">the category is pure noise:</Label>
      <Label position={[3.0, -0.1, 0]} size={0.12} color="#475569">{ordered ? 'ordered stats see no signal: honest' : 'greedy means leak each row’s own label'}</Label>
    </group>
  );
}
export function CatMovie() {
  const [o, setO] = useState(0);
  return (
    <Movie3D key={o} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'A random 150-level category: encoding it with its own rows’ labels manufactures a fake signal'}
      controls={<Pills label="Encoding" opts={[0, 1] as number[]} value={o} set={setO} name={(v) => (v ? 'ordered (CatBoost)' : 'greedy mean')} />}>
      <CatScene ordered={o === 1} />
    </Movie3D>
  );
}
