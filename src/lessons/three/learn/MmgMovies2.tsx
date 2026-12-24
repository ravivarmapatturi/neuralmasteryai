/**
 * Multimodal and generative models, part 2: the contrastive grid, temperature, batch size, robot actions as tokens or a smooth path.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: mmgData.ts, rows: mmgRows.ts.
 */
import { Arr, Cap, COL, Col, Dot, Label, Node, R, Seg, Story, Tbl, useRow, type SceneDef } from './TembKit';
import { A_CTR, ACT_HZ, ACT_TPS, AV, BIGB_BYTES, CHANCE, CHUNK_NUMS, COS, DEC_TPS, FM_PATH, G0, SHARD_BYTES, R_BATCH, R_TAU, TAU_HAND, ZS, ci, f2, f3, nt } from './mmgData';
import { f5g, f5h, f6g, f6h, f7g, f7h, f8g, f8h } from './mmgRows';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');

/* ================= 5. the contrastive grid ================= */
function GridPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-4.0} y={1.7} size={0.1} color={COL.slate}>cosines</Cap>
      <Cap x={-2.0} y={1.7} size={0.1} color={COL.slate}>softmax of row 2</Cap>
      {on(0) && <Tbl x={-4.6} top={1.35} cw={0.62} ch={0.36} size={0.1} head={['c1', 'c2', 'c3']} side={['i1', 'i2', 'i3']} rows={COS.map((r) => r.map(d3))} fill={(i, j) => (i === 1 ? (j === 1 ? '#bbf7d0' : '#fef3c7') : i === j ? '#dcfce7' : '#f8fafc')} />}
      {on(4) && <Tbl x={-2.4} top={1.35} cw={0.62} ch={0.36} size={0.1} head={['c1', 'c2', 'c3']} rows={[G0.RP[1].map(d3)]} fill={(_i, j) => (j === 1 ? '#bbf7d0' : '#f8fafc')} />}
      {[0, 1, 2].map((i) => (on(i === 1 ? 5 : 6) ? <Col key={i} x={-4.1 + i * 0.85} y0={-1.5} w={0.5} h={Math.max(G0.rl[i] * 3.2, 0.012)} color={i === 1 ? COL.org : COL.amb} text={d3(G0.rl[i])} name={`row ${i + 1}`} size={0.095} /> : null))}
      {on(7) && <Cap x={-1.3} y={-0.9} size={0.1} color={COL.org}>{`both directions ${d3(G0.sym)}`}</Cap>}
    </group>
  );
}
function GridGenPic() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && <Tbl x={-4.6} top={1.35} cw={0.62} ch={0.36} size={0.1} head={['c1', 'c2', 'c3']} side={['i1', 'i2', 'i3']} rows={G0.RP.map((r) => r.map(d3))} fill={(i, j) => (i === j ? '#bbf7d0' : '#f8fafc')} />}
      {on(0) && <Cap x={-3.3} y={1.75} size={0.1} color={COL.slate}>rows: each image picks a caption</Cap>}
      {on(2) && <Tbl x={-2.3} top={1.35} cw={0.62} ch={0.36} size={0.1} head={['c1', 'c2', 'c3']} rows={[0, 1, 2].map((i) => [0, 1, 2].map((j) => d3(G0.CP[j][i])))} fill={(i, j) => (i === j ? '#bfdbfe' : '#f8fafc')} />}
      {on(3) && <R x={-3.36} y={0.63} w={0.62} h={0.36} color={COL.red} opacity={0.35} z={0.1} />}
      {ZS.map((z, j) => (on(4) ? <Col key={j} x={-4.0 + j * 0.95} y0={-1.8} w={0.55} h={z * 1.3} color={j === 0 ? COL.grn : '#94a3b8'} text={d3(z)} name={`cap ${j + 1}`} size={0.095} /> : null))}
      {on(5) && <Cap x={-2.9} y={-0.05} size={0.1} color={COL.grn}>nearest caption wins</Cap>}
    </group>
  );
}
export const gridDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three images and three captions, one row by hand', name: '1 one row', title: 'the contrastive grid', tone: 'amber', rows: f5h, Pic: GridPic },
  { k: 'gen', cap: '2 · The general view: rows, columns and zero-shot labels', name: '2 both directions', title: 'captions are the labels', tone: 'violet', rows: f5g, Pic: GridGenPic },
];

/* ================= 6. temperature ================= */
function TauPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.4} y={1.7} size={0.1} color={COL.slate}>probability on the right caption, image 2</Cap>
      {TAU_HAND.map((t, i) => (on(1 + i) ? <Col key={t.tau} x={-4.3 + i * 0.95} y0={-1.3} w={0.55} h={t.p * 2.5} color={[COL.slate, COL.blu, COL.teal, COL.org, COL.red][i]} text={d3(t.p)} name={`τ ${t.tau}`} size={0.1} /> : null))}
      {on(6) && <Cap x={-2.4} y={-1.85} size={0.1} color={COL.slate}>{`the pull is largest in the middle: ${f2(TAU_HAND[2].pull, 2)} at τ 0.2`}</Cap>}
    </group>
  );
}
function TauGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>zero-shot top-1 after training</Cap>
      {R_TAU.map((r, i) => (on(1 + i) ? <Col key={r.tau} x={-4.3 + i * 1.0} y0={-1.3} w={0.6} h={r.acc.m * 5} color={[COL.red, COL.org, COL.blu, COL.slate][i]} text={d3(r.acc.m)} name={`τ ${r.tau}`} size={0.1} /> : null))}
      {on(5) && <Seg a={[-4.8, -1.3 + CHANCE * 5]} b={[-0.5, -1.3 + CHANCE * 5]} color={COL.red} width={1.2} z={0.08} dashed />}
      {on(5) && <Label position={[-0.45, -1.3 + CHANCE * 5, 0.1]} size={0.09} color={COL.red} anchorX="left">chance</Label>}
    </group>
  );
}
export const tauDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The same grid at five temperatures', name: '1 five settings', title: 'one divisor, five answers', tone: 'amber', rows: f6h, Pic: TauPic },
  { k: 'gen', cap: '2 · The general view: temperature in seeded toy runs', name: '2 toy runs', title: '10 worlds, 4 settings', tone: 'violet', rows: f6g, Pic: TauGenPic },
];

/* ================= 7. batch size ================= */
function BatchPic() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && Array.from({ length: 16 }, (_, k) => <R key={k} x={-4.6 + (k % 4) * 0.34} y={0.6 + Math.floor(k / 4) * 0.34} w={0.3} h={0.3} color={k % 5 === 0 ? COL.grn : '#fecaca'} z={0.06} />)}
      {on(1) && <Cap x={-3.9} y={0.35} size={0.095} color={COL.slate}>batch 4: 3 wrong in each row</Cap>}
      {on(3) && <R x={-2.7} y={-0.2} w={2.0} h={2.0} color="#fecaca" opacity={0.7} z={0.05} />}
      {on(3) && <Cap x={-1.7} y={0.8} size={0.1} color={COL.red}>{`${ci(32768)} × ${ci(32768)}`}</Cap>}
      {on(4) && <Col x={-4.4} y0={-1.9} w={0.55} h={1.1} color={COL.red} text={`${f2(BIGB_BYTES / 1e9, 2)} GB`} name="one device" size={0.1} />}
      {on(7) && <Col x={-3.3} y0={-1.9} w={0.55} h={0.012 + (SHARD_BYTES / BIGB_BYTES) * 1.1} color={COL.grn} text={`${f2(SHARD_BYTES / 1e6, 1)} MB`} name="one of 256" size={0.1} />}
    </group>
  );
}
function BatchGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.1} color={COL.slate}>zero-shot top-1 against batch size</Cap>
      {R_BATCH.map((r, i) => (on(1 + i) ? <Col key={r.B} x={-4.5 + i * 0.85} y0={-1.3} w={0.5} h={r.acc.m * 5} color={COL.blu} text={d3(r.acc.m)} name={`B ${r.B}`} size={0.095} /> : null))}
      {on(7) && <Cap x={-2.6} y={-1.85} size={0.095} color={COL.org}>more pairs seen as well as more negatives</Cap>}
    </group>
  );
}
export const batchDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Wrong answers and memory for a huge batch', name: '1 the grid cost', title: 'negatives and bytes', tone: 'amber', rows: f7h, Pic: BatchPic },
  { k: 'gen', cap: '2 · The general view: batch size in toy runs', name: '2 toy runs', title: '10 worlds, 6 batch sizes', tone: 'violet', rows: f7g, Pic: BatchGenPic },
];

/* ================= 8. robot actions ================= */
const NX = (v: number) => -2.6 + 2 * v;
function ActPic() {
  const { on } = useRow();
  return (
    <group>
      <Seg a={[NX(-1), 0.9]} b={[NX(1), 0.9]} color="#64748b" width={1.5} z={0.06} />
      {[-1, 0, 1].map((v) => <Label key={v} position={[NX(v), 0.6, 0.1]} size={0.09} color={COL.slate}>{nt(v, 0).replace('-', '−')}</Label>)}
      {on(1) && Array.from({ length: 33 }, (_, i) => <Seg key={i} a={[NX(-1 + i / 16), 0.82]} b={[NX(-1 + i / 16), 0.98]} color="#cbd5e1" width={0.8} z={0.05} />)}
      {on(1) && <Cap x={-2.6} y={1.55} size={0.1} color={COL.slate}>bins (drawn 16 times coarser)</Cap>}
      {on(2) && <Dot p={[NX(AV), 0.9]} r={0.07} color={COL.blu} />}
      {on(3) && <Dot p={[NX(A_CTR), 0.9]} r={0.05} color={COL.org} />}
      {on(4) && <Cap x={NX(AV)} y={1.15} size={0.09} color={COL.org}>token 175</Cap>}
      <Seg a={[NX(-1), -0.9]} b={[NX(1), -0.9]} color="#64748b" width={1.5} z={0.06} />
      {FM_PATH.map((x, i) => (on(6 + (i > 0 ? 0 : 0)) ? <Dot key={i} p={[NX(x), -0.9]} r={0.07} color={COL.teal} /> : null))}
      {on(6) && FM_PATH.slice(1).map((x, i) => <Arr key={i} a={[NX(FM_PATH[i]) + 0.06, -0.7]} b={[NX(x) - 0.04, -0.7]} color={COL.teal} width={1.6} />)}
      {on(5) && <Cap x={-2.6} y={-0.45} size={0.1} color={COL.teal}>smooth path, 4 steps</Cap>}
      {on(7) && <Label position={[NX(AV), -1.2, 0.1]} size={0.1} color={COL.teal}>target</Label>}
    </group>
  );
}
function ActGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.7} size={0.1} color={COL.slate}>tokens a second</Cap>
      {on(0) && <Col x={-4.0} y0={-1.3} w={0.65} h={2.4} color={COL.red} text={ci(ACT_TPS)} name={`${ACT_HZ} Hz need`} size={0.1} />}
      {on(1) && <Col x={-2.9} y0={-1.3} w={0.65} h={0.012 + (DEC_TPS / ACT_TPS) * 2.4} color={COL.blu} text={String(DEC_TPS)} name="decode" size={0.1} />}
      {on(2) && <Node x={-1.3} y={0.9} w={1.5} h={0.42} label={`${ci(CHUNK_NUMS)} numbers`} size={0.1} color={COL.teal} />}
      {on(3) && <Node x={-1.3} y={0.2} w={1.5} h={0.42} label="10 small passes" size={0.1} color={COL.org} />}
      {on(4) && <Cap x={-1.3} y={-0.5} size={0.095} color={COL.slate}>coarse tokens or a smooth path</Cap>}
    </group>
  );
}
export const actDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One joint command: a token bin, or a smooth path', name: '1 one command', title: 'two ways to emit an action', tone: 'amber', rows: f8h, Pic: ActPic },
  { k: 'gen', cap: '2 · The general view: rates and why tokens run out', name: '2 rates', title: 'tokens a second', tone: 'violet', rows: f8g, Pic: ActGenPic },
];

export const GridMovie = () => <Story defs={gridDefs} />;
export const TauMovie = () => <Story defs={tauDefs} />;
export const BatchMovie = () => <Story defs={batchDefs} />;
export const ActMovie = () => <Story defs={actDefs} />;
