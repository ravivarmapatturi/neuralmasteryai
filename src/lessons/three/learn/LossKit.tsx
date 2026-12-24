/** Shared pieces for the loss-function story movies: a multi-scene auto-advancing movie, a standard plot box, coloured card text. */
import { useState, type ReactNode } from 'react';
import Movie3D from '../Movie3D';
import { Pills } from './ml1Plot';
import { COL, type Bx } from './ProbKit';

export { COL, Axes, Curve, Poly, R, RD, Outline, Seg, Dot, DotsI, Area, bx, by, f2, f3, pc, type Bx } from './ProbKit';
export { ease, seg, lerp, useSceneTime } from '../Movie3D';
export { Label } from '../parts';
export { DataCard } from '../iso';

export const CAM: [number, number, number] = [0, 0, 7.9];
/** the standard left plot and the x of the card column */
export const PB = (xr: [number, number], yr: [number, number]): Bx => ({ x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr, yr });
export const CX = 3.6;
export const sp = (c: string, t: string): ReactNode => <span style={{ color: c, fontWeight: 700 }}>{t}</span>;
export const BLANK = ' ';

/**
 * A movie of several scenes watched in order: the pills pick a scene, and each scene hands over to the next on its own
 * (a learner's own click always wins, because the timer only fires while the scene it was set for is still showing).
 */
export function Story<K extends string>({ order, dur, cap, names, render, label = 'Scene' }: {
  order: readonly K[]; dur: Record<K, number>; cap: Record<K, string>; names: Record<K, string>; render: (k: K) => ReactNode; label?: string;
}) {
  const [k, setK] = useState<K>(order[0]);
  const next = () => { const i = order.indexOf(k); if (i < order.length - 1) setTimeout(() => setK((cur) => (cur === k ? order[i + 1] : cur)), 1800); };
  return (
    <Movie3D key={k} duration={dur[k]} once fit={6.3} onEnd={next} camera={CAM} caption={() => cap[k]}
      controls={<Pills label={label} opts={order} value={k} set={setK} name={(v) => names[v]} />}>
      {render(k)}
    </Movie3D>
  );
}
export { COL as C };
