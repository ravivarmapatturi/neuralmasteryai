/**
 * Layout fit for the BERT-classifier movies. Text is HTML with a 12 px floor while the drawing shrinks with a short canvas,
 * so on a small canvas the picture is stretched sideways into the free area left of the step card, and the one-line note
 * moves to the strip under the card. On a tall canvas nothing moves. Numbers and content are untouched.
 */
import { createContext, useContext, useRef, useState, type ReactNode, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Group, type PerspectiveCamera } from 'three';
import { Card as BaseCard, CX, Label, COL } from './SftKit';

type Fit = { kx: number; ky: number; px: number; py: number; left: number; noteW: number; ppu: number };
const Ctx = createContext<MutableRefObject<Fit> | null>(null);
const CARD_HALF_PX = 205;
const PIC_TOP = 1.6;
const v = new Vector3();

/** the picture of a scene: everything except the note and the card is stretched and slid to fit beside the card */
export function Pic({ w = 4.8, children }: { w?: number; children: ReactNode }) {
  const g = useRef<Group>(null);
  const st = useRef<Fit>({ kx: 1, ky: 1, px: 0, py: 0, left: -4.75, noteW: 6, ppu: 40 });
  useFrame(({ camera, size }) => {
    const cam = camera as PerspectiveCamera;
    cam.updateMatrixWorld();
    const ndc = (x: number) => v.set(x, 0, 0).project(cam).x;
    const n0 = ndc(0), a = ndc(1) - n0; // NDC x per world unit
    const ppu = (a * size.width) / 2;
    if (!(ppu > 1)) return;
    const visLeft = (-1 - n0) / a;
    const right = CX - CARD_HALF_PX / ppu - 0.3;
    const leftMin = Math.min(-4.75, visLeft + 1.2);
    let kx = Math.min(2, Math.max(1, 70 / ppu));
    kx = Math.max(1, Math.min(kx, (right - leftMin) / w));
    const left = Math.min(-4.75, Math.max(leftMin, right - kx * w - 0.4));
    const ky = 1 + (kx - 1) * 0.15;
    const s = st.current;
    s.kx = kx; s.ky = ky; s.px = left + 4.75 * kx; s.py = PIC_TOP * (1 - ky); s.left = left;
    const noteRight = Math.min(right + 0.2, visLeft + (0.62 * size.width) / ppu);
    s.noteW = Math.max(3, noteRight - left); s.ppu = ppu;
    if (g.current) { g.current.scale.set(kx, ky, 1); g.current.position.set(s.px, s.py, 0); }
  });
  return <Ctx.Provider value={st}><group ref={g}>{children}</group></Ctx.Provider>;
}

/** puts its children back at plain scene coordinates, undoing the stretch of Pic */
function Plain({ children }: { children: ReactNode }) {
  const st = useContext(Ctx);
  const g = useRef<Group>(null);
  useFrame(() => {
    if (!st || !g.current) return;
    const s = st.current;
    g.current.scale.set(1 / s.kx, 1 / s.ky, 1);
    g.current.position.set(-s.px / s.kx, -s.py / s.ky, 0);
  });
  return <group ref={g}>{children}</group>;
}

/** the note of a scene, drawn under the step card and broken into lines that fit the free width */
export function Note({ children, color = COL.slate }: { y?: number; children: string; color?: string }) {
  const st = useContext(Ctx);
  const [g, setG] = useState({ x: -4.75, cpl: 60, lh: 0.38 });
  useFrame(() => {
    if (!st) return;
    const { left, noteW, ppu } = st.current;
    const x = Math.round(left * 8) / 8, cpl = Math.max(20, Math.floor((noteW * ppu) / 6.4 / 2) * 2), lh = Math.round((15 / ppu) * 100) / 100;
    if (x !== g.x || cpl !== g.cpl || lh !== g.lh) setG({ x, cpl, lh });
  });
  const lines: string[] = [];
  let cur = '';
  for (const w of children.split(' ')) {
    if (cur && (cur + ' ' + w).length > g.cpl) { lines.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return (
    <Plain>
      {lines.map((l, i) => <Label key={i} position={[g.x, -2.5 + (lines.length - 1 - i) * g.lh, 0.1]} size={0.12} color={color} anchorX="left">{l}</Label>)}
    </Plain>
  );
}

/** the step card, kept at its own place whatever Pic does */
export function Card(p: React.ComponentProps<typeof BaseCard>) {
  return <Plain><BaseCard {...p} /></Plain>;
}
export { Plain };
