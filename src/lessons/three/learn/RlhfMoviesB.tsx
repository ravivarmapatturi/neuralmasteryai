/**
 * RLHF, part 2: the KL penalty folded into the reward, GAE on a four-token answer, one PPO iteration, the toy world (one update by hand and the seeded runs).
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rlhfStoryData.ts (baked by scripts/gen-rlhf-runs.ts).
 */
import { Arr, Cap, COL, IDX, Label, Legend, LinesT as Lines, Node, PBars, SC8, SN8, SignedBars, Story, tt, useRow, type Bx, type SceneDef } from './RlhfKit';
import { ADV_L, BETA_H, DELTA, ITERS, KL_SUM, LAMS, LOGR, MAIN, PEN, PI1, PI_REF, PICK, PROMPTS, R_TOTAL, RESP_TOK, RM_H, RTOK, TOK, TOKENS_IT, ADV, ci, f2, f3 } from './rlhfStoryData';
import { r5g, r5h, r6g, r6h, r7g, r7h, r8g, r8h } from './rlhfRows';

const tx = (i: number) => -4.6 + i * 0.95;
const BX0 = -4.7;

/* ================= 5. KL folded into the reward ================= */
function KlPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.12} color={COL.slate}>per token: log ratio (top), penalty (middle), final reward (bottom)</Cap>
      {TOK.map((w, i) => <Node key={w} x={tx(i)} y={1.35} w={0.85} h={0.34} label={w} color={COL.slate} size={0.085} />)}
      {on(3) && <SignedBars x={BX0} base={0.4} vals={LOGR} scale={0.6} gap={0.95} w={0.4} size={0.085} digits={2} pos={COL.org} neg={COL.blu} />}
      {on(4) && <SignedBars x={BX0} base={-0.3} vals={PEN} scale={2.5} gap={0.95} w={0.4} size={0.085} digits={3} />}
      {on(6) && <SignedBars x={BX0} base={-1.5} vals={RTOK} scale={0.35} gap={0.95} w={0.4} size={0.085} digits={3} />}
    </group>
  );
}
function SumPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>the whole answer: score minus the price of drifting</Cap>
      {on(5) && <Node x={-4.0} y={0.95} w={2.0} h={0.4} label={`score ${sgn(RM_H)}`} color={COL.grn} size={0.1} />}
      {on(5) && <Label position={[-5.0, 0.35, 0.1]} size={0.2} color={COL.slate}>−</Label>}
      {on(5) && <Node x={-3.9} y={0.35} w={2.2} h={0.4} label={`β × Σ ratio ${f2(BETA_H * KL_SUM, 3)}`} color={COL.org} size={0.09} />}
      {on(6) && <Label position={[-5.0, -0.35, 0.1]} size={0.2} color={COL.slate}>=</Label>}
      {on(6) && <Node x={-3.9} y={-0.35} w={2.2} h={0.4} label={`answer reward ${f3(R_TOTAL)}`} color={COL.vio} size={0.1} />}
      {on(1) && <Label position={[-4.9, -1.1, 0.1]} size={0.08} color={COL.slate} anchorX="left">penalty spread over the tokens,</Label>}
      {on(1) && <Label position={[-4.9, -1.28, 0.1]} size={0.08} color={COL.slate} anchorX="left">the score sits on the last one</Label>}
    </group>
  );
}
const sgn = (v: number) => f2(v);
export const klDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A four-token answer: the leash inside the reward', name: '1 four tokens', title: 'KL folded into the reward', tone: 'amber', rows: r5h, Pic: KlPic },
  { k: 'gen', cap: '2 · The general view: what the policy actually maximises', name: '2 the price of drift', title: 'score minus β × KL', tone: 'violet', rows: r5g, Pic: SumPic },
];

/* ================= 6. GAE ================= */
function GaePic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.12} color={COL.slate}>one-step errors δ (top) become advantages Â (bottom)</Cap>
      {TOK.map((w, i) => <Node key={w} x={tx(i)} y={1.35} w={0.85} h={0.34} label={w} color={COL.slate} size={0.085} />)}
      {on(4) && <SignedBars x={BX0} base={0.3} vals={DELTA} scale={0.8} gap={0.95} w={0.4} size={0.085} digits={3} />}
      {on(7) && <SignedBars x={BX0} base={-0.95} vals={ADV} scale={0.8} gap={0.95} w={0.4} size={0.085} digits={3} />}
      {on(5) && <Label position={[-4.9, -1.5, 0.1]} size={0.085} color={COL.grn} anchorX="left">Â = δ + γλ × Â of the next token</Label>}
    </group>
  );
}
const LCOL = [COL.slate, COL.blu, COL.org, COL.red];
function LamPic() {
  const { t } = useRow();
  const b: Bx = { x0: -4.7, y0: -1.0, w: 3.0, h: 2.2, xr: [1, 4], yr: [-0.25, 0.7] };
  const p = tt(t, 0.6, 4.2);
  return (
    <group>
      <Lines b={b} title="advantage of token t for four values of λ" xl="token t" xt={[[1, '1'], [2, '2'], [3, '3'], [4, '4']]} yt={[[0, '0'], [0.3, '.3'], [0.6, '.6']]} p={p} size={0.09}
        series={ADV_L.map((a, i) => ({ xy: a.map((v, k) => [k + 1, v] as [number, number]), color: LCOL[i] }))} />
      {LAMS.map((l, i) => <Label key={l} position={[-4.6 + i * 0.85, -1.85, 0.1]} size={0.085} color={LCOL[i]} anchorX="left">{`λ = ${l}`}</Label>)}
    </group>
  );
}
export const gaeDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · δ, then Â, backwards over four tokens', name: '1 GAE by hand', title: 'advantages from a value head', tone: 'amber', rows: r6h, Pic: GaePic },
  { k: 'gen', cap: '2 · The general view: what λ changes', name: '2 the λ dial', title: 'bias against noise', tone: 'violet', rows: r6g, Pic: LamPic },
];

/* ================= 7. one iteration ================= */
function CountPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.12} color={COL.slate}>16 gradient steps: 4 passes (rows) × 4 minibatches (columns)</Cap>
      {on(5) && Array.from({ length: 16 }, (_, k) => <Node key={k} x={-4.5 + (k % 4) * 0.5} y={0.9 - Math.floor(k / 4) * 0.5} w={0.4} h={0.36} label={String(k + 1)} color={COL.blu} size={0.075} />)}
      {on(6) && <Label position={[-2.4, 0.9, 0.1]} size={0.085} color={COL.slate} anchorX="left">pass 1: ρ = 1</Label>}
      {on(7) && <Node x={-3.2} y={-1.25} w={4.0} h={0.4} label="ρ = 1.31, A = +0.8: counts as 0.96, not 1.048" color={COL.red} size={0.08} />}
    </group>
  );
}
function LoopPic() {
  const { on } = useRow();
  const n = [['rollout', COL.blu, -4.4, 0.9, `${ci(TOKENS_IT)} tokens`], ['score', COL.vio, -2.5, 0.9, `${PROMPTS} numbers`], ['advantages', COL.teal, -2.5, -0.4, 'Â per token'], ['update passes', COL.org, -4.4, -0.4, '16 steps']] as const;
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.12} color={COL.slate}>one PPO iteration, then round again</Cap>
      {n.map(([l, c, x, y, s], i) => (on(i) ? <group key={l}><Node x={x} y={y} w={1.4} h={0.45} label={l} color={c} size={0.09} /><Label position={[x, y + (y > 0 ? 0.36 : -0.36), 0.1]} size={0.075} color={c}>{s}</Label></group> : null))}
      {on(1) && <Arr a={[-3.7, 0.9]} b={[-3.2, 0.9]} color={COL.slate} />}
      {on(2) && <Arr a={[-2.5, 0.6]} b={[-2.5, -0.05]} color={COL.slate} />}
      {on(3) && <Arr a={[-3.2, -0.4]} b={[-3.7, -0.4]} color={COL.slate} />}
      {on(4) && <Arr a={[-4.4, -0.1]} b={[-4.4, 0.55]} color={COL.slate} />}
      {on(4) && <Label position={[-3.45, -1.4, 0.1]} size={0.085} color={COL.slate}>policy, critic, reference, reward model: four models</Label>}
    </group>
  );
}
export const loopDefs: SceneDef[] = [
  { k: 'hand', cap: `1 · One iteration in numbers: ${PROMPTS} answers of ${RESP_TOK} tokens`, name: '1 the counts', title: 'one PPO iteration', tone: 'amber', rows: r7h, Pic: CountPic },
  { k: 'gen', cap: '2 · The general view: the loop', name: '2 the loop', title: 'rollout to update and back', tone: 'violet', rows: r7g, Pic: LoopPic },
];

/* ================= 8. the toy world ================= */
function OnePic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.75} size={0.12} color={COL.slate}>eight sampled answers; chance of each style before and after</Cap>
      {on(0) && PICK.map((s, i) => <Node key={i} x={-4.8 + i * 0.5} y={1.35} w={0.46} h={0.3} label={SN8[s].slice(0, 4)} color={SC8[s]} size={0.06} />)}
      {on(2) && <PBars x={-5.0} y0={-0.15} p={PI_REF} color={COL.slate} scale={2.0} gap={0.42} w={0.28} names={IDX} size={0.085} />}
      {on(2) && <Label position={[-1.75, 0.35, 0.1]} size={0.09} color={COL.slate} anchorX="left">before</Label>}
      {on(6) && <PBars x={-5.0} y0={-1.15} p={PI1} color={COL.grn} scale={2.0} gap={0.42} w={0.28} names={IDX} size={0.085} />}
      {on(6) && <Label position={[-1.75, -0.75, 0.1]} size={0.09} color={COL.grn} anchorX="left">after</Label>}
      <Legend />
    </group>
  );
}
function RunPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const b1: Bx = { x0: -4.7, y0: 0.3, w: 3.0, h: 0.95, xr: [0, ITERS], yr: [2, 4.2] };
  const b2: Bx = { x0: -4.7, y0: -1.3, w: 3.0, h: 0.95, xr: [0, ITERS], yr: [0, 2.5] };
  const xy = (v: number[]) => MAIN.it.map((s, i) => [s, v[i]] as [number, number]);
  return (
    <group>
      <Lines b={b1} title="reward the trainer sees" xl="" xt={[0, 60, 120]} yt={[[2, '2'], [3, '3'], [4, '4']]} p={p} size={0.08} series={[{ xy: xy(MAIN.proxy), color: COL.blu }]} />
      <Lines b={b2} title="KL from the SFT policy (nats)" xl="iteration" xt={[0, 60, 120]} yt={[[0, '0'], [1, '1'], [2, '2']]} p={p} size={0.08} series={[{ xy: xy(MAIN.kl), color: COL.amb }]} />
    </group>
  );
}
export const toyDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The first update of the toy, by hand', name: '1 one update', title: 'a policy over answer styles', tone: 'amber', rows: r8h, Pic: OnePic },
  { k: 'gen', cap: '2 · The general view: 20 seeded worlds', name: '2 the runs', title: 'reward and KL over training', tone: 'violet', rows: r8g, Pic: RunPic },
];

export const KlMovie = () => <Story defs={klDefs} />;
export const GaeMovie = () => <Story defs={gaeDefs} />;
export const LoopMovie = () => <Story defs={loopDefs} />;
export const ToyMovie = () => <Story defs={toyDefs} />;
