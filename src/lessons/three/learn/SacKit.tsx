/** Shared drawing pieces for the search-autocomplete story movies: the trie, columns of cells that appear with the card rows. Numbers: sacStoryData.ts. */
import type { ReactNode } from 'react';
import { COL, Cell, Label, Node, Seg } from './SftKit';
import { NODES, type TNode } from './sacStoryData';

export * from './SftKit';

const X0 = -4.55, DX = 0.62, TOPY = 1.2, DY = 0.34;
export const tx = (n: TNode) => X0 + n.x * DX;
export const ty = (n: TNode) => TOPY - n.y * DY;
export type NodeLook = { fill?: string; edge?: string; text?: string };
/** the whole trie; look(n) colours a node, show(n) says whether it is drawn yet */
export function Tree({ look = () => ({}), show = () => true, counts = true }: { look?: (n: TNode) => NodeLook; show?: (n: TNode) => boolean; counts?: boolean }): ReactNode {
  return (
    <group>
      {NODES.map((n) => show(n) && n.parent >= 0 && (
        <Seg key={`e${n.id}`} a={[tx(NODES[n.parent]) + 0.17, ty(NODES[n.parent])]} b={[tx(n) - 0.17, ty(n)]} color={look(n).edge ?? '#94a3b8'} width={look(n).edge ? 3 : 1.5} z={0.06} />
      ))}
      {NODES.map((n) => show(n) && (
        <group key={n.id}>
          <Node x={tx(n)} y={ty(n)} w={n.id === 0 ? 0.42 : 0.3} h={0.26} label={n.id === 0 ? 'root' : n.ch} size={n.id === 0 ? 0.09 : 0.12} color={look(n).edge ?? COL.slate} fill={look(n).fill ?? '#ffffff'} lcolor={look(n).text ?? COL.ink} />
          {counts && n.end > 0 && (n.kids.length
            ? <Label position={[tx(n) + 0.05, ty(n) - 0.24, 0.1]} size={0.09} color={COL.org} anchorX="left">{String(n.end)}</Label>
            : <Label position={[tx(n) + 0.22, ty(n), 0.1]} size={0.1} color={COL.org} anchorX="left">{String(n.end)}</Label>)}
        </group>
      ))}
    </group>
  );
}

export type ColSpec = { head: string; at: number; cells: { t: string; fill?: string; color?: string; at?: number }[] };
/** a grid of cells with a row label column; column j appears at card row cols[j].at (a cell can override with its own at) */
export function Cols({ x, top, labels, cols, s, cw = 0.72, ch = 0.3, lw = 0.95, size = 0.105 }: { x: number; top: number; labels: string[]; cols: ColSpec[]; s: (i: number) => boolean; cw?: number; ch?: number; lw?: number; size?: number }): ReactNode {
  return (
    <group>
      {cols.map((c, j) => s(c.at) && <Label key={`h${j}`} position={[x + lw + (j + 0.5) * cw, top + 0.17, 0.1]} size={0.1} color={COL.slate}>{c.head}</Label>)}
      {labels.map((l, i) => <Label key={`l${i}`} position={[x, top - (i + 0.5) * ch, 0.1]} size={size} color={COL.ink} anchorX="left">{l}</Label>)}
      {cols.map((c, j) => c.cells.map((q, i) => s(q.at ?? c.at) && <Cell key={`${j}-${i}`} x={x + lw + (j + 0.5) * cw} y={top - (i + 0.5) * ch} w={cw} h={ch} fill={q.fill ?? '#f1f5f9'} text={q.t} color={q.color ?? COL.ink} size={size} />))}
    </group>
  );
}
