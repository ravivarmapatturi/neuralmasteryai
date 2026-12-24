/** Shared drawing pieces for the classical-model training story movies: re-exports the debugging kit and adds a left-aligned text line. Numbers: tcmlStoryData.ts + tcmlRuns.json. */
import { COL, Label } from './DbgKit';

export * from './DbgKit';

/** one left-aligned text line at (x, y) */
export const Ln = ({ x = -4.75, y, t, color = COL.ink, size = 0.105 }: { x?: number; y: number; t: string; color?: string; size?: number }) => (
  <Label position={[x, y, 0.1]} size={size} color={color} anchorX="left">{t}</Label>
);
export const TINT = { tr: '#dbeafe', te: '#fed7aa', pos: '#fecaca', neg: '#f1f5f9', ok: '#bbf7d0' };
