/**
 * Looped-transformer story movies, part 1: counting sequential steps, the RNN chain, the fixed-depth wall and weight sharing.
 * Each scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: loopStoryData.ts.
 */
import { Axes, Blk, Arw, CAM, CARD, C, CycleMovie, Dot, Label, LC, Poly, R, Seg, Sq, StepCard, TT, bx, by, rows, sp, useSceneTime, type Bx } from './LoopKit';
import { BIG, CH, COUNT, PAR, RNN, nf, sgn } from './loopStoryData';

/* ================= 1. sequential steps behind a word ================= */
type CntK = 'hand' | 'lines' | 'big';
function CntHand() {
  const t = useSceneTime(), { n, L, k } = COUNT, st = [0.4, 2.0, 3.6, 5.8], gap = 0.12, x0 = -3.3, s = 0.34;
  const R_ = [
    { lab: `RNN: ${n} words`, col: LC.rnn, cnt: n, tx: (i: number) => String(i + 1), enc: 0 },
    { lab: `Transformer: ${L} layers`, col: LC.tf, cnt: L, tx: (i: number) => String(i + 1), enc: 0 },
    { lab: `looped: ${L} layers × ${k}`, col: LC.loop, cnt: L * k, tx: (i: number) => String(i + 1), enc: 0 },
    { lab: 'RLT: encoder + decoder', col: LC.rlt, cnt: L + L * n, tx: (i: number) => String(i + 1), enc: L },
  ];
  return (
    <group>
      <Label position={[-1.2, 1.82, 0.1]} size={0.15} color="#334155">one square = one block evaluation that must wait for the one before it</Label>
      {R_.map((r, j) => {
        const y = 1.3 - j * 0.75, shown = Math.max(0, Math.min(r.cnt, Math.floor((t - st[j]) / gap) + 1));
        return (
          <group key={j}>
            {t >= st[j] && <Label position={[x0 - 0.15, y + 0.15, 0.1]} size={0.14} color={r.col} anchorX="right">{r.lab}</Label>}
            {Array.from({ length: shown }, (_, i) => <Sq key={i} x={x0 + i * s} y={y} s={s} color={i < r.enc ? '#86efac' : r.col} text={r.tx(i)} />)}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title={`${n} words, ${L}-layer block`} times={[1.0, 2.4, 5.0, 8.4]} rows={rows(
        <>RNN: one cell per word = {sp(LC.rnn, String(n))}</>,
        <>Transformer: {L} layers = {sp(LC.tf, String(L))}</>,
        <>looped: {L} × {k} loops = {sp(LC.loop, String(L * k))}</>,
        <>RLT: {L} + {L} × {n} = {sp(LC.rlt, String(L + L * n))}</>)} />
    </group>
  );
}
function CntLines() {
  const t = useSceneTime(), { L, k } = COUNT, b: Bx = { x0: -5.2, y0: -1.6, w: 6.4, h: 3.2, xr: [1, 8], yr: [0, 28] }, prog = 1 + 7 * TT(t, 0.4, 4.6);
  const f = [(n: number) => n, () => L, () => L * k, (n: number) => L + L * n], cols = [LC.rnn, LC.tf, LC.loop, LC.rlt], nm = ['RNN', 'Transformer', 'looped', 'RLT'];
  return (
    <group>
      <Axes b={b} title="sequential steps behind the last word" xl="number of words" xt={[1, 2, 3, 4, 5, 6, 7, 8]} yt={[0, 8, 16, 24]} ts={0.12}>
        {f.map((g, i) => <Poly key={i} b={b} xy={Array.from({ length: 36 }, (_, s) => 1 + (s * 7) / 35).filter((v) => v <= prog).map((v) => [v, g(v)] as [number, number])} color={cols[i]} width={3} />)}
        {t > 5 && f.map((g, i) => <Label key={i} position={[bx(b, 8) - 0.1, by(b, g(8)) + (i === 3 ? 0.2 : i === 2 ? 0.18 : i === 0 ? -0.2 : -0.18), 0.1]} size={0.12} color={cols[i]} anchorX="right">{nm[i]}</Label>)}
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="the same counts, more words" times={[0.6, 2.2, 4.8, 6.0]} rows={rows(
        'words:     4   8', <>RNN:       {sp(LC.rnn, '4')}   {sp(LC.rnn, '8')}</>, <>Transformer {sp(LC.tf, '3')}   {sp(LC.tf, '3')}</>, <>looped:    {sp(LC.loop, '12')}  {sp(LC.loop, '12')}</>, <>RLT:       {sp(LC.rlt, '15')}  {sp(LC.rlt, '27')}</>)} />
    </group>
  );
}
function CntBig() {
  const t = useSceneTime(), mx = Math.log10(BIG.rlt(500)), x0 = -4.2;
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">RLT with 48 layers: chain behind the word at position p</Label>
      {BIG.pos.map((p, i) => {
        const v = BIG.rlt(p), w = (Math.log10(v) / mx) * 4.4 * TT(t, 0.4 + i * 0.9, 1.4 + i * 0.9), y = 1.1 - i * 0.7;
        return (
          <group key={p}>
            <Label position={[x0 - 0.1, y + 0.17, 0.1]} size={0.14} color={LC.rlt} anchorX="right">{`word ${p}`}</Label>
            <R x={x0} y={y} w={w} h={0.34} color={LC.rlt} opacity={0.8} z={0.03} />
            {t > 1.4 + i * 0.9 && <Label position={[x0 + w + 0.1, y + 0.17, 0.1]} size={0.14} color="#0f172a" anchorX="left">{nf(v)}</Label>}
          </group>
        );
      })}
      <Label position={[-1.8, -1.6, 0.1]} size={0.12} color={C.slate}>bar length is log10 of the count; RLT counted from the published design, not measured</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="48-layer stacks" times={[0.6, 1.6, 3.2, 5.0]} rows={rows(
        <>Transformer: {sp(LC.tf, String(BIG.L))} always</>, <>looped × {BIG.k}: {sp(LC.loop, String(BIG.L * BIG.k))}</>, <>RLT, word 100: {sp(LC.rlt, nf(BIG.rlt(100)))}</>, <>RLT, word 500: {sp(LC.rlt, nf(BIG.rlt(500)))}</>)} />
    </group>
  );
}
export function CountMovie() {
  return (
    <CycleMovie<CntK> keys={['hand', 'lines', 'big']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.0 : k === 'lines' ? 8.4 : 8.0)}
      name={(k) => (k === 'hand' ? '1 count by hand' : k === 'lines' ? '2 more words' : '3 real sizes')}
      cap={(k) => (k === 'hand' ? '1 · Four words, a 3-layer block: count the waiting steps' : k === 'lines' ? '2 · Only the RNN and RLT grow with the text' : '3 · At 48 layers the gap is thousands of steps')}
      render={(k) => (k === 'hand' ? <CntHand /> : k === 'lines' ? <CntLines /> : <CntBig />)} />
  );
}

/* ================= 2. the RNN chain ================= */
type RnnK = 'hand' | 'back' | 'long';
function RnnHand() {
  const t = useSceneTime(), x0 = -5.0, dx = 1.35;
  return (
    <group>
      <Label position={[-2.3, 1.82, 0.1]} size={0.14} color="#334155">h = tanh(0.9 × h_before + x), five words in a row</Label>
      {RNN.xs.map((x, i) => {
        const at = 0.6 + i * 1.5, X = x0 + i * dx;
        return t >= at ? (
          <group key={i}>
            <Label position={[X + 0.4, 1.35, 0.1]} size={0.13} color={C.slate}>{`x${i + 1} = ${sgn(x)}`}</Label>
            <Arw a={[X + 0.4, 1.2]} b={[X + 0.4, 0.75]} />
            <Blk x={X} y={0.2} w={0.8} h={0.55} color={LC.rnn} text={sgn(RNN.hs[i + 1])} size={0.15} />
            {i > 0 && <Arw a={[X - dx + 0.8, 0.47]} b={[X, 0.47]} />}
            <Label position={[X + 0.4, -0.1, 0.1]} size={0.12} color={LC.rnn}>{`h${i + 1}`}</Label>
          </group>
        ) : null;
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="h = tanh(0.9·h + x)" times={[0.8, 2.3, 3.8, 5.3, 6.8]} rows={rows(
        ...RNN.xs.map((x, i) => <>{i + 1}: {sgn(RNN.wh[i])}{x < 0 ? ' − ' : ' + '}{Math.abs(x).toFixed(2)} = {sgn(RNN.pre[i])} → {sp(LC.rnn, sgn(RNN.hs[i + 1]))}</>))} />
    </group>
  );
}
function RnnBack() {
  const t = useSceneTime(), x0 = -5.0, dx = 1.35;
  return (
    <group>
      <Label position={[-2.3, 1.82, 0.1]} size={0.14} color="#334155">the gradient walks back through the same five steps</Label>
      {[4, 3, 2, 1, 0].map((i, k) => {
        const at = 0.6 + k * 1.4, X = x0 + i * dx, w = RNN.prod[k] * 1.1;
        return t >= at ? (
          <group key={i}>
            <Blk x={X} y={0.9} w={0.8} h={0.5} color="#fca5a5" tc="#0f172a" text={`h${i + 1}`} />
            {k > 0 && <Arw a={[X + dx, 1.15]} b={[X + 0.8, 1.15]} color={LC.rnn} />}
            <Label position={[X + 0.4, 0.62, 0.1]} size={0.12} color={LC.rnn}>{`× ${RNN.fac[4 - k].toFixed(2)}`}</Label>
            <R x={X + 0.1} y={-0.2} w={0.6} h={Math.max(0.02, w)} color={LC.rnn} opacity={0.8} z={0.03} />
            <Label position={[X + 0.4, -0.35, 0.1]} size={0.13} color="#0f172a">{RNN.prod[k].toFixed(2)}</Label>
          </group>
        ) : null;
      })}
      <Label position={[-2.0, -0.85, 0.1]} size={0.12} color={C.slate}>bar = how much of the signal from step 5 is left on arrival</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="factor = 0.9 × (1 − h²)" times={[0.8, 2.2, 3.6, 5.0, 6.4]} rows={rows(
        ...[4, 3, 2, 1, 0].map((i, k) => <>h{i + 1}: 0.9 × {RNN.slope[i].toFixed(2)} = {sp(LC.rnn, RNN.fac[i].toFixed(2))}  ⇒ {RNN.prod[k].toFixed(2)}</>))} />
    </group>
  );
}
function RnnLong() {
  const t = useSceneTime(), b: Bx = { x0: -5.2, y0: -1.7, w: 6.4, h: 3.4, xr: [0, 50], yr: [-46, 0] }, prog = 50 * TT(t, 0.4, 5.0), cols = [LC.tf, LC.rnn, LC.amb];
  return (
    <group>
      <Axes b={b} title="signal left after t steps back (log10)" xl="steps back" xt={[0, 10, 20, 30, 40, 50]} yt={[0, -10, -20, -30, -40]} ts={0.12}>
        {RNN.cases.map((c, i) => <Poly key={i} b={b} xy={c.g.map((g, s) => [s, Math.max(-46, Math.log10(g))] as [number, number]).filter((p) => p[0] <= prog)} color={cols[i]} width={3} />)}
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="50 steps, same input 0.5" times={[0.6, 2.4, 4.2, 5.8]} rows={rows(
        'signal left at step 0:', ...RNN.cases.map((c, i) => <>w = {c.w}: {sp(cols[i], c.g[50].toExponential(1))}</>))} />
    </group>
  );
}
export function RnnChainMovie() {
  return (
    <CycleMovie<RnnK> keys={['hand', 'back', 'long']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.6 : k === 'back' ? 9.0 : 8.4)}
      name={(k) => (k === 'hand' ? '1 forward by hand' : k === 'back' ? '2 gradient back' : '3 fifty steps')}
      cap={(k) => (k === 'hand' ? '1 · Five words, one running number' : k === 'back' ? '2 · Each step back multiplies by a number below 1' : '3 · After fifty steps almost nothing is left')}
      render={(k) => (k === 'hand' ? <RnnHand /> : k === 'back' ? <RnnBack /> : <RnnLong />)} />
  );
}

/* ================= 3. the fixed-depth wall ================= */
type ChK = 'hand' | 'pairs' | 'acc';
const NX = (i: number) => -4.6 + i * 1.25;
function ChHand() {
  const t = useSceneTime(), { nodes, layers, q } = CH, lp = Math.max(0, Math.min(5, Math.floor((t - 0.6) / 1.5) + 1));
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">a chain of seven nodes: can node 0 reach node 5?</Label>
      {Array.from({ length: nodes - 1 }, (_, i) => <Seg key={i} a={[NX(i) + 0.17, 0.4]} b={[NX(i + 1) - 0.17, 0.4]} color={i < lp ? LC.loop : '#cbd5e1'} width={3} />)}
      {Array.from({ length: nodes }, (_, i) => (
        <group key={i}>
          <Dot p={[NX(i), 0.4]} r={0.17} color={i === q[1] ? (lp >= 5 ? LC.rlt : LC.rnn) : i <= lp ? LC.loop : '#94a3b8'} />
          <Label position={[NX(i), 0.4, 0.2]} size={0.12} color="#ffffff">{String(i)}</Label>
        </group>
      ))}
      {lp >= 1 && <Label position={[NX(0) + (lp * 1.25) / 2, 0.95, 0.1]} size={0.13} color={LC.loop}>{`after ${lp} loop${lp > 1 ? 's' : ''}, node 0 knows nodes 0 to ${lp}`}</Label>}
      {lp >= layers && lp < 5 && <Label position={[-1.8, -0.5, 0.1]} size={0.13} color={LC.rnn}>a 2-layer model stops here: node 5 is still unknown</Label>}
      {lp >= 5 && <Label position={[-1.8, -0.5, 0.1]} size={0.13} color={LC.rlt}>5 loops of one block: node 5 found</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="one loop = one hop" times={[0.8, 2.3, 3.8, 5.3, 6.8]} rows={rows(
        <>loop 1: nodes 0 to {sp(LC.loop, '1')}</>, <>loop 2: nodes 0 to {sp(LC.loop, '2')}  (2 layers end)</>, <>loop 3: nodes 0 to {sp(LC.loop, '3')}</>, <>loop 4: nodes 0 to {sp(LC.loop, '4')}</>, <>loop 5: nodes 0 to {sp(LC.rlt, '5')}  found</>)} />
    </group>
  );
}
function ChPairs() {
  const t = useSceneTime(), k = Math.max(0, Math.min(6, Math.floor((t - 0.4) / 1.2))), cs = 0.5, x0 = -4.8, y0 = 1.3;
  return (
    <group>
      <Label position={[-3.3, 1.82, 0.1]} size={0.14} color="#334155">all 21 questions "can i reach j?": green = answered</Label>
      {CH.pairs.map(([i, j]) => (
        <group key={`${i}-${j}`}>
          <R x={x0 + (j - 1) * cs} y={y0 - (i + 1) * cs} w={cs - 0.04} h={cs - 0.04} color={j - i <= k ? '#86efac' : '#e2e8f0'} z={0.03} />
          <Label position={[x0 + (j - 1) * cs + cs / 2 - 0.02, y0 - (i + 1) * cs + cs / 2 - 0.02, 0.1]} size={0.12} color="#0f172a">{String(j - i)}</Label>
        </group>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => <Label key={`r${i}`} position={[x0 - 0.12, y0 - (i + 1) * cs + cs / 2, 0.1]} size={0.12} color={C.slate} anchorX="right">{`from ${i}`}</Label>)}
      {[1, 2, 3, 4, 5, 6].map((j) => <Label key={`c${j}`} position={[x0 + (j - 1) * cs + cs / 2, y0 + 0.12, 0.1]} size={0.12} color={C.slate}>{`to ${j}`}</Label>)}
      <Label position={[-3.3, -1.95, 0.1]} size={0.12} color={C.slate}>number in a cell = hops needed = loops needed</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title={`with ${k} loops`} times={[0, 0, 0, 0]} rows={rows(
        <>answered: {sp(LC.rlt, String(CH.solved(k)))} of {CH.total}</>, <>share: {sp(LC.rlt, `${(CH.acc(k) * 100).toFixed(0)}%`)}</>, <>a 2-layer model: {sp(LC.tf, `${CH.solved(2)} of ${CH.total}`)}</>, <>needs 6 loops for all</>)} />
    </group>
  );
}
function ChAcc() {
  const t = useSceneTime(), x0 = -4.6, bw = 0.62;
  return (
    <group>
      <Label position={[-2.4, 1.82, 0.1]} size={0.14} color="#334155">share of the 21 questions answered, by number of loops</Label>
      {CH.byLoops.map((r, i) => {
        const h = r.acc * 2.5 * TT(t, 0.4 + i * 0.5, 1.2 + i * 0.5);
        return (
          <group key={i}>
            <R x={x0 + i * (bw + 0.2)} y={-1.2} w={bw} h={h} color={i === 2 ? LC.tf : LC.loop} opacity={0.85} z={0.03} />
            <Label position={[x0 + i * (bw + 0.2) + bw / 2, -1.45, 0.1]} size={0.13} color={C.slate}>{String(r.k)}</Label>
            {t > 1.2 + i * 0.5 && <Label position={[x0 + i * (bw + 0.2) + bw / 2, -1.2 + h + 0.14, 0.1]} size={0.12} color="#0f172a">{`${(r.acc * 100).toFixed(0)}%`}</Label>}
          </group>
        );
      })}
      <Label position={[-2.4, -1.85, 0.1]} size={0.12} color={C.slate}>loops of the block (grey = a fixed 2-layer model)</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="answered = pairs within k hops" times={[0.8, 2.4, 4.0, 5.4]} rows={rows(
        ...[1, 2, 3, 6].map((k) => <>{k} loop{k > 1 ? 's' : ' '}: {CH.solved(k)} of {CH.total} = {sp(LC.loop, `${(CH.acc(k) * 100).toFixed(0)}%`)}</>))} />
    </group>
  );
}
export function ChainMovie() {
  return (
    <CycleMovie<ChK> keys={['hand', 'pairs', 'acc']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.4 : k === 'pairs' ? 9.0 : 8.4)}
      name={(k) => (k === 'hand' ? '1 one question' : k === 'pairs' ? '2 all questions' : '3 loops vs answers')}
      cap={(k) => (k === 'hand' ? '1 · Node 0 to node 5 needs five hops, so five passes' : k === 'pairs' ? '2 · Each added loop answers one more band of questions' : '3 · A fixed depth stops where its layers stop')}
      render={(k) => (k === 'hand' ? <ChHand /> : k === 'pairs' ? <ChPairs /> : <ChAcc />)} />
  );
}

/* ================= 4. shared weights: parameter count ================= */
type ParK = 'hand' | 'bars' | 'ratio';
function ParHand() {
  const t = useSceneTime(), n = 4;
  return (
    <group>
      <Label position={[-2.2, 1.82, 0.1]} size={0.14} color="#334155">same depth of 4 block passes, two ways to build it</Label>
      <Label position={[-5.2, 1.55, 0.1]} size={0.13} color={LC.rnn} anchorX="left">4 separate blocks</Label>
      {Array.from({ length: n }, (_, i) => (t > 0.6 + i * 0.4 ? <Blk key={i} x={-5.2 + i * 1.3} y={0.85} w={1.1} h={0.55} color={['#dc2626', '#ea580c', '#d97706', '#be185d'][i]} text={`block ${i + 1}`} /> : null))}
      <Label position={[-5.2, 0.2, 0.1]} size={0.13} color={LC.loop} anchorX="left">1 block used 4 times</Label>
      {t > 4.8 && <Blk x={-5.2} y={-0.5} w={1.1} h={0.55} color={LC.loop} text="block" />}
      {t > 5.4 && [0, 1, 2, 3].map((i) => <Label key={i} position={[-3.6 + i * 1.0, -0.22, 0.1]} size={0.13} color={LC.loop}>{`pass ${i + 1} →`}</Label>)}
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="d = 512, weights only" times={[0.6, 1.8, 3.0, 4.2, 5.4, 6.6]} rows={rows(
        <>attention: 4 × 512² = {sp(LC.vio, nf(PAR.attn))}</>, <>feed-forward: 8 × 512² = {sp(LC.vio, nf(PAR.mlp))}</>, <>one block = {sp(LC.vio, nf(PAR.blk))}</>,
        <>4 separate: 4 × = {sp(LC.rnn, nf(PAR.sep(4)))}</>, <>1 looped 4×: {sp(LC.loop, nf(PAR.blk))}</>, <>512² = {nf(PAR.dd)}</>)} />
    </group>
  );
}
function ParBars() {
  const t = useSceneTime(), mx = PAR.sep(12), x0 = -4.3;
  return (
    <group>
      <Label position={[-1.8, 1.82, 0.1]} size={0.14} color="#334155">weights stored for n passes of the block (d = 512)</Label>
      {PAR.rows.map((r, i) => {
        const y = 1.2 - i * 0.7, g = TT(t, 0.4 + i * 0.7, 1.2 + i * 0.7);
        return (
          <group key={r.n}>
            <Label position={[x0 - 0.1, y + 0.15, 0.1]} size={0.14} color={C.slate} anchorX="right">{`${r.n} pass${r.n > 1 ? 'es' : ''}`}</Label>
            <R x={x0} y={y + 0.17} w={(r.sep / mx) * 4.4 * g} h={0.22} color={LC.rnn} opacity={0.8} z={0.03} />
            <R x={x0} y={y - 0.07} w={(r.loop / mx) * 4.4 * g} h={0.22} color={LC.loop} opacity={0.85} z={0.03} />
            {g > 0.95 && <Label position={[x0 + (r.sep / mx) * 4.4 + 0.08, y + 0.28, 0.1]} size={0.11} color="#0f172a" anchorX="left">{nf(r.sep)}</Label>}
          </group>
        );
      })}
      <Label position={[-1.8, -2.0, 0.1]} size={0.12} color={C.slate}>red = separate blocks, blue = one shared block</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="weights stored" times={[0.8, 2.2, 3.6]} rows={rows(<>separate: n × {nf(PAR.blk)}</>, <>looped: {sp(LC.loop, nf(PAR.blk))} for any n</>, <>12 passes: {sp(LC.rnn, nf(PAR.sep(12)))} vs {sp(LC.loop, nf(PAR.blk))}</>)} />
    </group>
  );
}
function ParRatio() {
  const t = useSceneTime(), x0 = -4.4, g = TT(t, 0.5, 2.0), n = 12;
  const items = [{ l: 'weights stored', a: PAR.sep(n), b: PAR.blk }, { l: 'operations per word', a: n * PAR.flops, b: n * PAR.flops }];
  return (
    <group>
      <Label position={[-2.0, 1.82, 0.1]} size={0.14} color="#334155">12 passes: what looping saves and what it keeps</Label>
      {items.map((it, i) => {
        const y = 0.95 - i * 1.5;
        return (
          <group key={i}>
            <Label position={[x0, y + 0.55, 0.1]} size={0.14} color="#334155" anchorX="left">{it.l}</Label>
            <R x={x0} y={y} w={4.2 * g} h={0.3} color={LC.rnn} opacity={0.8} z={0.03} />
            <R x={x0} y={y - 0.36} w={((it.b / it.a) * 4.2) * g} h={0.3} color={LC.loop} opacity={0.85} z={0.03} />
            {g > 0.95 && <Label position={[x0 + 4.3, y + 0.15, 0.1]} size={0.12} color="#0f172a" anchorX="left">{nf(it.a)}</Label>}
            {g > 0.95 && <Label position={[x0 + (it.b / it.a) * 4.2 + 0.1, y - 0.21, 0.1]} size={0.12} color="#0f172a" anchorX="left">{nf(it.b)}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="12 separate vs 12 loops" times={[0.8, 2.4, 3.8, 5.2]} rows={rows(
        <>weights: {nf(PAR.sep(12))} vs {nf(PAR.blk)}</>, <>ratio: {sp(LC.loop, '12 to 1')}</>, <>operations: 2 × {nf(PAR.blk)} × 12</>, <>= {sp(LC.rnn, nf(12 * PAR.flops))} both ways</>)} />
    </group>
  );
}
export function ShareMovie() {
  return (
    <CycleMovie<ParK> keys={['hand', 'bars', 'ratio']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.6 : k === 'bars' ? 7.6 : 8.0)}
      name={(k) => (k === 'hand' ? '1 count the weights' : k === 'bars' ? '2 more passes' : '3 saved vs kept')}
      cap={(k) => (k === 'hand' ? '1 · Weights in one block, and in four separate ones' : k === 'bars' ? '2 · The shared block never grows' : '3 · Weights shrink 12 times; the operations stay')}
      render={(k) => (k === 'hand' ? <ParHand /> : k === 'bars' ? <ParBars /> : <ParRatio />)} />
  );
}

