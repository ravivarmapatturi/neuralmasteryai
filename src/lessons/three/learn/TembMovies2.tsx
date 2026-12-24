/**
 * Training embedding models, part 2: in-batch negatives, hard and false negatives, the seeded runs, Matryoshka truncation.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tembStoryData.ts.
 */
import { Axes, Cap, COL, Col, HBars, Label, Chart, R, Seg, Story, Tbl, useRow, type Bx, type SceneDef } from './TembKit';
import {
  ARMS, ARM_NAME, ARM_ORDER, CHANCE, D, EX, EX_K, EX_NAMES, H_BOTH, H_FALSE, H_HARD, H_KEPT, H_MARGIN_RULE, H_POOL, H_POS, H_RANDOM, H_TAU, IB, IB_EXPLICIT_N, IB_HAND, INIT, L, MRL, MRL_DIMS, M_BYTES, M_D, M_K, M_Q, PLAIN, SEEDS, STEPS, C,
  f2, f3, f4, nt, pc, vec,
} from './tembStoryData';

/* ================= 5. in-batch negatives ================= */
const IBH = IB_HAND, IB32 = IB[1], IB4096 = IB[4];
const rowsIb = [
  `${IBH} pairs (q1, d1) to (q${IBH}, d${IBH}): ${2 * IBH} forward passes`,
  `one matrix product gives all ${IBH} × ${IBH} = ${IBH * IBH} similarities`,
  `diagonal: ${IBH} positives (q1 with d1, and so on)`,
  `off the diagonal: ${IBH} × ${IBH - 1} = ${IBH * (IBH - 1)} negatives, ${IBH - 1} for each query`,
  `row 1: pick d1 of d1..d${IBH}; a tie gives loss ln ${IBH} = ${f4(Math.log(IBH))}`,
  `${IB_EXPLICIT_N} explicit negatives each: ${IBH} × (1 + ${IB_EXPLICIT_N}) + ${IBH} = ${IBH * (1 + IB_EXPLICIT_N) + IBH} passes`,
  `in-batch: ${2 * IBH} passes give ${IBH * (IBH - 1)} negatives, the other way ${IBH * (1 + IB_EXPLICIT_N) + IBH} give ${IBH * IB_EXPLICIT_N}`,
];
function IbPic() {
  const { on } = useRow();
  const cs = 0.5, x0 = -4.5, top = 1.3;
  return (
    <group>
      {Array.from({ length: IBH }, (_, i) => Array.from({ length: IBH }, (_, j) => {
        const diag = i === j, show = diag ? on(2) : on(3);
        return <R key={`${i}${j}`} x={x0 + j * cs + 0.02} y={top - (i + 1) * cs + 0.02} w={cs - 0.04} h={cs - 0.04} color={show ? (diag ? COL.grn : COL.red) : '#e2e8f0'} opacity={show ? (diag ? 0.85 : 0.45) : 0.6} z={0.05} />;
      }))}
      {Array.from({ length: IBH }, (_, i) => <Label key={`q${i}`} position={[x0 - 0.25, top - (i + 0.5) * cs, 0.1]} size={0.1} color={COL.slate}>{`q${i + 1}`}</Label>)}
      {Array.from({ length: IBH }, (_, j) => <Label key={`d${j}`} position={[x0 + (j + 0.5) * cs, top + 0.15, 0.1]} size={0.1} color={COL.slate}>{`d${j + 1}`}</Label>)}
      {on(1) && <Cap x={-3.5} y={-0.95} size={0.1} color={COL.slate}>{`${IBH * IBH} cells from one product`}</Cap>}
      {on(3) && <Cap x={-3.5} y={-1.25} size={0.1} color={COL.red}>{`${IBH * (IBH - 1)} negatives (red)`}</Cap>}
      {on(2) && <Cap x={-3.5} y={-1.55} size={0.1} color={COL.grn}>{`${IBH} positives (green)`}</Cap>}
    </group>
  );
}
const rowsIbGen = [
  ...IB.map((r) => `B = ${r.b}: ${r.neg.toLocaleString('en-US')} negatives per query, grid ${f2(r.mb, 1)} MB`),
  'two pairs that answer alike in one batch are false negatives',
  'the grid is cheap; encoding the batch is what fills memory',
];
const IBB: Bx = { x0: -4.7, y0: -1.1, w: 3.6, h: 2.2, xr: [0, 5], yr: [0, 4] };
function IbGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Axes b={IBB} title="negatives per query (log scale)" xl="batch size" xt={IB.map((r, i): [number, string] => [i + 0.5, String(r.b)])} yt={[[0, '1'], [1, '10'], [2, '100'], [3, '1000']]} ts={0.085}>
        {IB.map((r, i) => (on(i) ? <R key={r.b} x={IBB.x0 + ((i + 0.15) / 5) * IBB.w} y={IBB.y0} w={(0.7 / 5) * IBB.w} h={(Math.log10(r.neg) / 4) * IBB.h} color={COL.blu} opacity={0.85} z={0.06} /> : null))}
      </Axes>
      {IB.map((r, i) => (on(i) ? <Label key={r.b} position={[IBB.x0 + ((i + 0.5) / 5) * IBB.w, IBB.y0 + (Math.log10(r.neg) / 4) * IBB.h + 0.12, 0.1]} size={0.09} color={COL.ink}>{String(r.neg)}</Label> : null))}
    </group>
  );
}
export const ibDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A batch of four pairs, counted', name: '1 four pairs', title: 'the free negatives', tone: 'amber', rows: rowsIb, Pic: IbPic },
  { k: 'gen', cap: '2 · The general view: negatives against batch size', name: '2 batch size', title: 'B − 1 negatives per query', tone: 'violet', rows: rowsIbGen, Pic: IbGenPic },
];

/* ================= 6. hard and false negatives ================= */
const A = H_POOL[0], Bn = H_POOL[1];
const pp = (p: number[], i: number) => f3(p[i]);
const rowsHard = [
  `query "How do I reset my password?", positive ${nt(H_POS.cos)}, τ = ${H_TAU}`,
  `easy negatives C ${nt(H_POOL[2].cos)}, D ${nt(H_POOL[3].cos)}: p(positive) ${pp(H_RANDOM.p, 0)}, loss ${f4(H_RANDOM.loss)}`,
  `hard negative A (wrong, ${nt(A.cos)}): p ${pp(H_HARD.p, 0)}, loss ${f4(H_HARD.loss)}`,
  `B (${nt(Bn.cos)}) scores above the positive: it also answers the question`,
  `used as a negative: p(positive) ${pp(H_FALSE.p, 0)}, loss ${f4(H_FALSE.loss)}`,
  `its push of ${pp(H_FALSE.p, 1)} drives a correct answer away from the query`,
  `rule: drop above positive − ${nt(H_MARGIN_RULE)}: keep ${H_KEPT.join(', ')}`,
  `A stays, B goes: loss ${f4(H_HARD.loss)} instead of ${f4(H_BOTH.loss)} with both`,
];
function HardPic() {
  const { on } = useRow();
  const items = [{ label: 'positive', v: H_POS.cos, color: COL.grn }, { label: 'A', v: A.cos, color: COL.amb }, { label: 'B', v: Bn.cos, color: COL.red }, { label: 'C', v: H_POOL[2].cos, color: COL.slate }, { label: 'D', v: H_POOL[3].cos, color: COL.slate }];
  const x = -4.8, w = 4.5, lab = 0.9, mx = 0.8, sx = (v: number) => x + lab + (v / mx) * (w - lab);
  return (
    <group>
      <Cap x={-2.8} y={1.7} size={0.1} color={COL.slate}>cosine of each candidate with the query</Cap>
      <HBars x={x} top={1.4} w={w} max={mx} items={items} bh={0.28} gap={0.16} size={0.1} labW={lab} show={(i) => (on(i === 0 ? 0 : i === 1 ? 2 : i === 2 ? 3 : 1) ? 1 : 0)} />
      {on(6) && <Seg a={[sx(H_POS.cos - H_MARGIN_RULE), -0.9]} b={[sx(H_POS.cos - H_MARGIN_RULE), 1.5]} color={COL.org} width={2} dashed />}
      {on(6) && <Cap x={-3.2} y={-1.05} size={0.095} color={COL.org}>dashed line: positive − 0.05; keep what is left of it</Cap>}
      {on(3) && <Cap x={-3.2} y={-1.4} size={0.095} color={COL.red}>B is a right answer, scored as a negative</Cap>}
      {on(2) && <Cap x={-3.2} y={-1.75} size={0.095} color={COL.amb}>A looks close but does not answer</Cap>}
    </group>
  );
}
const MN = ARMS.naive, MM = ARMS.margin;
const rowsHardGen = [
  'hard negatives: wrong documents the model scores highest',
  'the nearest one is likeliest a right answer in disguise',
  'guards: skip the top few ranks, keep a margin below the positive,',
  'check candidates with a stronger model, or use labels if you have them',
  `nearest-first mining picked a same-class doc ${pc(MN.fn.m)} of the time`,
  `with the margin rule ${pc(MM.fn.m)}; with class labels 0%`,
];
function HardGenPic() {
  const { on } = useRow();
  const x0 = -5.0, w = 3.6, y = 0.3;
  const zones = [{ f: 0.12, c: COL.red, t: 'top ranks: often the same answer' }, { f: 0.4, c: COL.grn, t: 'hard negatives' }, { f: 0.48, c: COL.slate, t: 'easy' }];
  let cur = x0;
  return (
    <group>
      <Cap x={-2.6} y={1.2} size={0.1} color={COL.slate}>candidates sorted by score for one query</Cap>
      {zones.map((z, i) => { const el = on(i + 1) ? <group key={i}><R x={cur} y={y} w={z.f * w - 0.03} h={0.5} color={z.c} opacity={0.8} z={0.06} /></group> : null; cur += z.f * w; return el; })}
      {on(1) && <Label position={[x0 + 0.1, y - 0.3, 0.1]} size={0.09} color={COL.red} anchorX="left">top ranks</Label>}
      {on(2) && <Label position={[x0 + 0.5, y - 0.6, 0.1]} size={0.09} color={COL.grn} anchorX="left">hard negatives: mine here</Label>}
      {on(3) && <Label position={[x0 + 2.5, y - 0.3, 0.1]} size={0.09} color={COL.slate} anchorX="left">easy</Label>}
      {on(1) && <Cap x={-2.6} y={-1.3} size={0.095} color={COL.org}>illustrative zones, not measured</Cap>}
    </group>
  );
}
export const hardDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One query, five candidates, one false negative', name: '1 one query', title: 'hard against false', tone: 'amber', rows: rowsHard, Pic: HardPic },
  { k: 'gen', cap: '2 · The general view: where to mine', name: '2 where to mine', title: 'the ranked list', tone: 'violet', rows: rowsHardGen, Pic: HardGenPic },
];

/* ================= 7. the seeded runs ================= */
const ex = EX;
const rowsRun = [
  `world: 8 topics × 6 sub-topics = ${C} classes; ${L} tokens per text`,
  `one query of class 15: ${EX_K.topic} topic tokens, ${EX_K.cls} class tokens, ${EX_K.noise} noise`,
  `encoder: mean of ${L} token rows of ${D} numbers, then unit length`,
  `before: cos with ${EX_NAMES.map((_, i) => `${['own', 'sibling', 'other'][i]} ${f2(ex.before[i], 2)}`).join(', ')}`,
  `in-batch, ${STEPS} steps: ${ex.random.map((v, i) => `${['own', 'sibling', 'other'][i]} ${f2(v, 2)}`).join(', ')}`,
  `plus a mined negative: ${ex.margin.map((v, i) => `${['own', 'sibling', 'other'][i]} ${f2(v, 2)}`).join(', ')}`,
  `rank of its own document among ${C}: ${ex.rankBefore} before, ${ex.rankRandom} in-batch, ${ex.rankMargin} mined`,
  'one query only; next: 960 queries × 10 seeds',
];
function RunPic() {
  const { on } = useRow();
  const sets = [{ v: ex.before, c: '#94a3b8', at: 3, n: 'before' }, { v: ex.random, c: COL.blu, at: 4, n: 'in-batch' }, { v: ex.margin, c: COL.grn, at: 5, n: 'mined' }];
  const base = -0.2, sc = 1.1;
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>cosine of one query with three documents</Cap>
      <Seg a={[-4.9, base]} b={[-0.4, base]} color="#94a3b8" width={1.2} z={0.05} />
      {EX_NAMES.map((_, g) => (
        <group key={g}>
          {sets.map((s, k) => (on(s.at) ? (
            <R key={k} x={-4.7 + g * 1.5 + k * 0.4} y={s.v[g] >= 0 ? base : base + s.v[g] * sc} w={0.34} h={Math.max(Math.abs(s.v[g]) * sc, 0.012)} color={s.c} opacity={0.85} z={0.06} />
          ) : null))}
          <Label position={[-4.35 + g * 1.5, -1.5, 0.1]} size={0.095} color={COL.slate}>{['own doc', 'same topic', 'other topic'][g]}</Label>
        </group>
      ))}
      {sets.map((s, k) => <group key={s.n}><R x={-4.8 + k * 1.4} y={1.35} w={0.16} h={0.1} color={s.c} z={0.05} /><Label position={[-4.55 + k * 1.4, 1.4, 0.1]} size={0.09} color={COL.ink} anchorX="left">{s.n}</Label></group>)}
    </group>
  );
}
const RB: Bx = { x0: -4.8, y0: -1.25, w: 3.9, h: 2.4, xr: [0, 5], yr: [0, 0.8] };
const rowsRunGen = [
  `recall@1 over ${C} docs, 960 queries, ${SEEDS} seeds; chance ${pc(CHANCE, 1)}`,
  `untrained: ${pc(INIT.m, 1)}`,
  ...ARM_ORDER.map((a) => `${ARM_NAME[a]}: ${pc(ARMS[a].r1.m, 1)} ± ${pc(ARMS[a].r1.sd, 1)}${a === 'random' ? '' : `, better in ${ARMS[a].wins}/${SEEDS}`}`),
  `recall@5 ≈ ${pc(ARMS.random.r5.m)} for all: mining moves rank 1, not the top five`,
  'nearest-first mining hurt: false negatives',
];
function RunGenPic() {
  const { on } = useRow();
  const bars = [{ n: 'none', v: INIT.m, c: '#94a3b8' }, ...ARM_ORDER.map((a, i) => ({ n: ['in-batch', 'nearest', 'margin', 'labels'][i], v: ARMS[a].r1.m, c: [COL.blu, COL.red, COL.grn, COL.teal][i] }))];
  return (
    <group>
      <Axes b={RB} title="recall@1 on held-out queries" xl="" xt={[]} yt={[0, 0.2, 0.4, 0.6, 0.8]} ts={0.085}>
        {bars.map((b, i) => (on(i + 1) ? <R key={b.n} x={RB.x0 + ((i + 0.15) / 5) * RB.w} y={RB.y0} w={(0.7 / 5) * RB.w} h={(b.v / 0.8) * RB.h} color={b.c} opacity={0.85} z={0.06} /> : null))}
      </Axes>
      {bars.map((b, i) => (on(i + 1) ? <group key={b.n}><Label position={[RB.x0 + ((i + 0.5) / 5) * RB.w, RB.y0 + (b.v / 0.8) * RB.h + 0.12, 0.1]} size={0.09} color={COL.ink}>{f2(b.v * 100, 1)}</Label><Label position={[RB.x0 + ((i + 0.5) / 5) * RB.w, RB.y0 - 0.16, 0.1]} size={0.085} color={COL.slate}>{b.n}</Label></group> : null))}
    </group>
  );
}
export const runDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One query, before and after training', name: '1 one query', title: 'a seeded tiny encoder', tone: 'amber', rows: rowsRun, Pic: RunPic },
  { k: 'gen', cap: '2 · The general view: random against mined negatives', name: '2 ten worlds', title: 'recall@1, mean of 10 seeds', tone: 'violet', rows: rowsRunGen, Pic: RunGenPic },
];

/* ================= 8. Matryoshka truncation ================= */
const rowsMat = [
  `q = ${vec(M_Q)} (made up)`,
  `d = ${vec(M_D)}`,
  `all 8: q·d = ${f3(M_K[2].dotRaw)}, |q| = ${f3(M_K[2].qn)}, |d| = ${f3(M_K[2].dn)}: cos ${f3(M_K[2].cos)}`,
  `first 4: q·d = ${f3(M_K[1].dotRaw)}, |q| = ${f3(M_K[1].qn)}, |d| = ${f3(M_K[1].dn)}: cos ${f3(M_K[1].cos)}`,
  `first 2: q·d = ${f3(M_K[0].dotRaw)}, |q| = ${f3(M_K[0].qn)}, |d| = ${f3(M_K[0].dn)}: cos ${f3(M_K[0].cos)}`,
  'after cutting, divide by the new length (cut vectors are not unit)',
  `bytes in float32: 8 numbers ${M_BYTES(8)} B, 4 numbers ${M_BYTES(4)} B, 2 numbers ${M_BYTES(2)} B`,
  'one pair says nothing about ranking: the next scene measures it',
];
function MatPic() {
  const { on } = useRow();
  const sc = 1.4, base = 0.3;
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>query (blue) and document (green), 8 numbers each</Cap>
      <Seg a={[-4.9, base]} b={[-0.5, base]} color="#94a3b8" width={1.2} z={0.05} />
      {M_Q.map((q, i) => (
        <group key={i}>
          <R x={-4.8 + i * 0.5} y={base} w={0.2} h={q * sc} color={COL.blu} opacity={i < (on(4) ? 2 : on(3) ? 4 : 8) ? 0.9 : 0.25} z={0.06} />
          <R x={-4.58 + i * 0.5} y={M_D[i] >= 0 ? base : base + M_D[i] * sc} w={0.2} h={Math.max(Math.abs(M_D[i]) * sc, 0.012)} color={COL.grn} opacity={i < (on(4) ? 2 : on(3) ? 4 : 8) ? 0.9 : 0.25} z={0.06} />
        </group>
      ))}
      {on(3) && <Cap x={-3.6} y={-0.95} size={0.1} color={COL.org}>{`cos: 8 numbers ${f3(M_K[2].cos)}, 4 ${f3(M_K[1].cos)}, 2 ${f3(M_K[0].cos)}`}</Cap>}
      {on(6) && <Cap x={-3.6} y={-1.3} size={0.1} color={COL.slate}>{`size: ${M_BYTES(8)} B, ${M_BYTES(4)} B, ${M_BYTES(2)} B`}</Cap>}
    </group>
  );
}
const MB_: Bx = { x0: -4.7, y0: -1.15, w: 3.5, h: 2.3, xr: [0, 3], yr: [0, 0.8] };
const rowsMatGen = [
  `Matryoshka: add the same loss on the first 2, 4, 8, ${D} numbers`,
  `so a prefix is a usable embedding by itself (${SEEDS} seeds, recall@1)`,
  ...MRL_DIMS.map((d, i) => `${d} numbers: ordinary ${pc(PLAIN[i].m, 1)}, Matryoshka ${pc(MRL[i].m, 1)}`),
  `at ${D} numbers they match (${pc(PLAIN[3].m, 1)}, ${pc(MRL[3].m, 1)}); gain is in prefixes`,
];
function MatGenPic() {
  const { on } = useRow();
  const tk = MRL_DIMS.map((d, i): [number, string] => [i, String(d)]);
  return (
    <group>
      <Chart b={MB_} title="recall@1 against numbers kept" xl="numbers kept" xt={tk} yt={[0, 0.2, 0.4, 0.6, 0.8]}
        series={[{ xy: PLAIN.map((r, i) => [i, r.m] as [number, number]).slice(0, on(5) ? 4 : on(4) ? 3 : on(3) ? 2 : 1), color: COL.slate }, { xy: MRL.map((r, i) => [i, r.m] as [number, number]).slice(0, on(5) ? 4 : on(4) ? 3 : on(3) ? 2 : 1), color: COL.grn }]} />
      <R x={-4.7} y={-2.2} w={0.16} h={0.1} color={COL.slate} z={0.05} /><Label position={[-4.45, -2.15, 0.1]} size={0.09} color={COL.ink} anchorX="left">ordinary</Label>
      <R x={-3.2} y={-2.2} w={0.16} h={0.1} color={COL.grn} z={0.05} /><Label position={[-2.95, -2.15, 0.1]} size={0.09} color={COL.ink} anchorX="left">Matryoshka</Label>
    </group>
  );
}
export const matDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One pair, cut to 4 and 2 numbers', name: '1 one pair', title: 'truncating a vector', tone: 'amber', rows: rowsMat, Pic: MatPic },
  { k: 'gen', cap: '2 · The general view: recall against numbers kept', name: '2 recall', title: 'ordinary against Matryoshka', tone: 'violet', rows: rowsMatGen, Pic: MatGenPic },
];

export const IbMovie = () => <Story defs={ibDefs} />;
export const HardMovie = () => <Story defs={hardDefs} />;
export const RunMovie = () => <Story defs={runDefs} />;
export const MatMovie = () => <Story defs={matDefs} />;
void IB32; void IB4096; void Tbl; void Col; void f4;
