/**
 * Fine-tuning embedding models, part 2: a regression loss against an ordering loss, forgetting guards in a seeded run, the evaluation set and leakage.
 * Every scene: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: ftembData.ts, rows: ftembRows.ts.
 */
import { Cap, Chart, COL, Col, Label, Node, Story, useRow, type Bx, type SceneDef } from './TembKit';
import { BASE, COOL, COOLMIX, EPOCHS, EV_HW, HOT, HOTMIX, LK, LK_GROUP_TEST, LK_TEST, R_LAB, R_RES, f2, f3 } from './ftembData';
import { f5g, f5h, f6g, f6h, f7g, f7h } from './ftembRows';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const c2 = (x: number) => f2(x, 2).replace(/^0\./, '.');

/* ================= 5. regression and ordering losses ================= */
function CosentPic() {
  const { on } = useRow();
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.1} color={COL.slate}>label (blue) and cosine (orange) of 4 pairs</Cap>
      {R_LAB.map((l, i) => (
        <group key={i}>
          {on(0) && <Col x={-4.6 + i * 0.95} y0={-1.2} w={0.3} h={l * 2.0} color={COL.blu} text={c2(l)} name="" size={0.09} />}
          {on(1) && <Col x={-4.25 + i * 0.95} y0={-1.2} w={0.3} h={R_RES[0].c[i] * 2.0} color={COL.org} text={c2(R_RES[0].c[i])} name="" size={0.09} />}
          <Label position={[-4.42 + i * 0.95, -1.45, 0.1]} size={0.1} color={COL.slate}>{`pair ${i + 1}`}</Label>
        </group>
      ))}
      {on(5) && <Cap x={-2.5} y={1.3} size={0.1} color={COL.red}>pair 3 scores above pair 2</Cap>}
    </group>
  );
}
function CosentGenPic() {
  const { on } = useRow();
  const [A, B] = R_RES;
  return (
    <group>
      <Cap x={-4.0} y={1.6} size={0.1} color={COL.slate}>regression</Cap>
      <Cap x={-1.9} y={1.6} size={0.1} color={COL.slate}>ordering</Cap>
      {on(1) && <Col x={-4.6} y0={-1.2} w={0.5} h={A.mse * 18} color={COL.org} text={f3(A.mse)} name="wrong" size={0.09} />}
      {on(1) && <Col x={-3.6} y0={-1.2} w={0.5} h={B.mse * 18} color={COL.grn} text={f3(B.mse)} name="right" size={0.09} />}
      {on(2) && <Col x={-2.4} y0={-1.2} w={0.5} h={A.loss * 1.2} color={COL.org} text={f3(A.loss)} name="wrong" size={0.09} />}
      {on(2) && <Col x={-1.4} y0={-1.2} w={0.5} h={B.loss * 1.2} color={COL.grn} text={f3(B.loss)} name="right" size={0.09} />}
      {on(3) && <Cap x={-3.2} y={-1.9} size={0.095} color={COL.red}>regression rates the right order worse here</Cap>}
    </group>
  );
}
export const ordDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Four graded pairs under two losses', name: '1 four pairs', title: 'regression and ordering', tone: 'amber', rows: f5h, Pic: CosentPic },
  { k: 'gen', cap: '2 · The general view: values against order', name: '2 two models', title: 'what each loss asks for', tone: 'violet', rows: f5g, Pic: CosentGenPic },
];

/* ================= 6. forgetting guards ================= */
function ForgetPic() {
  const { on } = useRow();
  const g = [{ n: 'before', d: BASE.dom.m, g: BASE.gen.m, at: 3 }, { n: 'high lr', d: HOT.dom[1].m, g: HOT.gen[1].m, at: 4 }, { n: 'small lr', d: COOL.dom[1].m, g: COOL.gen[1].m, at: 5 }];
  return (
    <group>
      <Cap x={-3.3} y={1.65} size={0.1} color={COL.slate}>recall@1 after one epoch: domain (blue), general (green)</Cap>
      {g.map((r, i) => (on(r.at) ? (
        <group key={r.n}>
          <Col x={-4.5 + i * 1.35} y0={-1.2} w={0.4} h={r.d * 3} color={COL.blu} text={d3(r.d)} size={0.09} />
          <Col x={-4.05 + i * 1.35} y0={-1.2} w={0.4} h={r.g * 3} color={COL.grn} text={d3(r.g)} size={0.09} />
          <Label position={[-4.27 + i * 1.35, -1.45, 0.1]} size={0.1} color={COL.slate}>{r.n}</Label>
        </group>
      ) : null))}
    </group>
  );
}
const CH = (x0: number): Bx => ({ x0, y0: -1.1, w: 1.8, h: 2.2, xr: [0, EPOCHS], yr: [0, 0.8] });
function ForgetGenPic() {
  const { on } = useRow();
  const R = [{ r: HOT, c: COL.red, n: 'high lr' }, { r: HOTMIX, c: COL.org, n: 'high lr + general' }, { r: COOL, c: COL.blu, n: 'small lr' }, { r: COOLMIX, c: COL.grn, n: 'small lr + general' }];
  const xt = [0, 4, 8], yt = [0, 0.4, 0.8];
  const ser = (k: 'dom' | 'gen') => R.map((x) => ({ xy: x.r[k].map((v, e) => [e, v.m] as [number, number]), color: x.c }));
  return (
    <group>
      {on(0) && <Chart b={CH(-4.9)} title="domain recall@1" xl="epoch" xt={xt} yt={yt} series={ser('dom')} />}
      {on(0) && <Chart b={CH(-2.45)} title="general recall@1" xl="epoch" xt={xt} yt={yt} series={ser('gen')} />}
      {R.map((x, i) => (on(1 + i) ? <Label key={x.n} position={[-4.9 + (i % 2) * 2.45, -1.75 - Math.floor(i / 2) * 0.25, 0.1]} size={0.095} color={x.c} anchorX="left">{`${x.n}`}</Label> : null))}
    </group>
  );
}
export const forgetDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · One epoch of fine-tuning, domain against general', name: '1 one epoch', title: 'steps and one epoch of recall', tone: 'amber', rows: f6h, Pic: ForgetPic },
  { k: 'gen', cap: '2 · The general view: four recipes over eight epochs', name: '2 four recipes', title: 'seeded runs, 10 worlds', tone: 'violet', rows: f6g, Pic: ForgetGenPic },
];

/* ================= 7. evaluation set and leakage ================= */
function LeakPic() {
  const { on } = useRow();
  const phase = on(6) ? 2 : on(1) ? 1 : 0;
  return (
    <group>
      <Cap x={-3.3} y={1.75} size={0.1} color={COL.slate}>20 pairs; P0 to P4 are the 5 passages</Cap>
      {Array.from({ length: LK.passages }, (_, p) => (
        <group key={p}>
          <Label position={[-4.35 + p * 0.82, 1.5, 0.1]} size={0.09} color={COL.slate}>{`P${p}`}</Label>
          {Array.from({ length: LK.per }, (_, k) => {
            const i = p * LK.per + k, test = phase === 1 ? LK_TEST.includes(i) : phase === 2 ? LK_GROUP_TEST.includes(i) : false;
            return <Node key={i} x={-4.35 + p * 0.82} y={1.1 - k * 0.42} w={0.6} h={0.32} label={String(i)} size={0.1} color={test ? (phase === 1 ? COL.red : COL.blu) : '#cbd5e1'} fill={test ? (phase === 1 ? '#fecaca' : '#bfdbfe') : '#f8fafc'} lcolor={COL.ink} />;
          })}
        </group>
      ))}
      {on(4) && phase === 1 && <Cap x={-3.0} y={-0.85} size={0.1} color={COL.red}>red: test pairs; every one shares a passage with training</Cap>}
      {phase === 2 && <Cap x={-3.0} y={-0.85} size={0.1} color={COL.blu}>blue: a whole passage held out</Cap>}
    </group>
  );
}
function LeakGenPic() {
  const { on } = useRow();
  return (
    <group>
      {on(0) && <Cap x={-3.2} y={1.6} size={0.11} color={COL.slate}>{`150 test queries at .60 recall: ± ${d3(EV_HW)}`}</Cap>}
      {[{ r: HOT, n: 'high lr', x: -4.5 }, { r: COOL, n: 'small lr', x: -2.7 }].map((g, i) => (
        <group key={g.n}>
          {on(3 + i) && <Col x={g.x} y0={-1.2} w={0.5} h={g.r.trainDom.m * 2.2} color={COL.amb} text={d3(g.r.trainDom.m)} size={0.09} />}
          {on(3 + i) && <Col x={g.x + 0.6} y0={-1.2} w={0.5} h={g.r.testDom.m * 2.2} color={COL.blu} text={d3(g.r.testDom.m)} size={0.09} />}
          <Label position={[g.x + 0.3, -1.45, 0.1]} size={0.1} color={COL.slate}>{g.n}</Label>
        </group>
      ))}
      {on(3) && <Cap x={-3.2} y={1.2} size={0.1} color={COL.slate}>amber: training queries. blue: held-out queries</Cap>}
    </group>
  );
}
export const leakDefs: SceneDef[] = [
  { k: 'hand', cap: '1 · Splitting 20 pairs two ways', name: '1 two splits', title: 'random pairs against whole passages', tone: 'amber', rows: f7h, Pic: LeakPic },
  { k: 'gen', cap: '2 · The general view: how big, and what to report', name: '2 size and gap', title: 'a test set you can trust', tone: 'violet', rows: f7g, Pic: LeakGenPic },
];

export const OrdMovie = () => <Story defs={ordDefs} />;
export const ForgetMovie = () => <Story defs={forgetDefs} />;
export const LeakMovie = () => <Story defs={leakDefs} />;
