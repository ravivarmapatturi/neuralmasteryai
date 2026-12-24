/**
 * Training-pipeline story movies, part 1: the stages and their token budgets, compute per stage, the data mixture, the long-context attention term.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: tplStoryData.ts, rows: tplRows.ts.
 */
import { ATTN_BREAK, CTX, COST, FL_TOT, LONG_PER_TOK, LONG_T, MIX, MIX_CATS, MIX_COL, N, PRE_T, SHARE, STAGES, TOT_TOK, attnFwd, attnRatio, pc, sci, tk, usd, f2, log10 } from './tplStoryData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h } from './tplRows';
import { COL, Cap, CapL, Hb, Label, R, Seg, Story, Tab, X0, useRow, type SceneDef } from './TplKit';

/* ================= 1. the map ================= */
function TokPic() {
  const at = [1, 2, 2, 3, 4, 5, 6];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>tokens per stage; bar length = number of zeros (log scale)</Cap>
      <Hb top={1.3} gap={0.4} labW={1.3} W={2.6} max={log10(STAGES[0].tokens) - 7} items={STAGES.map((s, i) => ({ label: s.short, v: log10(s.tokens) - 7, text: tk(s.tokens), color: s.color, at: at[i] }))} />
    </group>
  );
}
function MapPic() {
  const s = useRow();
  const cells: [string, string][] = [['raw text', 'next token'], ['curated text', 'next token'], ['long texts', 'next token'], ['demos', 'next token'], ['answer pairs', 'pair loss'], ['prompt + checker', 'reward'], ['refusal data', 'next token']];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>what each stage learns from, and the loss it uses</Cap>
      <Tab x={X0} top={1.3} cols={['learns from', 'loss']} lw={1.2} cw={1.35} ch={0.36} size={0.105}
        show={(i) => s(i)} rows={STAGES.map((st, i) => ({ label: st.short, lc: st.color, cells: [{ t: cells[i][0], fill: '#dbeafe' }, { t: cells[i][1], fill: '#fef3c7' }] }))} />
    </group>
  );
}
export const mapDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Seven token budgets for one 7 B model', name: '1 tokens', title: 'tokens per stage, by hand', tone: 'blue', note: `all sizes assumed; pretraining is ${pc(STAGES[0].tokens / TOT_TOK)} of the tokens`, rows: r1h, Pic: TokPic },
  { k: 'gen', cap: '2 · The general view: stage, data, loss', name: '2 stages', title: 'one model, seven kinds of training', tone: 'violet', note: 'the same weights are trained again and again on different data', rows: r1g, Pic: MapPic },
];

/* ================= 2. compute ================= */
function ShareBarsPic() {
  const at = [1, 6, 6, 2, 6, 5, 6];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>share of all training FLOPs (6ND, long context with attention)</Cap>
      <Hb top={1.3} gap={0.4} labW={1.3} W={2.6} max={SHARE[0] * 1.15} items={STAGES.map((s, i) => ({ label: s.short, v: SHARE[i], text: pc(SHARE[i], 2), color: s.color, at: at[i] }))} />
    </group>
  );
}
function CostPic() {
  const at = [3, 4, 4, 4, 4, 4, 4];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>compute price per stage (assumed hardware and rent)</Cap>
      <Hb top={1.3} gap={0.4} labW={1.3} W={2.4} max={COST[0] * 1.2} items={STAGES.map((s, i) => ({ label: s.short, v: COST[i], text: usd(COST[i]), color: s.color, at: at[i] }))} />
    </group>
  );
}
export const computeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · 6ND for pretraining and for SFT', name: '1 6ND', title: 'FLOPs per stage, by hand', tone: 'amber', note: `all seven stages together: ${sci(FL_TOT)} FLOPs`, rows: r2h, Pic: ShareBarsPic },
  { k: 'gen', cap: '2 · The general view: hours, days and dollars', name: '2 hours', title: 'FLOPs to accelerator-hours', tone: 'teal', note: 'hardware speed, count and price are all assumed', rows: r2g, Pic: CostPic },
];

/* ================= 3. mixture ================= */
const SC = 0.036;
function Legend({ y }: { y: number }) {
  return (
    <group>
      {MIX_CATS.map((c, k) => (
        <group key={c}>
          <R x={X0 + (k % 3) * 1.55} y={y - Math.floor(k / 3) * 0.24 - 0.06} w={0.14} h={0.14} color={MIX_COL[k]} z={0.06} />
          <Label position={[X0 + (k % 3) * 1.55 + 0.2, y - Math.floor(k / 3) * 0.24, 0.1]} size={0.095} color={COL.slate} anchorX="left">{c}</Label>
        </group>
      ))}
    </group>
  );
}
function MixBar({ i, y, x0, labW = 0 }: { i: number; y: number; x0: number; labW?: number }) {
  let cx = x0 + labW;
  return (
    <group>
      {labW > 0 && <Label position={[x0 + labW - 0.08, y, 0.1]} size={0.11} color={COL.slate} anchorX="right">{STAGES[i].short}</Label>}
      {MIX[i].map((v, k) => {
        const w = v * SC, x = cx; cx += w;
        return v ? (
          <group key={k}>
            <R x={x} y={y - 0.15} w={w - 0.02} h={0.3} color={MIX_COL[k]} opacity={0.8} z={0.06} />
            {w > 0.3 && <Label position={[x + w / 2, y, 0.1]} size={0.1} color={COL.ink}>{`${v}`}</Label>}
          </group>
        ) : null;
      })}
    </group>
  );
}
function MixHandPic() {
  const s = useRow();
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>share of each stage's tokens, percent (assumed)</Cap>
      <Legend y={1.35} />
      {s(0) && <CapL x={X0} y={0.72} color={COL.slate}>pretrain, 140 B tokens</CapL>}
      {s(0) && <MixBar i={0} y={0.4} x0={X0} />}
      {s(1) && <Label position={[X0 + (62 + 15 + 2.5) * SC, 0.0, 0.1]} size={0.11} color={MIX_COL[2]}>math: 7 B</Label>}
      {s(2) && <CapL x={X0} y={-0.42} color={COL.slate}>mid-training, 20 B tokens</CapL>}
      {s(2) && <MixBar i={1} y={-0.74} x0={X0} />}
      {s(3) && <Label position={[X0 + (25 + 25 + 15) * SC, -1.14, 0.1]} size={0.11} color={MIX_COL[2]}>math: 6 B</Label>}
      {s(4) && <Label position={[X0 + 1.2, -1.55, 0.1]} size={0.12} color={COL.org}>math share ×6, math tokens +86%</Label>}
    </group>
  );
}
function MixGenPic() {
  const s = useRow();
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>the mixture of every stage, percent of its tokens</Cap>
      <Legend y={1.35} />
      {STAGES.map((_, i) => s(i) && <MixBar key={i} i={i} y={0.62 - i * 0.4} x0={X0} labW={0.85} />)}
    </group>
  );
}
export const mixDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Math tokens: pretraining against mid-training', name: '1 math tokens', title: 'a mixture, by hand', tone: 'violet', note: '5% of a huge stage and 30% of a small one are about the same size', rows: r3h, Pic: MixHandPic },
  { k: 'gen', cap: '2 · The general view: every stage has its own mix', name: '2 all stages', title: 'new data and replay', tone: 'teal', note: 'post-training mixes new task data with replay of older data', rows: r3g, Pic: MixGenPic },
];

/* ================= 4. long context ================= */
function AttnHandPic() {
  const u = 1e10, it = [
    { label: '2N (forward)', v: 2 * N / u, text: sci(2 * N), color: COL.blu, at: 0 },
    { label: 'attention 4 k', v: attnFwd(PRE_T) / u, text: sci(attnFwd(PRE_T)), color: COL.org, at: 3 },
    { label: 'attention 32 k', v: attnFwd(LONG_T) / u, text: sci(attnFwd(LONG_T)), color: COL.org, at: 4 },
    { label: '6N (the rule)', v: 6 * N / u, text: sci(6 * N), color: COL.slate, at: 6 },
    { label: 'long stage', v: LONG_PER_TOK / u, text: sci(LONG_PER_TOK), color: COL.red, at: 5 },
  ];
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>FLOPs per token (bar lengths to scale)</Cap>
      <Hb top={1.3} gap={0.42} labW={1.45} W={2.2} max={LONG_PER_TOK / u} items={it} />
    </group>
  );
}
function AttnGenPic() {
  const s = useRow(), labW = 1.1, W = 2.7, max = 2.8;
  return (
    <group>
      <Cap x={-2.6} y={1.68} color={COL.slate}>attention FLOPs as a share of the 2N the weights cost</Cap>
      <Hb top={1.3} gap={0.36} labW={labW} W={W} max={max} items={CTX.map((t, i) => ({ label: `T = ${t >= 1024 ? `${t / 1024} k` : t}`, v: attnRatio(t), text: pc(attnRatio(t), 1), color: attnRatio(t) > 1 ? COL.red : COL.org, at: i }))} />
      {s(7) && <Seg a={[X0 + labW + W / max, 1.5]} b={[X0 + labW + W / max, -1.5]} color={COL.red} width={1.6} z={0.15} />}
      {s(7) && <Label position={[X0 + labW + W / max + 0.08, -1.55, 0.1]} size={0.1} color={COL.red} anchorX="left">{`= 2N at ${(ATTN_BREAK / 1000).toFixed(0)} k`}</Label>}
    </group>
  );
}
export const longDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Attention cost per token at 4 k and at 32 k', name: '1 attention', title: 'what 6ND leaves out, by hand', tone: 'rose', note: `the long stage costs ${f2(LONG_PER_TOK / (6 * N), 2)} times what 6ND says`, rows: r4h, Pic: AttnHandPic },
  { k: 'gen', cap: '2 · The general view: attention against context length', name: '2 sweep', title: 'cost grows with T', tone: 'violet', note: 'the weights cost the same per token at any length; attention does not', rows: r4g, Pic: AttnGenPic },
];

export const MapMovie = () => <Story defs={mapDefs} />;
export const ComputeMovie = () => <Story defs={computeDefs} />;
export const MixMovie = () => <Story defs={mixDefs} />;
export const LongMovie = () => <Story defs={longDefs} />;
