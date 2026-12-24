/**
 * RL for reasoning, part 1: verifiable rewards (exact match, unit tests), group advantages, the clipped objective with a KL leash, and why there is no critic.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: grpoStoryData.ts, rows: grpoRows.ts.
 */
import { Arr, Cap, COL, CBars, Label, LinesT as Lines, Node, Outline, R, SignedBars, Story, tt, useRow, type Bx, type SceneDef } from './GrpoKit';
import { A_N, A_P, GA, MEM_ROWS, N_PARAM, ONE_OF_8, RHO_N, RHO_P, R_EXACT, R_NUM, TERM_N, TERM_P, U, K_ROWS, f2, term } from './grpoStoryData';
import { r1g, r1h, r2g, r2h, r3g, r3h, r4g, r4h, r5g, r5h } from './grpoRows';

const SH = ['408', '418', '408', '398', '408.0', 'words', '408', '480'];
const bx8 = (i: number) => -4.8 + i * 0.54;

/* ================= 1. exact match ================= */
function ExactPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>eight answers to 17 × 24 and what the checker gives</Cap>
      {on(2) && SH.map((a, i) => <Node key={i} x={bx8(i)} y={1.0} w={0.5} h={0.34} label={a} size={0.062} color={COL.slate} />)}
      {on(2) && <Label position={[-5.1, 1.3, 0.1]} size={0.095} color={COL.slate} anchorX="left">answers</Label>}
      {on(5) && R_EXACT.map((r, i) => <Node key={i} x={bx8(i)} y={0.2} w={0.44} h={0.34} label={String(r)} size={0.12} color={r ? COL.grn : COL.red} />)}
      {on(5) && <Label position={[-5.1, 0.5, 0.1]} size={0.095} color={COL.slate} anchorX="left">exact match</Label>}
      {on(7) && R_NUM.map((r, i) => <Node key={i} x={bx8(i)} y={-0.6} w={0.44} h={0.34} label={String(r)} size={0.12} color={r ? COL.grn : COL.red} />)}
      {on(7) && <Label position={[-5.1, -0.3, 0.1]} size={0.095} color={COL.slate} anchorX="left">number parse</Label>}
      {on(6) && <Label position={[-4.3, -1.15, 0.1]} size={0.095} color={COL.red} anchorX="left">"408.0": same value, exact match says 0</Label>}
    </group>
  );
}
function KindsPic() {
  const { on } = useRow();
  const k = [['exact match', COL.blu], ['number parse', COL.teal], ['symbolic check', COL.vio], ['unit tests', COL.amb]] as const;
  return (
    <group>
      <Node x={-4.4} y={0.1} w={0.9} h={0.5} label="answer" color={COL.slate} size={0.12} />
      {k.map(([n, c], i) => (on(1 + i) ? <Node key={n} x={-2.9} y={1.0 - i * 0.65} w={1.9} h={0.45} label={n} color={c} size={0.115} /> : null))}
      {on(5) && <Label position={[-3.2, -1.6, 0.1]} size={0.1} color={COL.slate}>{`same 8 answers: exact ${R_EXACT.reduce((a, b) => a + b, 0)}, parse ${R_NUM.reduce((a, b) => a + b, 0)} of 8`}</Label>}
    </group>
  );
}
export const exactDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Checking eight answers to 17 × 24', name: '1 exact match', title: 'a checker as the reward', tone: 'amber', rows: r1h, Pic: ExactPic },
  { k: 'gen', cap: '2 · The general view: kinds of checker', name: '2 kinds', title: 'rewards that are programs', tone: 'violet', rows: r1g, Pic: KindsPic },
];

/* ================= 2. unit tests ================= */
function TestPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>tests passed: visible (blue, of 3) and hidden (red, of 2)</Cap>
      {U.map((u, i) => (on(2 + i) ? (
        <group key={u.name}>
          <CBars x={-4.9 + i * 0.85} y0={-1.0} vals={[u.vis / 3]} colors={[COL.blu]} scale={2.0} w={0.28} size={0.09} fmt={() => String(u.vis)} />
          <CBars x={-4.56 + i * 0.85} y0={-1.0} vals={[u.hid / 2]} colors={[COL.red]} scale={2.0} w={0.28} size={0.09} fmt={() => String(u.hid)} />
          <Label position={[-4.65 + i * 0.85, -1.2, 0.1]} size={0.11} color={COL.slate}>{u.name}</Label>
        </group>
      ) : null))}
    </group>
  );
}
function TestGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>all-or-nothing reward of each candidate</Cap>
      {U.map((u, i) => <Label key={u.name} position={[-3.8 + i * 0.7, 1.2, 0.1]} size={0.12} color={COL.slate}>{u.name}</Label>)}
      {on(0) && U.map((u, i) => <Node key={u.name} x={-3.8 + i * 0.7} y={0.6} w={0.56} h={0.4} label={String(u.visAll)} color={u.visAll ? COL.grn : COL.red} size={0.13} />)}
      {on(0) && <Label position={[-5.2, 0.6, 0.1]} size={0.09} color={COL.slate} anchorX="left">visible tests</Label>}
      {on(3) && U.map((u, i) => <Node key={u.name} x={-3.8 + i * 0.7} y={-0.4} w={0.56} h={0.4} label={String(u.hidAll)} color={u.hidAll ? COL.grn : COL.red} size={0.13} />)}
      {on(3) && <Label position={[-5.2, -0.4, 0.1]} size={0.09} color={COL.slate} anchorX="left">hidden tests</Label>}
    </group>
  );
}
export const testDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Four candidate functions, two sets of tests', name: '1 unit tests', title: 'a test suite as the reward', tone: 'amber', rows: r2h, Pic: TestPic },
  { k: 'gen', cap: '2 · The general view: what the tests do and do not catch', name: '2 coverage', title: 'visible against hidden', tone: 'violet', rows: r2g, Pic: TestGenPic },
];

/* ================= 3. group advantages ================= */
function AdvPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>advantage of each of the eight answers (top: 3 right, bottom: 1 right)</Cap>
      {on(0) && R_EXACT.map((r, i) => <Label key={i} position={[bx8(i) + 0.05, 1.42, 0.1]} size={0.095} color={r ? COL.grn : COL.red}>{`r=${r}`}</Label>)}
      {on(4) && <SignedBars x={-5.05} base={0.55} vals={GA.adv} scale={0.4} gap={0.5} w={0.34} size={0.085} />}
      {on(6) && <SignedBars x={-5.05} base={-0.95} vals={ONE_OF_8.adv} scale={0.22} gap={0.5} w={0.34} size={0.085} />}
    </group>
  );
}
function AdvGenPic() {
  const { on } = useRow();
  const rows = K_ROWS.filter((r) => r.k > 0 && r.k < 8);
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>advantage of a right (green) and a wrong (red) answer, by how many are right</Cap>
      {rows.map((r, i) => (on(1 + i) ? (
        <group key={r.k}>
          <SignedBars x={-4.9 + i * 0.75} base={0.1} vals={[r.right, r.wrong]} scale={0.3} gap={0.3} w={0.24} size={0.08} />
          <Label position={[-4.7 + i * 0.75, -1.45, 0.1]} size={0.1} color={COL.slate}>{`${r.k} of 8`}</Label>
        </group>
      ) : null))}
    </group>
  );
}
export const advDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Eight rewards turned into eight advantages', name: '1 advantages', title: 'advantages from one group', tone: 'amber', rows: r3h, Pic: AdvPic },
  { k: 'gen', cap: '2 · The general view: a rare right answer pushes harder', name: '2 how many right', title: 'advantage by group success', tone: 'violet', rows: r3g, Pic: AdvGenPic },
];

/* ================= 4. clipped objective ================= */
const AX = { x0: -5.0, w: 3.4 }, rx = (r: number) => AX.x0 + ((r - 0.6) / 0.9) * AX.w;
function ClipPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.12} color={COL.slate}>ratio ρ of each token; the shaded band is not clipped</Cap>
      <R x={rx(0.8)} y={-1.05} w={rx(1.2) - rx(0.8)} h={2.35} color="#e2e8f0" opacity={0.7} z={0.02} />
      <R x={AX.x0} y={0.1} w={AX.w} h={0.012} color="#94a3b8" z={0.05} />
      {[0.8, 1.0, 1.2].map((t) => <Label key={t} position={[rx(t), -1.2, 0.1]} size={0.1} color={COL.slate}>{f2(t, 1)}</Label>)}
      {on(1) && RHO_P.map((r, i) => (
        <group key={`p${i}`}><Node x={rx(r)} y={0.7} w={0.16} h={0.16} color={COL.grn} fill={COL.grn} /><Label position={[rx(r), 1.0 + (i % 2) * 0.28, 0.1]} size={0.085} color={COL.grn}>{f2(TERM_P[i], 2)}</Label></group>
      ))}
      {on(3) && RHO_N.map((r, i) => (
        <group key={`n${i}`}><Node x={rx(r)} y={-0.5} w={0.16} h={0.16} color={COL.red} fill={COL.red} /><Label position={[rx(r), -0.8 - (i % 2) * 0.28, 0.1]} size={0.085} color={COL.red}>{f2(TERM_N[i], 2)}</Label></group>
      ))}
      {on(1) && <Label position={[-5.1, 1.5, 0.1]} size={0.09} color={COL.grn} anchorX="left">answer + (A = +1)</Label>}
      {on(3) && <Label position={[-5.1, -0.2, 0.1]} size={0.09} color={COL.red} anchorX="left">answer − (A = −1)</Label>}
    </group>
  );
}
const GR = [0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4];
function ClipGenPic() {
  const { t } = useRow();
  const b: Bx = { x0: -4.9, y0: -1.2, w: 3.3, h: 2.5, xr: [0.6, 1.4], yr: [-1.5, 1.5] };
  const p = tt(t, 0.6, 3.6);
  return (
    <Lines b={b} title="the clipped term as ρ moves" xl="ratio ρ" xt={[[0.6, '.6'], [0.8, '.8'], [1.0, '1'], [1.2, '1.2'], [1.4, '1.4']]} yt={[[-1.5, '−1.5'], [0, '0'], [1.5, '1.5']]} p={p} size={0.09}
      series={[{ xy: GR.map((r) => [r, term(r, A_P)] as [number, number]), color: COL.grn }, { xy: GR.map((r) => [r, term(r, A_N)] as [number, number]), color: COL.red }]} />
  );
}
export const clipDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Two answers, four tokens each: clip and KL by hand', name: '1 on numbers', title: 'the clipped objective', tone: 'amber', rows: r4h, Pic: ClipPic },
  { k: 'gen', cap: '2 · The general view: where the gradient stops', name: '2 the clip', title: 'min(ρA, clip(ρ)A)', tone: 'violet', rows: r4g, Pic: ClipGenPic },
];

/* ================= 5. no critic ================= */
const BYT = MEM_ROWS;
const PCOL: Record<string, string> = { policy: COL.blu, critic: COL.org, reference: COL.slate, 'reward model': COL.vio };
function MemPic() {
  const { on } = useRow();
  const sc = 0.055;
  return (
    <group>
      <Cap x={-3.2} y={1.65} size={0.12} color={COL.slate}>memory of the models held during training, GB (7B weights)</Cap>
      {BYT.map((r, ri) => {
        let y = -1.25;
        return on(ri === 0 ? 5 : 6) ? (
          <group key={r.name}>
            {r.parts.map(([n, by]) => { const h = by * sc, y0 = y; y += h; return <group key={n}><R x={-4.5 + ri * 1.7} y={y0} w={1.0} h={h} color={PCOL[n]} opacity={0.8} z={0.06} />{h > 0.12 && <Label position={[-4.0 + ri * 1.7, y0 + h / 2, 0.1]} size={0.08} color="#ffffff">{n}</Label>}</group>; })}
            <Label position={[-4.0 + ri * 1.7, y + 0.15, 0.1]} size={0.1} color={COL.ink}>{`${f2(r.gb, 0)} GB`}</Label>
            <Label position={[-4.0 + ri * 1.7, -1.45, 0.1]} size={0.09} color={COL.slate}>{ri === 0 ? 'PPO' : 'GRPO'}</Label>
          </group>
        ) : null;
      })}
      {on(7) && <Outline x={-4.5} y={-1.25 + 16 * sc} w={1.0} h={16 * sc} color={COL.org} width={3} z={0.12} />}
    </group>
  );
}
function NoCriticPic() {
  const { on } = useRow();
  return (
    <group>
      <Node x={-4.5} y={0.9} w={0.9} h={0.45} label="prompt" color={COL.slate} size={0.11} />
      <Node x={-3.1} y={0.9} w={1.1} h={0.45} label="8 answers" color={COL.blu} size={0.11} />
      <Node x={-1.9} y={0.9} w={0.9} h={0.45} label="verifier" color={COL.grn} size={0.1} />
      <Arr a={[-4.05, 0.9]} b={[-3.65, 0.9]} color={COL.slate} />
      <Arr a={[-2.55, 0.9]} b={[-2.4, 0.9]} color={COL.slate} />
      {on(2) && <Node x={-3.1} y={0.2} w={2.0} h={0.45} label="group mean = baseline" color={COL.vio} size={0.1} />}
      {on(0) && <Node x={-3.1} y={-0.7} w={2.0} h={0.45} label="critic: not needed" color={COL.red} size={0.1} op={0.7} />}
      {on(3) && <Label position={[-3.1, -1.3, 0.1]} size={0.1} color={COL.blu}>×8 answers per prompt</Label>}
      <Label position={[-3.1, 1.5, 0.1]} size={0.1} color={COL.slate}>{`${N_PARAM / 1e9}B model, one prompt`}</Label>
    </group>
  );
}
export const memDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Bytes per weight, and what GRPO leaves out', name: '1 memory', title: 'the memory count', tone: 'amber', rows: r5h, Pic: MemPic },
  { k: 'gen', cap: '2 · The general view: the group replaces the critic', name: '2 the baseline', title: 'what replaces the critic', tone: 'violet', rows: r5g, Pic: NoCriticPic },
];

export const ExactMovie = () => <Story defs={exactDefs} />;
export const TestMovie = () => <Story defs={testDefs} />;
export const AdvMovie = () => <Story defs={advDefs} />;
export const ClipMovie = () => <Story defs={clipDefs} />;
export const MemMovie = () => <Story defs={memDefs} />;
