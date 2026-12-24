/**
 * RLHF, part 3: over-optimisation (the Goodhart curve), reward-model ensembles, labelling cost and agreement, feedback from an AI judge.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rlhfStoryData.ts (baked by scripts/gen-rlhf-runs.ts).
 */
import { Agree, Arr, Cap, CBars, COL, Gauge, Label, LinesT as Lines, Node, R, Story, bx, by, tt, useRow, type Bx, type SceneDef } from './RlhfKit';
import { ENS, ENS_MS, ENS_PEN, ENS_S, K1, K2, KA, KT, MAIN, NS_RUNS, PK, f2 } from './rlhfStoryData';
import { r9g, r9h, r10g, r10h, r11g, r11h, r12g, r12h } from './rlhfRows';

const NLAST = MAIN.it.length - 1;

/* ================= 9. Goodhart ================= */
function MomentsPic() {
  const { on } = useRow();
  const ix = [0, PK, NLAST], nm = ['start', 'best', 'end'];
  return (
    <group>
      <Cap x={-3.2} y={1.75} size={0.12} color={COL.slate}>reward the trainer sees (blue) and true quality (green)</Cap>
      {on(1) && <CBars x={-5.0} y0={-1.1} vals={ix.map((i) => MAIN.proxy[i])} colors={[COL.blu]} scale={0.5} gap={0.55} w={0.36} size={0.09} names={nm} digits={2} fmt={(v) => f2(v)} />}
      {on(2) && <CBars x={-3.0} y0={-1.1} vals={ix.map((i) => MAIN.tq[i])} colors={[COL.grn]} scale={2.0} gap={0.55} w={0.36} size={0.09} names={nm} digits={3} />}
    </group>
  );
}
function GoodhartPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const b1: Bx = { x0: -4.7, y0: 0.3, w: 3.0, h: 0.95, xr: [0, 2.5], yr: [2, 4.2] };
  const b2: Bx = { x0: -4.7, y0: -1.3, w: 3.0, h: 0.95, xr: [0, 2.5], yr: [0.5, 0.9] };
  const xy = (y: number[]) => MAIN.kl.map((k, i) => [k, y[i]] as [number, number]);
  return (
    <group>
      <Lines b={b1} title="reward the trainer sees, against KL" xl="" xt={[0, 1, 2]} yt={[[2, '2'], [3, '3'], [4, '4']]} p={p} size={0.08} series={[{ xy: xy(MAIN.proxy), color: COL.blu }]} />
      <Lines b={b2} title="true quality, against KL (nats)" xl="KL from the SFT policy" xt={[0, 1, 2]} yt={[[0.5, '.5'], [0.7, '.7'], [0.9, '.9']]} p={p} size={0.08} series={[{ xy: xy(MAIN.tq), color: COL.grn }]} />
      {t > 4.4 && <Label position={[bx(b2, MAIN.kl[PK]), by(b2, MAIN.tq[PK]) - 0.16, 0.12]} size={0.085} color={COL.red}>best</Label>}
    </group>
  );
}
export const goodDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three moments of the mean run', name: '1 three moments', title: 'reward up, truth down', tone: 'amber', rows: r9h, Pic: MomentsPic },
  { k: 'gen', cap: '2 · The general view: the over-optimisation curve and β', name: '2 the curve', title: 'true quality against KL', tone: 'violet', rows: r9g, Pic: GoodhartPic },
];

/* ================= 10. ensembles ================= */
const sx = (v: number) => -5.0 + ((v - 3) / 2.4) * 3.2;
function DotsPic() {
  const { on } = useRow();
  const rows = [{ s: 1, y: 0.7, c: COL.grn, at: [1, 2, 4] }, { s: 5, y: -0.4, c: COL.vio, at: [3, 4, 5] }];
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>five reward models' scores (dots), mean ± sd (bar), mean − sd (red)</Cap>
      <R x={-5.0} y={-1.0} w={3.2} h={0.012} color="#94a3b8" z={0.05} />
      {[3, 4, 5].map((v) => <Label key={v} position={[sx(v), -1.2, 0.1]} size={0.085} color={COL.slate}>{String(v)}</Label>)}
      {rows.map(({ s, y, c, at }) => (
        <group key={s}>
          {on(at[0]) && ENS_S.map((m, i) => <Node key={i} x={sx(m[s])} y={y} w={0.14} h={0.14} color={c} fill={c} />)}
          {on(at[1]) && <R x={sx(ENS_MS[s].m - ENS_MS[s].sd)} y={y - 0.2} w={sx(ENS_MS[s].m + ENS_MS[s].sd) - sx(ENS_MS[s].m - ENS_MS[s].sd)} h={0.06} color={c} opacity={0.6} z={0.05} />}
          {on(at[2]) && <Node x={sx(ENS_PEN[s])} y={y - 0.2} w={0.14} h={0.14} color={COL.red} fill={COL.red} />}
          <Label position={[-5.1, y + 0.3, 0.1]} size={0.09} color={c} anchorX="left">{s === 1 ? 'example' : 'flatter'}</Label>
        </group>
      ))}
    </group>
  );
}
const ECOL = [COL.slate, COL.blu, COL.org, COL.red];
function EnsPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const b: Bx = { x0: -4.7, y0: -1.1, w: 3.0, h: 2.3, xr: [0, 2.6], yr: [0.5, 0.9] };
  const xy = (k: number[], y: number[]) => k.map((v, i) => [v, y[i]] as [number, number]);
  const all = [MAIN, ...ENS.slice(1)];
  return (
    <group>
      <Lines b={b} title="true quality against KL" xl="KL from the SFT policy" xt={[0, 1, 2]} yt={[[0.5, '.5'], [0.7, '.7'], [0.9, '.9']]} p={p} size={0.085}
        series={all.map((e, i) => ({ xy: xy(e.kl, e.tq), color: ECOL[i] }))} />
      {['one model', 'ensemble, κ = 1', 'ensemble, κ = 2'].map((l, i) => <Label key={l} position={[-1.55, 1.0 - i * 0.22, 0.1]} size={0.08} color={ECOL[i]} anchorX="left">{l}</Label>)}
    </group>
  );
}
export const ensDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Five reward models disagree most where data is thin', name: '1 five models', title: 'uncertainty by hand', tone: 'amber', rows: r10h, Pic: DotsPic },
  { k: 'gen', cap: '2 · The general view: a penalty for disagreement', name: '2 ensembles in runs', title: 'mean − κ × sd', tone: 'violet', rows: r10g, Pic: EnsPic },
];

/* ================= 11. kappa and labelling cost ================= */
function KappaPic({ t, rows, K, head, side }: { t: ReturnType<typeof useRow>; rows: number[][]; K: { po: number; pe: number; k: number }; head: [string, string]; side: [string, string] }) {
  const { on } = t;
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>20 comparisons: the same choice (green) or not (red)</Cap>
      <Agree x={-3.9} top={1.2} rows={rows} head={head} side={side} show={(i, j) => (i === 0 && j === 0 ? on(1) : i === 1 && j === 1 ? on(1) : on(1))} />
      {on(2) && <Gauge x={-5.0} y={-0.1} v={K.po} color={COL.blu} name="observed agreement" />}
      {on(4) && <Gauge x={-5.0} y={-0.7} v={K.pe} color={COL.slate} name="agreement by chance" />}
      {on(5) && <Gauge x={-5.0} y={-1.3} v={K.k} color={COL.red} name="kappa" />}
    </group>
  );
}
function HumanKappa() { const t = useRow(); return <KappaPic t={t} rows={[[KT.a, KT.b], [KT.c, KT.d]]} K={K1} head={['Y 1st', 'Y 2nd']} side={['X 1st', 'X 2nd']} />; }
function CostPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.11} color={COL.slate}>more comparisons: best true quality (blue), at the end (green)</Cap>
      {on(2) && <CBars x={-5.0} y0={-1.1} vals={NS_RUNS.map((r) => r.tq[r.peak])} colors={[COL.blu]} scale={2.0} gap={0.4} w={0.26} size={0.075} names={NS_RUNS.map((r) => (r.n >= 1000 ? '1k' : String(r.n)))} digits={3} />}
      {on(2) && <Label position={[-4.3, 1.0, 0.1]} size={0.085} color={COL.blu}>best</Label>}
      {on(3) && <CBars x={-3.2} y0={-1.1} vals={NS_RUNS.map((r) => r.fin.tq)} colors={[COL.grn]} scale={2.0} gap={0.4} w={0.26} size={0.075} names={NS_RUNS.map((r) => (r.n >= 1000 ? '1k' : String(r.n)))} digits={3} />}
      {on(3) && <Label position={[-2.5, 1.0, 0.1]} size={0.085} color={COL.grn}>at the end</Label>}
      <Label position={[-3.3, -1.55, 0.1]} size={0.08} color={COL.slate}>number of comparisons N</Label>
    </group>
  );
}
export const labelDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Two annotators, 20 comparisons: kappa by hand', name: '1 kappa', title: 'inter-annotator agreement', tone: 'amber', rows: r11h, Pic: HumanKappa },
  { k: 'gen', cap: '2 · The general view: what labels cost, what they bought', name: '2 cost and effect', title: 'labelling cost', tone: 'violet', rows: r11g, Pic: CostPic },
];

/* ================= 12. AI feedback ================= */
function AiKappa() { const t = useRow(); return <KappaPic t={t} rows={[[KA.a, KA.b], [KA.c, KA.d]]} K={K2} head={['AI 1st', 'AI 2nd']} side={['Human 1st', 'Human 2nd']} />; }
function PrinciplePic() {
  const { on } = useRow();
  const n = [['principles', COL.blu], ['AI judge', COL.vio], ['labels', COL.teal], ['reward', COL.org]] as const;
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>feedback from a model that reads written principles</Cap>
      {n.map(([l, c], i) => (on(i + 1) ? (
        <group key={l}>
          <Node x={-4.6 + i * 1.05} y={0.7} w={0.95} h={0.45} label={l} color={c} size={0.08} />
          {i > 0 && <Arr a={[-4.6 + i * 1.05 - 0.55, 0.7]} b={[-4.6 + i * 1.05 - 0.5, 0.7]} color={COL.slate} />}
        </group>
      ) : null))}
      {on(3) && <Node x={-3.5} y={-0.2} w={2.8} h={0.4} label="critique and revise → SFT data" color={COL.teal} size={0.08} />}
      {on(7) && <Node x={-3.5} y={-1.0} w={3.2} h={0.4} label="human check set: measure κ" color={COL.red} size={0.08} />}
    </group>
  );
}
export const aiDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · An AI judge against a human: raw agreement and kappa', name: '1 judge kappa', title: 'agreement with a judge', tone: 'amber', rows: r12h, Pic: AiKappa },
  { k: 'gen', cap: '2 · The general view: written principles in place of labels', name: '2 AI feedback', title: 'RLAIF in general terms', tone: 'violet', rows: r12g, Pic: PrinciplePic },
];

export const GoodMovie = () => <Story defs={goodDefs} />;
export const EnsMovie = () => <Story defs={ensDefs} />;
export const LabelMovie = () => <Story defs={labelDefs} />;
export const AiMovie = () => <Story defs={aiDefs} />;
