/**
 * Exploration & feedback loops, part 1: the loop by hand, the seeded simulation, exposure bias and selection bias.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: eflStoryData.ts.
 */
import { Arr, Bar, Cap, COL, Label, Lines, Node, R, Story, Tbl, tt, useRow, type Bx, type SceneDef } from './EflKit';
import {
  EXAM, H_CLICKS, H_EXP, H_TOP, LOOP, L_CTR, L_C_IF_SHOWN, L_NAME, L_START, L_USERS, Q, S_A, S_B, S_CLK, S_FAN, S_FANSHARE, S_IMP, S_IPS, S_LOGGED, S_REQ, S_SHOW, S_TRUE,
  SIM, SIM_CK, SIM_COL, SIM_HIST, SIM_N, SIM_NAME, SIM_REQ, X_APPEAL, X_CLICKS, X_FIX, X_RATE, X_REQ, X_SLOT, f2, f3, pc,
} from './eflStoryData';

/* ================= 1. the loop ================= */
const n = (i: number) => `#${i + 1}`;
const rowsLoop = [
  `start: clicks A ${L_START[0]}, B ${L_START[1]}, C ${L_START[2]}, D ${L_START[3]} (made-up counts)`,
  `each round the ranker shows the item with the most clicks to ${L_USERS} users`,
  `round 1 shows A (${LOOP.counts[0][0]}): ${L_USERS} × ${f2(L_CTR[0])} = ${L_USERS * L_CTR[0]} clicks, so A = ${LOOP.counts[1][0]}`,
  `round 2 shows A (${LOOP.counts[1][0]}): + ${L_USERS * L_CTR[0]}, so A = ${LOOP.counts[2][0]}`,
  `round 3 shows A (${LOOP.counts[2][0]}): + ${L_USERS * L_CTR[0]}, so A = ${LOOP.counts[3][0]}`,
  `C was never shown: still ${L_START[2]}, though its rate ${f2(L_CTR[2])} is the best`,
  `shown once, C would have: ${L_START[2]} + ${L_USERS} × ${f2(L_CTR[2])} = ${L_C_IF_SHOWN}, above A's ${L_START[0]}`,
];
function LoopPic() {
  const { on } = useRow();
  const r = on(4) ? 3 : on(3) ? 2 : on(2) ? 1 : 0, c = LOOP.counts[r];
  return (
    <group>
      <Label position={[-4.9, 1.6, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`clicks each item has collected, after ${r} round${r === 1 ? '' : 's'}`}</Label>
      {L_NAME.map((nm, i) => (
        <Bar key={nm} x={-4.1 + i * 1.1} y0={-1.0} w={0.65} h={c[i] * 0.045} color={i === 0 ? COL.org : i === 2 && on(5) ? COL.grn : '#94a3b8'} text={String(c[i])} name={`${nm}  rate ${f2(L_CTR[i])}`} size={0.125} />
      ))}
      {on(5) && <Label position={[-3.55, 1.2, 0.1]} size={0.125} color={COL.grn} anchorX="left">C is the best item, and nobody ever sees it</Label>}
      {on(6) && <Label position={[-3.55, 0.92, 0.1]} size={0.125} color={COL.slate} anchorX="left">{`one showing of C would have made it ${L_C_IF_SHOWN}`}</Label>}
    </group>
  );
}
const rowsCycle = [
  'the model scores items from the clicks it has logged',
  'it shows the top of that list',
  'users can only click what was shown',
  'those clicks are logged and the model is retrained',
  'an item that is never shown never gets a click, so never rises',
  "the model's beliefs shape the data that trains the model",
];
function CyclePic() {
  const { on } = useRow();
  const N = [[-4.2, 0.85, 'model scores items'], [-1.6, 0.85, 'list is shown'], [-1.6, -0.55, 'users click'], [-4.2, -0.55, 'clicks logged, retrain']] as const;
  return (
    <group>
      {N.map(([x, y, l], i) => (on(i) ? <Node key={l} x={x} y={y} w={1.9} h={0.5} label={l} color={['#7c3aed', '#2563eb', '#16a34a', '#d97706'][i]} size={0.13} /> : null))}
      {on(1) && <Arr a={[-3.2, 0.85]} b={[-2.55, 0.85]} color={COL.slate} />}
      {on(2) && <Arr a={[-1.6, 0.58]} b={[-1.6, -0.28]} color={COL.slate} />}
      {on(3) && <Arr a={[-2.55, -0.55]} b={[-3.2, -0.55]} color={COL.slate} />}
      {on(3) && <Arr a={[-4.2, -0.28]} b={[-4.2, 0.58]} color={COL.slate} />}
      {on(4) && <Cap x={-2.9} y={-1.2} size={0.125} color={COL.red}>unshown items fall out of the loop</Cap>}
      {on(5) && <Cap x={-2.9} y={-1.5} size={0.125} color={COL.slate}>a closed circle: the model feeds on itself</Cap>}
    </group>
  );
}
export const loopDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Four items, three rounds', name: '1 by hand', title: 'a ranker that learns from clicks', rows: rowsLoop, Pic: LoopPic },
  { k: 'cycle', cap: '2 · The general view: a closed circle', name: '2 the circle', title: 'the loop', tone: 'violet', rows: rowsCycle, Pic: CyclePic },
];

/* ================= 2. the seeded simulation ================= */
const slotRows = H_TOP.map((it, s) => `slot ${s + 1} (look ${f2(EXAM[s])}): ${n(it)} rate ${f2(Q[it])}: ${SIM_REQ} × ${f2(EXAM[s])} × ${f2(Q[it])} = ${f2(H_EXP[s], 2)}`);
const bestIdx = Q.indexOf(Math.max(...Q));
const rowsSimHand = [
  `20 items, ${SIM_HIST} views each in a made-up history; true rates hidden`,
  `clicks in that history: ${n(H_TOP[0])} got ${H_CLICKS[H_TOP[0]]}, ${n(H_TOP[1])} and ${n(H_TOP[2])} got ${H_CLICKS[H_TOP[1]]}, the rest ${Math.min(...H_CLICKS)} to ${H_CLICKS[H_TOP[1]] - 1}`,
  `ranker sorts by clicks: the list is ${H_TOP.map(n).join(', ')}`,
  ...slotRows,
  `the best item ${n(bestIdx)} (rate ${f2(Q[bestIdx])}) got ${H_CLICKS[bestIdx]} click by bad luck and sits unseen`,
  `17 items get 0 new clicks, so the next round shows the same list`,
];
function SimHandPic() {
  const { on } = useRow();
  const w = 0.23, x0 = -4.95;
  return (
    <group>
      <Cap x={-2.2} y={1.55} size={0.125} color={COL.slate}>clicks in the history, one bar per item</Cap>
      {H_CLICKS.map((c, i) => {
        const top = H_TOP.includes(i) && on(2), best = i === bestIdx && on(6);
        return <Bar key={i} x={x0 + i * w + w / 2} y0={-0.6} w={0.16} h={c * 0.3} color={top ? COL.org : best ? COL.grn : '#94a3b8'} text={String(c)} name={String(i + 1)} size={0.09} />;
      })}
      {on(2) && <Cap x={-2.2} y={-1.05} size={0.12} color={COL.org}>orange: the list the ranker shows</Cap>}
      {on(6) && <Cap x={-2.2} y={-1.35} size={0.12} color={COL.grn}>{`green: the best item, rate ${f2(Q[bestIdx])}`}</Cap>}
      {on(3) && <Cap x={-2.2} y={-1.65} size={0.11} color={COL.slate}>look chances 1.0, 0.6, 0.35 are made up</Cap>}
    </group>
  );
}
const g = (k: 'pop' | 'ctr' | 'slot' | 'ctrslot', key: 'gini' | 'bestInTop') => SIM[k][key];
const rowsSimGen = [
  `${SIM_N} seeded runs of 100 rounds, ${SIM_REQ} requests a round, 20 items`,
  `by click count: Gini ${f2(g('pop', 'gini')[0])} after round 1, ${f2(g('pop', 'gini')[12])} after round 100`,
  `only ${f2(SIM.pop.cov, 1)} of 20 items ever shown; best item in top 2 in ${pc(SIM.pop.bestFinalTop)} of runs`,
  `by click rate: Gini ${f2(g('ctr', 'gini')[0])}, dips to ${f2(Math.min(...g('ctr', 'gini')))}, ends ${f2(g('ctr', 'gini')[12])}; best on top ${pc(SIM.ctr.bestFinalTop)}`,
  'no slow drift here: with counts the list freezes after round 1',
  'a rate ranker partly repairs itself: shown items lose their luck',
];
function SimGenPic() {
  const { t } = useRow();
  const p = tt(t, 0.6, 5.4);
  const b1: Bx = { x0: -5.0, y0: -0.75, w: 2.3, h: 1.8, xr: [0, 100], yr: [0, 1] }, b2: Bx = { x0: -2.3, y0: -0.75, w: 2.2, h: 1.8, xr: [0, 100], yr: [0, 1] };
  const keys = ['pop', 'ctr', 'slot', 'ctrslot'] as const;
  const xy = (k: (typeof keys)[number], key: 'gini' | 'bestInTop') => SIM[k][key].map((v, j) => [SIM_CK[j], v] as [number, number]);
  return (
    <group>
      <Lines b={b1} title="Gini of exposure" xl="round" xt={[0, 50, 100]} yt={[0, 0.5, 1]} p={p} series={keys.map((k) => ({ xy: xy(k, 'gini'), color: SIM_COL[k] }))} />
      <Lines b={b2} title="best item in top 2" xl="round" xt={[0, 50, 100]} yt={[0, 0.5, 1]} p={p} series={keys.map((k) => ({ xy: xy(k, 'bestInTop'), color: SIM_COL[k] }))} />
      {keys.map((k, i) => (
        <group key={k}>
          <R x={-4.95 + (i % 2) * 2.6} y={-1.38 - Math.floor(i / 2) * 0.3 - 0.05} w={0.25} h={0.1} color={SIM_COL[k]} z={0.05} />
          <Label position={[-4.62 + (i % 2) * 2.6, -1.38 - Math.floor(i / 2) * 0.3, 0.1]} size={0.1} color={COL.ink} anchorX="left">{SIM_NAME[k]}</Label>
        </group>
      ))}
    </group>
  );
}
export const simDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One round of the simulation', name: '1 one round', title: 'a list that earns its own place', tone: 'amber', rows: rowsSimHand, Pic: SimHandPic },
  { k: 'gen', cap: '2 · The general view: 200 runs, 100 rounds', name: '2 200 runs', title: 'what the runs show', tone: 'violet', rows: rowsSimGen, Pic: SimGenPic },
];

/* ================= 3. exposure bias ================= */
const rowsExp = [
  `X and Y are equally appealing: ${f2(X_APPEAL)} of lookers click`,
  `X in slot ${X_SLOT[0]} (look ${f2(EXAM[X_SLOT[0] - 1])}), Y in slot ${X_SLOT[1]} (look ${f2(EXAM[X_SLOT[1] - 1])}); ${X_REQ} requests`,
  `X: ${X_REQ} × ${f2(EXAM[0])} × ${f2(X_APPEAL)} = ${X_CLICKS[0]} clicks`,
  `Y: ${X_REQ} × ${f2(EXAM[2])} × ${f2(X_APPEAL)} = ${X_CLICKS[1]} clicks`,
  `raw click rate: X ${f3(X_RATE[0])}, Y ${f3(X_RATE[1])}: X looks ${f2(X_RATE[0] / X_RATE[1], 1)} times better`,
  `per look: ${X_CLICKS[0]} / ${X_REQ * EXAM[0]} = ${f2(X_FIX[0])}; ${X_CLICKS[1]} / ${f2(X_REQ * EXAM[2], 0)} = ${f2(X_FIX[1])}`,
  'equal again: the gap was position, not appeal',
];
function ExpPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.7} y={1.55} size={0.125} color={COL.slate}>raw clicks (left) and clicks per look (right)</Cap>
      {on(2) && <Bar x={-4.2} y0={-0.9} w={0.7} h={X_CLICKS[0] * 0.0075} color={COL.blu} text={String(X_CLICKS[0])} name="X · slot 1" size={0.125} />}
      {on(3) && <Bar x={-3.2} y0={-0.9} w={0.7} h={X_CLICKS[1] * 0.0075} color={COL.vio} text={String(X_CLICKS[1])} name="Y · slot 3" size={0.125} />}
      {on(5) && <Bar x={-1.6} y0={-0.9} w={0.7} h={X_FIX[0] * 7.5} color={COL.blu} text={f2(X_FIX[0])} name="X" size={0.125} />}
      {on(5) && <Bar x={-0.6} y0={-0.9} w={0.7} h={X_FIX[1] * 7.5} color={COL.vio} text={f2(X_FIX[1])} name="Y" size={0.125} />}
      {on(4) && <Cap x={-3.7} y={1.1} size={0.12} color={COL.red}>{`the model would rank X ${f2(X_RATE[0] / X_RATE[1], 1)} times above Y`}</Cap>}
      {on(6) && <Cap x={-1.1} y={1.1} size={0.12} color={COL.grn}>same appeal</Cap>}
    </group>
  );
}
const rowsExpGen = [
  `a click needs a look first: P(click) = P(look) × appeal`,
  `look chances fall down the list: ${EXAM.map((v) => f2(v)).join(', ')} (made up)`,
  'a model trained on raw clicks learns the position, not the item',
  'so the item that is already on top keeps earning its place',
  'undoing it needs look chances, from randomised positions (step 10)',
];
function ExpGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-2.9} y={1.55} size={0.125} color={COL.slate}>chance a user looks at each slot (made up)</Cap>
      {EXAM.map((v, i) => (on(1) ? <Bar key={i} x={-4.0 + i * 1.3} y0={-0.9} w={0.8} h={v * 1.8} color={[COL.blu, '#60a5fa', '#bfdbfe'][i]} text={f2(v)} name={`slot ${i + 1}`} size={0.13} /> : null))}
      {on(2) && <Cap x={-1.9} y={1.0} size={0.12} color={COL.red}>raw clicks fall with position</Cap>}
      {on(3) && <Cap x={-1.9} y={0.75} size={0.12} color={COL.red}>even when the items are identical</Cap>}
    </group>
  );
}
export const expDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Two equal items, two slots', name: '1 two items', title: 'exposure bias, by hand', tone: 'amber', rows: rowsExp, Pic: ExpPic },
  { k: 'gen', cap: '2 · The general view: look chance by slot', name: '2 slots', title: 'where the bias comes from', tone: 'violet', rows: rowsExpGen, Pic: ExpGenPic },
];

/* ================= 4. selection bias ================= */
const rowsSel = [
  `fans ${pc(S_FAN)} of users; B's rate: fans ${f2(S_B.fan)}, others ${f2(S_B.other)}; A ${f2(S_A)} (made up)`,
  `old policy showed B to ${pc(S_SHOW.fan)} of fans and ${pc(S_SHOW.other)} of others (${S_REQ} requests)`,
  `fans: ${S_REQ} × ${f2(S_FAN)} × ${f2(S_SHOW.fan)} = ${S_IMP.fan} views, × ${f2(S_B.fan)} = ${S_CLK.fan} clicks`,
  `others: ${S_REQ} × ${f2(1 - S_FAN)} × ${f2(S_SHOW.other)} = ${S_IMP.other} views, × ${f2(S_B.other)} = ${S_CLK.other} clicks`,
  `logged rate of B = (${S_CLK.fan} + ${S_CLK.other}) / (${S_IMP.fan} + ${S_IMP.other}) = ${f3(S_LOGGED)}: beats A's ${f2(S_A)}`,
  `true rate, all users = ${f2(S_FAN)} × ${f2(S_B.fan)} + ${f2(1 - S_FAN)} × ${f2(S_B.other)} = ${f3(S_TRUE)}: loses to A`,
  `weight by 1 / chance: ${S_CLK.fan} / ${f2(S_SHOW.fan)} + ${S_CLK.other} / ${f2(S_SHOW.other)} = ${f2(S_CLK.fan / S_SHOW.fan + S_CLK.other / S_SHOW.other, 0)}; / ${S_REQ} = ${f3(S_IPS)}`,
];
function SelPic() {
  const { on } = useRow();
  const bar = (y: number, a: number, label: string, ca: string, cb: string) => (
    <group>
      <R x={-4.9} y={y - 0.16} w={4.4 * a} h={0.32} color={ca} opacity={0.8} z={0.05} />
      <R x={-4.9 + 4.4 * a} y={y - 0.16} w={4.4 * (1 - a)} h={0.32} color={cb} opacity={0.8} z={0.05} />
      <Cap x={-4.9 + 4.4 * a / 2} y={y} size={0.11} color="#ffffff">{pc(a)}</Cap>
      <Cap x={-2.65} y={y + 0.32} size={0.115} color={COL.slate}>{label}</Cap>
    </group>
  );
  return (
    <group>
      {bar(1.1, S_FAN, 'all users: fans in blue', COL.blu, '#94a3b8')}
      {on(4) && bar(0.2, S_FANSHARE, "people the log showed B to: mostly fans", COL.blu, '#94a3b8')}
      {on(4) && <Bar x={-4.2} y0={-1.6} w={0.6} h={S_LOGGED * 2.4} color={COL.org} text={f3(S_LOGGED)} name="B logged" size={0.115} />}
      {on(4) && <Bar x={-3.2} y0={-1.6} w={0.6} h={S_A * 2.4} color="#94a3b8" text={f2(S_A)} name="A" size={0.115} />}
      {on(5) && <Bar x={-2.2} y0={-1.6} w={0.6} h={S_TRUE * 2.4} color={COL.grn} text={f3(S_TRUE)} name="B true" size={0.115} />}
    </group>
  );
}
const rowsSelGen = [
  'a log answers: how did people we showed it to react?',
  'it does not answer: how would everyone react?',
  `B's viewers were ${pc(S_FANSHARE)} fans against ${pc(S_FAN)} of the population`,
  'the ranker picked who sees what, so the sample is not random',
  'fix: log the chance of showing (step 5), reweight (step 6)',
  'a chance of exactly 0 cannot be fixed: that group has no data at all',
];
function SelGenPic() {
  const { on } = useRow();
  return (
    <group>
      <Tbl x={-4.4} top={1.35} cw={[1.0, 1.35, 1.7]} ch={0.4} size={0.12} head={['group', 'share of users', "share of B's viewers"]}
        rows={[['fans', pc(S_FAN), pc(S_FANSHARE, 1)], ['others', pc(1 - S_FAN), pc(1 - S_FANSHARE, 1)]]} show={(i) => (i === 0 ? on(1) : on(2))}
        fill={(_i, j) => (j === 2 ? '#fed7aa' : '#f8fafc')} />
      {on(3) && <Cap x={-2.5} y={0.1} size={0.125} color={COL.org}>who is logged is decided by the old policy</Cap>}
      {on(5) && <Cap x={-2.5} y={-0.3} size={0.125} color={COL.red}>show chance 0: nothing to reweight</Cap>}
    </group>
  );
}
export const selDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One item shown mostly to fans', name: '1 fans', title: 'selection bias, by hand', tone: 'amber', rows: rowsSel, Pic: SelPic },
  { k: 'gen', cap: '2 · The general view: who is in the log', name: '2 the log', title: 'who the log shows', tone: 'violet', rows: rowsSelGen, Pic: SelGenPic },
];

export const LoopMovie = () => <Story defs={loopDefs} />;
export const SimMovie = () => <Story defs={simDefs} />;
export const ExpMovie = () => <Story defs={expDefs} />;
export const SelMovie = () => <Story defs={selDefs} />;
