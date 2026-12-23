/**
 * Continual-learning story movies, part 3: parameter isolation, the accuracy matrix and its two metrics, the stability-plasticity
 * trade-off, the board of all methods. Every scene order: the arithmetic on one concrete example, then the picture, then the general view.
 */
import { Arr, Axes, BarV, Clip, CX, Dot, Label, Land, LB, Mv, Node, Outline, Poly, R, StepCard, COL, bx, by, sp, toS, tt, useSceneTime, type Bx } from './ContKit';
import { AT, JOINT, MATS, MNAME, NTEST, R as RUN, TASK_COL, TASK_NAME, aa, accM, bwt, closed, jointAA, n2, n3, rh, type MKey } from './contStoryData';

const grp = (v: number) => v.toLocaleString('en-US');

/* ================= 7. parameter isolation ================= */
type F7 = 'hand' | 'lora';
function F7Hand() {
  const t = useSceneTime(), M = MATS.iso.til, H = RUN.cfg.H, body = H * 2 + H, head = 2 * H + 2;
  const hy = [1.0, 0, -1.0];
  return (
    <group>
      <Label position={[-2.6, 1.85, 0.1]} size={0.13} color={COL.slate}>one body, one small head per task, picked by the task id</Label>
      <Node x={-4.3} y={0} w={0.8} h={0.5} label="x" color={COL.slate} />
      <Arr a={[-3.9, 0]} b={[-3.45, 0]} color={COL.slate} />
      <Node x={-2.85} y={0} w={1.5} h={1.2} label="" color={COL.blu} fill="#dbeafe" />
      <Label position={[-2.85, 0.2, 0.2]} size={0.14} color={COL.blu}>body 2 → 16</Label>
      <Label position={[-2.85, -0.12, 0.2]} size={0.12} color={COL.blu}>{t >= 4.0 ? 'frozen after A' : 'trained on A'}</Label>
      {hy.map((y, i) => (
        <group key={i}>
          <Arr a={[-2.1, y * 0.4]} b={[-1.1, y]} color={t >= 2.0 + i * 0.4 ? TASK_COL[i] : '#cbd5e1'} width={2.2} />
          <Node x={-0.65} y={y} w={1.1} h={0.5} label={`head ${TASK_NAME[i]}`} color={TASK_COL[i]} fill={t >= 6.4 ? '#f8fafc' : '#ffffff'} size={0.14} />
          {t >= 7.2 && <Label position={[0.45, y, 0.1]} size={0.12} color={TASK_COL[i]} anchorX="left">{`${M[2][i]}/${NTEST}`}</Label>}
        </group>
      ))}
      {t >= 7.2 && <Label position={[-0.1, -1.75, 0.1]} size={0.11} color={COL.slate}>accuracy of each task after C (own head)</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="isolation: count the numbers" times={[0.4, 1.3, 2.3, 3.3, 4.4, 5.5, 6.6, 7.6, 8.4]} rows={[
        `net 2 → ${H} → 6`,
        `body: ${H}×2 + ${H} = ${body}`,
        `one 6-way head: 6×${H} + 6 = ${6 * H + 6}`,
        `three 2-way heads: 3×(2×${H} + 2) = ${3 * head}`,
        `either way ${body} + ${3 * head} = ${RUN.cfg.params}`,
        `B trains its own head only: ${head} numbers`,
        <>{`A before and after B and C: ${M[0][0]}/${NTEST}, ${M[1][0]}/${NTEST}, ${M[2][0]}/${NTEST}`}</>,
        `B = ${M[1][1]}/${NTEST}, C = ${M[2][2]}/${NTEST} on the frozen body`,
        <>{sp(COL.red, 'needs the task id at test time')}</>]} />
    </group>
  );
}
function F7Lora() {
  const t = useSceneTime(), full = 1000 * 1000, low = 1000 * 8 * 2, S = 1.7, x0 = -4.5, y0 = -1.0;
  return (
    <group>
      <Label position={[-2.3, 1.85, 0.1]} size={0.13} color={COL.slate}>an adapter on one layer: W stays frozen, a thin product is trained per task</Label>
      <R x={x0} y={y0} w={S} h={S} color="#dbeafe" z={0.04} />
      <Outline x={x0} y={y0} w={S} h={S} color={COL.blu} width={2} z={0.08} />
      <Label position={[x0 + S / 2, y0 + S / 2, 0.12]} size={0.14} color={COL.blu}>W 1000 × 1000</Label>
      <Label position={[x0 + S / 2, y0 - 0.22, 0.12]} size={0.11} color={COL.blu}>frozen</Label>
      {t >= 3.2 && <group>
        <Label position={[x0 + S + 0.3, y0 + S / 2, 0.12]} size={0.22} color={COL.slate}>+</Label>
        <R x={x0 + S + 0.55} y={y0} w={0.12} h={S} color="#fde68a" z={0.04} />
        <Outline x={x0 + S + 0.55} y={y0} w={0.12} h={S} color={COL.amb} width={2} z={0.08} />
        <Label position={[x0 + S + 0.61, y0 - 0.22, 0.12]} size={0.11} color={COL.amb}>B 1000×8</Label>
        <Label position={[x0 + S + 0.97, y0 + S / 2, 0.12]} size={0.2} color={COL.slate}>×</Label>
        <R x={x0 + S + 1.2} y={y0 + S / 2 - 0.06} w={S} h={0.12} color="#fde68a" z={0.04} />
        <Outline x={x0 + S + 1.2} y={y0 + S / 2 - 0.06} w={S} h={0.12} color={COL.amb} width={2} z={0.08} />
        <Label position={[x0 + S + 1.2 + S / 2, y0 + S / 2 - 0.3, 0.12]} size={0.11} color={COL.amb}>A 8×1000</Label>
      </group>}
      <Label position={[x0 + S + 1.4, y0 + S + 0.2, 0.1]} size={0.1} color={COL.slate}>not drawn to scale</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="why an adapter is cheap" times={[0.4, 1.4, 2.4, 3.4, 4.6, 5.6]} rows={[
        'illustrative layer: 1000 × 1000',
        `full update: 1000×1000 = ${grp(full)}`,
        `rank 8: 1000×8 + 8×1000 = ${grp(low)}`,
        <>{`${grp(low)} / ${grp(full)} = `}{sp(COL.amb, `${(low / full * 100).toFixed(1)}%`)}</>,
        'one small B·A per task',
        'swapped in by the task id']} />
    </group>
  );
}
export function IsolationMovie() {
  return <Mv<F7> keys={['hand', 'lora']} dur={{ hand: 10.2, lora: 7.4 }}
    cap={{ hand: '1 · A frozen body and a head per task, counted', lora: '2 · The same idea at scale: a low-rank adapter' }}
    names={{ hand: '1 heads', lora: '2 adapter' }} render={(k) => (k === 'hand' ? <F7Hand /> : <F7Lora />)} />;
}

/* ================= 8. the accuracy matrix ================= */
const gcol = (a: number) => { const q = Math.max(0, Math.min(1, a)), m = (u: number, v: number) => Math.round(u + (v - u) * q); return `rgb(${m(255, 34)},${m(255, 197)},${m(255, 94)})`; };
function MatrixBox({ x0, y0, M, title, hi, cs = 0.62 }: { x0: number; y0: number; M: number[][] | null; title: string; hi?: number; cs?: number }) {
  return (
    <group>
      <Label position={[x0 + cs * 1.5, y0 + cs * 3 + 0.4, 0.1]} size={0.12} color={COL.ink}>{title}</Label>
      {TASK_NAME.map((n, j) => <Label key={n} position={[x0 + cs * (j + 0.5), y0 + cs * 3 + 0.14, 0.1]} size={0.11} color={TASK_COL[j]}>{`on ${n}`}</Label>)}
      {M ? M.map((row, i) => row.map((v, j) => (
        <group key={`${i}${j}`}>
          <R x={x0 + cs * j + 0.02} y={y0 + cs * (2 - i) + 0.02} w={cs - 0.04} h={cs - 0.04} color={gcol(v)} opacity={j > i ? 0.3 : 1} z={0.04} />
          <Label position={[x0 + cs * (j + 0.5), y0 + cs * (2 - i) + cs / 2, 0.1]} size={0.15} color={j > i ? '#94a3b8' : COL.ink}>{n2(v)}</Label>
        </group>
      ))) : <Label position={[x0 + cs * 1.5, y0 + cs * 1.5, 0.1]} size={0.1} color={COL.slate}>needs the task id</Label>}
      {hi !== undefined && M && <Outline x={x0} y={y0 + cs * (2 - hi)} w={cs * 3} h={cs} color={COL.org} width={3} z={0.12} />}
    </group>
  );
}
const WH = (m: MKey) => (m === 'iso' ? RUN.iso.til : RUN.naive.til);
function F8Scene({ m }: { m: MKey }) {
  const t = useSceneTime(), C = accM(MATS[m].cil), T = accM(MATS[m].til), c = m === 'iso' ? T : C;
  const row = c[2], Tr = T[2], hand = m === 'naive';
  const ra = (i: number) => `${n2(c[2][i])} − ${n2(c[i][i])} = ${n2(rh(c[2][i] - c[i][i]))}`;
  const rows = [
    hand ? 'R[i][j] = accuracy on task j after task i' : `${MNAME[m]}, last row:`,
    `last row  ${row.map((v) => n2(v)).join('  ')}`,
    `average = (${row.map((v) => n2(v)).join(' + ')}) / 3 = ${n2(aa(c))}`,
    `BWT, A:  ${ra(0)}`,
    `BWT, B:  ${ra(1)}`,
    <>{`BWT = (${n2(rh(c[2][0] - c[0][0]))} ${rh(c[2][1] - c[1][1]) < 0 ? '−' : '+'} ${n2(Math.abs(rh(c[2][1] - c[1][1])))}) / 2 = `}{sp(bwt(c) < 0 ? COL.red : COL.grn, n2(bwt(c)))}</>,
    `task-incremental: average ${n2(aa(T))}, BWT ${n2(bwt(T))}`,
  ];
  void Tr;
  return (
    <group>
      <Label position={[-2.4, 1.95, 0.1]} size={0.13} color={COL.slate}>{`${MNAME[m]}: accuracy on each task (columns) after training each task (rows)`}</Label>
      {['after A', 'after B', 'after C'].map((s, i) => <Label key={s} position={[-4.85, -0.96 + 0.62 * (2 - i) + 0.31 - 0.2, 0.1]} size={0.1} color={COL.slate} anchorX="left">{s}</Label>)}
      <MatrixBox x0={-4.15} y0={-1.0} M={m === 'iso' ? null : C} title="class-incremental" hi={t >= 3.0 ? 2 : undefined} />
      <MatrixBox x0={-1.9} y0={-1.0} M={T} title="task-incremental" hi={t >= 3.0 ? 2 : undefined} />
      {t >= 5.2 && [0, 1].map((i) => <Outline key={i} x={(m === 'iso' ? -1.9 : -4.15) + 0.62 * i} y={-1.0 + 0.62 * (2 - i)} w={0.62} h={0.62} color={COL.blu} width={3} z={0.13} />)}
      <Label position={[-2.4, -1.6, 0.1]} size={0.1} color={COL.slate}>pale cells: tasks not trained yet, not used in the metrics</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title={hand ? 'average accuracy and backward transfer' : MNAME[m]} times={[0.4, 2.8, 3.6, 5.2, 6.0, 6.8, 7.8]} rows={rows} />
    </group>
  );
}
export function MetricMovie() {
  const keys: MKey[] = ['naive', 'replay', 'ewc', 'iso'];
  return <Mv<MKey> keys={keys} dur={{ naive: 9.4, replay: 8.2, ewc: 8.2, iso: 8.2 }}
    cap={{ naive: '1 · Plain training: one accuracy matrix, two metrics', replay: '2 · Replay fills the matrix back in', ewc: '3 · EWC helps only when the task is known', iso: '4 · Isolation: nothing moves, the task id is the price' }}
    names={{ naive: '1 plain', replay: '2 replay', ewc: '3 EWC', iso: '4 isolation' }} render={(k) => <F8Scene m={k} />} />;
}
void WH;

/* ================= 9. stability versus plasticity ================= */
type F9 = 'hand' | 'curve' | 'real';
const LOGL = (l: number) => Math.log10(l);
function F9Hand() {
  const t = useSceneTime(), a = AT(1), c0 = closed(0), curve = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000].map(closed);
  return (
    <group>
      <Land labels={false}>
        <Clip b={LB} pts={[c0, ...curve]} color={COL.vio} width={2.4} />
        {[0.1, 1, 10, 100].map((l, i) => t >= 5.2 + i * 0.5 && (
          <group key={l}><Dot p={toS(LB, closed(l))} r={l === 1 ? 0.1 : 0.06} color={COL.vio} z={0.15} /><Label position={[bx(LB, closed(l)[0]) + 0.12, by(LB, closed(l)[1]) + (l === 1 ? -0.2 : 0.12), 0.12]} size={0.1} color={COL.vio} anchorX="left">{`λ ${l}`}</Label></group>
        ))}
      </Land>
      <Label position={[-1.9, -2.15, 0.1]} size={0.11} color={COL.slate}>best compromise for each λ: from B (λ = 0) toward A</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="the compromise at λ = 1, by hand" times={[0.4, 1.4, 2.4, 3.4, 4.2, 5.0, 6.4]} rows={[
        'minimise L_B + λ·L_A in each weight',
        'θ₁ = (λ·4·1 + 0.4·(−0.6)) / (λ·4 + 0.4)',
        `   = (4 − 0.24) / 4.4 = ${n3(a.p[0])}`,
        'θ₂ = (0.05 + 3·(−1.2)) / (0.05 + 3)',
        `   = (0.05 − 3.60) / 3.05 = ${n3(a.p[1])}`,
        <>{`L_A = ${n3(a.la)}   L_B = `}{sp(COL.vio, n3(a.lb))}</>,
        'λ = 0: B only.  λ → ∞: A only']} />
    </group>
  );
}
const TB2: Bx = { x0: -4.6, y0: -1.5, w: 5.3, h: 3.0, xr: [-2, 3], yr: [0, 8] };
function F9Curve() {
  const t = useSceneTime(), g = tt(t, 0.6, 4.2), xs = Array.from({ length: 101 }, (_, i) => -2 + (i / 100) * 5);
  const upto = Math.max(2, Math.floor(g * 101)), pts = (k: 'la' | 'lb') => xs.slice(0, upto).map((x) => [x, AT(10 ** x)[k]] as [number, number]);
  const L = [0.1, 1, 10, 100];
  return (
    <group>
      <Axes b={TB2} title="what each task pays for a given λ" xl="λ" xt={[[-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10'], [2, '100'], [3, '1000']]} yt={[0, 4, 8]} ts={0.11}>
        <Poly b={TB2} xy={pts('la')} color={COL.amb} width={3} />
        <Poly b={TB2} xy={pts('lb')} color={COL.teal} width={3} />
        {t >= 4.6 && <Poly b={TB2} xy={[[0, 0], [0, 8]]} color="#94a3b8" width={1.2} />}
      </Axes>
      <Label position={[-3.9, 1.95, 0.1]} size={0.12} color={COL.amb}>■ L_A (old task)</Label>
      <Label position={[-2.3, 1.95, 0.1]} size={0.12} color={COL.teal}>■ L_B (new task)</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="old and new, for four λ" times={[1.0, 4.4, 5.2, 6.0, 6.8]} rows={[
        'λ       L_A     L_B',
        ...L.map((l) => { const a = AT(l); return `${String(l).padEnd(7)} ${n3(a.la).padEnd(7)} ${n3(a.lb)}`; }).map((r, i) => <span key={i} style={{ color: i === 1 ? COL.vio : undefined }}>{r}</span>),
      ]} />
    </group>
  );
}
const LB2: Bx = { x0: -4.6, y0: -1.5, w: 5.3, h: 3.0, xr: [0, 7], yr: [0, 1.2] };
function F9Real() {
  const t = useSceneTime(), g = tt(t, 0.6, 2.4);
  const rowsL = RUN.ewc.map((e) => ({ lam: e.lam, til: aa(accM(e.m.til)), cil: aa(accM(e.m.cil)) }));
  return (
    <group>
      <Axes b={LB2} title="the real network: average accuracy after C, against λ" xl="λ" xt={[]} yt={[0, 0.5, 1]} ts={0.11}>
        {rowsL.map((r, i) => (
          <group key={r.lam}>
            <BarV x={bx(LB2, i + 0.28)} y0={LB2.y0} w={0.32} h={r.cil * LB2.h / 1.2 * g} color={COL.red} />
            <BarV x={bx(LB2, i + 0.72)} y0={LB2.y0} w={0.32} h={r.til * LB2.h / 1.2 * g} color={COL.grn} />
            {g > 0.9 && <Label position={[bx(LB2, i + 0.28), LB2.y0 + r.cil * LB2.h / 1.2 + 0.13, 0.1]} size={0.1} color={COL.ink}>{n2(r.cil)}</Label>}
            {g > 0.9 && <Label position={[bx(LB2, i + 0.72), LB2.y0 + r.til * LB2.h / 1.2 + 0.13, 0.1]} size={0.1} color={COL.ink}>{n2(r.til)}</Label>}
            <Label position={[bx(LB2, i + 0.5), LB2.y0 - 0.2, 0.1]} size={0.12} color={COL.slate}>{String(r.lam)}</Label>
          </group>
        ))}
      </Axes>
      <Label position={[-3.9, 1.95, 0.1]} size={0.12} color={COL.red}>■ class-incremental</Label>
      <Label position={[-2.0, 1.95, 0.1]} size={0.12} color={COL.grn}>■ task-incremental</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="average accuracy after C" times={[1.0, 3.0, 4.0, 5.0, 6.0, 7.0]} rows={[
        'λ     task-IL  class-IL',
        ...rowsL.filter((r) => [0, 10, 100, 200].includes(r.lam)).map((r) => `${String(r.lam).padEnd(5)} ${n2(r.til).padEnd(8)} ${n2(r.cil)}`),
        'λ = 200: the step overshoots, training diverges',
      ].slice(0, 6)} />
    </group>
  );
}
export function TradeMovie() {
  return <Mv<F9> keys={['hand', 'curve', 'real']} dur={{ hand: 8.6, curve: 8, real: 8 }}
    cap={{ hand: '1 · The best compromise at λ = 1, worked by hand', curve: '2 · Old loss and new loss as λ grows', real: '3 · The real network across λ' }}
    names={{ hand: '1 one λ', curve: '2 the trade-off', real: '3 real network' }} render={(k) => (k === 'hand' ? <F9Hand /> : k === 'curve' ? <F9Curve /> : <F9Real />)} />;
}
void LOGL;

/* ================= 10. the board ================= */
type F10 = 'class' | 'task';
const BD: Bx = { x0: -4.6, y0: -1.5, w: 5.3, h: 3.0, xr: [0, 5], yr: [0, 1.2] };
function F10Scene({ k }: { k: F10 }) {
  const t = useSceneTime(), g = tt(t, 0.6, 2.2), ms: MKey[] = ['naive', 'replay', 'ewc', 'iso'];
  const val = (m: MKey) => { const M = accM(k === 'class' ? MATS[m].cil : MATS[m].til); return m === 'iso' && k === 'class' ? null : { aa: aa(M), bwt: bwt(M) }; };
  const j = jointAA(k === 'class' ? 'cil' : 'til');
  const bars = [...ms.map((m) => ({ n: m === 'naive' ? 'plain' : m === 'replay' ? 'replay' : m === 'ewc' ? 'EWC' : 'isolate', v: val(m)?.aa ?? null })), { n: 'joint', v: j }];
  return (
    <group>
      <Axes b={BD} title={`average accuracy after task C, ${k === 'class' ? 'class' : 'task'}-incremental`} xt={[]} yt={[0, 0.5, 1]} ts={0.11}>
        {bars.map((b, i) => (
          <group key={b.n}>
            {b.v !== null && <BarV x={bx(BD, i + 0.5)} y0={BD.y0} w={0.6} h={b.v * BD.h / 1.2 * g} color={i === 4 ? COL.vio : [COL.red, COL.grn, COL.blu, COL.teal][i]} />}
            {b.v !== null && g > 0.9 && <Label position={[bx(BD, i + 0.5), BD.y0 + b.v * BD.h / 1.2 + 0.13, 0.1]} size={0.11} color={COL.ink}>{n2(b.v)}</Label>}
            {b.v === null && <Label position={[bx(BD, i + 0.5), BD.y0 + 0.5, 0.1]} size={0.1} color={COL.slate}>{'needs task id'}</Label>}
            <Label position={[bx(BD, i + 0.5), BD.y0 - 0.2, 0.1]} size={0.12} color={COL.slate}>{b.n}</Label>
          </group>
        ))}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="the five on one board" times={[1.0, 1.9, 2.8, 3.7, 4.6, 5.5]} rows={[
        'method      average   BWT',
        ...ms.map((m) => { const v = val(m); return `${(m === 'naive' ? 'plain' : m === 'replay' ? 'replay' : m === 'ewc' ? 'EWC' : 'isolate').padEnd(10)}  ${v ? `${n2(v.aa).padEnd(8)}${n2(v.bwt)}` : 'needs the task id'}`; }),
        `joint       ${n2(j).padEnd(8)}(all at once)`,
      ]} />
    </group>
  );
}
export function BoardMovie() {
  return <Mv<F10> keys={['class', 'task']} dur={{ class: 7.4, task: 7.4 }}
    cap={{ class: '1 · Class-incremental: the hard reading', task: '2 · Task-incremental: the same networks, task id known' }}
    names={{ class: '1 class-incremental', task: '2 task-incremental' }} render={(k) => <F10Scene k={k} />} />;
}
void JOINT;
