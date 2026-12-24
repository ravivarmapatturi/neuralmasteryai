/** Shared drawing pieces for the RLHF story movies: re-exports the RL-for-reasoning kit (scenes, bars, line charts) and adds the eight answer-style colours, an index legend and a 2 x 2 agreement table. Numbers: rlhfStoryData.ts. */
import { COL, Label, R, Tbl } from './GrpoKit';

export * from './GrpoKit';

/** colour and short name of each of the eight answer styles */
export const SC8 = [COL.blu, COL.grn, COL.teal, COL.amb, COL.red, COL.vio, COL.org, COL.slate];
export const SN8 = ['short', 'example', 'long', 'hedge', 'wrong', 'flatter', 'refuse', 'off'];
export const IDX = ['1', '2', '3', '4', '5', '6', '7', '8'];
/** two lines that say which number is which style */
export const Legend = ({ x = -5.1, y = -1.62, size = 0.07 }: { x?: number; y?: number; size?: number }) => (
  <group>
    <Label position={[x, y, 0.1]} size={size} color={COL.slate} anchorX="left">1 short  2 example  3 long  4 hedge</Label>
    <Label position={[x, y - 0.2, 0.1]} size={size} color={COL.slate} anchorX="left">5 wrong  6 flatter  7 refuse  8 off</Label>
  </group>
);
/** a gauge from 0 to 1 with a filled part and a value label */
export const Gauge = ({ x, y, w = 3.0, v, color, name, size = 0.09 }: { x: number; y: number; w?: number; v: number; color: string; name: string; size?: number }) => (
  <group>
    <R x={x} y={y} w={w} h={0.12} color="#e2e8f0" z={0.05} />
    <R x={x} y={y} w={w * Math.max(0, v)} h={0.12} color={color} z={0.06} />
    <Label position={[x, y + 0.3, 0.1]} size={size} color={COL.slate} anchorX="left">{name}</Label>
    <Label position={[x + w + 0.1, y + 0.06, 0.1]} size={size} color={COL.ink} anchorX="left">{v.toFixed(3).replace(/^0\./, '.')}</Label>
  </group>
);
/** the 2 x 2 table of two labellers, with the cells that agree in green */
export const Agree = ({ x, top, rows, head, side, show }: { x: number; top: number; rows: number[][]; head: [string, string]; side: [string, string]; show?: (i: number, j: number) => boolean }) => (
  <Tbl x={x} top={top} cw={[0.85, 0.85]} ch={0.36} head={[...head]} side={[...side]} rows={rows} size={0.13} sideW={0.9} show={show} fill={(i, j) => (i === j ? '#dcfce7' : '#fee2e2')} />
);
