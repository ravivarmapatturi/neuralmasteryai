/**
 * Supervised learning on the running house example: the same houses answer a regression question (price) and a
 * classification question (sold within 30 days), and polynomial fits of rising degree show under- and overfitting.
 */
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { DataCard, ISO } from '../iso';
import { Curve, Dots, Frame, Pills, type Box } from './ml1Plot';
import { DEGREES, FIT, POLY, TRAIN, VAL } from './housePrices';
import { FIT_L, LISTINGS, sigmoid } from './logisticHouses';

const f2 = (v: number) => v.toFixed(2);
function TwoTasksScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.4, 1.8)), b = ease(seg(t, 1.8, 3.2));
  const R: Box = { x0: -4.7, y0: -1.5, w: 4.0, h: 3.2, xr: [40, 200], yr: [20, 110] };
  const K: Box = { x0: 0.6, y0: -1.5, w: 4.0, h: 3.2, xr: [-11, 11], yr: [-0.2, 1.2] };
  return (
    <group>
      <Frame b={R} title="regression: how much? (a number)" xl="size (m²)" yl="₹ lakh" />
      <Dots b={R} pts={TRAIN.map((h) => ({ x: h.size, y: h.price }))} r={0.08} colorOf={() => ISO.blue.edge} />
      <Curve b={R} f={(x) => FIT.w * x + FIT.b} color="#0f766e" to={40 + 160 * a} />
      <Frame b={K} title="classification: which one? (a label)" xl="price gap (₹ lakh)" />
      <Dots b={K} pts={LISTINGS.map((l) => ({ x: l.gap, y: l.fast }))} r={0.08} colorOf={(i) => (LISTINGS[i].fast ? ISO.green.edge : ISO.rose.edge)} />
      <Curve b={K} f={(x) => sigmoid(FIT_L.w * x + FIT_L.b)} color="#7c3aed" to={-11 + 22 * b} />
      <Label position={[0.6 + 4.0 + 0.1, -1.5 + (1 / 1.4) * 3.2 + 0.03, 0]} size={0.11} color={ISO.green.edge} anchorX="left">sold fast</Label>
      <Label position={[0.6 + 4.0 + 0.1, -1.5 + (0.2 / 1.4) * 3.2, 0]} size={0.11} color={ISO.rose.edge} anchorX="left">slow</Label>
    </group>
  );
}

function PolyScene({ d }: { d: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const P = POLY.find((p) => p.d === d)!;
  const B: Box = { x0: -4.6, y0: -2.0, w: 6.0, h: 3.4, xr: [50, 195], yr: [20, 110] };
  const tone = d === 0 ? 'amber' : d === 8 ? 'rose' : 'teal';
  return (
    <group>
      <Frame b={B} title={`degree ${d} curve through the 9 training houses`} xl="size (m²)" yl="₹ lakh" />
      <Curve b={B} f={P.f} color="#7c3aed" from={52} to={52 + 141 * a} n={200} />
      <Dots b={B} pts={TRAIN.map((h) => ({ x: h.size, y: h.price }))} r={0.08} colorOf={() => ISO.blue.edge} />
      <Dots b={B} pts={VAL.map((h) => ({ x: h.size, y: h.price }))} r={0.11} colorOf={() => ISO.amber.edge} />
      <DataCard position={[3.6, 0.7, 0]} title={d === 0 ? 'underfitting' : d === 8 ? 'overfitting' : d === 1 ? 'a good fit' : 'more wiggle'} tone={tone}
        rows={[`training error  ₹${f2(P.train)} L`, `validation error ₹${f2(P.val)} L`, 'blue: training houses', 'orange: validation houses']} />
    </group>
  );
}

export function TwoTasksMovie() {
  return <Movie3D duration={3.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Same houses, two kinds of question'}><TwoTasksScene /></Movie3D>;
}
export function PolyMovie({ start = 1 }: { start?: number }) {
  const [d, setD] = useState<number>(start);
  return (
    <Movie3D key={d} duration={1.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Judge flexibility on the validation houses'}
      controls={<Pills label="Model flexibility (degree)" opts={DEGREES} value={d as (typeof DEGREES)[number]} set={setD} name={(v) => `${v}`} />}>
      <PolyScene d={d} />
    </Movie3D>
  );
}
