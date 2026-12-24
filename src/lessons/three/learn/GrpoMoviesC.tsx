/**
 * RL for reasoning, part 3: format rewards and reward hacking, length growth, difficulty and filtering, best-of-n against RL.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: grpoStoryData.ts (baked by scripts/gen-grpo-runs.ts).
 */
import { Cap, CBars, COL, Label, LinesT as Lines, Node, SCOL, SNAME, SignedBars, Story, tt, useRow, type Bx, type SceneDef } from './GrpoKit';
import { BN, BON_M, FILT, FMT_A, KS, LEN_TERMS, LENI, LENN, LOG, MAIN, PG, Q_M1, ROLL_TO, STEPS, U, W_LONG, W_SHORT, mixedP, passAt, f2 } from './grpoStoryData';
import { r9g, r9h, r10g, r10h, r11g, r11h, r12g, r12h } from './grpoRows';

const xy = (v: number[]) => LOG.map((s, i) => [s, v[i]] as [number, number]);
const CB: Bx = { x0: -4.9, y0: -0.7, w: 3.3, h: 1.9, xr: [0, STEPS], yr: [0, 1] };

/* ================= 9. format reward and hacking ================= */
function FmtPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.11} color={COL.slate}>eight wrong answers: advantage with a 0.1 format bonus</Cap>
      {on(3) && <SignedBars x={-5.05} base={0.5} vals={FMT_A.adv} scale={0.5} gap={0.5} w={0.34} size={0.085} />}
      {on(6) && U[2] && <Node x={-4.3} y={-0.9} w={1.3} h={0.45} label={`C: visible ${U[2].visAll}`} color={COL.grn} size={0.1} />}
      {on(6) && <Node x={-2.8} y={-0.9} w={1.3} h={0.45} label={`C: hidden ${U[2].hidAll}`} color={COL.red} size={0.1} />}
    </group>
  );
}
function HackPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  return (
    <group>
      <Lines b={CB} title="a leaky checker: what it pays against the truth" xl="training step" xt={[0, 50, 100, 150]} yt={[[0, '0'], [0.5, '.5'], [1, '1']]} p={p} size={0.095}
        series={[{ xy: xy(LENI.chk), color: COL.red }, { xy: xy(LENI.p1), color: COL.blu }, { xy: xy(LENI.pi[3]), color: COL.amb, width: 1.8 }]} />
      <Label position={[-4.8, -1.4, 0.1]} size={0.09} color={COL.red} anchorX="left">checker reward</Label>
      <Label position={[-3.4, -1.4, 0.1]} size={0.09} color={COL.blu} anchorX="left">true pass@1</Label>
      <Label position={[-2.3, -1.4, 0.1]} size={0.09} color={COL.amb} anchorX="left">ramble share</Label>
    </group>
  );
}
export const hackDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · A format bonus, and a test-copying answer', name: '1 bonus and hack', title: 'format rewards, by hand', tone: 'amber', rows: r9h, Pic: FmtPic },
  { k: 'gen', cap: '2 · The general view: a lenient checker, ten seeded runs', name: '2 lenient checker', title: 'reward hacking in the toy', tone: 'violet', rows: r9g, Pic: HackPic },
];

/* ================= 10. length ================= */
function LenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.75} size={0.11} color={COL.slate}>tokens each strategy adds (left); weight per token of a wrong answer (right)</Cap>
      {on(1) && <CBars x={-5.0} y0={-1.1} vals={LEN_TERMS} colors={SCOL} scale={0.026} gap={0.5} w={0.3} size={0.08} names={SNAME} fmt={(v) => f2(v, 1)} />}
      {on(6) && <CBars x={-2.3} y0={-1.1} vals={[-W_SHORT, -W_LONG]} colors={[COL.red, COL.amb]} scale={26} gap={0.8} w={0.4} size={0.085} names={['20 tok', '200 tok']} fmt={(v) => `−${f2(v, 3)}`} />}
    </group>
  );
}
function LenGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const b: Bx = { ...CB, yr: [80, 200] };
  return (
    <group>
      <Lines b={b} title="mean answer length in tokens" xl="training step" xt={[0, 50, 100, 150]} yt={[[100, '100'], [150, '150'], [200, '200']]} p={p} size={0.095}
        series={[{ xy: xy(MAIN.len), color: COL.blu }, { xy: xy(LENN.len.map((v) => Math.max(v, 80))), color: COL.vio }]} />
      <Label position={[-4.8, -1.4, 0.1]} size={0.09} color={COL.blu} anchorX="left">equal weights</Label>
      <Label position={[-3.2, -1.4, 0.1]} size={0.09} color={COL.vio} anchorX="left">÷ length weight</Label>
    </group>
  );
}
export const lenDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Where the mean length comes from', name: '1 length', title: 'length by hand', tone: 'amber', rows: r10h, Pic: LenPic },
  { k: 'gen', cap: '2 · The general view: two weightings, ten seeded runs', name: '2 two weightings', title: 'length in the runs', tone: 'violet', rows: r10g, Pic: LenGenPic },
];

/* ================= 11. filtering ================= */
function MixPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.11} color={COL.slate}>chance that a group of 8 is mixed (has a learning signal), by p</Cap>
      {on(5) && <CBars x={-5.0} y0={-1.1} vals={PG.map((p) => mixedP(p))} colors={[COL.blu]} scale={2.3} gap={0.52} w={0.34} size={0.09} names={PG.map((p) => String(p).replace(/^0/, ''))} show={(i) => i < 4 || on(6)} />}
    </group>
  );
}
function FiltPic() {
  const { on } = useRow();
  const pairs = [
    { n: 'zero groups', a: MAIN.zero, b: FILT.zero, mx: 0.5, t: (v: number) => `${Math.round(v * 100)}%` },
    { n: 'answers/step', a: MAIN.roll, b: FILT.roll, mx: 120, t: (v: number) => `${Math.round(v)}` },
    { n: 'steps to .65', a: MAIN.reachStep ?? 0, b: FILT.reachStep ?? 0, mx: 70, t: (v: number) => `${Math.round(v)}` },
    { n: 'answers to .65', a: ROLL_TO(MAIN) ?? 0, b: ROLL_TO(FILT) ?? 0, mx: 5500, t: (v: number) => `${Math.round(v)}` },
  ];
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.11} color={COL.slate}>unfiltered (grey) against filtered (blue)</Cap>
      {pairs.map((q, i) => (on(i === 0 ? 0 : i + 1) ? (
        <group key={q.n}>
          <CBars x={-4.9 + i * 0.85} y0={-1.0} vals={[q.a / q.mx, q.b / q.mx]} colors={[COL.slate, COL.blu]} scale={2.2} gap={0.34} w={0.28} size={0.075} fmt={(v) => q.t(v * q.mx)} />
          <Label position={[-4.65 + i * 0.85, -1.25 - (i % 2) * 0.2, 0.1]} size={0.075} color={COL.slate}>{q.n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const filtDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · When a group teaches nothing, and how often that happens', name: '1 zero groups', title: 'zero-advantage groups', tone: 'amber', rows: r11h, Pic: MixPic },
  { k: 'gen', cap: '2 · The general view: filtering in ten seeded runs', name: '2 filtering', title: 'filtered against unfiltered', tone: 'violet', rows: r11g, Pic: FiltPic },
];

/* ================= 12. best of n ================= */
function BonPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.7} size={0.11} color={COL.slate}>one medium prompt: best-of-n from the start (blue), the trained policy (green)</Cap>
      {on(2) && <CBars x={-5.0} y0={-1.1} vals={BON_M.slice(0, 4)} colors={[COL.blu]} scale={2.4} gap={0.5} w={0.34} size={0.09} names={BN.slice(0, 4).map((n) => `n=${n}`)} />}
      {on(3) && <CBars x={-2.9} y0={-1.1} vals={[Q_M1]} colors={[COL.grn]} scale={2.4} w={0.4} size={0.09} names={['trained']} />}
    </group>
  );
}
function BonGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 4.6);
  const b: Bx = { ...CB, xr: [0, 6] };
  const k = (v: number[]) => KS.map((_, i) => [i, v[i]] as [number, number]);
  return (
    <group>
      <Lines b={b} title="pass@n: start policy and trained policy" xl="n answers" xt={KS.map((n, i) => [i, String(n)] as [number, string])} yt={[[0.4, '.4'], [0.7, '.7'], [1, '1']]} p={p} size={0.095}
        series={[{ xy: k(MAIN.pk.map((c) => c[0])), color: COL.slate }, { xy: k(MAIN.pk.map((c) => c[c.length - 1])), color: COL.grn }]} />
      <Label position={[-4.8, -1.4, 0.1]} size={0.09} color={COL.slate} anchorX="left">start policy: best of n</Label>
      <Label position={[-2.9, -1.4, 0.1]} size={0.09} color={COL.grn} anchorX="left">trained policy</Label>
    </group>
  );
}
export const bonDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Best-of-n against a trained policy on one prompt', name: '1 one prompt', title: 'best-of-n by hand', tone: 'amber', rows: r12h, Pic: BonPic },
  { k: 'gen', cap: '2 · The general view: the whole pass@n curve', name: '2 pass@n', title: 'best-of-n against RL', tone: 'violet', rows: r12g, Pic: BonGenPic },
];

export const HackMovie = () => <Story defs={hackDefs} />;
export const LenMovie = () => <Story defs={lenDefs} />;
export const FiltMovie = () => <Story defs={filtDefs} />;
export const BonMovie = () => <Story defs={bonDefs} />;
void passAt;
