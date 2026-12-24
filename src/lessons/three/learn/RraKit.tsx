/**
 * Shared pieces of the retrieval-architectures story movies: the Story / Pic / Note / Card fit of RagKit plus a small 2-D map of the twelve chunk vectors
 * and the question that steps 1 to 3 and 10 draw on. Numbers: rraData.ts.
 */
import { Dot } from './ProbKit';
import { COL, Cap, CapL, Outline, R, Seg } from './RagKit';
import { PTS, Q, pn } from './rraData';

export * from './RagKit';
export { Dot };

export const MX = (x: number) => -4.4 + x * 0.42;
export const MY = (y: number) => -1.5 + y * 0.3;
export const GCOL = [COL.blu, COL.org, COL.vio];
export type MapProps = {
  col?: (i: number) => string; lab?: (i: number) => string | undefined; names?: boolean; query?: boolean;
  rings?: { ids: number[]; color: string; w?: number }[];
  edges?: { a: number; b: number; color: string; w?: number; dashed?: boolean }[];
  toQ?: { i: number; color: string }[];
  cents?: { at: [number, number]; name: string; color: string }[];
  boxes?: { ids: number[]; color: string }[];
  raw?: { a: [number, number]; b: [number, number]; color: string; text?: string }[];
};
/** the twelve chunk vectors on a 0..10 grid, the question as a red dot, optional links, rings, centroids and list outlines */
export function TinyMap({ col, lab, names = false, query = true, rings = [], edges = [], toQ = [], cents = [], boxes = [], raw = [] }: MapProps) {
  const at = (i: number): [number, number] => [MX(PTS[i][0]), MY(PTS[i][1])];
  return (
    <group>
      <R x={-4.55} y={-1.65} w={4.45} h={3.25} color="#f8fafc" z={0.01} />
      {boxes.map((b, k) => {
        const xs = b.ids.map((i) => at(i)[0]), ys = b.ids.map((i) => at(i)[1]);
        return <Outline key={k} x={Math.min(...xs) - 0.22} y={Math.min(...ys) - 0.22} w={Math.max(...xs) - Math.min(...xs) + 0.44} h={Math.max(...ys) - Math.min(...ys) + 0.44} color={b.color} width={2.4} z={0.05} dashed />;
      })}
      {edges.map((e, k) => <Seg key={k} a={at(e.a)} b={at(e.b)} color={e.color} width={e.w ?? 1.4} dashed={e.dashed} z={0.04} />)}
      {toQ.map((e, k) => <Seg key={k} a={at(e.i)} b={[MX(Q[0]), MY(Q[1])]} color={e.color} width={2} z={0.05} />)}
      {raw.map((r, k) => (
        <group key={k}>
          <Seg a={r.a} b={r.b} color={r.color} width={1.6} dashed z={0.05} />
          {r.text && <CapL x={r.a[0] + (r.b[0] - r.a[0]) * 0.68 + 0.05} y={r.a[1] + (r.b[1] - r.a[1]) * 0.68 + 0.08} size={0.1} color={r.color}>{r.text}</CapL>}
        </group>
      ))}
      {PTS.map((_, i) => (
        <group key={i}>
          <Dot p={at(i)} r={0.09} color={col ? col(i) : COL.blu} z={0.1} />
          {names && <CapL x={at(i)[0] + 0.1} y={at(i)[1] - 0.15} size={0.085}>{pn(i)}</CapL>}
          {lab?.(i) !== undefined && <Cap x={at(i)[0]} y={at(i)[1] + 0.2} size={0.1} color={COL.ink}>{lab(i) as string}</Cap>}
        </group>
      ))}
      {rings.flatMap((r, k) => r.ids.map((i) => <Outline key={`${k}-${i}`} x={at(i)[0] - 0.15} y={at(i)[1] - 0.15} w={0.3} h={0.3} color={r.color} width={r.w ?? 2.4} z={0.12} />))}
      {cents.map((c) => (
        <group key={c.name}>
          <Cap x={c.at[0]} y={c.at[1]} color={c.color} size={0.2}>×</Cap>
          <CapL x={c.at[0] + 0.12} y={c.at[1] + 0.14} color={c.color} size={0.11}>{c.name}</CapL>
        </group>
      ))}
      {query && <Dot p={[MX(Q[0]), MY(Q[1])]} r={0.13} color={COL.red} z={0.14} />}
      {query && <CapL x={MX(Q[0]) - 0.34} y={MY(Q[1]) + 0.16} color={COL.red} size={0.11}>q</CapL>}
    </group>
  );
}
