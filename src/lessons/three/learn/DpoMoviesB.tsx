/**
 * DPO and preference optimisation, part 2: what beta does, DPO against a reward model with policy gradient, the chosen reply getting less likely, length bias.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: dpoStoryData.ts.
 */
import { Axes, Cap, COL, Dot, Label, Lines, Poly, R, SBar, Story, tt, useRow, type Bx, type SceneDef } from './DpoKit';
import {
  ACC, BETA, B_REF, B_REF_ER, B_TARGET, C_BETA, C_GAP, C_H, C_LOSS, C_LR, C_PHI, C_PI, C_REF, C_TH, C_W, C_Z, LABEL_ACC, LEN, LH, LH_LONG, LH_MARGIN, LH_P, LH_SHORT, LN2, MAIN, REF_Q, SEEDS, SNAP_STEPS, STEPS, SWEEP, S_PAIR,
  f2, f3, f4, lossAt, nt, pc,
} from './dpoStoryData';

const vt = (a: number[], d = 3) => `(${a.map((x) => f2(x, d)).join(', ')})`;
const sg = (x: number) => (x >= 0 ? `+${f3(x)}` : `−${f3(-x)}`);

/* ================= 5. what beta does ================= */
const rowsBeta = [
  `3 replies: reference π = ${vt(B_REF, 1)}, rewards r = (0, 1, 2)`,
  'best policy for β: π ∝ π_ref · exp(r / β), the target DPO aims at',
  ...B_TARGET.map((b) => `β = ${b.beta}: weights ${vt(b.w)}, sum ${f3(b.z)}; π = ${vt(b.pi)}`),
  `mean reward: reference ${f2(B_REF_ER, 1)}; ${B_TARGET.map((b) => `β ${b.beta}: ${f2(b.er, 2)}`).join('; ')}`,
  `KL from reference: ${B_TARGET.map((b) => `β ${b.beta}: ${f2(b.kl, 2)}`).join('; ')}`,
  'big β stays near the reference; small β chases reward and drifts away',
];
function BetaPic() {
  const { on } = useRow();
  const groups = [{ n: 'reference', p: B_REF, at: 0 }, ...B_TARGET.map((b, i) => ({ n: `β = ${b.beta}`, p: b.pi, at: 2 + i }))];
  const cols = [COL.blu, COL.grn, COL.org];
  return (
    <group>
      <Cap x={-3.2} y={1.72} size={0.115} color={COL.slate}>probability (%) of replies 1, 2, 3 under each policy</Cap>
      {groups.map((g, gi) => (on(g.at) ? (
        <group key={g.n}>
          {g.p.map((p, i) => (
            <group key={i}>
              <R x={-4.95 + gi * 0.85 + i * 0.24} y={-1.0} w={0.2} h={p * 1.6} color={gi === 0 ? '#94a3b8' : cols[i]} opacity={0.85} z={0.06} />
              <Label position={[-4.85 + gi * 0.85 + i * 0.24, -1.0 + p * 1.6 + 0.1, 0.1]} size={0.07} color={COL.ink}>{String(Math.round(p * 100))}</Label>
            </group>
          ))}
          <Label position={[-4.6 + gi * 0.85, -1.17, 0.1]} size={0.085} color={COL.slate}>{g.n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
const SB: Bx = { x0: -4.7, y0: -0.95, w: 3.0, h: 1.9, xr: [-2.1, 0.6], yr: [0.5, 0.75] };
const lg = Math.log10;
const rowsBetaGen = [
  `${SEEDS} seeded worlds, ${STEPS} steps; each number is a mean`,
  ...SWEEP.map((s) => `β ${s.beta}: DPO win ${f3(s.dpo.win)}, KL ${f2(s.dpo.kl, 2)}; RM+PG win ${f3(s.ppo.win)}`),
  'win = chance a reply beats the reference one, under the true quality',
  'too small a β over-drifts, too large a β barely moves: a broad middle',
];
function BetaGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 5.6);
  return (
    <group>
      <Axes b={SB} title="win rate against the reference, by β" xl="β" xt={[[-2, '0.01'], [-1, '0.1'], [0, '1']]} yt={[0.5, 0.6, 0.7]} ts={0.085}>
        <Poly b={SB} xy={SWEEP.slice(0, Math.max(2, Math.floor(p * SWEEP.length))).map((s) => [lg(s.beta), s.dpo.win] as [number, number])} color={COL.blu} width={2.6} />
        <Poly b={SB} xy={SWEEP.slice(0, Math.max(2, Math.floor(p * SWEEP.length))).map((s) => [lg(s.beta), s.ppo.win] as [number, number])} color={COL.org} width={2.6} />
      </Axes>
      <R x={-4.7} y={-1.8} w={0.22} h={0.1} color={COL.blu} z={0.05} /><Label position={[-4.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">DPO</Label>
      <R x={-3.7} y={-1.8} w={0.22} h={0.1} color={COL.org} z={0.05} /><Label position={[-3.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">reward model + policy gradient</Label>
    </group>
  );
}
export const betaDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · What β does to the best policy, on 3 replies', name: '1 best policy', title: 'β and the target policy', tone: 'amber', rows: rowsBeta, Pic: BetaPic },
  { k: 'gen', cap: '2 · The general view: the β sweep in the seeded worlds', name: '2 the sweep', title: 'win rate by β', tone: 'violet', rows: rowsBetaGen, Pic: BetaGenPic },
];

/* ================= 6. DPO against a reward model ================= */
const SP = S_PAIR;
const rowsCmp = [
  'one training prompt has 6 replies; the labeller\'s hidden quality is q',
  `q = ${vt(SP.qual, 2)}`,
  `reference probabilities = ${vt(SP.pr, 2)}`,
  `a pair: reply ${SP.w + 1} (q ${f2(SP.qual[SP.w], 2)}) against reply ${SP.l + 1} (q ${f2(SP.qual[SP.l], 2)}); gap ${f2(SP.gap, 2)}`,
  `P(labeller picks the better one) = σ(${f2(SP.gap, 2)}) = ${f3(SP.pRight)}`,
  'DPO sees only (prompt, chosen, rejected), never q',
  'baseline: fit a reward model on the same pairs, then sample and update',
  `both train ${STEPS} steps, β = ${BETA}, same optimiser and learning rate`,
];
function CmpPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.72} size={0.115} color={COL.slate}>hidden quality q of the 6 replies of one prompt</Cap>
      {SP.qual.map((q, i) => (on(1) ? (
        <group key={i}>
          <SBar x={-4.6 + i * 0.6} y0={0.2} w={0.34} v={q} scale={0.36} color={on(3) && i === SP.w ? COL.grn : on(3) && i === SP.l ? COL.red : '#94a3b8'} text={f2(q, 1)} size={0.085} />
          <Label position={[-4.6 + i * 0.6, -1.0, 0.1]} size={0.095} color={COL.slate}>{String(i + 1)}</Label>
          {on(2) && <Label position={[-4.6 + i * 0.6, -1.25, 0.1]} size={0.085} color={COL.blu}>{f2(SP.pr[i], 2)}</Label>}
        </group>
      ) : null))}
      {on(2) && <Label position={[-5.1, -1.25, 0.1]} size={0.085} color={COL.blu} anchorX="right">ref</Label>}
      {on(3) && <Cap x={-3.2} y={-1.65} size={0.11} color={COL.org}>chosen green, rejected red</Cap>}
    </group>
  );
}
const D_ = MAIN.dpo, P_ = MAIN.ppo;
const pm = (m: number, s: number, d = 3) => `${f2(m, d)} ± ${f2(s, d)}`;
const rowsCmpGen = [
  `${SEEDS} worlds; win = chance to beat the reference (it scores 0.500)`,
  `win: DPO ${pm(D_.win, D_.winsd)}; RM+PG ${pm(P_.win, P_.winsd)}`,
  `true quality: DPO ${pm(D_.q, D_.qsd, 2)}; RM+PG ${pm(P_.q, P_.qsd, 2)}; reference ${f2(REF_Q, 2)}`,
  `KL from reference: DPO ${f2(D_.kl, 2)}; RM+PG ${f2(P_.kl, 2)}`,
  `held-out pairs ranked right: DPO ${pc(ACC.dpo, 1)}; reward model ${pc(ACC.rm, 1)}`,
  'the gap between the two is far inside the spread: a tie',
  `pairs are only ${pc(LABEL_ACC, 1)} right, which caps what either can learn`,
];
const CBX: Bx = { x0: -4.7, y0: -0.95, w: 3.0, h: 1.9, xr: [0, STEPS], yr: [0.5, 0.72] };
function CmpGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 5.4);
  return (
    <group>
      <Lines b={CBX} title="win rate against the reference, by step" xl="step" xt={[0, 100, 200, 300]} yt={[0.5, 0.6, 0.7]} p={p} size={0.085}
        series={[{ xy: SNAP_STEPS.map((s, j) => [s, D_.curve.win[j]] as [number, number]), color: COL.blu }, { xy: SNAP_STEPS.map((s, j) => [s, P_.curve.win[j]] as [number, number]), color: COL.org }]} />
      <R x={-4.7} y={-1.8} w={0.22} h={0.1} color={COL.blu} z={0.05} /><Label position={[-4.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">DPO</Label>
      <R x={-3.7} y={-1.8} w={0.22} h={0.1} color={COL.org} z={0.05} /><Label position={[-3.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">reward model + policy gradient</Label>
    </group>
  );
}
const pick = (b: number) => SWEEP.find((s) => s.beta === b) as (typeof SWEEP)[number];
const rowsFront = [
  'each point is one β: across is KL from the reference, up is win rate',
  `DPO β 0.3: KL ${f2(pick(0.3).dpo.kl, 2)}, win ${f3(pick(0.3).dpo.win)}`,
  `RM+PG β 0.1: KL ${f2(pick(0.1).ppo.kl, 2)}, win ${f3(pick(0.1).ppo.win)}`,
  `DPO β 0.01 drifts furthest (KL ${f2(pick(0.01).dpo.kl, 2)}) and wins less: ${f3(pick(0.01).dpo.win)}`,
  `RM+PG β 0.01 stops near KL ${f2(pick(0.01).ppo.kl, 2)}, win ${f3(pick(0.01).ppo.win)}`,
  'neither method dominates here; DPO is the cheaper one to run',
  'the textbook claim of a clear DPO win did not show up in these runs',
];
const FB: Bx = { x0: -4.7, y0: -0.95, w: 3.0, h: 1.9, xr: [0, 1.8], yr: [0.5, 0.72] };
function FrontPic() {
  const { on } = useRow();
  const draw = (k: 'dpo' | 'ppo', c: string) => SWEEP.map((s, i) => (on(Math.min(i, 5)) ? <Dot key={`${k}${i}`} p={[FB.x0 + (s[k].kl / 1.8) * FB.w, FB.y0 + ((s[k].win - 0.5) / 0.22) * FB.h]} color={c} r={0.065} /> : null));
  return (
    <group>
      <Axes b={FB} title="win rate against KL from the reference" xl="KL" xt={[0, 0.9, 1.8]} yt={[0.5, 0.6, 0.7]} ts={0.085}>
        {draw('dpo', COL.blu)}
        {draw('ppo', COL.org)}
      </Axes>
      <R x={-4.7} y={-1.8} w={0.22} h={0.1} color={COL.blu} z={0.05} /><Label position={[-4.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">DPO</Label>
      <R x={-3.7} y={-1.8} w={0.22} h={0.1} color={COL.org} z={0.05} /><Label position={[-3.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">reward model + policy gradient</Label>
    </group>
  );
}
export const cmpDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One prompt, one pair, as each method sees it', name: '1 the setup', title: 'the toy world, by hand', tone: 'amber', rows: rowsCmp, Pic: CmpPic },
  { k: 'gen', cap: '2 · The general view: win rate over training', name: '2 over steps', title: 'DPO against RM + PG', tone: 'violet', rows: rowsCmpGen, Pic: CmpGenPic },
  { k: 'gen2', cap: '3 · The general view: win rate against drift', name: '3 reward and KL', title: 'the trade-off, by β', tone: 'teal', rows: rowsFront, Pic: FrontPic },
];

/* ================= 7. the chosen reply gets less likely too ================= */
const rowsFall = [
  `3 replies share one feature φ: chosen ${C_PHI[0]}, rejected ${C_PHI[1]}, third ${C_PHI[2]}`,
  `reference π = ${vt(C_REF, 1)}; policy π ∝ π_ref · exp(θφ), θ = ${C_TH}`,
  `weights: 0.2·e^${C_TH * 1} = ${f3(C_W[0])}; 0.2·e^0 = ${f3(C_W[1])}; 0.6·e^${C_TH * 3} = ${f3(C_W[2])}`,
  `sum ${f3(C_Z)}; π = ${vt(C_PI, 4)}`,
  `log-ratio chosen = ln(${f3(C_PI[0])}/0.2) = ${sg(C_LR[0])}; rejected = ${sg(C_LR[1])}`,
  `gap = ${f3(C_GAP)} > 0; β = ${C_BETA}: h = ${f3(C_H)}, loss ${f4(C_LOSS)} < ln 2 = ${f4(LN2)}`,
  `the loss improved, yet the chosen reply fell from 0.2 to ${f3(C_PI[0])}`,
  'the third reply took the mass; the loss compares only the two',
];
function FallPic() {
  const { on } = useRow();
  const nm = ['chosen', 'rejected', 'third'], cl = [COL.grn, COL.red, COL.slate];
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>probability before (grey) and after (colour)</Cap>
      {nm.map((n, i) => (
        <group key={n}>
          <R x={-4.7 + i * 1.25} y={-1.0} w={0.42} h={C_REF[i] * 2.2} color="#94a3b8" opacity={0.6} z={0.06} />
          <Label position={[-4.49 + i * 1.25, -1.0 + C_REF[i] * 2.2 + 0.11, 0.1]} size={0.09} color={COL.ink}>{f2(C_REF[i], 2)}</Label>
          {on(3) && <R x={-4.25 + i * 1.25} y={-1.0} w={0.42} h={C_PI[i] * 2.2} color={cl[i]} opacity={0.85} z={0.06} />}
          {on(3) && <Label position={[-4.04 + i * 1.25, -1.0 + C_PI[i] * 2.2 + 0.11, 0.1]} size={0.09} color={COL.ink}>{f2(C_PI[i], 2)}</Label>}
          <Label position={[-4.25 + i * 1.25, -1.17, 0.1]} size={0.1} color={COL.slate}>{n}</Label>
        </group>
      ))}
      {on(6) && <Cap x={-3.6} y={1.4} size={0.12} color={COL.org}>both answers fell; the margin still grew</Cap>}
    </group>
  );
}
const FD = MAIN.dpo;
const rowsFallGen = [
  `seeded toy, β = ${BETA}, ${STEPS} steps; mean log-ratio over the 100 pairs`,
  `at the end: chosen ${sg(FD.cho)}, rejected ${sg(FD.rej)}`,
  `the gap is ${f2(FD.cho - FD.rej, 2)}: the rejected side fell faster`,
  `${pc(FD.fell)} of training pairs end with the chosen reply less likely`,
  `a larger β holds it up: β 1 gives ${pc(SWEEP[4].dpo.fell)}, β 3 gives ${pc(SWEEP[5].dpo.fell)}`,
  'remedies: stop early, a larger β, or a small SFT term on the chosen',
  'log the chosen log-ratio as well as the margin',
];
const FLB: Bx = { x0: -4.7, y0: -0.95, w: 3.0, h: 1.9, xr: [0, STEPS], yr: [-15, 2] };
function FallGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 5.0);
  return (
    <group>
      <Lines b={FLB} title="mean log-ratio on the training pairs" xl="step" xt={[0, 100, 200, 300]} yt={[-15, -10, -5, 0]} p={p} size={0.085}
        series={[{ xy: SNAP_STEPS.map((s, j) => [s, FD.curve.cho[j]] as [number, number]), color: COL.grn }, { xy: SNAP_STEPS.map((s, j) => [s, FD.curve.rej[j]] as [number, number]), color: COL.red }]} />
      <R x={-4.7} y={-1.8} w={0.22} h={0.1} color={COL.grn} z={0.05} /><Label position={[-4.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">chosen</Label>
      <R x={-3.7} y={-1.8} w={0.22} h={0.1} color={COL.red} z={0.05} /><Label position={[-3.43, -1.75, 0.1]} size={0.095} color={COL.ink} anchorX="left">rejected</Label>
    </group>
  );
}
export const fallDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Three replies where both fall and the loss improves', name: '1 both fall', title: 'the chosen reply loses mass', tone: 'amber', rows: rowsFall, Pic: FallPic },
  { k: 'gen', cap: '2 · The general view: log-ratios over training', name: '2 in the runs', title: 'chosen and rejected, seeded', tone: 'violet', rows: rowsFallGen, Pic: FallGenPic },
];

/* ================= 8. length bias ================= */
const rowsLen = [
  'a reply\'s log-ratio is a sum over its tokens',
  `say each token is ${LH.perTok} more likely than under the reference (made up)`,
  `long reply, ${LH.longN} tokens: ${LH.longN} × ${LH.perTok} = ${f2(LH_LONG, 1)}`,
  `short reply, ${LH.shortN} tokens: ${LH.shortN} × ${LH.perTok} = ${f2(LH_SHORT, 1)}`,
  `gap = ${f2(LH_LONG, 1)} − ${f2(LH_SHORT, 1)} = ${f2(LH_LONG - LH_SHORT, 1)}; h = ${LH.beta} × ${nt(LH_LONG - LH_SHORT)} = ${f2(LH_MARGIN, 2)}; σ = ${f4(LH_P)}`,
  'same per-token change, yet length alone earned a positive margin',
  'if chosen answers are usually longer, "longer" is what gets learned',
];
function LenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>tokens, and the summed log-ratio they add up to</Cap>
      {on(2) && <R x={-4.9} y={0.9} w={LH.longN * 0.03} h={0.28} color={COL.grn} opacity={0.8} z={0.06} />}
      {on(2) && <Label position={[-4.9 + LH.longN * 0.03 + 0.1, 1.04, 0.1]} size={0.1} color={COL.ink} anchorX="left">{`${LH.longN} tokens: +${f2(LH_LONG, 1)}`}</Label>}
      {on(3) && <R x={-4.9} y={0.4} w={LH.shortN * 0.03} h={0.28} color={COL.red} opacity={0.8} z={0.06} />}
      {on(3) && <Label position={[-4.9 + LH.shortN * 0.03 + 0.1, 0.54, 0.1]} size={0.1} color={COL.ink} anchorX="left">{`${LH.shortN} tokens: +${f2(LH_SHORT, 1)}`}</Label>}
      {on(4) && <Cap x={-3.3} y={-0.3} size={0.12} color={COL.org}>{`gap ${f2(LH_LONG - LH_SHORT, 1)} from length alone`}</Cap>}
    </group>
  );
}
const LB_ = LEN.biased, LF_ = LEN.fair;
const rowsLenGen = [
  `labeller adds ${LEN.lam} × the length feature to its score (assumed bias)`,
  `chosen is the longer reply in ${pc(LF_.longer, 1)} of fair pairs, ${pc(LB_.longer, 1)} of biased`,
  `reference mean length ${f2(LB_.lenRef, 1)} tokens`,
  `after DPO: fair ${f2(LF_.len, 1)}, biased ${f2(LB_.len, 1)} (${pc(LB_.len / LB_.lenRef - 1)} longer)`,
  `quality-judge win rate: fair ${f3(LF_.winQ)}, biased ${f3(LB_.winQ)}`,
  `a judge that also likes length gives the biased run ${f3(LB_.winL)}`,
  'always report length next to win rate, and compare at equal length',
];
function LenGenPic() {
  const { on } = useRow();
  const bars = [{ n: 'reference', v: LB_.lenRef, c: '#94a3b8', at: 2 }, { n: 'fair labels', v: LF_.len, c: COL.blu, at: 3 }, { n: 'biased labels', v: LB_.len, c: COL.org, at: 3 }];
  return (
    <group>
      <Cap x={-3.3} y={1.72} size={0.115} color={COL.slate}>mean reply length (tokens) after training</Cap>
      {bars.map((b, i) => (on(b.at) ? (
        <group key={b.n}>
          <R x={-4.55 + i * 1.1} y={-1.0} w={0.6} h={b.v * 0.0225} color={b.c} opacity={0.85} z={0.06} />
          <Label position={[-4.25 + i * 1.1, -1.0 + b.v * 0.0225 + 0.12, 0.1]} size={0.105} color={COL.ink}>{f2(b.v, 1)}</Label>
          <Label position={[-4.25 + i * 1.1, -1.17, 0.1]} size={0.09} color={COL.slate}>{b.n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const lenDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Two replies with the same per-token gain', name: '1 summed log-ratio', title: 'why length leaks in', tone: 'amber', rows: rowsLen, Pic: LenPic },
  { k: 'gen', cap: '2 · The general view: a labeller that prefers long answers', name: '2 in the runs', title: 'length after training', tone: 'violet', rows: rowsLenGen, Pic: LenGenPic },
];

export const BetaMovie = () => <Story defs={betaDefs} />;
export const CmpMovie = () => <Story defs={cmpDefs} />;
export const FallMovie = () => <Story defs={fallDefs} />;
export const LenMovie = () => <Story defs={lenDefs} />;
void lossAt;
