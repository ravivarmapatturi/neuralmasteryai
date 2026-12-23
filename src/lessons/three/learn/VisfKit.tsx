/** Drawing helpers for the vision-fundamentals story movies: pixel grids (grey, colour, mask) and bar rows. */
import { Cell } from './AttnKit';
import { Label, C } from './AdvKit';
import { Outline } from './LossKit';

export * from './AdvKit';
export { Cell, Grid } from './AttnKit';
export { Outline };

const hx = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
export const rgbHex = (p: number[]) => `#${p.map(hx).join('')}`;
/** a grey cell colour that keeps the black number readable */
export const greyCol = (v: number, max = 255) => { const t = Math.max(0, Math.min(1, v / max)); const lum = Math.round(70 + t * 185); return `rgb(${lum},${lum},${lum + 8})`; };
export const maskCol = (v: number) => (v ? '#fb923c' : '#f1f5f9');

/** a grid of numbers drawn from its top-left corner; fill gives each cell's colour, text its label */
export function PixGrid({ x, y, m, cw = 0.5, fill, text, size = 0.13, show, title, hi, hiColor = '#7c3aed', cols, rows: rl, edge }: {
  x: number; y: number; m: number[][]; cw?: number; fill: (v: number, i: number, j: number) => string; text?: (v: number, i: number, j: number) => string | undefined; size?: number;
  show?: (i: number, j: number) => boolean; title?: string; hi?: { r: number; c: number; h: number; w: number }[]; hiColor?: string; cols?: string[]; rows?: string[]; edge?: string;
}) {
  const nc = m[0].length;
  return (
    <group>
      {title && <Label position={[x + (nc * cw) / 2, y + (cols ? 0.46 : 0.22), 0.1]} size={0.14} color="#334155">{title}</Label>}
      {m.map((row, i) => row.map((v, j) => (show && !show(i, j) ? null : <Cell key={`${i}-${j}`} x={x + j * cw} y={y - (i + 1) * cw} w={cw} h={cw} fill={fill(v, i, j)} text={text ? text(v, i, j) : String(v)} size={size} edge={edge} />)))}
      {cols?.map((t, j) => <Label key={j} position={[x + (j + 0.5) * cw, y + 0.16, 0.1]} size={0.12} color="#475569">{t}</Label>)}
      {rl?.map((t, i) => <Label key={i} position={[x - 0.1, y - (i + 0.5) * cw, 0.1]} size={0.12} color="#475569" anchorX="right">{t}</Label>)}
      {hi?.map((b, k) => <Outline key={k} x={x + b.c * cw} y={y - (b.r + b.h) * cw} w={b.w * cw} h={b.h * cw} color={hiColor} width={3} z={0.14} />)}
    </group>
  );
}
export { C };
