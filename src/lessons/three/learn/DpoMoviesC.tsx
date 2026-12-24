/**
 * DPO and preference optimisation, part 3: the variants at a glance, on-policy against offline pairs, evaluation with a win-rate interval.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: dpoStoryData.ts.
 */
import { Cap, COL, Label, R, Seg, Story, Tbl, useRow, type SceneDef } from './DpoKit';
import {
  E_HI, E_LO, E_N, E_NEED, E_P, E_SE, EVAL, H, H_GAP, H_LOSS, H_MARGIN, N_PAIRS, ONP, SEEDS, O_NOW, O_P_NOW, O_P_REF, O_REF, PD_TOK, V_AVG_GAP, V_AVG_L, V_AVG_W, V_IPO, V_IPO_T, f2, f3, f4, nt, pc,
} from './dpoStoryData';

const vt = (a: number[]) => `(${a.map((x) => nt(x)).join(', ')})`;

/* ================= 9. variants ================= */
const rowsVar = [
  `the pair of step 3: gap ${nt(H_GAP)}, β = ${H.beta}; replies of ${PD_TOK.chosen} and ${PD_TOK.rejected} tokens`,
  `DPO: σ(${nt(H_MARGIN)}) gives loss ${f4(H_LOSS)}`,
  `IPO-style: squared gap to a fixed target 1 / (2β) = ${nt(V_IPO_T)}`,
  `(${nt(H_GAP)} − ${nt(V_IPO_T)})² = ${f2(V_IPO, 2)}: it asks for a bounded gap`,
  `average log-prob per token: chosen ${f2(H.piW, 1)}/${PD_TOK.chosen} = ${f3(V_AVG_W)}`,
  `rejected ${f2(H.piL, 1)}/${PD_TOK.rejected} = ${f3(V_AVG_L)}`,
  `gap on averages = ${f3(V_AVG_W)} − (${f3(V_AVG_L)}) = ${f3(V_AVG_GAP)}: the order flips`,
  'a per-token reward judges quality per token, not the sum over length',
];
function VarPic() {
  const { on } = useRow();
  const cell = (at: number, t: string, x: number, y: number, c: string) => (on(at) ? <Label position={[x, y, 0.1]} size={0.1} color={c}>{t}</Label> : null);
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>the same pair, scored three ways</Cap>
      {on(1) && <R x={-5.0} y={0.9} w={3.4} h={0.5} color={COL.blu} opacity={0.14} z={0.04} />}
      {cell(1, `DPO: loss ${f3(H_LOSS)}`, -3.3, 1.15, COL.blu)}
      {on(3) && <R x={-5.0} y={0.2} w={3.4} h={0.5} color={COL.vio} opacity={0.14} z={0.04} />}
      {cell(3, `IPO-style: loss ${f2(V_IPO, 2)}, aimed at a gap of ${nt(V_IPO_T)}`, -3.3, 0.45, COL.vio)}
      {on(6) && <R x={-5.0} y={-0.5} w={3.4} h={0.5} color={COL.org} opacity={0.14} z={0.04} />}
      {cell(6, `per-token average gap: ${f3(V_AVG_GAP)}`, -3.3, -0.25, COL.org)}
    </group>
  );
}
const rowsVarGen = [
  'DPO: pairs; log σ of the scaled gap',
  'IPO: pairs; a squared gap to a target in place of log σ',
  'KTO: single answers marked good or bad, no pairing needed',
  'ORPO: adds a preference term to the SFT loss; no reference model',
  'SimPO: per-token average log-prob as reward; no reference model',
  'each changes the data format or the loss; the skeleton stays',
];
function VarGenPic() {
  const { on } = useRow();
  const rows = [['DPO', 'pairs', 'log σ of scaled gap'], ['IPO', 'pairs', 'squared gap to target'], ['KTO', 'thumbs up/down', 'no pairs needed'], ['ORPO', 'pairs', 'SFT + preference term'], ['SimPO', 'pairs', 'per-token average']];
  return <Tbl x={-5.0} top={1.45} cw={[0.7, 1.25, 1.55]} ch={0.36} size={0.088} head={['variant', 'data', 'what changes']} rows={rows} show={(i) => on(i)} fill={() => '#f8fafc'} />;
}
export const varDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The pair of step 3 under three losses', name: '1 one pair', title: 'DPO, IPO-style, per-token', tone: 'amber', rows: rowsVar, Pic: VarPic },
  { k: 'gen', cap: '2 · The general view: variants at a glance', name: '2 at a glance', title: 'what each one changes', tone: 'violet', rows: rowsVarGen, Pic: VarGenPic },
];

/* ================= 10. on-policy and offline ================= */
const rowsOn = [
  `4 replies; reference π = ${vt(O_REF)} (made up)`,
  'P(reply 4 in a pair) = P(drawn first) + P(drawn second)',
  `= 0.02 + 0.4·0.02/0.6 + 0.3·0.02/0.7 + 0.28·0.02/0.72 = ${f4(O_P_REF)}`,
  `so about ${Math.round(O_P_REF * N_PAIRS)} of ${N_PAIRS} pairs show reply 4 at all`,
  `after training the policy has drifted: π = ${vt(O_NOW)}`,
  `now P(reply 4 in a pair) would be ${f4(O_P_NOW)}`,
  'but no stored pair labels reply 4 against the others',
  'on-policy: sample new pairs from the current policy, label, retrain',
  'offline: reuse pairs sampled earlier, or by another model',
];
function OnPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>probability of replies 1 to 4</Cap>
      {[O_REF, O_NOW].map((p, g) => (on(g === 0 ? 0 : 4) ? (
        <group key={g}>
          {p.map((v, i) => (
            <group key={i}>
              <R x={-4.9 + g * 1.9 + i * 0.4} y={-0.8} w={0.32} h={v * 2.0} color={i === 3 ? COL.red : g === 0 ? '#94a3b8' : COL.blu} opacity={0.85} z={0.06} />
              <Label position={[-4.74 + g * 1.9 + i * 0.4, -0.8 + v * 2.0 + 0.1, 0.1]} size={0.08} color={COL.ink}>{nt(v)}</Label>
            </group>
          ))}
          <Label position={[-4.3 + g * 1.9, -0.97, 0.1]} size={0.1} color={COL.slate}>{g === 0 ? 'reference' : 'now'}</Label>
          <Label position={[-4.3 + g * 1.9, -1.2, 0.1]} size={0.09} color={COL.org}>{`in a pair: ${pc(g === 0 ? O_P_REF : O_P_NOW, 1)}`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
const rowsOnGen = [
  `${N_PAIRS} pairs in every run; ${SEEDS} seeded worlds`,
  `offline, pairs from the reference: win ${f3(ONP.offline.win)}, quality ${f2(ONP.offline.q, 2)} ± ${f2(ONP.offline.qsd, 2)}`,
  `pairs from another policy: win ${f3(ONP.other.win)}, quality ${f2(ONP.other.q, 2)} ± ${f2(ONP.other.qsd, 2)}`,
  `on-policy, ${ONP.rounds} rounds of ${N_PAIRS / ONP.rounds}: win ${f3(ONP.online.win)}, quality ${f2(ONP.online.q, 2)} ± ${f2(ONP.online.qsd, 2)}`,
  'all three sit inside each other\'s spread: no benefit seen here',
  'the toy has 8 parameters, so it cannot wander far from the data',
  'a large model can; this toy cannot test that argument',
];
function OnGenPic() {
  const { on } = useRow();
  const bars = [{ n: 'offline', v: ONP.offline.win, c: COL.blu, at: 1 }, { n: 'other policy', v: ONP.other.win, c: COL.teal, at: 2 }, { n: 'on-policy', v: ONP.online.win, c: COL.org, at: 3 }];
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>win rate against the reference (above 0.5 is better)</Cap>
      <R x={-5.0} y={-1.0 + 0.5 * 3.2 - 0.006} w={3.4} h={0.012} color="#94a3b8" z={0.05} />
      {bars.map((b, i) => (on(b.at) ? (
        <group key={b.n}>
          <R x={-4.7 + i * 1.1} y={-1.0} w={0.6} h={b.v * 3.2} color={b.c} opacity={0.85} z={0.06} />
          <Label position={[-4.4 + i * 1.1, -1.0 + b.v * 3.2 + 0.12, 0.1]} size={0.1} color={COL.ink}>{f3(b.v)}</Label>
          <Label position={[-4.4 + i * 1.1, -1.17, 0.1]} size={0.09} color={COL.slate}>{b.n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const onDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What stored pairs can and cannot show', name: '1 coverage', title: 'pairs against drift', tone: 'amber', rows: rowsOn, Pic: OnPic },
  { k: 'gen', cap: '2 · The general view: offline, other policy, on-policy', name: '2 in the runs', title: 'three ways to get the pairs', tone: 'violet', rows: rowsOnGen, Pic: OnGenPic },
];

/* ================= 11. evaluation ================= */
const rowsEval = [
  `${EVAL.N} test prompts; each gets one tuned reply and one reference reply`,
  'a judge picks the better of each pair (the seeded true-quality judge)',
  `tuned model won ${EVAL.k} of ${EVAL.N}: p̂ = ${f2(E_P, 2)}`,
  `SE = √(${f2(E_P, 2)} × ${f2(1 - E_P, 2)} / ${EVAL.N}) = ${f4(E_SE)}`,
  `95% interval = ${f2(E_P, 2)} ± 1.96 × ${f4(E_SE)} = ${f2(E_LO, 2)} to ${f2(E_HI, 2)}`,
  '0.50 lies outside it: the win is real, but its size is loose',
  `exact value in the toy is ${f3(EVAL.exact)}, inside the interval`,
];
const ex = (v: number) => -5.0 + ((v - 0.4) / 0.6) * 3.4;
function EvalPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>win rate on a line from 0.4 to 1.0</Cap>
      <R x={-5.0} y={0.2} w={3.4} h={0.012} color="#94a3b8" z={0.05} />
      {[0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => <Label key={v} position={[ex(v), -0.05, 0.1]} size={0.085} color={COL.slate}>{f2(v, 1)}</Label>)}
      <Seg a={[ex(0.5), 0.0]} b={[ex(0.5), 0.9]} color={COL.red} width={1.6} />
      <Label position={[ex(0.5), 1.05, 0.1]} size={0.09} color={COL.red}>tie</Label>
      {on(4) && <R x={ex(E_LO)} y={0.5} w={ex(E_HI) - ex(E_LO)} h={0.14} color={COL.blu} opacity={0.5} z={0.06} />}
      {on(2) && <R x={ex(E_P) - 0.04} y={0.44} w={0.08} h={0.26} color={COL.blu} z={0.08} />}
      {on(4) && <Label position={[ex(E_P), 0.85, 0.1]} size={0.1} color={COL.blu}>{`${f2(E_LO, 2)} to ${f2(E_HI, 2)}`}</Label>}
      {on(6) && <R x={ex(EVAL.exact) - 0.02} y={0.3} w={0.04} h={0.45} color={COL.grn} z={0.09} />}
      {on(6) && <Label position={[ex(EVAL.exact), -0.35, 0.1]} size={0.09} color={COL.grn}>exact</Label>}
    </group>
  );
}
const rowsEvalGen = [
  ...E_N.map((r) => `${r.n} comparisons, p̂ = ${f2(E_P, 2)}: ± ${f2(r.half, 2)}`),
  `±0.05 at p = 0.5 needs 1.96² × 0.25 / 0.05² = ${E_NEED} comparisons`,
  'count a tie as half a win; use the same prompts for both models',
];
function EvalGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>{`the same p̂ = ${f2(E_P, 2)}, more comparisons`}</Cap>
      <Seg a={[ex(0.5), -1.45]} b={[ex(0.5), 1.4]} color={COL.red} width={1.4} />
      {E_N.map((r, i) => (on(i) ? (
        <group key={r.n}>
          <R x={ex(Math.max(0.4, E_P - r.half))} y={1.1 - i * 0.5} w={ex(Math.min(1, E_P + r.half)) - ex(Math.max(0.4, E_P - r.half))} h={0.14} color={COL.blu} opacity={0.55} z={0.06} />
          <Label position={[-5.2, 1.17 - i * 0.5, 0.1]} size={0.085} color={COL.slate} anchorX="right">{String(r.n)}</Label>
        </group>
      ) : null))}
      {on(5) && <Cap x={-3.3} y={-1.65} size={0.11} color={COL.org}>red line = a tie; the interval narrows with more comparisons</Cap>}
    </group>
  );
}
export const evalDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A win rate of 70 of 100, with its interval', name: '1 one interval', title: 'win rate ± a margin', tone: 'amber', rows: rowsEval, Pic: EvalPic },
  { k: 'gen', cap: '2 · The general view: how the interval shrinks', name: '2 more comparisons', title: 'how many comparisons', tone: 'violet', rows: rowsEvalGen, Pic: EvalGenPic },
];

export const VarMovie = () => <Story defs={varDefs} />;
export const OnMovie = () => <Story defs={onDefs} />;
export const EvalMovie = () => <Story defs={evalDefs} />;
