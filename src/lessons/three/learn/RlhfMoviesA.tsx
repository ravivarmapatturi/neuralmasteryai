/**
 * RLHF, part 1: the three stages on one toy, comparisons, the reward model (LM + scalar head), the pairwise loss on a batch.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: rlhfStoryData.ts, rows: rlhfRows.ts.
 */
import { Arr, Cap, CBars, COL, IDX, Label, Legend, Node, SC8, SignedBars, Story, useRow, type SceneDef } from './RlhfKit';
import { C1, C2, DOT_A, DOT_B, EXP_CNT, LOSS4, MARG, PI_REF, Q, R0, S_A, S_B, SHARE_GOOD, f2 } from './rlhfStoryData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h } from './rlhfRows';

/* ================= 1. three stages ================= */
function SftPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>the SFT policy: its chance of each answer style</Cap>
      {on(5) && <CBars x={-5.0} y0={-1.0} vals={PI_REF} colors={SC8} scale={3.6} gap={0.42} w={0.28} size={0.085} names={IDX} digits={3} />}
      <Legend />
      {on(7) && <Label position={[-3.3, 1.3, 0.1]} size={0.09} color={COL.grn}>{`short + example + long = ${Math.round(SHARE_GOOD * 100)}%`}</Label>}
    </group>
  );
}
function StagesPic() {
  const { on } = useRow();
  const n = [['1  SFT', COL.blu, 'makes π_ref: eight styles'], ['2  reward model', COL.vio, 'makes r(answer): 60 comparisons'], ['3  RL (PPO)', COL.org, 'makes π_θ: logits z move']] as const;
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>three stages, each makes the input of the next</Cap>
      {n.map(([l, c, m], i) => (on(i) ? (
        <group key={l}>
          <Node x={-4.3} y={1.0 - i * 0.65} w={1.5} h={0.4} label={l} color={c} size={0.09} />
          <Label position={[-3.45, 1.0 - i * 0.65, 0.1]} size={0.08} color={c} anchorX="left">{m}</Label>
          {i < 2 && <Arr a={[-4.3, 0.8 - i * 0.65]} b={[-4.3, 0.55 - i * 0.65 + 0.0]} color={COL.slate} />}
        </group>
      ) : null))}
      {on(5) && <Label position={[-4.9, -0.6, 0.1]} size={0.085} color={COL.slate} anchorX="left">toy: reward, KL and truth tracked through stage 3</Label>}
      {on(6) && <Node x={-3.6} y={-1.2} w={2.9} h={0.36} label="true quality: hidden from the trainer" color={COL.red} size={0.08} />}
    </group>
  );
}
export const stagesDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · The SFT policy of the running toy, by hand', name: '1 the SFT policy', title: 'stage 1 on numbers', tone: 'amber', rows: r1h, Pic: SftPic },
  { k: 'gen', cap: '2 · The general view: three stages, one toy', name: '2 three stages', title: 'SFT → reward model → RL', tone: 'violet', rows: r1g, Pic: StagesPic },
];

/* ================= 2. comparisons ================= */
function DuelPic() {
  const { on } = useRow();
  const duel = (x: number, c: typeof C1, show: number, a: string, b: string, win: number) => (
    on(show) ? (
      <group>
        <SignedBars x={x} base={-0.3} vals={[c.qpart, c.lpart, c.lg]} scale={0.3} gap={0.5} w={0.34} size={0.085} names={['qual', 'len', 'logit']} pos={COL.blu} neg={COL.amb} />
        <Label position={[x + 0.65, 1.15, 0.1]} size={0.09} color={COL.ink}>{`${a} vs ${b}`}</Label>
        <Label position={[x + 0.65, 0.9, 0.1]} size={0.09} color={COL.grn}>{`${a} wins ${win}%`}</Label>
      </group>
    ) : null
  );
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>how a rater chooses: quality part (qual) and length part (len)</Cap>
      {duel(-5.0, C1, 3, 'example', 'hedge', Math.round(C1.p * 100))}
      {duel(-3.1, C2, 7, 'example', 'flatter', Math.round(C2.p * 100))}
    </group>
  );
}
function CountPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>how often each style appears in 60 comparisons (expected)</Cap>
      {on(2) && <CBars x={-5.0} y0={-1.0} vals={EXP_CNT} colors={SC8} scale={0.065} gap={0.42} w={0.28} size={0.085} names={IDX} fmt={(v) => f2(v, 1)} />}
      <Legend />
      {on(4) && <Label position={[-2.4, 1.2, 0.1]} size={0.09} color={COL.red}>flatter: about 5 chances to be judged</Label>}
    </group>
  );
}
export const cmpDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Two rater choices: where the length habit shows', name: '1 two choices', title: 'a rater picks one', tone: 'amber', rows: r2h, Pic: DuelPic },
  { k: 'gen', cap: '2 · The general view: rare styles, little evidence', name: '2 who gets compared', title: 'what the 60 pairs cover', tone: 'violet', rows: r2g, Pic: CountPic },
];

/* ================= 3. reward model ================= */
function DotPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>each product h_i × w_i, then their sum is the score</Cap>
      {on(2) && <SignedBars x={-5.0} base={0.45} vals={DOT_A} scale={1.3} gap={0.5} w={0.34} size={0.085} names={['1', '2', '3', '4']} />}
      {on(2) && <Node x={-2.15} y={0.55} w={1.3} h={0.42} label={`score A = ${f2(S_A)}`} color={COL.grn} size={0.1} />}
      {on(4) && <SignedBars x={-5.0} base={-0.95} vals={DOT_B} scale={1.3} gap={0.5} w={0.34} size={0.085} names={['1', '2', '3', '4']} />}
      {on(4) && <Node x={-2.15} y={-0.85} w={1.3} h={0.42} label={`score B = ${f2(S_B)}`} color={COL.amb} size={0.1} />}
    </group>
  );
}
function StackPic() {
  const { on } = useRow();
  const b = [['tokens', COL.slate], ['layers', COL.blu], ['h (last)', COL.teal], ['head', COL.vio], ['score r', COL.grn]] as const;
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>a reward model: a language model with a scalar head</Cap>
      {b.map(([l, c], i) => (on(1 + i) ? (
        <group key={l}>
          <Node x={-4.7 + i * 0.95} y={0.7} w={0.85} h={0.5} label={l} color={c} size={0.075} />
          {i > 0 && <Arr a={[-4.7 + i * 0.95 - 0.5, 0.7]} b={[-4.7 + i * 0.95 - 0.43, 0.7]} color={COL.slate} />}
        </group>
      ) : null))}
      {on(4) && <Label position={[-3.0, 0.15, 0.1]} size={0.085} color={COL.vio}>d weights + 1 bias</Label>}
      {on(7) && <Label position={[-3.0, -0.5, 0.1]} size={0.085} color={COL.slate}>toy: score = w · (length, example, on topic)</Label>}
    </group>
  );
}
export const rmDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A score is a dot product with the head', name: '1 head by hand', title: 'the scalar head, on numbers', tone: 'amber', rows: r3h, Pic: DotPic },
  { k: 'gen', cap: '2 · The general view: language model plus a linear layer', name: '2 the architecture', title: 'reward model architecture', tone: 'violet', rows: r3g, Pic: StackPic },
];

/* ================= 4. pairwise loss ================= */
function LossPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>margin of each comparison (top) and its loss (bottom)</Cap>
      {on(2) && <SignedBars x={-5.0} base={0.55} vals={MARG} scale={0.18} gap={0.7} w={0.4} size={0.09} names={['1', '2', '3', '4']} />}
      {on(4) && <CBars x={-5.0} y0={-1.15} vals={LOSS4} colors={[COL.red]} scale={0.9} gap={0.7} w={0.4} size={0.09} names={['1', '2', '3', '4']} digits={3} />}
      {on(5) && <Node x={-2.4} y={-0.7} w={1.4} h={0.42} label="mean loss .381" color={COL.vio} size={0.095} />}
    </group>
  );
}
function FitPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>fitted score (blue) and true quality (green), each to its tallest</Cap>
      {on(3) && <CBars x={-5.0} y0={-1.1} vals={R0} colors={[COL.blu]} scale={0.4} gap={0.24} w={0.17} size={0.055} names={IDX} digits={1} fmt={(v) => f2(v, 1)} />}
      {on(5) && <CBars x={-2.9} y0={-1.1} vals={Q} colors={[COL.grn]} scale={1.98} gap={0.24} w={0.17} size={0.055} names={IDX} digits={2} fmt={(v) => f2(v, 1).replace(/^0\./, '.')} />}
      {on(6) && <Label position={[-4.0, 1.25, 0.1]} size={0.09} color={COL.red} anchorX="left">top score: 6 flatter; true best: 2 example</Label>}
      <Legend />
    </group>
  );
}
export const lossDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Four comparisons, one batch loss', name: '1 a batch', title: 'pairwise loss, by hand', tone: 'amber', rows: r4h, Pic: LossPic },
  { k: 'gen', cap: '2 · The general view: the toy reward model after fitting', name: '2 fitted scores', title: 'what the fit learned', tone: 'violet', rows: r4g, Pic: FitPic },
];

export const StagesMovie = () => <Story defs={stagesDefs} />;
export const CmpMovie = () => <Story defs={cmpDefs} />;
export const RmMovie = () => <Story defs={rmDefs} />;
export const LossMovie = () => <Story defs={lossDefs} />;
