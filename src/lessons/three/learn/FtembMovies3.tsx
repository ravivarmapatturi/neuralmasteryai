/**
 * Fine-tuning embedding models, part 3: the re-indexing plan and cost, and when not to fine-tune (BM25, reranker).
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: ftembData.ts, rows: ftembRows.ts.
 */
import { Cap, COL, Col, Label, Node, R, Story, useRow, type SceneDef } from './TembKit';
import { BASE, BM25, BM_COMMON, BM_RARE, BM_RATIO, EPOCHS, HOT, RI_GB, RI_MIN, RI_MIN_PAR, f2, f3 } from './ftembData';
import { f8g, f8h, f9g, f9h } from './ftembRows';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');

/* ================= 8. re-indexing plan and cost ================= */
function ReindexPic() {
  const { on } = useRow(), sc = 3.0 / RI_MIN;
  return (
    <group>
      <Cap x={-3.3} y={1.7} size={0.1} color={COL.slate}>time to re-embed the corpus</Cap>
      {on(1) && <group><R x={-4.8} y={1.15} w={RI_MIN * sc} h={0.24} color={COL.org} opacity={0.85} z={0.06} /><Label position={[-4.8 + RI_MIN * sc + 0.1, 1.27, 0.1]} size={0.1} color={COL.ink} anchorX="left">{`1 GPU: ${f2(RI_MIN, 1)} min`}</Label></group>}
      {on(2) && <group><R x={-4.8} y={0.55} w={RI_MIN_PAR * sc} h={0.24} color={COL.grn} opacity={0.85} z={0.06} /><Label position={[-4.8 + RI_MIN_PAR * sc + 0.1, 0.67, 0.1]} size={0.1} color={COL.ink} anchorX="left">{`4 GPUs: ${f2(RI_MIN_PAR, 1)} min`}</Label></group>}
      {on(4) && <group><R x={-4.8} y={-0.7} w={1.3} h={0.5} color={COL.blu} opacity={0.75} z={0.06} /><Label position={[-4.15, -0.45, 0.1]} size={0.1} color={COL.ink}>{`old ${f2(RI_GB, 2)} GB`}</Label></group>}
      {on(5) && <group><R x={-3.4} y={-0.7} w={1.3} h={0.5} color={COL.teal} opacity={0.75} z={0.06} /><Label position={[-2.75, -0.45, 0.1]} size={0.1} color={COL.ink}>{`new ${f2(RI_GB, 2)} GB`}</Label></group>}
      {on(5) && <Cap x={-3.0} y={-1.1} size={0.1} color={COL.slate}>both live until the cut-over</Cap>}
    </group>
  );
}
function PlanPic() {
  const { on } = useRow();
  const n = ['build new beside old', 'encode with the new model', 'replay sample queries', 'flip the alias', 'keep old to roll back'];
  return (
    <group>
      {n.map((s, i) => (on(i) ? <Node key={s} x={-3.3} y={1.4 - i * 0.62} w={2.6} h={0.4} label={`${i + 1}  ${s}`} size={0.1} color={[COL.slate, COL.org, COL.blu, COL.grn, COL.vio][i]} /> : null))}
      {on(5) && <Cap x={-3.3} y={-1.9} size={0.1} color={COL.red}>never mix new queries with old passage vectors</Cap>}
    </group>
  );
}
export const reindexDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Re-embedding 2 million passages: time, bytes and catch-up', name: '1 time and bytes', title: 'the bill for one re-index', tone: 'amber', rows: f8h, Pic: ReindexPic },
  { k: 'gen', cap: '2 · The general view: a cut-over that can be undone', name: '2 the plan', title: 'dual index, then flip', tone: 'violet', rows: f8g, Pic: PlanPic },
];

/* ================= 9. when not to fine-tune ================= */
function BmPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.1} color={COL.slate}>idf: how much one match is worth</Cap>
      {on(2) && <Col x={-4.2} y0={-1.2} w={0.7} h={BM_RARE * 0.33} color={COL.org} text={f2(BM_RARE, 2)} name="E4021" size={0.11} />}
      {on(3) && <Col x={-2.9} y0={-1.2} w={0.7} h={BM_COMMON * 0.33} color={COL.blu} text={f2(BM_COMMON, 2)} name="error" size={0.11} />}
      {on(5) && <Cap x={-2.5} y={0.5} size={0.11} color={COL.org}>{`code wins by ×${f2(BM_RATIO, 2)}`}</Cap>}
    </group>
  );
}
function BaselinePic() {
  const { on } = useRow();
  const dom = [{ n: 'BM25', v: BM25.dom.m, c: COL.amb }, { n: 'general', v: BASE.dom.m, c: COL.slate }, { n: 'tuned', v: HOT.dom[EPOCHS].m, c: COL.grn }];
  const gen = [{ n: 'BM25', v: BM25.gen.m, c: COL.amb }, { n: 'general', v: BASE.gen.m, c: COL.slate }];
  return (
    <group>
      <Cap x={-3.9} y={1.6} size={0.1} color={COL.slate}>new-domain queries</Cap>
      <Cap x={-1.5} y={1.6} size={0.1} color={COL.slate}>general queries</Cap>
      {dom.map((b, i) => (on(1) ? <Col key={b.n} x={-4.6 + i * 0.85} y0={-1.2} w={0.5} h={b.v * 2.4} color={b.c} text={d3(b.v)} name={b.n} size={0.09} /> : null))}
      {gen.map((b, i) => (on(2) ? <Col key={b.n} x={-2.0 + i * 0.85} y0={-1.2} w={0.5} h={b.v * 2.4} color={b.c} text={d3(b.v)} name={b.n} size={0.09} /> : null))}
    </group>
  );
}
export const baselineDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A rare code and a common word under BM25', name: '1 rare against common', title: 'what a lexical match is worth', tone: 'amber', rows: f9h, Pic: BmPic },
  { k: 'gen', cap: '2 · The general view: the baseline to beat', name: '2 baseline first', title: 'BM25 in the toy world', tone: 'violet', rows: f9g, Pic: BaselinePic },
];

export const ReindexMovie = () => <Story defs={reindexDefs} />;
export const BaselineMovie = () => <Story defs={baselineDefs} />;
