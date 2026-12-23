/**
 * Shared drawing pieces for the audio-fundamentals story movies: three-scene movies (by hand, picture, general view), waveform
 * axes with sample stems, a spectrogram grid. Numbers: spfStoryData.ts.
 */
import type { ComponentType, ReactNode } from 'react';
import { Card, Cell, COL, Hbar, Label, Mv, Node, Arr, VB, dur, sp, useRow } from './DrecKit';
import { Axes, Curve, Dot, Outline, R, Seg, bx, by, type Bx } from './ProbKit';

export { Card, Cell, COL, Hbar, Label, Node, Arr, VB, dur, sp, useRow, Axes, Curve, Dot, Outline, R, Seg, bx, by };
export type { Bx };

export type Tone = 'blue' | 'amber' | 'violet' | 'teal' | 'green' | 'rose';
export type Sc = { key: 'hand' | 'pic' | 'gen'; name: string; cap: string; title: string; tone: Tone; rows: ReactNode[]; Draw: ComponentType };

/** a movie of 1 to 3 scenes, each with its own step card; scenes play in order and the next starts by itself (CycleMovie via Mv) */
export function Story({ scenes }: { scenes: Sc[] }) {
  const m = Object.fromEntries(scenes.map((s) => [s.key, s])) as Record<string, Sc>;
  const keys = scenes.map((s) => s.key);
  const rec = <T,>(f: (s: Sc) => T) => Object.fromEntries(scenes.map((s) => [s.key, f(s)])) as never;
  return <Mv<'hand' | 'pic' | 'gen'> keys={keys} dur={rec((s) => dur(s.rows.length))} cap={rec((s) => s.cap)} names={rec((s) => s.name)}
    render={(k) => { const s = m[k]; return <><Card rows={s.rows} title={s.title} tone={s.tone} /><s.Draw /></>; }} />;
}

/** plain text line */
export const Txt = ({ x, y, children, size = 0.12, color = '#334155', anchor = 'left' }: { x: number; y: number; children: string; size?: number; color?: string; anchor?: 'left' | 'center' | 'right' }) => (
  <Label position={[x, y, 0.1]} size={size} color={color} anchorX={anchor}>{children}</Label>
);
/** scene headline at the top left */
export const Head = ({ children }: { children: string }) => <Txt x={-4.75} y={1.78} size={0.13} color={COL.slate}>{children}</Txt>;

/** the standard waveform box: x is the sample number, y the amplitude */
export const WB: Bx = { x0: -4.3, y0: -1.0, w: 5.1, h: 2.3, xr: [-0.4, 7.4], yr: [-1.5, 1.5] };
/** sample stems: a line from zero up to each value and a dot on top, for samples 0..upto-1 */
export function Stems({ b = WB, ys, upto = ys.length, color = COL.blu, r = 0.065, x0 = 0 }: { b?: Bx; ys: number[]; upto?: number; color?: string; r?: number; x0?: number }) {
  return (
    <group>
      {ys.slice(0, upto).map((y, n) => (
        <group key={n}>
          <Seg a={[bx(b, x0 + n), by(b, 0)]} b={[bx(b, x0 + n), by(b, y)]} color={color} width={2} z={0.08} />
          <Dot p={[bx(b, x0 + n), by(b, y)]} r={r} color={color} z={0.12} />
        </group>
      ))}
    </group>
  );
}
/** a spectrogram-style block of numbers shaded white to blue: grid[row][col], row 0 at the bottom */
export function Heat({ x, y, cw, ch, grid, max, text = true, size = 0.105, hiCol, rowLab, colLab, rowSize = 0.1, show }: {
  x: number; y: number; cw: number; ch: number; grid: number[][]; max: number; text?: boolean; size?: number; hiCol?: number; show?: (i: number, j: number) => boolean; rowLab?: string[]; colLab?: string[]; rowSize?: number;
}) {
  const shade = (v: number) => { const k = Math.max(0, Math.min(1, v / max)); const m = (a: number, b: number) => Math.round(a + (b - a) * k); return `rgb(${m(248, 37)},${m(250, 99)},${m(252, 235)})`; };
  return (
    <group>
      {grid.map((row, i) => row.map((v, j) => (show && !show(i, j) ? <R key={`${i}-${j}`} x={x + j * cw + 0.012} y={y + i * ch + 0.012} w={cw - 0.024} h={ch - 0.024} color="#f1f5f9" z={0.03} /> : (
        <group key={`${i}-${j}`}>
          <R x={x + j * cw + 0.012} y={y + i * ch + 0.012} w={cw - 0.024} h={ch - 0.024} color={shade(v)} z={0.03} />
          {text && <Label position={[x + (j + 0.5) * cw, y + (i + 0.5) * ch, 0.08]} size={size} color={v / max > 0.55 ? '#ffffff' : '#0f172a'}>{Number.isInteger(v) ? String(v) : v >= 10 ? v.toFixed(0) : v.toFixed(2).replace(/^0\./, '.')}</Label>}
        </group>
      ))))}
      {rowLab?.map((t, i) => <Label key={`r${i}`} position={[x - 0.08, y + (i + 0.5) * ch, 0.08]} size={rowSize} color={COL.slate} anchorX="right">{t}</Label>)}
      {colLab?.map((t, j) => <Label key={`c${j}`} position={[x + (j + 0.5) * cw, y - 0.14, 0.08]} size={rowSize} color={COL.slate}>{t}</Label>)}
      {hiCol !== undefined && <Outline x={x + hiCol * cw} y={y} w={cw} h={grid.length * ch} color={COL.org} width={2.6} z={0.14} />}
    </group>
  );
}
export const c3 = (v: number) => v.toLocaleString('en-US');
