/**
 * Looped-transformer story movies, part 3: carrying the loop across tokens (RLT), test-time compute, trade-offs and recap.
 * The RLT counts follow the published design by construction; nothing here is a measured result. Numbers: loopStoryData.ts.
 */
import { Arw, Axes, BarTable, Blk, CAM, CARD, C, CycleMovie, Dot, Label, LC, Poly, R, Seg, Sq, StepCard, TT, bx, by, rows, sp, useSceneTime, type Bx } from './LoopKit';
import { BIG, CH, COUNT, PAR, RLT, TRADE, TTC, nf } from './loopStoryData';

/* ================= 9. RLT ================= */
type RltK = 'hand' | 'bound' | 'work';
function RltHand() {
  const t = useSceneTime(), { L } = COUNT, s = 0.34, x0 = -3.3, gap = 0.1;
  return (
    <group>
      <Label position={[-1.4, 1.82, 0.1]} size={0.14} color="#334155">RLT: green = encoder (all words side by side), blue = decoder state carried word to word</Label>
      {RLT.chain.map((r, j) => {
        const st = 0.5 + j * 1.8, y = 1.2 - j * 0.7, shown = Math.max(0, Math.min(r.tot, Math.floor((t - st) / gap) + 1));
        return (
          <group key={j}>
            {t >= st && <Label position={[x0 - 0.15, y + 0.15, 0.1]} size={0.14} color={LC.rlt} anchorX="right">{`word ${r.t}`}</Label>}
            {Array.from({ length: shown }, (_, i) => <Sq key={i} x={x0 + i * s} y={y} s={s} color={i < L ? '#86efac' : LC.rlt} text={String(i + 1)} />)}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="3 layers per pass" times={[1.3, 3.1, 4.9, 6.7]} rows={rows(...RLT.chain.map((r) => <>word {r.t}: {r.enc} + {COUNT.L} × {r.t} = {sp(LC.rlt, String(r.tot))}</>))} />
    </group>
  );
}
function RltBound() {
  const t = useSceneTime(), { L } = COUNT, x0 = -5.0, dx = 1.55, nP = 3;
  const tok = ['p1', 'p2', 'p3', 'r1', 'r2', 'r3'];
  return (
    <group>
      <Label position={[-2.0, 1.82, 0.1]} size={0.14} color="#334155">prompt words (p) then answer words (r)</Label>
      {tok.map((w, i) => (t > 0.4 + i * 0.5 ? (
        <group key={w}>
          <Blk x={x0 + i * dx} y={0.9} w={1.0} h={0.55} color={i < nP ? LC.tf : LC.rlt} text={w} />
          {i > 0 && <Arw a={[x0 + (i - 1) * dx + 1.0, 1.17]} b={[x0 + i * dx, 1.17]} color={LC.rlt} />}
        </group>
      ) : null))}
      {t > 3.6 && <Seg a={[x0 + nP * dx - 0.28, 0.5]} b={[x0 + nP * dx - 0.28, 1.4]} color={LC.rnn} width={2} dashed />}
      {t > 3.6 && <Label position={[x0 + nP * dx - 0.28, 1.5, 0.1]} size={0.12} color={LC.rnn}>prompt | answer</Label>}
      {t > 4.4 && <Label position={[-2.0, 0.3, 0.1]} size={0.13} color={LC.rlt}>the state arrow does not stop at the boundary</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="first answer word r1" times={[3.6, 4.8, 6.0]} rows={rows(
        <>carried over: {L} + {L} × 4 = {sp(LC.rlt, String(L + L * 4))}</>, <>if reset: {L} + {L} × 1 = {sp(LC.rnn, String(L + L))}</>, 'the answer is built on the prompt state')} />
    </group>
  );
}
function RltWork() {
  const t = useSceneTime(), x0 = -3.9, mx = Math.log10(BIG.rlt(500));
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">work per word stays put while the chain behind it grows</Label>
      {BIG.pos.map((p, i) => {
        const y = 1.15 - i * 0.7, g = TT(t, 0.4 + i * 0.8, 1.2 + i * 0.8);
        return (
          <group key={p}>
            <Label position={[x0 - 0.1, y + 0.17, 0.1]} size={0.14} color={C.slate} anchorX="right">{`word ${p}`}</Label>
            <R x={x0} y={y + 0.18} w={(Math.log10(2 * BIG.L) / mx) * 4.2 * g} h={0.2} color={LC.tf} opacity={0.8} z={0.03} />
            <R x={x0} y={y - 0.04} w={(Math.log10(BIG.rlt(p)) / mx) * 4.2 * g} h={0.2} color={LC.rlt} opacity={0.85} z={0.03} />
            {g > 0.95 && <Label position={[x0 + (Math.log10(BIG.rlt(p)) / mx) * 4.2 + 0.1, y + 0.06, 0.1]} size={0.12} color="#0f172a" anchorX="left">{nf(BIG.rlt(p))}</Label>}
          </group>
        );
      })}
      <Label position={[-1.8, -1.65, 0.1]} size={0.12} color={C.slate}>grey = work per word (48 + 48 = 96); green = chain behind it; log scale; by construction</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="48 + 48 layers" times={[0.8, 2.0, 3.2]} rows={rows(<>work per word: {sp(LC.tf, String(2 * BIG.L))}</>, <>chain, word 500: {sp(LC.rlt, nf(BIG.rlt(500)))}</>, 'depth grows, cost per word does not')} />
    </group>
  );
}
export function RltMovie() {
  return (
    <CycleMovie<RltK> keys={['hand', 'bound', 'work']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.4 : k === 'bound' ? 8.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 count the chain' : k === 'bound' ? '2 across the prompt' : '3 work vs depth')}
      cap={(k) => (k === 'hand' ? '1 · Each new word adds a full pass to the chain' : k === 'bound' ? '2 · The state flows from prompt into answer' : '3 · Fixed work per word, a growing chain')}
      render={(k) => (k === 'hand' ? <RltHand /> : k === 'bound' ? <RltBound /> : <RltWork />)} />
  );
}

/* ================= 10. test-time compute ================= */
type TtK = 'hand' | 'curve' | 'budget';
function TtHand() {
  const t = useSceneTime(), mx = TTC.costNeed, x0 = -4.3;
  const items = [{ k: TTC.fail, cost: TTC.cost2, ok: false, col: LC.rnn }, { k: TTC.need, cost: TTC.costNeed, ok: true, col: LC.rlt }];
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">question: can node 0 reach node 5? (5 hops)</Label>
      {items.map((it, i) => {
        const y = 1.2 - i * 1.0, g = TT(t, 0.5 + i * 2.4, 1.9 + i * 2.4);
        return (
          <group key={i}>
            <Label position={[x0 - 0.1, y + 0.2, 0.1]} size={0.14} color={it.col} anchorX="right">{`${it.k} loops`}</Label>
            <R x={x0} y={y} w={(it.cost / mx) * 4.2 * g} h={0.4} color={it.col} opacity={0.85} z={0.03} />
            {g > 0.95 && <Label position={[x0 + (it.cost / mx) * 4.2 + 0.12, y + 0.2, 0.1]} size={0.13} color={it.col} anchorX="left">{it.ok ? 'answered' : 'cannot tell'}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="cost = loops × 6,291,456" times={[0.8, 1.6, 3.2, 4.0, 5.6]} rows={rows(
        <>2 loops: 2 × {nf(TTC.per)}</>, <>= {sp(LC.rnn, nf(TTC.cost2))}</>, <>5 loops: 5 × {nf(TTC.per)}</>, <>= {sp(LC.rlt, nf(TTC.costNeed))}</>, 'same weights, more thinking')} />
    </group>
  );
}
function TtCurve() {
  const t = useSceneTime(), b: Bx = { x0: -5.0, y0: -1.6, w: 6.2, h: 3.2, xr: [0, 40], yr: [0, 1] }, up = Math.floor((t - 0.4) / 0.6);
  const pts = TTC.rows.map((r) => [r.cost / 1e6, r.acc] as [number, number]);
  return (
    <group>
      <Axes b={b} title="share of questions answered vs operations per word" xl="millions of operations" xt={[0, 10, 20, 30, 40]} yt={[0, 0.5, 1]} ts={0.12}>
        <Poly b={b} xy={pts.slice(0, Math.max(0, up + 1))} color={LC.loop} width={3} />
        {pts.map((p, i) => (i <= up ? <group key={i}><Dot p={[bx(b, p[0]), by(b, p[1])]} r={0.09} color={LC.loop} z={0.12} /><Label position={[bx(b, p[0]) + 0.05, by(b, p[1]) - 0.2, 0.2]} size={0.11} color={C.slate}>{String(TTC.rows[i].k)}</Label></group> : null))}
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="loops → answers" times={[0.4, 1.0, 1.6, 2.2, 2.8, 3.4]} rows={rows(...TTC.rows.map((r) => <>{r.k}: {(r.cost / 1e6).toFixed(1)}M → {sp(LC.loop, `${(r.acc * 100).toFixed(0)}%`)}</>))} />
    </group>
  );
}
function TtBudget() {
  const t = useSceneTime(), x0 = -4.2, dist = [1, 2, 3, 4, 5, 6].map((d) => ({ d, n: CH.pairs.filter(([i, j]) => j - i === d).length }));
  const adaptive = dist.reduce((s, r) => s + r.d * r.n, 0), fixed = 6 * CH.total;
  return (
    <group>
      <Label position={[-2.0, 1.82, 0.1]} size={0.14} color="#334155">how many questions need each number of loops</Label>
      {dist.map((r, i) => {
        const h = (r.n / 6) * 2.4 * TT(t, 0.4 + i * 0.5, 1.1 + i * 0.5);
        return (
          <group key={r.d}>
            <R x={x0 + i * 0.85} y={-1.0} w={0.6} h={h} color={LC.loop} opacity={0.85} z={0.03} />
            <Label position={[x0 + i * 0.85 + 0.3, -1.25, 0.1]} size={0.13} color={C.slate}>{String(r.d)}</Label>
            <Label position={[x0 + i * 0.85 + 0.3, -1.0 + h + 0.13, 0.1]} size={0.12} color="#0f172a">{String(r.n)}</Label>
          </group>
        );
      })}
      <Label position={[-2.0, -1.7, 0.1]} size={0.12} color={C.slate}>loops needed (hops between the two nodes)</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="21 questions" times={[0.8, 3.0, 5.0, 6.2]} rows={rows(
        <>always 6 loops: 21 × 6 = {sp(LC.rnn, String(fixed))}</>, <>stop when done: {sp(LC.rlt, String(adaptive))}</>, <>1×6 + 2×5 + 3×4 + 4×3 + 5×2 + 6×1</>, 'easy questions stop early')} />
    </group>
  );
}
export function TtcMovie() {
  return (
    <CycleMovie<TtK> keys={['hand', 'curve', 'budget']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'curve' ? 6.4 : 9.0)}
      name={(k) => (k === 'hand' ? '1 one question' : k === 'curve' ? '2 more loops' : '3 stop when done')}
      cap={(k) => (k === 'hand' ? '1 · Five hops need five loops; two loops cannot tell' : k === 'curve' ? '2 · Spending more operations answers more questions' : '3 · Letting each question stop early saves over half the work')}
      render={(k) => (k === 'hand' ? <TtHand /> : k === 'curve' ? <TtCurve /> : <TtBudget />)} />
  );
}

/* ================= 11. trade-offs ================= */
type TrK = 'hand' | 'table';
function TrHand() {
  const t = useSceneTime(), a = TRADE[2], b = TRADE[3], x0 = -4.4;
  const items = [{ l: 'weights', a: a.params, b: b.params }, { l: 'operations', a: a.flops, b: b.flops }, { l: 'steps in a row', a: a.seq, b: b.seq }];
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">12 separate blocks (red) vs 1 block looped 12 times (blue)</Label>
      {items.map((it, i) => {
        const y = 1.0 - i * 0.95, g = TT(t, 0.4 + i * 1.6, 1.4 + i * 1.6);
        return (
          <group key={i}>
            <Label position={[x0, y + 0.55, 0.1]} size={0.13} color="#334155" anchorX="left">{it.l}</Label>
            <R x={x0} y={y + 0.15} w={4.2 * g} h={0.25} color={LC.rnn} opacity={0.8} z={0.03} />
            <R x={x0} y={y - 0.15} w={(it.b / it.a) * 4.2 * g} h={0.25} color={LC.loop} opacity={0.85} z={0.03} />
            {g > 0.95 && <Label position={[x0 + 4.3, y + 0.27, 0.1]} size={0.12} color="#0f172a" anchorX="left">{nf(it.a)}</Label>}
            {g > 0.95 && it.b !== it.a && <Label position={[x0 + (it.b / it.a) * 4.2 + 0.1, y - 0.03, 0.1]} size={0.12} color="#0f172a" anchorX="left">{nf(it.b)}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="12 passes, d = 512" times={[1.0, 2.6, 4.2, 5.4]} rows={rows(
        <>weights: {sp(LC.loop, `1/12`)} of the separate set</>, <>operations: {sp(LC.rnn, 'equal')}</>, <>steps in a row: {sp(LC.rnn, 'equal')} (12)</>, <>stored for training: 12 passes</>)} />
    </group>
  );
}
function TrTable() {
  const t = useSceneTime();
  const mx = (f: (r: (typeof TRADE)[number]) => number) => Math.max(...TRADE.map(f));
  return (
    <group>
      <BarTable x={-4.5} y={1.3} rows={TRADE.map((r) => r.name)} rowCols={[LC.rnn, LC.loop, LC.rnn, LC.loop]} cw={1.55} ch={0.5} n={Math.min(4, Math.floor(t / 1.1) + 1)} stages={[
        { head: 'weights', vals: TRADE.map((r) => r.params), max: mx((r) => r.params), text: (v) => nf(v), color: LC.vio },
        { head: 'operations', vals: TRADE.map((r) => r.flops), max: mx((r) => r.flops), text: (v) => nf(v), color: LC.amb },
        { head: 'steps in a row', vals: TRADE.map((r) => r.seq), max: 12, text: (v) => String(v), color: LC.rnn },
        { head: 'passes stored', vals: TRADE.map((r) => r.stored), max: 12, text: (v) => String(v), color: LC.tf }]} />
      <StepCard position={[CARD + 0.3, 0.3, 0]} tone="slate" title="what you pick" times={[1.0, 2.4, 3.8]} rows={rows('smaller file: loop', 'more thinking: loop more', 'faster in a row: neither')} />
    </group>
  );
}
export function TradeMovie() {
  return (
    <CycleMovie<TrK> keys={['hand', 'table']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 twelve passes' : '2 four designs')}
      cap={(k) => (k === 'hand' ? '1 · Looping cuts weights 12 times and nothing else' : '2 · Same operations either way; the file shrinks')}
      render={(k) => (k === 'hand' ? <TrHand /> : <TrTable />)} />
  );
}

/* ================= 12. recap ================= */
type RcK = 'sum';
function RcSum() {
  const t = useSceneTime(), { n, L, k } = COUNT, x0 = -4.2;
  const rowsD = [
    { l: 'RNN', col: LC.rnn, v: n, why: 'one cell per word' }, { l: 'Transformer', col: LC.tf, v: L, why: 'fixed layers' },
    { l: 'looped', col: LC.loop, v: L * k, why: 'same block, more loops' }, { l: 'RLT', col: LC.rlt, v: L + L * n, why: 'state carried across words' },
  ];
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">steps in a row behind the 4th word (3-layer block)</Label>
      {rowsD.map((r, i) => {
        const y = 1.15 - i * 0.7, g = TT(t, 0.4 + i * 0.7, 1.2 + i * 0.7);
        return (
          <group key={r.l}>
            <Label position={[x0 - 0.1, y + 0.17, 0.1]} size={0.14} color={r.col} anchorX="right">{r.l}</Label>
            <R x={x0} y={y} w={(r.v / 15) * 4.2 * g} h={0.34} color={r.col} opacity={0.85} z={0.03} />
            {g > 0.95 && <Label position={[x0 + (r.v / 15) * 4.2 + 0.1, y + 0.17, 0.1]} size={0.13} color="#0f172a" anchorX="left">{`${r.v}  ${r.why}`}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="the numbers to remember" times={[0.8, 2.0, 3.2, 4.4]} rows={rows(
        <>block: {sp(LC.vio, nf(PAR.blk))} weights</>, <>12 loops: {sp(LC.loop, '1/12')} the weights</>, <>5 hops: {sp(LC.rlt, '5 loops')}</>, <>word 500 in RLT: {sp(LC.rlt, nf(BIG.rlt(500)))}</>)} />
    </group>
  );
}
export function RecapLoopMovie() {
  return (
    <CycleMovie<RcK> keys={['sum']} label="Scene" camera={CAM} dur={() => 7.0} name={() => 'recap'} cap={() => 'Chain → parallel → looped → looped across words'} render={() => <RcSum />} />
  );
}

