/**
 * Training-pipeline story movies, part 2: the toy and its probes, what the first stages moved, preference and RL, the paired interval of a regression gate.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tplStoryData.ts, rows: tplRows.ts.
 */
import { CAND, CHANCE, NT, PAIR, PROBE_COL, PROBE_NAMES, RT, RUNS, MARGIN, TSTAGE, ZC, f2, f3, gateOf, GATES, pc, pairCI, stageM, unpairedSE, wil } from './tplStoryData';
import { r5g, r5h, r6g, r6h, r7g, r7h, r8g, r8h } from './tplRows';
import { COL, Cap, Hb, Label, R, Seg, Story, Tab, VB, X0, useRow, type SceneDef } from './TplKit';

const PROBES = ['A', 'B', 'C'];
/* ================= 5. the toy and one probe ================= */
function ProbePic() {
  const s = useRow(), H = 2.3, y0 = -1.35, xs = [-4.0, -2.8, -1.6];
  const at = [2, 5, 6], ciAt = [4, 5, 6];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>probe scores after pretraining (bar and 95% interval), 300 items each</Cap>
      {s(1) && <Seg a={[-4.6, y0 + CHANCE * H]} b={[-0.25, y0 + CHANCE * H]} color={COL.red} width={1.4} dashed z={0.12} />}
      {s(1) && <Label position={[-0.25, y0 + CHANCE * H + 0.14, 0.1]} size={0.1} color={COL.red} anchorX="right">chance 16.7%</Label>}
      {PROBES.map((p, k) => {
        const w = wil(RT[0][k], NT);
        return (
          <group key={p}>
            {s(at[k]) && <VB x={xs[k]} y0={y0} w={0.7} h={w.p * H} color={PROBE_COL[k]} label={`probe ${p}`} text={pc(w.p, 1)} />}
            {s(ciAt[k]) && <Seg a={[xs[k], y0 + w.lo * H]} b={[xs[k], y0 + w.hi * H]} color={COL.ink} width={2.2} z={0.16} />}
          </group>
        );
      })}
    </group>
  );
}
function RecipePic() {
  const s = useRow();
  const rows: [string, string, string][] = [['A + C', 'plain', '25 passes'], ['C + A', 'plain', '15 passes'], ['B + A + C', 'plain', '20 passes'], ['B pairs', 'pair', '6 passes'], ['C prompts', 'reward', '4 passes'], ['C + B + A', 'reward', '4 passes']];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>the five stages of the toy, one set of weights</Cap>
      <Tab x={X0} top={1.3} cols={['trains on', 'loss', 'length']} lw={1.15} cw={1.1} ch={0.36} size={0.1} show={(i) => s(i + 1)}
        rows={TSTAGE.map((t, i) => ({ label: t, cells: [{ t: rows[i][0], fill: '#dbeafe' }, { t: rows[i][1], fill: '#fef3c7' }, { t: rows[i][2], fill: '#f1f5f9' }] }))} />
    </group>
  );
}
export const toyDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Scoring one probe with an interval', name: '1 one probe', title: 'a probe score, by hand', tone: 'teal', note: 'a made-up toy network, not a language model; 300 fresh items per probe', rows: r5h, Pic: ProbePic },
  { k: 'gen', cap: '2 · The general view: five stages on one toy', name: '2 recipe', title: 'the same five stages, small', tone: 'violet', note: 'the pipeline, shrunk until it runs in seconds and can be repeated 8 times', rows: r5g, Pic: RecipePic },
];

/* ================= 6. pretrain, mid-train, SFT ================= */
function SftPic() {
  const s = useRow(), H = 2.1, y0 = -1.3, xs = [-3.9, -2.4, -0.9];
  const sp = PAIR.step[1];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>items right before and after SFT (seed 100, of 300)</Cap>
      {PROBES.map((p, k) => (
        <group key={p}>
          {s(k === 1 ? 0 : 3) && <VB x={xs[k] - 0.28} y0={y0} w={0.46} h={(RT[1][k] / NT) * H} color="#cbd5e1" text={String(RT[1][k])} />}
          {s(k === 1 ? 2 : 3) && <VB x={xs[k] + 0.28} y0={y0} w={0.46} h={(RT[2][k] / NT) * H} color={PROBE_COL[k]} text={String(RT[2][k])} label={`probe ${p}`} />}
          {s(k === 1 ? 1 : 3) && <Label position={[xs[k], y0 + (Math.max(RT[1][k], RT[2][k]) / NT) * H + 0.45, 0.1]} size={0.1} color={COL.slate}>{`−${sp[k].lost} +${sp[k].won}`}</Label>}
        </group>
      ))}
    </group>
  );
}
function StageTablePic() {
  const s = useRow();
  const shade = (v: number) => (v > 0.7 ? '#86efac' : v > 0.5 ? '#bbf7d0' : v > 0.3 ? '#fef3c7' : '#fecaca');
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>mean score after each stage, 8 seeded worlds</Cap>
      <Tab x={X0} top={1.3} cols={PROBE_NAMES} lw={1.25} cw={1.1} ch={0.42} size={0.115} show={(i) => s(i)}
        rows={[0, 1, 2, 3].map((i) => ({ label: TSTAGE[i], cells: [0, 1, 2].map((k) => ({ t: pc(stageM(i, k).m), fill: shade(stageM(i, k).m) })) }))} />
    </group>
  );
}
export const stageDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What SFT did to one model, item by item', name: '1 SFT', title: 'lost and gained items, by hand', tone: 'amber', note: 'lost = right before, wrong after; gained = wrong before, right after', rows: r6h, Pic: SftPic },
  { k: 'gen', cap: '2 · The general view: the first four stages', name: '2 four stages', title: 'each stage lifts and gives back', tone: 'violet', note: 'green is high, red is low; the spread over worlds is in the card', rows: r6g, Pic: StageTablePic },
];

/* ================= 7. preference and RL ================= */
type G = { rl: number; mix: number; atRl: number; atMix: number };
function Div({ title, g, unit, bar }: { title: string; g: G[]; unit: number; bar: (v: number) => string }) {
  const s = useRow(), base = 0.15, xs = [-3.7, -2.3, -0.9];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>{title}</Cap>
      <Seg a={[-4.55, base]} b={[-0.15, base]} color="#94a3b8" width={1.2} z={0.08} />
      {g.map((q, k) => (
        <group key={k}>
          <Label position={[xs[k], -1.75, 0.1]} size={0.11} color={PROBE_COL[k]}>{PROBE_NAMES[k]}</Label>
          {s(q.atRl) && <DivBar x={xs[k] - 0.28} v={q.rl * unit} text={bar(q.rl)} color={COL.blu} base={base} />}
          {s(q.atMix) && <DivBar x={xs[k] + 0.28} v={q.mix * unit} text={bar(q.mix)} color={COL.org} base={base} />}
        </group>
      ))}
      <R x={-4.7} y={1.38} w={0.14} h={0.14} color={COL.blu} z={0.06} />
      <Label position={[-4.5, 1.45, 0.1]} size={0.1} color={COL.slate} anchorX="left">RL</Label>
      <R x={-3.9} y={1.38} w={0.14} h={0.14} color={COL.org} z={0.06} />
      <Label position={[-3.7, 1.45, 0.1]} size={0.1} color={COL.slate} anchorX="left">RL + mix</Label>
    </group>
  );
}
function DivBar({ x, v, text, color, base }: { x: number; v: number; text: string; color: string; base: number }) {
  const h = Math.max(Math.abs(v), 0.02);
  return (
    <group>
      <R x={x - 0.22} y={v >= 0 ? base : base - h} w={0.44} h={h} color={color} opacity={0.85} z={0.06} />
      <Label position={[x, v >= 0 ? base + h + 0.12 : base - h - 0.13, 0.1]} size={0.1} color={COL.ink}>{text}</Label>
    </group>
  );
}
function RlHandPic() {
  const d = (a: number, b: number) => (b - a) / NT;
  const g: G[] = [0, 1, 2].map((k) => ({ rl: d(RT[3][k], RT[4][k]), mix: d(RT[3][k], RT[5][k]), atRl: [3, 2, 1][k], atMix: [6, 6, 7][k] }));
  return <Div title="change from the preference checkpoint, seed 100, in points" g={g} unit={7} bar={(v) => `${v >= 0 ? '+' : '−'}${f2(Math.abs(v) * 100, 1)}`} />;
}
function RlGenPic() {
  const g: G[] = [0, 1, 2].map((k) => ({ rl: RUNS.diffRl[k].m, mix: RUNS.diffMix[k].m, atRl: k, atMix: k }));
  return <Div title="mean change from the preference checkpoint, 8 worlds, in points" g={g} unit={7} bar={(v) => `${v >= 0 ? '+' : '−'}${f2(Math.abs(v) * 100, 1)}`} />;
}
export const rlDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What RL gained and what it cost, item by item', name: '1 RL', title: 'one seed, counted', tone: 'rose', note: 'up is better; RL on one task pulled the other down', rows: r7h, Pic: RlHandPic },
  { k: 'gen', cap: '2 · The general view: 8 worlds, with and without a mix', name: '2 eight worlds', title: 'the same, averaged', tone: 'violet', note: 'a mixed RL prompt set shrinks the loss on B and keeps most of the gain', rows: r7g, Pic: RlGenPic },
];

/* ================= 8. the paired interval ================= */
function CiPic() {
  const s = useRow(), x0 = -4.2, sc = 6.3, y = [0.95, 0.15, -0.65], at = [7, 3, 6];
  const X = (v: number) => x0 + (v + 0.35) * sc;
  const cands = CAND[0];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>RL against preference: change in accuracy with its 95% interval</Cap>
      {[-0.3, -0.2, -0.1, 0, 0.1, 0.2].map((t) => <Label key={t} position={[X(t), -1.25, 0.1]} size={0.095} color={COL.slate}>{t === 0 ? '0' : f2(t, 1)}</Label>)}
      <Seg a={[X(-0.35), -1.05]} b={[X(0.25), -1.05]} color="#cbd5e1" width={1.2} />
      {s(4) && <Seg a={[X(-MARGIN), 1.3]} b={[X(-MARGIN), -1.05]} color={COL.red} width={1.5} dashed z={0.1} />}
      {s(4) && <Label position={[X(-MARGIN) - 0.08, 1.38, 0.1]} size={0.095} color={COL.red} anchorX="right">−0.03</Label>}
      {s(4) && <Seg a={[X(0), 1.3]} b={[X(0), -1.05]} color="#94a3b8" width={1.2} z={0.1} />}
      {GATES.map((g, k) => {
        const r = pairCI(cands.pairs[k]), ok = gateOf(g, cands).pass;
        return s(at[k]) && (
          <group key={g.id}>
            <Label position={[x0, y[k] + 0.22, 0.1]} size={0.11} color={PROBE_COL[k]} anchorX="left">{PROBE_NAMES[k]}</Label>
            <Seg a={[X(r.lo), y[k]]} b={[X(r.hi), y[k]]} color={ok ? COL.grn : COL.red} width={3} z={0.14} />
            <R x={X(r.d) - 0.05} y={y[k] - 0.05} w={0.1} h={0.1} color={COL.ink} z={0.18} />
          </group>
        );
      })}
    </group>
  );
}
function SePic() {
  const it: { label: string; v: number; text: string; color: string; at: number }[] = [];
  const order = [1, 0, 2], at = [1, 2, 3];
  order.forEach((k, j) => {
    const un = unpairedSE(RT[3][k], RT[4][k]), pr = pairCI(PAIR.rl[k]).se;
    it.push({ label: `${PROBES[k]} unpaired`, v: un, text: f3(un), color: '#94a3b8', at: at[j] });
    it.push({ label: `${PROBES[k]} paired`, v: pr, text: f3(pr), color: PROBE_COL[k], at: at[j] });
  });
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>standard error of the change, same 300 items</Cap>
      <Hb items={it} max={0.05} top={1.25} gap={0.36} labW={1.4} W={2.4} />
    </group>
  );
}
export const gateDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One gate, worked on probe B', name: '1 one gate', title: 'a paired interval, by hand', tone: 'blue', note: `95% interval = change ± ${ZC} standard errors; red dashed line is the allowed drop`, rows: r8h, Pic: CiPic },
  { k: 'gen', cap: '2 · The general view: why score the same items twice', name: '2 pairing', title: 'paired against unpaired', tone: 'violet', note: 'pairing tightens every interval for free', rows: r8g, Pic: SePic },
];

export const ToyMovie = () => <Story defs={toyDefs} />;
export const StageMovie = () => <Story defs={stageDefs} />;
export const RlMovie = () => <Story defs={rlDefs} />;
export const GateMovie = () => <Story defs={gateDefs} />;
