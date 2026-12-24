/**
 * Retrieval-architecture story movies, part 3: the seeded experiment (recall against work for a flat scan, IVF and a small HNSW) and the whole run.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rraData.ts, rows: rraRows.ts.
 */
import { Dot, bx, by, type Bx } from './ProbKit';
import { EFS, ci, HN_TINY, HNSW_W, IVF_TINY, IVF_W, N_W, NPROBES, TRUTH, d3, nt, reach } from './rraData';
import { r10f, r10h, r10i, r10n, r11 } from './rraRows';
import { Arr, Axes, COL, Cap, CapL, Hbar, Node, Poly, Seg, Story, TinyMap, useRow, type SceneDef } from './RraKit';

const n1 = (v: number) => nt(v, 3).replace(/^0\./, '.');

/* ================= 10. the experiment ================= */
function ExpHandPic() {
  const s = useRow();
  return (
    <group>
      <TinyMap names col={() => COL.blu}
        rings={[...(s(0) ? [{ ids: TRUTH, color: COL.grn, w: 3.6 }, { ids: IVF_TINY[0].top, color: COL.blu, w: 1.6 }] : []), ...(s(2) ? [{ ids: HN_TINY[1].top, color: COL.org, w: 1 }] : [])]}
        lab={(i) => (s(1) && TRUTH.includes(i) && IVF_TINY[0].top.includes(i) ? 'both' : undefined)} />
      {s(3) && <CapL x={-4.5} y={-1.88} color={COL.slate} size={0.1}>green ring = true top 3; blue ring = what nprobe 1 returned</CapL>}
    </group>
  );
}
type Bar = { l: string; rec: number; work: number };
function BarsPic({ bars, color, marks }: { bars: Bar[]; color: string; marks: { at: number; label: string }[] }) {
  const s = useRow(), k = 3.2, x0 = -3.5, yb = 1.2 - (bars.length - 1) * 0.4 - 0.2;
  return (
    <group>
      {s(0) && <Cap x={-2.3} y={1.62} color={COL.slate} size={0.1}>bar = mean recall@10 over 10 worlds; number = mean distances</Cap>}
      {bars.map((b, i) => s(i + 2) && <Hbar key={b.l} x0={x0} y={1.2 - i * 0.4} len={b.rec * k} h={0.27} color={color} text={`${n1(b.rec)} · ${b.work >= 1000 ? ci(b.work) : nt(b.work, 1)}`} label={b.l} lx={x0 - 0.1} />)}
      {marks.map((m, i) => s(bars.length + 2 + i) && (
        <group key={m.label}>
          <Seg a={[x0 + m.at * k, 1.45]} b={[x0 + m.at * k, yb]} color={COL.red} width={2} dashed z={0.12} />
          <CapL x={x0 + m.at * k + 0.08} y={yb - 0.12 - i * 0.22} color={COL.red} size={0.1}>{m.label}</CapL>
        </group>
      ))}
      {s(1) && <CapL x={-4.7} y={-1.9} color={COL.slate} size={0.1}>{`flat scan for comparison: recall 1, work ${ci(N_W)}`}</CapL>}
    </group>
  );
}
const pick = (a: { rec: number; work: number }[], idx: number[], lab: (j: number) => string): Bar[] => idx.map((j) => ({ l: lab(j), rec: a[j].rec, work: a[j].work }));
const ExpIvfPic = () => <BarsPic bars={pick(IVF_W, [0, 2, 4, 6, 7], (j) => `nprobe ${NPROBES[j]}`)} color={COL.blu} marks={[{ at: 0.95, label: 'recall .95' }]} />;
const ExpHnswPic = () => <BarsPic bars={pick(HNSW_W, [0, 2, 4, 5, 7], (j) => `ef ${EFS[j]}`)} color={COL.org} marks={[{ at: 0.95, label: 'recall .95' }, { at: 0.99, label: 'recall .99' }]} />;

const B: Bx = { x0: -4.1, y0: -1.15, w: 3.7, h: 2.5, xr: [0, 650], yr: [0.65, 1.02] };
const P = (x: number, y: number): [number, number] => [bx(B, x), by(B, y)];
function ExpFrontPic() {
  const s = useRow(), i95 = reach(IVF_W, 0.95), h95 = reach(HNSW_W, 0.95);
  return (
    <Axes b={B} title="recall@10 against distances computed" xl="distances computed per question" xt={[0, 100, 200, 300, 400, 500, 600]} yt={[0.7, 0.8, 0.9, 1]} ts={0.09}>
      {s(0) && <Poly b={B} xy={IVF_W.filter((p) => p.work <= 650).map((p) => [p.work, p.rec] as [number, number])} color={COL.blu} />}
      {s(0) && <Poly b={B} xy={HNSW_W.map((p) => [p.work, p.rec] as [number, number])} color={COL.org} />}
      {s(0) && IVF_W.filter((p) => p.work <= 650).map((p, i) => <Dot key={`i${i}`} p={P(p.work, p.rec)} r={0.06} color={COL.blu} />)}
      {s(0) && HNSW_W.map((p, i) => <Dot key={`h${i}`} p={P(p.work, p.rec)} r={0.06} color={COL.org} />)}
      {s(0) && <CapL x={B.x0 - 0.3} y={B.y0 - 0.66} color={COL.grn} size={0.1}>{`off the chart to the right: flat (${ci(N_W)}) and IVF nprobe 20 and 45`}</CapL>}
      {s(0) && <CapL x={-1.2} y={-0.3} color={COL.blu} size={0.11}>IVF, nprobe 1 to 12 shown</CapL>}
      {s(0) && <CapL x={-1.2} y={-0.55} color={COL.org} size={0.11}>HNSW, ef 10 to 200</CapL>}
      {s(0) && <Seg a={[B.x0, by(B, 0.95)]} b={[B.x0 + B.w, by(B, 0.95)]} color={COL.red} width={1.2} dashed z={0.1} />}
      {s(1) && <Seg a={[B.x0, by(B, 0.99)]} b={[B.x0 + B.w, by(B, 0.99)]} color={COL.red} width={1.2} dashed z={0.1} />}
      {s(2) && <Dot p={P(IVF_W[i95].work, IVF_W[i95].rec)} r={0.1} color={COL.blu} z={0.12} />}
      {s(2) && <Dot p={P(HNSW_W[h95].work, HNSW_W[h95].rec)} r={0.1} color={COL.org} z={0.12} />}
    </Axes>
  );
}
export const expDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · How recall and work are counted, on the tiny set', name: '1 counting', title: 'recall@3 and work, by hand', tone: 'amber', note: 'the same twelve points as steps 1 to 3', rows: r10h, Pic: ExpHandPic },
  { k: 'ivf', cap: '2 · Measured: IVF, nprobe sweep', name: '2 IVF', title: '2,000 points, ten worlds', tone: 'teal', note: 'seeded; 45 lists; recall@10 against the flat scan', rows: r10i, Pic: ExpIvfPic },
  { k: 'hnsw', cap: '3 · Measured: HNSW, ef sweep', name: '3 HNSW', title: 'same points, a small graph', tone: 'rose', note: 'seeded; 8 links a point; recall@10 against the flat scan', rows: r10n, Pic: ExpHnswPic },
  { k: 'front', cap: '4 · The general view: recall against work', name: '4 frontier', title: 'what each recall cost', tone: 'violet', note: 'one dot per setting; up and to the left is better; the dashed lines are recall .95 and .99', rows: r10f, Pic: ExpFrontPic },
];

/* ================= 11. the whole run ================= */
function RunPic() {
  const s = useRow(), names = ['flat scan', 'IVF lists', 'HNSW walk', 'PQ codes', 'MaxSim', 'query variants', 'measured'];
  const pos = (i: number): [number, number] => (i < 4 ? [-4.0 + i * 1.3, 0.9] : [-3.4 + (i - 4) * 1.5, -0.4]);
  return (
    <group>
      {names.map((n, i) => s(i) && (
        <group key={n}>
          <Node x={pos(i)[0]} y={pos(i)[1]} w={1.15} h={0.42} label={n} size={0.1} color={[COL.slate, COL.blu, COL.org, COL.grn, COL.vio, COL.teal, COL.red][i]} />
          {i > 0 && i !== 4 && <Arr a={[pos(i - 1)[0] + 0.6, pos(i - 1)[1]]} b={[pos(i)[0] - 0.6, pos(i)[1]]} />}
        </group>
      ))}
      {s(4) && <Cap x={-2.3} y={1.55} color={COL.slate} size={0.1}>find it, shrink it, keep detail, widen the net</Cap>}
    </group>
  );
}
export const runDefs: SceneDef[] = [{ k: 'run', cap: 'The numbers you walked, one per idea', name: 'the run', title: 'one tiny set, every index', tone: 'green', note: 'every number on the card was worked in the steps before', rows: r11, Pic: RunPic }];

export const ExpMovie = () => <Story defs={expDefs} />;
export const RunMovie = () => <Story defs={runDefs} />;
void d3;
