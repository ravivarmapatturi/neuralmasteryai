/**
 * Multimodal and generative models, part 3: the forward noising process, recovering the clean image and the number of steps, guidance, autoregressive against diffusion.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: mmgData.ts, rows: mmgRows.ts.
 */
import { Cap, Chart, COL, Col, Dot, Label, Node, R, Seg, Story, useRow, type Bx, type SceneDef } from './TembKit';
import { abar, AR_SEC, DF_SEC, DT, G_W, LAT, DSTEPS, R_CFG, R_STEPS, REC_ERR, TXTL, MSTEPS, PER_STEP, X0, XT, ci, f2, f3, pc } from './mmgData';
import { f9g, f9h, f10g, f10h, f11g, f11h, f12g, f12h } from './mmgRows';

const d3 = (x: number) => f3(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
/** a signed bar standing on the line y = base, positive up */
const SB = ({ x, base, v, k, w = 0.34, color, text }: { x: number; base: number; v: number; k: number; w?: number; color: string; text?: string }) => (
  <group>
    <R x={x - w / 2} y={v >= 0 ? base : base + v * k} w={w} h={Math.max(Math.abs(v) * k, 0.012)} color={color} opacity={0.88} z={0.06} />
    {text !== undefined && <Label position={[x, v >= 0 ? base + v * k + 0.13 : base + v * k - 0.13, 0.1]} size={0.09} color={COL.ink}>{text}</Label>}
  </group>
);

/* ================= 9. forward diffusion ================= */
function FwdPic() {
  const { on } = useRow(), base = 0.1, k = 1.0;
  return (
    <group>
      <Seg a={[-4.8, base]} b={[-0.6, base]} color="#94a3b8" width={1} z={0.05} />
      {on(3) && <Cap x={-2.7} y={1.55} size={0.1} color={COL.slate}>clean image (blue) and its noisy copy at step 500 (orange)</Cap>}
      {X0.map((x, i) => (on(3) ? <group key={i}>
        <SB x={-4.22 + i * 1.1} base={base} v={x} k={k} color={COL.blu} text={d3(x)} />
        {on(4 + i) && <SB x={-3.78 + i * 1.1} base={base} v={XT[i]} k={k} color={COL.org} text={d3(XT[i])} />}
        <Label position={[-4.0 + i * 1.1, -1.35, 0.1]} size={0.09} color={COL.slate}>{`pixel ${i + 1}`}</Label>
      </group> : null))}
      {on(2) && <Cap x={-2.7} y={-1.7} size={0.1} color={COL.slate}>noise weight .960 is larger than signal weight .279</Cap>}
    </group>
  );
}
const SCH: Bx = { x0: -4.5, y0: -1.2, w: 3.4, h: 2.4, xr: [0, 999], yr: [0, 1] };
function FwdGenPic() {
  const { on } = useRow();
  const pts = Array.from({ length: 51 }, (_, i) => Math.round((i * 999) / 50));
  return (
    <group>
      {on(0) && <Chart b={SCH} title="weights across the 1000 steps" xl="step" xt={[0, 500, 999]} yt={[0, 0.5, 1]} series={[
        { xy: pts.map((t) => [t, Math.sqrt(abar[t])] as [number, number]), color: COL.blu },
        { xy: pts.map((t) => [t, Math.sqrt(1 - abar[t])] as [number, number]), color: COL.org },
      ]} />}
      {on(0) && <Label position={[-2.5, -0.55, 0.1]} size={0.1} color={COL.blu} anchorX="left">signal weight</Label>}
      {on(0) && <Label position={[-2.5, 0.7, 0.1]} size={0.1} color={COL.org} anchorX="left">noise weight</Label>}
      {on(4) && <Cap x={-2.9} y={-1.95} size={0.1} color={COL.slate}>{`signal ÷ noise: ${f2(DT[1].snr, 1)}, ${f2(DT[3].snr, 3)}, ${f2(DT[5].snr, 5)}`}</Cap>}
    </group>
  );
}
export const fwdDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A four-pixel image noised to step 500, pixel by pixel', name: '1 four pixels', title: 'the forward process', tone: 'amber', rows: f9h, Pic: FwdPic },
  { k: 'gen', cap: '2 · The general view: signal fades, noise takes over', name: '2 the schedule', title: 'weights over 1000 steps', tone: 'violet', rows: f9g, Pic: FwdGenPic },
];

/* ================= 10. recovery and number of steps ================= */
function RecPic() {
  const { on } = useRow(), base = 0.0, k = 1.0;
  return (
    <group>
      <Seg a={[-4.8, base]} b={[-0.6, base]} color="#94a3b8" width={1} z={0.05} />
      {on(2) && <Cap x={-2.7} y={1.4} size={0.1} color={COL.slate}>true pixels (blue) and recovered with a 10% noise error (red)</Cap>}
      {X0.map((x, i) => (on(2) ? <group key={i}>
        <SB x={-4.22 + i * 1.1} base={base} v={x} k={k} color={COL.blu} text={d3(x)} />
        {on(3) && <SB x={-3.78 + i * 1.1} base={base} v={x + REC_ERR[i]} k={k} color={COL.red} text={d3(x + REC_ERR[i])} />}
      </group> : null))}
      {on(5) && <Cap x={-2.7} y={-1.55} size={0.1} color={COL.red}>{`error is amplified ${f2(DT[3].amp, 2)} times at step 500`}</Cap>}
      {on(6) && <Cap x={-2.7} y={-1.85} size={0.1} color={COL.red}>{`${f2(DT[5].amp, 0)} times at the last step`}</Cap>}
    </group>
  );
}
function StepsGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.0} y={1.7} size={0.1} color={COL.slate}>samples that land on a real bump</Cap>
      {R_STEPS.map((r, i) => (on(1 + i) ? <Col key={r.S} x={-4.5 + i * 0.85} y0={-1.3} w={0.5} h={Math.max(r.onMode.m, 0.004) * 2.5} color={r.S === 1 ? COL.red : COL.teal} text={pc(r.onMode.m, 0)} name={`${r.S}`} size={0.095} /> : null))}
      {on(7) && <Cap x={-2.4} y={-1.85} size={0.1} color={COL.slate}>number of denoising steps</Cap>}
    </group>
  );
}
export const recDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Recovering the clean image from one noisy step', name: '1 one jump', title: 'a small error becomes large', tone: 'amber', rows: f10h, Pic: RecPic },
  { k: 'gen', cap: '2 · The general view: one jump against many steps', name: '2 steps', title: 'ideal denoiser, 10 worlds', tone: 'violet', rows: f10g, Pic: StepsGenPic },
];

/* ================= 11. guidance ================= */
const GX = (v: number) => -4.5 + (v + 0.5) * 0.62;
function CfgPic() {
  const { on } = useRow();
  return (
    <group>
      <Seg a={[GX(-0.5), 0.3]} b={[GX(6.5), 0.3]} color="#64748b" width={1.5} z={0.06} />
      {[0, 1, 2, 3, 4, 5, 6].map((v) => <Label key={v} position={[GX(v), 0.08, 0.1]} size={0.09} color={COL.slate}>{String(v)}</Label>)}
      {on(0) && <R x={GX(0.55)} y={0.22} w={GX(1.45) - GX(0.55)} h={0.16} color={COL.grn} opacity={0.5} z={0.05} />}
      {on(0) && <Cap x={GX(1)} y={0.65} size={0.09} color={COL.grn}>the data</Cap>}
      {on(4) && <Dot p={[GX(G_W[1].x0), 0.3]} r={0.08} color={COL.blu} />}
      {on(5) && <Dot p={[GX(G_W[2].x0), 0.3]} r={0.08} color={COL.org} />}
      {on(6) && <Dot p={[GX(G_W[3].x0), 0.3]} r={0.08} color={COL.red} />}
      {on(4) && <Label position={[GX(G_W[1].x0), -0.2, 0.1]} size={0.09} color={COL.blu}>w 1</Label>}
      {on(5) && <Label position={[GX(G_W[2].x0), -0.2, 0.1]} size={0.09} color={COL.org}>w 3</Label>}
      {on(6) && <Label position={[GX(G_W[3].x0), -0.2, 0.1]} size={0.09} color={COL.red}>w 7</Label>}
      {on(7) && <Cap x={-2.6} y={-1.2} size={0.1} color={COL.red}>clean-value guess for x = 0.5 at step 500</Cap>}
    </group>
  );
}
function CfgGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.7} size={0.1} color={COL.slate}>mean sample value (the data centre is 1)</Cap>
      {R_CFG.map((r, i) => (on(1 + i) ? <Col key={r.w} x={-4.3 + i * 0.9} y0={-1.0} w={0.5} h={Math.max(r.mean.m, 0.012) * 1.6} color={r.w === 1 ? COL.grn : COL.org} text={d3(r.mean.m)} name={`w ${r.w}`} size={0.095} /> : null))}
      {on(6) && <Seg a={[-4.8, -1.0 + 1.6]} b={[-0.2, -1.0 + 1.6]} color={COL.grn} width={1.2} z={0.08} dashed />}
      {on(5) && <Cap x={-2.5} y={-1.75} size={0.095} color={COL.slate}>spread inside the bump falls as w rises</Cap>}
    </group>
  );
}
export const cfgDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One noisy value, guided three ways', name: '1 one value', title: 'guidance by hand', tone: 'amber', rows: f11h, Pic: CfgPic },
  { k: 'gen', cap: '2 · The general view: fidelity against variety', name: '2 toy runs', title: '10 worlds, 5 scales', tone: 'violet', rows: f11g, Pic: CfgGenPic },
];

/* ================= 12. autoregressive against diffusion ================= */
function ArDfPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.75} size={0.1} color={COL.slate}>time to make one image (assumed speeds)</Cap>
      {on(3) && <R x={-4.7} y={1.2} w={(AR_SEC / AR_SEC) * 3.2} h={0.26} color={COL.blu} opacity={0.85} z={0.06} />}
      {on(3) && <Label position={[-1.4, 1.33, 0.1]} size={0.1} color={COL.ink} anchorX="left">{`one by one ${f2(AR_SEC, 1)} s`}</Label>}
      {on(3) && <R x={-4.7} y={0.8} w={(DF_SEC / AR_SEC) * 3.2} h={0.26} color={COL.org} opacity={0.85} z={0.06} />}
      {on(3) && <Label position={[-4.7 + (DF_SEC / AR_SEC) * 3.2 + 0.1, 0.93, 0.1]} size={0.1} color={COL.ink} anchorX="left">{`all at once ${f2(DF_SEC, 1)} s`}</Label>}
      {on(4) && Array.from({ length: MSTEPS }, (_, r) => Array.from({ length: TXTL }, (_, c) => (
        <R key={`${r}-${c}`} x={-4.7 + c * 0.3} y={0.1 - r * 0.28} w={0.26} h={0.22} color={c < (MSTEPS - r) * PER_STEP ? '#e2e8f0' : COL.teal} opacity={c < (MSTEPS - r) * PER_STEP ? 1 : 0.85} z={0.06} />
      )))}
      {on(4) && <Cap x={-3.0} y={-1.15} size={0.095} color={COL.teal}>{`grey masked, teal revealed: ${PER_STEP} more in each of ${MSTEPS} passes`}</Cap>}
      {on(6) && <Node x={-4.0} y={-1.65} w={1.1} h={0.36} label={'"A A" .25'} size={0.09} color={COL.grn} />}
      {on(6) && <Node x={-2.8} y={-1.65} w={1.1} h={0.36} label={'"B B" .25'} size={0.09} color={COL.grn} />}
      {on(6) && <Node x={-1.3} y={-1.65} w={1.7} h={0.36} label={'"A B" or "B A" .50'} size={0.09} color={COL.red} />}
    </group>
  );
}
function ArDfGenPic() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && <Node x={-3.6} y={1.1} w={2.5} h={0.5} label="one by one: exact" size={0.1} color={COL.blu} />}
      {on(0) && <Cap x={-3.6} y={0.7} size={0.09} color={COL.slate}>{`${ci(LAT)} cheap passes`}</Cap>}
      {on(1) && <Node x={-3.6} y={0.1} w={2.5} h={0.5} label="all at once: parallel" size={0.1} color={COL.org} />}
      {on(1) && <Cap x={-3.6} y={-0.3} size={0.09} color={COL.slate}>{`${DSTEPS} big passes`}</Cap>}
      {on(2) && <Cap x={-3.2} y={-0.9} size={0.1} color={COL.teal}>images: no natural order</Cap>}
      {on(4) && <Cap x={-3.2} y={-1.3} size={0.1} color={COL.red}>text: tokens revealed together cannot agree</Cap>}
    </group>
  );
}
export const arDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One image and one pair of tokens, counted', name: '1 counts', title: 'passes against evaluations', tone: 'amber', rows: f12h, Pic: ArDfPic },
  { k: 'gen', cap: '2 · The general view: two ways to generate', name: '2 two ways', title: 'sequence against parallel', tone: 'violet', rows: f12g, Pic: ArDfGenPic },
];

export const FwdMovie = () => <Story defs={fwdDefs} />;
export const RecMovie = () => <Story defs={recDefs} />;
export const CfgMovie = () => <Story defs={cfgDefs} />;
export const ArMovie = () => <Story defs={arDefs} />;
