/** Shared drawing pieces for the foundation-model internals story movies. Numbers: fmiStoryData.ts. */
import type { ReactNode } from 'react';
import { Arr, COL, Label } from './EvsKit';

export * from './EvsKit';

/** scientific notation with a real minus sign, e.g. 2.65e15 */
export const sci = (v: number, d = 2) => v.toExponential(d).replace('e+', 'e').replace('-', '−').replace('e−', 'e−');
/** show a space as a middle dot so token boundaries are visible */
export const vis = (s: string) => s.replace(/ /g, '·');
export const sgn2 = (v: number, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
/** an arrow from the origin of a small 2-D plot with a label at its tip */
export function Vec2({ o, v, k = 1.5, color, label }: { o: [number, number]; v: number[]; k?: number; color: string; label?: string }): ReactNode {
  const tip: [number, number] = [o[0] + v[0] * k, o[1] + v[1] * k];
  return (
    <group>
      <Arr a={o} b={tip} color={color} width={3} />
      {label && <Label position={[tip[0] + (v[0] >= 0 ? 0.28 : -0.28), tip[1] + 0.1, 0.1]} size={0.12} color={color}>{label}</Label>}
    </group>
  );
}
export { COL };
