/**
 * Fine-tuning embedding models, part 1: building pairs from logs and FAQ, synthetic queries, the in-batch ranking loss on 3 pairs, duplicates in a batch.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: ftembData.ts, rows: ftembRows.ts.
 */
import { Cap, COL, Col, Label, Node, R, Story, Tbl, useRow, type SceneDef } from './TembKit';
import { DUP, CLEAN, DUP_B, FAQ_NEW, LOG_STAGES, M_COLLOSS, M_COS, M_LOSS, M_MEAN, M_P, M_UNIFORM, PAIRS, SYN, SYN_RAW, f2, f3, ci, pc } from './ftembData';
import { f1g, f1h, f2g, f2h, f3g, f3h, f4g, f4h } from './ftembRows';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const c2 = (x: number) => f2(x, 2).replace(/^0\./, '.');

/* ================= 1. pairs from your own data ================= */
const HB = (x0: number, y: number, n: number, sc: number, color: string, text: string, op = 0.85) => (
  <group>
    <R x={x0} y={y} w={n * sc} h={0.24} color={color} opacity={op} z={0.06} />
    <Label position={[x0 + n * sc + 0.1, y + 0.12, 0.1]} size={0.1} color={COL.ink} anchorX="left">{text}</Label>
  </group>
);
function PairsPic() {
  const { on } = useRow(), sc = 2.0 / 1200, x0 = -4.8;
  const names = ['searches', 'with a click', 'no repeats', 'kept'];
  return (
    <group>
      <Cap x={-3.4} y={1.65} size={0.11} color={COL.slate}>from a month of search logs to training pairs</Cap>
      {LOG_STAGES.map((n, i) => (on(i) ? <group key={i}>{HB(x0, 1.15 - i * 0.48, n, sc, i === 3 ? COL.blu : '#94a3b8', `${names[i]} ${ci(n)}`)}</group> : null))}
      {on(5) && HB(x0, -0.85, FAQ_NEW, sc, COL.grn, `new FAQ pairs ${FAQ_NEW}`)}
      {on(6) && HB(x0, -1.4, PAIRS, sc, COL.org, `training pairs ${PAIRS}`)}
    </group>
  );
}
function SourcesPic() {
  const { on } = useRow();
  const src = ['click logs', 'tickets', 'FAQ pages'];
  return (
    <group>
      {src.map((s, i) => (on(1) ? <Node key={s} x={-4.3} y={1.1 - i * 0.7} w={1.3} h={0.4} label={s} size={0.1} color={COL.blu} /> : null))}
      {on(2) && <Node x={-2.75} y={0.4} w={1.0} h={0.5} label="filters" size={0.11} color={COL.org} />}
      {on(2) && <Label position={[-3.45, 0.4, 0.1]} size={0.16} color={COL.slate}>→</Label>}
      {on(2) && <Node x={-1.55} y={0.4} w={0.75} h={0.5} label="pairs" size={0.1} color={COL.grn} />}
      {on(2) && <Label position={[-2.0, 0.4, 0.1]} size={0.16} color={COL.slate}>→</Label>}
      {on(3) && <Cap x={-3.2} y={-0.9} size={0.1} color={COL.slate}>a click is a vote, not proof</Cap>}
      {on(5) && <Cap x={-3.2} y={-1.3} size={0.1} color={COL.org}>keep the source of every pair</Cap>}
    </group>
  );
}
export const pairsDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A month of search logs and one FAQ page, step by step', name: '1 logs to pairs', title: 'counting the pairs', tone: 'amber', rows: f1h, Pic: PairsPic },
  { k: 'gen', cap: '2 · The general view: where pairs come from', name: '2 sources', title: 'pairs from your own data', tone: 'violet', rows: f1g, Pic: SourcesPic },
];

/* ================= 2. synthetic queries ================= */
function SynPic() {
  const { on } = useRow(), sc = 2.0 / 1500, x0 = -4.8;
  return (
    <group>
      <Cap x={-3.4} y={1.65} size={0.11} color={COL.slate}>generated queries after each gate</Cap>
      {on(1) && HB(x0, 1.1, SYN_RAW, sc, '#94a3b8', `generated ${ci(SYN_RAW)}`)}
      {on(3) && HB(x0, 0.6, SYN.roundTrip, sc, COL.blu, `in the top 5 ${SYN.roundTrip}`)}
      {on(4) && HB(x0, 0.1, SYN.dedup, sc, COL.teal, `after dedup ${SYN.dedup}`)}
      {on(6) && <group>
        <R x={x0} y={-0.9} w={PAIRS * sc} h={0.28} color={COL.org} opacity={0.85} z={0.06} />
        <R x={x0 + PAIRS * sc} y={-0.9} w={SYN.dedup * sc} h={0.28} color={COL.teal} opacity={0.85} z={0.06} />
        <Label position={[x0, -1.2, 0.1]} size={0.1} color={COL.org} anchorX="left">{`real ${PAIRS}`}</Label>
        <Label position={[x0 + PAIRS * sc + 0.1, -1.2, 0.1]} size={0.1} color={COL.teal} anchorX="left">{`synthetic ${SYN.dedup}`}</Label>
      </group>}
    </group>
  );
}
function SynGenPic() {
  const { on } = useRow();
  const n = ['passage', 'model writes queries', 'top-5 check', 'near-duplicate filter'];
  return (
    <group>
      {n.map((s, i) => (on(i) ? <Node key={s} x={-3.3} y={1.3 - i * 0.65} w={2.2} h={0.4} label={s} size={0.105} color={[COL.slate, COL.blu, COL.org, COL.teal][i]} /> : null))}
      {on(4) && <Cap x={-3.3} y={-1.45} size={0.1} color={COL.red}>hard queries can be dropped by the check</Cap>}
    </group>
  );
}
export const synDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · 300 passages turned into queries, then filtered', name: '1 generate and filter', title: 'synthetic queries by count', tone: 'amber', rows: f2h, Pic: SynPic },
  { k: 'gen', cap: '2 · The general view: what the filters buy and cost', name: '2 the pipeline', title: 'coverage, not realism', tone: 'violet', rows: f2g, Pic: SynGenPic },
];

/* ================= 3. in-batch ranking loss on 3 pairs ================= */
function MnrlPic() {
  const { on } = useRow();
  const show = (i: number) => (i === 0 ? on(2) : i === 1 ? on(4) : on(5));
  return (
    <group>
      <Cap x={-4.0} y={1.7} size={0.1} color={COL.slate}>cosines</Cap>
      <Cap x={-2.2} y={1.7} size={0.1} color={COL.slate}>softmax per row</Cap>
      {on(0) && <Tbl x={-4.6} top={1.15} cw={0.6} ch={0.36} size={0.1} head={['d1', 'd2', 'd3']} side={['q1', 'q2', 'q3']} rows={M_COS.map((r) => r.map(c2))} fill={(i, j) => (i === j ? '#dcfce7' : i === 0 && j === 1 ? '#fee2e2' : '#f8fafc')} />}
      <Tbl x={-2.5} top={1.15} cw={0.6} ch={0.36} size={0.1} head={['d1', 'd2', 'd3']} rows={M_P.map((r) => r.map((p) => (p < 0.0005 ? '.000' : d3(p))))} show={(i) => show(i)} fill={(i, j) => (i === j ? '#dcfce7' : '#f8fafc')} />
      {M_LOSS.map((l, i) => (on(i === 0 ? 3 : i === 1 ? 4 : 5) ? <Col key={i} x={-4.2 + i * 0.8} y0={-1.5} w={0.45} h={Math.max(l * 3, 0.012)} color={COL.org} text={d3(l)} name={`row ${i + 1}`} size={0.09} /> : null))}
      {on(6) && <Cap x={-1.9} y={-1.0} size={0.11} color={COL.org}>{`batch loss ${d3(M_MEAN)}`}</Cap>}
    </group>
  );
}
function MnrlGenPic() {
  const { on } = useRow();
  return (
    <group>
      {on(2) && <Col x={-4.6} y0={-1.4} w={0.5} h={M_UNIFORM * 1.5} color="#94a3b8" text={f2(M_UNIFORM, 2)} name="all tied" size={0.09} />}
      {M_LOSS.map((l, i) => (on(3) ? <Col key={`r${i}`} x={-3.6 + i * 0.6} y0={-1.4} w={0.4} h={Math.max(l * 1.5, 0.012)} color={COL.org} text={d3(l)} name={`row ${i + 1}`} size={0.085} /> : null))}
      {M_COLLOSS.map((l, i) => (on(3) ? <Col key={`c${i}`} x={-1.5 + i * 0.6 - 0.1} y0={-1.4} w={0.4} h={Math.max(l * 1.5, 0.012)} color={COL.blu} text={d3(l)} name={`col ${i + 1}`} size={0.085} /> : null))}
      <Cap x={-3.6} y={1.5} size={0.1} color={COL.org}>rows: query picks its passage</Cap>
      <Cap x={-3.6} y={1.2} size={0.1} color={COL.blu}>columns: passage picks its query</Cap>
    </group>
  );
}
export const mnrlDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The ranking loss on a batch of 3 pairs', name: '1 three pairs', title: 'softmax over the batch', tone: 'amber', rows: f3h, Pic: MnrlPic },
  { k: 'gen', cap: '2 · The general view: rows, columns and a tie', name: '2 both directions', title: 'every pair is a negative', tone: 'violet', rows: f3g, Pic: MnrlGenPic },
];

/* ================= 4. duplicates in a batch ================= */
function DupPic() {
  const { on } = useRow();
  const nm = ['own', 'copy', 'c', 'd'];
  return (
    <group>
      {on(3) && DUP.p.map((p, i) => <Col key={`d${i}`} x={-4.7 + i * 0.55} y0={-1.1} w={0.4} h={Math.max(p * 1.8, 0.012)} color={i < 2 ? COL.red : '#94a3b8'} text={d3(p)} name={nm[i]} size={0.085} />)}
      {on(5) && CLEAN.p.map((p, i) => <Col key={`c${i}`} x={-2.3 + i * 0.55} y0={-1.1} w={0.4} h={Math.max(p * 1.8, 0.012)} color={i === 0 ? COL.grn : '#94a3b8'} text={d3(p)} name={nm[i]} size={0.085} />)}
      {on(3) && <Cap x={-3.7} y={1.0} size={0.1} color={COL.red}>copies tie: p stops at .5</Cap>}
      {on(5) && <Cap x={-1.3} y={1.0} size={0.1} color={COL.grn}>distinct batch</Cap>}
    </group>
  );
}
function DupGenPic() {
  const { on } = useRow();
  return (
    <group>
      {DUP_B.map((r, i) => (on(2 + i) ? <Col key={r.b} x={-4.5 + i * 0.85} y0={-1.2} w={0.5} h={r.p * 2.3} color={COL.blu} text={pc(r.p, 1)} name={`B ${r.b}`} size={0.1} /> : null))}
      <Cap x={-3.2} y={1.45} size={0.1} color={COL.slate}>chance a random batch has no repeated passage</Cap>
      {on(7) && <Cap x={-3.2} y={-1.85} size={0.1} color={COL.grn}>fix: sample batches without repeating a passage</Cap>}
    </group>
  );
}
export const dupDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Two queries about one passage in the same batch', name: '1 a copy as negative', title: 'a loss floor of ln 2', tone: 'amber', rows: f4h, Pic: DupPic },
  { k: 'gen', cap: '2 · The general view: how often it happens', name: '2 batch odds', title: 'repeated passages', tone: 'violet', rows: f4g, Pic: DupGenPic },
];

export const PairsMovie = () => <Story defs={pairsDefs} />;
export const SynMovie = () => <Story defs={synDefs} />;
export const MnrlMovie = () => <Story defs={mnrlDefs} />;
export const DupMovie = () => <Story defs={dupDefs} />;
