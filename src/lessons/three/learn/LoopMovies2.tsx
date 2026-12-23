/**
 * Looped-transformer story movies, part 2: one loop on a tiny vector, adaptive halting, recurrence over depth vs over time,
 * and memory across segments. Numbers: loopStoryData.ts.
 */
import { Arw, Axes, CAM, CARD, C, CycleMovie, Dot, Grid, Label, LC, R, Seg, Sq, StepCard, TT, VecRow, bx, by, rows, sp, useSceneTime, v4, type Bx } from './LoopKit';
import { AX, HALT, LOOP, MEM, sgn } from './loopStoryData';

/* ================= 5. one loop iteration ================= */
type LpK = 'hand' | 'path' | 'fixed' | 'sep';
const PB: Bx = { x0: -5.1, y0: -1.7, w: 4.4, h: 3.4, xr: [-1, 1], yr: [-1, 1] };
const TICKS = [-1, -0.5, 0, 0.5, 1];
function LoopHand() {
  const t = useSceneTime(), s2 = LOOP.st[1], z1 = LOOP.zs[1], x0 = -5.0;
  return (
    <group>
      <Label position={[-2.4, 1.82, 0.1]} size={0.14} color="#334155">z_new = tanh(W · z_old + x), loop 2 of the same block</Label>
      <VecRow x={x0} y={1.3} v={LOOP.x} cw={0.7} label="x  word" lc={LC.vio} n={t > 0.4 ? 2 : 0} />
      <VecRow x={x0} y={0.8} v={z1} cw={0.7} label="z after loop 1" lc={LC.loop} n={t > 0.9 ? 2 : 0} />
      <Grid x={x0} y={0.2} m={LOOP.W} cw={0.7} ch={0.4} title="W (the shared block)" show={() => t > 1.4} hiRow={t > 3.6 ? (t > 5.4 ? 1 : 0) : undefined} />
      <VecRow x={x0} y={-1.1} v={LOOP.zs[2]} cw={0.7} label="z after loop 2" lc={LC.rlt} n={t > 5.6 ? (t > 6.6 ? 2 : 1) : 0} />
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="loop 2, row by row" times={[0.5, 1.8, 3.6, 4.4, 5.4, 6.0, 6.8]} rows={rows(
        <>loop 1: W·0 + x → tanh = {sp(LC.loop, v4(z1))}</>,
        <>row 1: {sgn(s2.terms[0][0])} {sgn(s2.terms[0][1])}</>, <>  = {sgn(s2.a[0])} + 0.80 = {sgn(s2.pre[0])}</>,
        <>  tanh → {sp(LC.rlt, sgn(s2.z[0]))}</>,
        <>row 2: {sgn(s2.terms[1][0])} {sgn(s2.terms[1][1])}</>, <>  = {sgn(s2.a[1])} − 0.40 = {sgn(s2.pre[1])}</>,
        <>  tanh → {sp(LC.rlt, sgn(s2.z[1]))}</>)} />
    </group>
  );
}
function Traj({ pts, color, upto, tag }: { pts: number[][]; color: string; upto: number; tag?: (i: number) => string }) {
  return (
    <group>
      {pts.map((p, i) => (i > 0 && i <= upto ? <Seg key={`s${i}`} a={[bx(PB, pts[i - 1][0]), by(PB, pts[i - 1][1])]} b={[bx(PB, p[0]), by(PB, p[1])]} color={color} width={2} z={0.07} /> : null))}
      {pts.map((p, i) => (i <= upto ? <group key={i}><Dot p={[bx(PB, p[0]), by(PB, p[1])]} r={0.09} color={color} z={0.12} />{tag && <Label position={[bx(PB, p[0]) + 0.2, by(PB, p[1]) + 0.12, 0.2]} size={0.11} color={color}>{tag(i)}</Label>}</group> : null))}
    </group>
  );
}
function LoopPath() {
  const t = useSceneTime(), upto = Math.floor((t - 0.4) / 0.7);
  return (
    <group>
      <Axes b={PB} title="the two numbers of z, loop after loop" xl="first number" yl="second number" xt={TICKS} yt={TICKS} ts={0.11} />
      <Traj pts={LOOP.zs.slice(0, 7)} color={LC.loop} upto={upto} tag={(i) => (i < 5 ? String(i) : '')} />
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="z after each loop" times={[0.4, 1.1, 1.8, 2.5, 3.2, 3.9]} rows={rows(...[1, 2, 3, 4, 5, 6].map((k) => <>{k}: {sp(LC.loop, v4(LOOP.zs[k]))}</>))} />
    </group>
  );
}
function LoopFixed() {
  const t = useSceneTime(), x0 = -4.4, bw = 0.42;
  return (
    <group>
      <Label position={[-2.0, 1.82, 0.1]} size={0.14} color="#334155">how far z moved in each loop (largest change)</Label>
      {LOOP.delta.map((d, i) => {
        const h = Math.max(0.02, d * 3.0) * TT(t, 0.4 + i * 0.45, 1.1 + i * 0.45);
        return (
          <group key={i}>
            <R x={x0 + i * (bw + 0.2)} y={-1.1} w={bw} h={h} color={d <= 0.01 ? LC.rlt : LC.loop} opacity={0.85} z={0.03} />
            <Label position={[x0 + i * (bw + 0.2) + bw / 2, -1.35, 0.1]} size={0.12} color={C.slate}>{String(i + 1)}</Label>
            {t > 1.1 + i * 0.45 && <Label position={[x0 + i * (bw + 0.2) + bw / 2, -1.1 + h + 0.13, 0.1]} size={0.11} color="#0f172a">{d.toFixed(2)}</Label>}
          </group>
        );
      })}
      <Label position={[-2.0, -1.75, 0.1]} size={0.12} color={C.slate}>loop number; the answer stops changing, so extra loops add nothing</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="a fixed point" times={[0.6, 1.8, 3.0, 4.4]} rows={rows(
        <>loop 1 moved {sp(LC.loop, LOOP.delta[0].toFixed(2))}</>, <>loop 4 moved {sp(LC.loop, LOOP.delta[3].toFixed(2))}</>, <>loop {LOOP.settle} moved {sp(LC.rlt, LOOP.delta[LOOP.settle - 1].toFixed(2))}</>, <>z settles at {sp(LC.rlt, v4(LOOP.fixed))}</>)} />
    </group>
  );
}
function LoopSep() {
  const t = useSceneTime(), upto = Math.floor((t - 0.4) / 0.9);
  const c = LOOP.sepSt[2];
  return (
    <group>
      <Axes b={PB} title="same block three times vs three different blocks" xl="first number" yl="second number" xt={TICKS} yt={TICKS} ts={0.11} />
      <Traj pts={LOOP.zs.slice(0, 4)} color={LC.loop} upto={upto} />
      <Traj pts={LOOP.sep} color={LC.amb} upto={upto} />
      <StepCard position={[CARD, 0.3, 0]} tone="blue" title="three passes, two designs" times={[0.6, 1.8, 3.0, 4.2, 5.2]} rows={rows(
        <>{sp(LC.loop, 'shared W')}: {v4(LOOP.zs[1])}</>, <>  then {v4(LOOP.zs[2])}</>, <>  then {sp(LC.loop, v4(LOOP.zs[3]))}</>,
        <>{sp(LC.amb, 'W1, W2, W3')}: {sp(LC.amb, v4(c.z))}</>, <>ends differ: {sgn(c.z[0])} vs {sgn(LOOP.zs[3][0])}</>)} />
    </group>
  );
}
export function LoopMovie() {
  return (
    <CycleMovie<LpK> keys={['hand', 'path', 'fixed', 'sep']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'path' ? 7.0 : k === 'fixed' ? 8.0 : 7.4)}
      name={(k) => (k === 'hand' ? '1 loop 2 by hand' : k === 'path' ? '2 the path' : k === 'fixed' ? '3 settling down' : '4 shared vs separate')}
      cap={(k) => (k === 'hand' ? '1 · Multiply by W, add the word, squash with tanh' : k === 'path' ? '2 · Each loop moves z; the steps get shorter' : k === 'fixed' ? '3 · After about five loops z stops changing' : '4 · Three separate blocks end somewhere else')}
      render={(k) => (k === 'hand' ? <LoopHand /> : k === 'path' ? <LoopPath /> : k === 'fixed' ? <LoopFixed /> : <LoopSep />)} />
  );
}

/* ================= 6. adaptive halting ================= */
type HtK = 'hand' | 'mix' | 'all';
const HX = -4.8, HW = 6.2;
function HaltHand() {
  const t = useSceneTime(), s = HALT.sat, cols = [LC.loop, LC.vio, LC.rlt];
  let acc = 0;
  return (
    <group>
      <Label position={[-1.7, 1.82, 0.1]} size={0.14} color="#334155">the word "sat": stop when the running total of halting chances reaches 0.90</Label>
      <R x={HX} y={0.7} w={HW} h={0.5} color="#e2e8f0" z={0.02} />
      {s.weights.map((w, k) => {
        const x = HX + acc * HW, shown = t > 1.0 + k * 1.6;
        acc += w;
        return shown ? (
          <group key={k}>
            <R x={x} y={0.7} w={w * HW - 0.03} h={0.5} color={k === s.N - 1 ? LC.amb : cols[k]} opacity={0.85} z={0.04} />
            <Label position={[x + (w * HW) / 2, 0.95, 0.1]} size={0.13} color="#ffffff">{w.toFixed(2)}</Label>
            <Label position={[x + (w * HW) / 2, 0.45, 0.1]} size={0.12} color={C.slate}>{k === s.N - 1 ? 'rest R' : `step ${k + 1}`}</Label>
          </group>
        ) : null;
      })}
      <Seg a={[HX + HALT.thr * HW, 0.55]} b={[HX + HALT.thr * HW, 1.35]} color={LC.rnn} width={2} dashed />
      <Label position={[HX + HALT.thr * HW, 1.55, 0.1]} size={0.12} color={LC.rnn}>0.90</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="halting, by hand" times={[1.0, 2.6, 4.2, 5.4, 6.4, 7.4]} rows={rows(
        <>step 1: σ({sgn(s.logits[0])}) = {sp(cols[0], s.p[0].toFixed(2))}, total {s.cum[0].toFixed(2)}</>,
        <>step 2: σ({sgn(s.logits[1])}) = {sp(cols[1], s.p[1].toFixed(2))}, total {s.cum[1].toFixed(2)}</>,
        <>step 3: σ({sgn(s.logits[2])}) = {s.p[2].toFixed(2)}, total {s.cum[2].toFixed(2)}</>, <>1.08 ≥ 0.90: halt, N = {s.N}</>,
        <>R = 1 − ({s.p[0].toFixed(2)} + {s.p[1].toFixed(2)}) = {sp(LC.amb, s.R.toFixed(2))}</>, <>weights {s.weights.map((w) => w.toFixed(2)).join(', ')} add to 1</>)} />
    </group>
  );
}
function HaltMix() {
  const t = useSceneTime(), s = HALT.sat, cw = 0.7, x0 = -4.9, cols = [LC.loop, LC.vio, LC.rlt];
  return (
    <group>
      <Label position={[-2.4, 1.82, 0.1]} size={0.14} color="#334155">output = weight × state, added over the loops that ran</Label>
      {s.weights.map((w, k) => (
        <group key={k}>
          {t > 0.6 + k * 1.5 && <VecRow x={x0} y={1.2 - k * 0.55} v={HALT.mixTerms[k]} cw={cw} n={2} label={`${w.toFixed(2)} × z${k + 1}`} lc={cols[k]} />}
        </group>
      ))}
      <Seg a={[x0 - 0.1, -0.22]} b={[x0 + 1.5, -0.22]} color="#94a3b8" width={2} />
      {t > 5.2 && <VecRow x={x0} y={-0.75} v={HALT.mix} cw={cw} n={2} label="output" lc={LC.amb} />}
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="blend the three states" times={[0.8, 2.3, 3.8, 5.4]} rows={rows(
        <>0.18 × {v4(LOOP.zs[1])}</>, <>0.35 × {v4(LOOP.zs[2])}</>, <>0.47 × {v4(LOOP.zs[3])}</>,
        <>sum: {sp(LC.amb, v4(HALT.mix))}</>)} />
    </group>
  );
}
function HaltAll() {
  const t = useSceneTime(), x0 = -4.2, W = 5.2, cols = [LC.loop, LC.vio, LC.rlt, LC.tf, LC.rnn, '#0891b2', '#be185d'];
  return (
    <group>
      <Label position={[-2.0, 1.82, 0.1]} size={0.14} color="#334155">each word stops when it is ready</Label>
      {HALT.res.map((r, i) => {
        const y = 1.15 - i * 0.7;
        let acc = 0;
        return (
          <group key={r.w}>
            <Label position={[x0 - 0.1, y + 0.17, 0.1]} size={0.14} color={C.slate} anchorX="right">{r.w}</Label>
            {r.weights.map((w, k) => {
              const x = x0 + (acc * W) / 1.0;
              acc += w;
              return t > 0.5 + i * 1.4 + k * 0.25 ? <R key={k} x={x} y={y} w={Math.max(0.02, (w * W) / 1.0 - 0.03)} h={0.34} color={k === r.N - 1 ? LC.amb : cols[k % 7]} opacity={0.85} z={0.04} /> : null;
            })}
            {t > 0.5 + i * 1.4 + r.N * 0.25 && <Label position={[x0 + W + 0.15, y + 0.17, 0.1]} size={0.13} color="#0f172a" anchorX="left">{`N = ${r.N}`}</Label>}
          </group>
        );
      })}
      <Label position={[-2.0, -1.55, 0.1]} size={0.12} color={C.slate}>amber = the remainder R; hand-set halting logits, not a trained unit</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="amber" title="loops per word" times={[1.4, 2.8, 4.2, 5.6, 7.0]} rows={rows(
        ...HALT.res.map((r) => <>{r.w}: N = {sp(LC.amb, String(r.N))}</>), <>total {HALT.total} vs {HALT.res.length} × {Math.max(...HALT.res.map((r) => r.N))} = {HALT.res.length * Math.max(...HALT.res.map((r) => r.N))}</>)} />
    </group>
  );
}
export function HaltMovie() {
  return (
    <CycleMovie<HtK> keys={['hand', 'mix', 'all']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.2 : k === 'mix' ? 8.2 : 9.6)}
      name={(k) => (k === 'hand' ? '1 one word' : k === 'mix' ? '2 the blend' : '3 four words')}
      cap={(k) => (k === 'hand' ? '1 · Add halting chances until they pass 0.90' : k === 'mix' ? '2 · The output blends the states, weighted by those chances' : '3 · Easy words stop early, hard words keep looping')}
      render={(k) => (k === 'hand' ? <HaltHand /> : k === 'mix' ? <HaltMix /> : <HaltAll />)} />
  );
}

/* ================= 7. depth vs time ================= */
type AxK = 'hand' | 'grid';
function AxHand() {
  const t = useSceneTime(), { n, k } = AX, s = 0.38, x0 = -5.0;
  const nr = Math.max(0, Math.min(n, Math.floor((t - 0.5) / 0.28) + 1)), nl = Math.max(0, Math.min(k, Math.floor((t - 4.0) / 1.0) + 1));
  return (
    <group>
      <Label position={[-2.4, 1.82, 0.1]} size={0.14} color="#334155">8 words: where does the waiting happen?</Label>
      <Label position={[x0, 1.45, 0.1]} size={0.13} color={LC.rnn} anchorX="left">RNN: one word at a time</Label>
      {Array.from({ length: nr }, (_, i) => <Sq key={i} x={x0 + i * s} y={0.95} s={s} color={LC.rnn} text={String(i + 1)} />)}
      <Label position={[x0, 0.3, 0.1]} size={0.13} color={LC.loop} anchorX="left">looped block: all words together, 4 loops</Label>
      {Array.from({ length: n }, (_, i) => Array.from({ length: nl }, (_, j) => <Sq key={`${i}-${j}`} x={x0 + i * s} y={-0.2 - j * s} s={s} color={LC.loop} text={String(j + 1)} />))}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="8 words, 4 loops" times={[3.0, 3.8, 6.0, 7.0, 8.0]} rows={rows(
        <>RNN waits {sp(LC.rnn, String(AX.rnnSeq))} steps</>, <>and does {AX.rnnWork} evaluations</>, <>looped waits {sp(LC.loop, String(AX.loopSeq))} steps</>, <>and does 8 × 4 = {sp(LC.loop, String(AX.loopWork))}</>, 'words in a loop run side by side')} />
    </group>
  );
}
function AxGrid() {
  const t = useSceneTime(), cw = 0.8, ch = 0.75, n = 4, lp = 3;
  const panel = (x0: number, title: string, col: string, horiz: boolean, vert: boolean, at: number, count: string) => (
    <group>
      <Label position={[x0 + (n * cw) / 2 - 0.4, 1.95, 0.1]} size={0.13} color={col}>{title}</Label>
      {t > at && Array.from({ length: n }, (_, i) => Array.from({ length: lp }, (_, j) => <Dot key={`${i}${j}`} p={[x0 + i * cw, 1.4 - j * ch]} r={0.1} color={col} />))}
      {t > at + 0.6 && horiz && Array.from({ length: lp }, (_, j) => Array.from({ length: n - 1 }, (_, i) => <Arw key={`h${i}${j}`} a={[x0 + i * cw + 0.12, 1.4 - j * ch]} b={[x0 + (i + 1) * cw - 0.13, 1.4 - j * ch]} color={col} />))}
      {t > at + 0.6 && vert && Array.from({ length: n }, (_, i) => Array.from({ length: lp - 1 }, (_, j) => <Arw key={`v${i}${j}`} a={[x0 + i * cw, 1.4 - j * ch - 0.12]} b={[x0 + i * cw, 1.4 - (j + 1) * ch + 0.13]} color={col} />))}
      {t > at + 1.2 && <Label position={[x0 + (n * cw) / 2 - 0.4, -0.95, 0.1]} size={0.13} color={col}>{count}</Label>}
    </group>
  );
  return (
    <group>
      {panel(-5.0, 'over time (RNN)', LC.rnn, true, false, 0.4, 'chain to last word: 4')}
      {panel(-1.9, 'over depth (looped)', LC.loop, false, true, 3.0, 'chain to last word: 3')}
      {panel(1.3, 'both (RLT)', LC.rlt, true, true, 5.6, 'chain to last word: 12')}
      <Label position={[-1.6, -1.55, 0.1]} size={0.12} color={C.slate}>4 words (columns), 3 loops (rows); an arrow = must wait for it</Label>
    </group>
  );
}
export function DepthTimeMovie() {
  return (
    <CycleMovie<AxK> keys={['hand', 'grid']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.0 : 9.0)}
      name={(k) => (k === 'hand' ? '1 count the waiting' : '2 two directions')}
      cap={(k) => (k === 'hand' ? '1 · Looping is parallel over words; the RNN is not' : '2 · The chain runs along time, depth, or both')}
      render={(k) => (k === 'hand' ? <AxHand /> : <AxGrid />)} />
  );
}

/* ================= 8. memory across segments ================= */
type MmK = 'hand' | 'reach';
function MemHand() {
  const t = useSceneTime(), { S, T, hand } = MEM, s = 0.3, x0 = -5.2, keys = t > 3.2 ? MEM.handKeys : t > 1.2 ? MEM.handKeysNoMem : [];
  return (
    <group>
      <Label position={[-2.4, 1.82, 0.1]} size={0.14} color="#334155">16 words in segments of 4; word 5 asks "what can I see?"</Label>
      {Array.from({ length: T }, (_, i) => {
        const seg = Math.floor(i / S), see = keys.includes(i), mem = see && Math.floor(i / S) < Math.floor(hand / S);
        return (
          <group key={i}>
            <Sq x={x0 + i * s + seg * 0.2} y={0.9} s={s} color={i === hand ? LC.amb : mem ? LC.rlt : see ? LC.loop : '#cbd5e1'} text={String(i)} />
          </group>
        );
      })}
      {[0, 1, 2, 3].map((g) => <Label key={g} position={[x0 + (g * S + 1.5) * s + g * 0.2, 0.65, 0.1]} size={0.12} color={C.slate}>{`segment ${g + 1}`}</Label>)}
      {t > 3.2 && <Label position={[-2.4, 0.1, 0.1]} size={0.13} color={LC.rlt}>green = kept from the last segment (memory)</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="teal" title="what word 5 sees" times={[1.2, 3.2, 5.2, 6.4]} rows={rows(
        <>no memory: words 4, 5 = {sp(LC.rnn, String(MEM.handKeysNoMem.length))}</>, <>+ memory: words 0 to 3 = 4 more</>, <>with memory: {sp(LC.rlt, String(MEM.handKeys.length))} words</>, 'old states are only read, not retrained')} />
    </group>
  );
}
function MemReach() {
  const t = useSceneTime(), x0 = -4.6, W = 6.0, u = W / MEM.T;
  return (
    <group>
      <Label position={[-1.6, 1.82, 0.1]} size={0.14} color="#334155">how far back can the last word (15) learn from, with 1 to 3 layers?</Label>
      {MEM.byLayers.map((r, i) => {
        const y = 1.15 - i * 0.8, g = TT(t, 0.5 + i * 1.6, 1.4 + i * 1.6);
        return (
          <group key={r.l}>
            <Label position={[x0 - 0.1, y + 0.17, 0.1]} size={0.13} color={C.slate} anchorX="right">{`${r.l} layer${r.l > 1 ? 's' : ''}`}</Label>
            <R x={x0} y={y} w={W} h={0.34} color="#e2e8f0" z={0.02} />
            <R x={x0 + W - r.noMem * u * g} y={y} w={Math.max(0.01, r.noMem * u * g)} h={0.34} color={LC.rnn} opacity={0.8} z={0.04} />
            <R x={x0 + W - r.span * u * g} y={y + 0.09} w={Math.max(0.01, r.span * u * g)} h={0.16} color={LC.rlt} opacity={0.9} z={0.06} />
            {g > 0.95 && <Label position={[x0 + W + 0.12, y + 0.17, 0.1]} size={0.13} color="#0f172a" anchorX="left">{`${r.span} words`}</Label>}
          </group>
        );
      })}
      <Label position={[-1.6, -1.3, 0.1]} size={0.12} color={C.slate}>red = without memory (always 4), green = with memory of one segment</Label>
      <StepCard position={[CARD, 0.3, 0]} tone="teal" title="reach of the last word" times={[1.4, 3.0, 4.6, 5.8]} rows={rows(
        ...MEM.byLayers.map((r) => <>{r.l} layer{r.l > 1 ? 's' : ' '}: {sp(LC.rlt, `${r.span}`)} (was {r.noMem})</>), 'counted by following the links')} />
    </group>
  );
}
export function MemoryMovie() {
  return (
    <CycleMovie<MmK> keys={['hand', 'reach']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : 8.4)}
      name={(k) => (k === 'hand' ? '1 one word' : '2 how far back')}
      cap={(k) => (k === 'hand' ? '1 · Word 5 sees its own segment plus the saved one' : '2 · Each layer pushes the view one segment further back')}
      render={(k) => (k === 'hand' ? <MemHand /> : <MemReach />)} />
  );
}
