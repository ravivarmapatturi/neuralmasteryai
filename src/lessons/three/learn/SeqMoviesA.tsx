/**
 * Sequence-model story movies, part 1: why order matters, one RNN step by hand, the unrolled chain, backprop through time.
 * Every scene order is: the arithmetic on one concrete example, then the picture, then the general view. Numbers: seqStoryData.ts.
 */
import {
  Arr, Axes, COL, CX, Dot, Label, Mat, Mv, Node, Op, P, Poly, Pulse, R, RowHi, StepCard, Sym, Vec, WORD_COL, Word, fv, n2, sp, tt, useSceneTime, type Bx,
} from './SeqKit';
import { BACK, BAG, D0, DL_DY, HAND, LONG, RUN, RUN_SWAP, SCALES, SWAPPED, TARGET, U, W, WORDS, YHAT, score, type V } from './seqStoryData';

const wc = (w: string) => WORD_COL[WORDS.indexOf(w)];
const dotTerms = (M: V[], i: number, v: V) => M[i].map((m, j) => `${n2(m)}×${n2(v[j])}`).join(' + ');

/* ================= 1. order matters ================= */
type OrderK = 'bag' | 'read';
function BagScene() {
  const t = useSceneTime(), yA = 0.95, yB = -0.95;
  return (
    <group>
      <Label position={[-2.0, 1.65, 0.1]} size={0.14} color={COL.slate}>two sentences with the same five words</Label>
      {WORDS.map((w, i) => <Word key={w} x={P[i]} y={yA} label={w} color={wc(w)} />)}
      {SWAPPED.map((w, i) => <Word key={w + i} x={P[i]} y={yB} label={w} color={wc(w)} />)}
      <Label position={[1.2, yA, 0.1]} size={0.2} color={COL.ink}>A</Label>
      <Label position={[1.2, yB, 0.1]} size={0.2} color={COL.ink}>B</Label>
      {WORDS.map((w, i) => {
        const j = SWAPPED.indexOf(w), f = tt(t, 1.6 + i * 0.35, 2.2 + i * 0.35);
        return f > 0.02 ? <Arr key={w} a={[P[i], yA - 0.2]} b={[P[i] + (P[j] - P[i]) * f, yA - 0.2 + (yB + 0.2 - yA + 0.2) * f]} color={wc(w)} width={w === 'not' || w === 'good' ? 3 : 1.6} /> : null;
      })}
      {t > 4.6 && <Label position={[-2.0, -1.55, 0.12]} size={0.15} color={COL.red}>identical counts: the order is gone</Label>}
      <StepCard position={[CX, 0.25, 0]} tone="amber" title="bag of words: count each word" times={[0.5, 1.0, 3.4, 4.0, 5.0]} rows={[
        <>{'      '}{WORDS.join(' ')}</>,
        'A: the film was not good',
        <>{'A     '}{BAG(WORDS).map((c, i) => String(c).padEnd(WORDS[i].length + 1)).join('')}</>,
        <>{'B     '}{BAG(SWAPPED).map((c, i) => String(c).padEnd(WORDS[i].length + 1)).join('')}</>,
        <>{sp(COL.red, 'A and B look the same')}</>]} />
    </group>
  );
}
function ReadScene() {
  const t = useSceneTime(), rows: [typeof RUN, string[], number][] = [[RUN, WORDS, 1.45], [RUN_SWAP, SWAPPED, -0.35]];
  return (
    <group>
      {rows.map(([run, ws, y], r) => (
        <group key={r}>
          <Label position={[1.2, y, 0.1]} size={0.2} color={COL.ink}>{r ? 'B' : 'A'}</Label>
          {ws.map((w, i) => {
            const at = 0.8 + i * 0.95 + r * 0.0, on = t >= at;
            return (
              <group key={i}>
                <Word x={P[i]} y={y} label={w} color={wc(w)} />
                <Vec x={P[i] - 0.15} top={y - 0.28} v={run[i].h} color={undefined} show={on} />
                {i > 0 && on && <Arr a={[P[i - 1] + 0.2, y - 0.58]} b={[P[i] - 0.2, y - 0.58]} color={COL.blu} />}
              </group>
            );
          })}
          {t > 6.2 && <Label position={[-2.0, y - 0.98, 0.1]} size={0.14} color={r ? COL.grn : COL.red}>{`score after the last word: ${n2(score(run[4].h))}`}</Label>}
        </group>
      ))}
      <StepCard position={[CX, 0.25, 0]} tone="blue" title="same words, read in order" times={[0.6, 1.8, 3.0, 4.2, 5.4, 6.4]} rows={[
        'h = state after each word',
        <>{'A: the     '}{sp(COL.blu, fv(RUN[0].h))}</>,
        <>{'A: ... good '}{sp(COL.blu, fv(RUN[4].h))}</>,
        <>{'B: ... not  '}{sp(COL.org, fv(RUN_SWAP[4].h))}</>,
        <>{'score = −1.2·h1 + 0.9·h2'}</>,
        <>{'A '}{sp(COL.red, n2(score(RUN[4].h)))}{'   B '}{sp(COL.grn, n2(score(RUN_SWAP[4].h)))}</>]} />
    </group>
  );
}
export function OrderMovie() {
  return <Mv<OrderK> keys={['bag', 'read']} dur={{ bag: 7.4, read: 8.4 }}
    cap={{ bag: '1 · A bag of words cannot tell them apart', read: '2 · Reading in order ends in different states' }}
    names={{ bag: '1 bag of words', read: '2 reading in order' }} render={(k) => (k === 'bag' ? <BagScene /> : <ReadScene />)} />;
}

/* ================= 2. one RNN step ================= */
type StepK = 'hand' | 'cell';
const TC: Bx = { x0: -1.7, y0: -1.7, w: 2.9, h: 1.35, xr: [-2.5, 2.5], yr: [-1, 1] };
function StepHand() {
  const t = useSceneTime(), H = HAND, hi = t < 3.4 ? 0 : 1, show = t >= 1.2;
  const cs = 0.42, top = 1.55, top2 = 0.35;
  const tanhPts = Array.from({ length: 51 }, (_, i) => { const x = -2.5 + i * 0.1; return [x, Math.tanh(x)] as [number, number]; });
  const rows = [
    <>{'h(t−1) = '}{sp(COL.blu, fv(H.h0))}{'  ("the film was")'}</>,
    <>{'x(t) = "not" = '}{sp(COL.red, fv(H.x))}</>,
    `Wh1 = ${dotTerms(W, 0, H.h0)} = ${n2(H.wh[0])}`,
    `Ux1 = ${dotTerms(U, 0, H.x)} = ${n2(H.ux[0])}`,
    `z1 = ${n2(H.wh[0])} + ${n2(H.ux[0])} + 0.1 = ${n2(H.z[0])}`,
    <>{`h1 = tanh(${n2(H.z[0])}) = `}{sp(COL.org, n2(H.h[0]))}</>,
    `Wh2 = ${dotTerms(W, 1, H.h0)} = ${n2(H.wh[1])}`,
    `Ux2 = ${dotTerms(U, 1, H.x)} = ${n2(H.ux[1])}`,
    `z2 = ${n2(H.wh[1])} + ${n2(H.ux[1])} − 0.1 = ${n2(H.z[1])}`,
    <>{`h2 = tanh(${n2(H.z[1])}) = `}{sp(COL.org, n2(H.h[1]))}</>,
    <>{'h(t) = '}{sp(COL.org, fv(H.h))}{'  → next step'}</>];
  return (
    <group>
      <Mat x={-4.8} top={top} m={W} cs={cs} name="W" hi={show ? hi : undefined} />
      <Sym at={[-3.82, top - cs]}>×</Sym>
      <Vec x={-3.55} top={top} v={H.h0} cs={cs} name="h(t−1)" color="#dbeafe" />
      <Sym at={[-2.88, top - cs]}>+</Sym>
      <Mat x={-2.6} top={top} m={U} cs={cs} name="U" hi={show ? hi : undefined} />
      <Sym at={[-1.6, top - cs]}>×</Sym>
      <Vec x={-1.33} top={top} v={H.x} cs={cs} name="x(t)" color="#fee2e2" />
      <Sym at={[-0.66, top - cs]}>+</Sym>
      <Vec x={-0.39} top={top} v={[0.1, -0.1]} cs={cs} name="b" color="#f1f5f9" />
      {show && <RowHi x={-0.39} top={top} cs={cs} w={cs} i={hi} />}
      <Sym at={[-4.6, top2 - cs]}>=</Sym>
      <Vec x={-4.38} top={top2} v={H.z} cs={cs} name="z" rev={(t >= 2.4 ? 1 : 0) + (t >= 4.6 ? 1 : 0)} />
      <Sym at={[-3.45, top2 - cs]} size={0.15}>tanh →</Sym>
      <Vec x={-2.75} top={top2} v={H.h} cs={cs} name="h(t)" color="#ffedd5" rev={(t >= 2.9 ? 1 : 0) + (t >= 5.1 ? 1 : 0)} />
      <Axes b={TC} title="tanh squashes z into −1 … 1" xt={[-2, 0, 2]} yt={[-1, 0, 1]} ts={0.1}>
        <Poly b={TC} xy={tanhPts} color={COL.slate} width={2} />
        {t >= 2.9 && <Dot p={[TC.x0 + ((H.z[0] + 2.5) / 5) * TC.w, TC.y0 + ((H.h[0] + 1) / 2) * TC.h]} r={0.07} color={COL.blu} z={0.12} />}
        {t >= 5.1 && <Dot p={[TC.x0 + ((H.z[1] + 2.5) / 5) * TC.w, TC.y0 + ((H.h[1] + 1) / 2) * TC.h]} r={0.07} color={COL.org} z={0.12} />}
      </Axes>
      <Label position={[-3.3, -0.85, 0.1]} size={0.12} color={COL.slate}>row by row: each output unit</Label>
      <Label position={[-3.3, -1.05, 0.1]} size={0.12} color={COL.slate}>uses one row of W and of U</Label>
      <StepCard position={[CX, -0.1, 0]} tone="blue" title="one RNN step, by hand" times={[0.3, 0.8, 1.4, 1.9, 2.4, 2.9, 3.6, 4.1, 4.6, 5.1, 6.0]} rows={rows} />
    </group>
  );
}
function StepCell() {
  const t = useSceneTime(), H = HAND;
  const hw: [number, number][] = [[-4.3, 0.35], [-3.7, 0.35], [-2.65, 0.35]], xw: [number, number][] = [[-2.4, -1.3], [-2.4, -0.97], [-2.4, 0.18]], ow: [number, number][] = [[-2.2, 0.35], [-1.6, 0.35], [-0.45, 0.35]];
  return (
    <group>
      <Node x={-1.7} y={0.2} w={4.4} h={2.5} label="" color="#cbd5e1" fill="#f8fafc" z={0.01} />
      <Label position={[-0.5, 1.2, 0.1]} size={0.12} color={COL.slate}>the same cell at every step</Label>
      <Vec x={-4.85} top={0.65} v={H.h0} name="h(t−1)" color="#dbeafe" />
      <Wire2 pts={hw} />
      <Node x={-3.2} y={0.35} w={0.5} h={0.34} label="W" color={COL.blu} />
      <Vec x={-2.55} top={-1.3} v={H.x} name="x(t)" color="#fee2e2" />
      <Wire2 pts={xw} />
      <Node x={-2.4} y={-0.62} w={0.5} h={0.34} label="U" color={COL.red} />
      <Op x={-2.4} y={0.35} label="+" />
      <Arr a={[-2.4, 1.05]} b={[-2.4, 0.55]} color={COL.slate} />
      <Label position={[-2.0, 0.95, 0.1]} size={0.12} color={COL.slate}>b</Label>
      <Wire2 pts={ow} />
      <Node x={-1.15} y={0.35} w={0.62} h={0.34} label="tanh" color={COL.org} size={0.13} />
      <Arr a={[-0.8, 0.35]} b={[0.05, 0.35]} color={COL.org} />
      <Vec x={0.1} top={0.65} v={H.h} name="h(t)" color="#ffedd5" show={t >= 5.4} />
      {t >= 5.8 && <Label position={[0.3, -0.25, 0.1]} size={0.12} color={COL.org} anchorX="center">to the next step</Label>}
      <Pulse pts={[...hw, [-2.4, 0.35]]} f={tt(t, 0.6, 2.2)} color={COL.blu} />
      <Pulse pts={xw} f={tt(t, 1.0, 2.6)} color={COL.red} />
      <Pulse pts={[[-2.4, 0.35], [-1.5, 0.35], [-0.8, 0.35]]} f={tt(t, 3.0, 4.2)} color={COL.slate} />
      <Pulse pts={[[-0.8, 0.35], [0.05, 0.35]]} f={tt(t, 4.4, 5.4)} color={COL.org} />
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="the same step, drawn" times={[0.5, 1.5, 3.0, 4.4, 5.6, 6.2]} rows={[
        'two inputs come in:',
        'last state and this word',
        'W and U weigh them, b shifts',
        'tanh squashes to −1 … 1',
        <>{'the result is '}{sp(COL.org, 'both')}{' the output'}</>,
        'and the next step’s input']} />
    </group>
  );
}
function Wire2({ pts }: { pts: [number, number][] }) { return <Arr a={pts[pts.length - 2]} b={pts[pts.length - 1]} color={COL.slate} />; }
export function RnnStepMovie() {
  return <Mv<StepK> keys={['hand', 'cell']} dur={{ hand: 8.4, cell: 7.4 }}
    cap={{ hand: '1 · One step by hand, row by row', cell: '2 · The same step as a cell' }}
    names={{ hand: '1 one step by hand', cell: '2 the cell' }} render={(k) => (k === 'hand' ? <StepHand /> : <StepCell />)} />;
}

/* ================= 3. unrolled ================= */
type UnK = 'loop' | 'run' | 'share';
const CY = -0.35;
function Chain({ upto, t0 = 0.6, gap = 1.5, showH = true, tone = '#ccfbf1', edge = COL.teal }: { upto?: number; t0?: number; gap?: number; showH?: boolean; tone?: string; edge?: string }) {
  const t = useSceneTime();
  return (
    <group>
      {WORDS.map((w, i) => {
        const at = t0 + i * gap, on = upto === undefined ? t >= at : i <= upto;
        return (
          <group key={w}>
            <Word x={P[i]} y={-1.55} label={w} color={wc(w)} />
            <Arr a={[P[i], -1.37]} b={[P[i], CY - 0.28]} color={COL.red} width={on ? 2.6 : 1.2} />
            <Node x={P[i]} y={CY} w={0.7} h={0.55} label="RNN" color={on ? edge : '#cbd5e1'} fill={on ? tone : '#f8fafc'} size={0.15} />
            {i < 4 && <Arr a={[P[i] + 0.35, CY]} b={[P[i + 1] - 0.35, CY]} color={on ? COL.blu : '#cbd5e1'} width={on ? 2.6 : 1.2} />}
            {showH && <Vec x={P[i] - 0.15} top={1.15} v={RUN[i].h} show={t >= at + 0.5 && on} />}
            {showH && on && t >= at + 0.5 && <Arr a={[P[i], CY + 0.28]} b={[P[i], 0.58]} color={COL.org} width={2} />}
          </group>
        );
      })}
    </group>
  );
}
function UnLoop() {
  const t = useSceneTime(), out = tt(t, 2.6, 4.2), cx = -2.0;
  return (
    <group>
      <Label position={[-2.0, 1.55, 0.1]} size={0.14} color={COL.slate}>the same cell, read in two ways</Label>
      <Node x={cx} y={0} w={0.9} h={0.6} label="RNN" color={COL.teal} fill="#ccfbf1" size={0.17} />
      <Arr a={[cx + 0.45, 0]} b={[cx + 0.85, 0]} color={COL.slate} width={2} />
      <Arr a={[cx + 0.85, 0]} b={[cx + 0.85, 0.7]} color={COL.slate} width={2} />
      <Arr a={[cx + 0.85, 0.7]} b={[cx - 0.85, 0.7]} color={COL.blu} width={2.6} />
      <Arr a={[cx - 0.85, 0.7]} b={[cx - 0.85, 0]} color={COL.blu} width={2.6} />
      <Arr a={[cx - 0.85, 0]} b={[cx - 0.47, 0]} color={COL.blu} width={2.6} />
      <Label position={[cx, 0.95, 0.1]} size={0.13} color={COL.blu}>h goes round the loop</Label>
      {out > 0.02 && <group>
        <Label position={[-2.0, -0.95, 0.1]} size={0.15} color={COL.ink}>unrolled: one copy per word, the arrow becomes the next copy</Label>
        {WORDS.map((w, i) => <Node key={w} x={P[i]} y={-1.5} w={0.7} h={0.5} label="RNN" color={COL.teal} fill="#ccfbf1" size={0.14} op={out} />)}
        {WORDS.slice(0, 4).map((w, i) => <Arr key={w} a={[P[i] + 0.35, -1.5]} b={[P[i + 1] - 0.35, -1.5]} color={COL.blu} width={2.4} />)}
      </group>}
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="a loop is a chain" times={[0.4, 1.4, 2.6, 4.0, 5.0]} rows={[
        'one cell with a loop',
        'h goes in again next step',
        'draw one copy per word:',
        'the loop becomes a chain',
        'no new idea, only a drawing']} />
    </group>
  );
}
function UnRun() {
  const t = useSceneTime();
  const f = RUN[4].h;
  return (
    <group>
      <Chain />
      {t > 8.0 && <Label position={[-2.0, 1.75, 0.1]} size={0.15} color={COL.red}>{`last state → score ${n2(score(f))}`}</Label>}
      <StepCard position={[CX, 0.3, 0]} tone="teal" title="state after each word" times={[1.1, 2.6, 4.1, 5.6, 7.1, 8.2, 8.8]} rows={WORDS.map((w, i) => <>{w.padEnd(5)}{sp(COL.org, fv(RUN[i].h))}</>).concat([<>{'score = '}{sp(COL.red, `−1.2×${n2(f[0])} + 0.9×${n2(f[1])}`)}</>, <>{'      = '}{sp(COL.red, n2(score(f)))}</>])} />
    </group>
  );
}
function UnShare() {
  const t = useSceneTime();
  return (
    <group>
      <Chain upto={4} showH={false} tone="#ccfbf1" />
      <Node x={-2.0} y={1.2} w={2.6} h={0.42} label="W, U, b : 10 numbers" color={COL.vio} fill="#ede9fe" size={0.14} />
      {WORDS.map((w, i) => (t >= 0.8 + i * 0.5 ? <Arr key={w} a={[-2.0 + (P[i] + 2.0) * 0.3, 0.98]} b={[P[i], CY + 0.3]} color={COL.vio} width={1.6} /> : null))}
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="one set of weights" times={[0.5, 1.5, 2.6, 3.6, 4.6, 5.6]} rows={[
        'W: 2×2 = 4 numbers',
        'U: 2×2 = 4, b: 2',
        <>{'total '}{sp(COL.vio, '10')}</>,
        'a 5-word sentence: 10',
        'a 500-word text: still 10',
        'only the state h changes']} />
    </group>
  );
}
export function UnrollMovie() {
  return <Mv<UnK> keys={['loop', 'run', 'share']} dur={{ loop: 6.4, run: 10, share: 7.2 }}
    cap={{ loop: '1 · A loop is the same as a chain of copies', run: '2 · The state is carried from word to word', share: '3 · Every copy is the same cell: shared weights' }}
    names={{ loop: '1 loop = chain', run: '2 carry the state', share: '3 shared weights' }} render={(k) => (k === 'loop' ? <UnLoop /> : k === 'run' ? <UnRun /> : <UnShare />)} />;
}

/* ================= 4. backprop through time ================= */
type BpK = 'hand' | 'bars' | 'scale';
function BackChain({ k = 5, active = 0 }: { k?: number; active?: number }) {
  return (
    <group>
      {WORDS.map((w, i) => (
        <group key={w}>
          <Word x={P[i]} y={-1.55} label={w} color={wc(w)} />
          <Node x={P[i]} y={CY + 0.25} w={0.7} h={0.5} label="RNN" color={COL.teal} fill="#ccfbf1" size={0.14} />
          {i < 4 && <Arr a={[P[i + 1] - 0.35, CY + 0.25]} b={[P[i] + 0.35, CY + 0.25]} color={i >= 4 - active ? COL.org : '#cbd5e1'} width={i >= 4 - active ? 3 : 1.2} />}
        </group>
      ))}
      <Node x={1.2} y={CY + 0.25} w={0.55} h={0.5} label="loss" color={COL.red} fill="#fee2e2" size={0.14} />
      <Arr a={[1.2 - 0.28, CY + 0.25]} b={[P[4] + 0.36, CY + 0.25]} color={k > 0 ? COL.org : '#cbd5e1'} width={3} />
    </group>
  );
}
function BpHand() {
  const t = useSceneTime(), B0 = BACK[0], B1 = BACK[1];
  const tp = [0.4, 0.9, 1.4, 2.2, 3.2, 4.0, 4.8, 5.4, 6.4];
  return (
    <group>
      <BackChain active={t >= 4.6 ? 1 : 0} />
      <Vec x={P[4] - 0.15} top={-0.58} v={D0} name="δ5" color="#ffedd5" show={t >= 2.4} />
      <Vec x={P[3] - 0.15} top={-0.58} v={B1.d} name="δ4" color="#ffedd5" show={t >= 5.8} />
      {t >= 3.4 && <Label position={[P[4] + 0.05, 0.75, 0.1]} size={0.12} color={COL.slate}>{`× slope ${fv(B0.gate)}`}</Label>}
      <Label position={[-2.0, 1.55, 0.1]} size={0.14} color={COL.slate}>the error goes back one step at a time</Label>
      <StepCard position={[CX, 0.35, 0]} tone="amber" title="one step back, by hand" times={tp} rows={[
        `ŷ = ${n2(YHAT)}, target y = ${n2(TARGET)}`,
        `dL/dŷ = ŷ − y = ${n2(DL_DY)}`,
        <>{`δ5 = ${n2(DL_DY)} × (−1.2, 0.9)`}</>,
        <>{'   = '}{sp(COL.org, fv(D0))}</>,
        `tanh slope 1 − h² = ${fv(B0.gate)}`,
        `δ5 × slope = ${fv(B0.pre)}`,
        `δ4 row1 = ${[0, 1].map((j) => `${n2(W[j][0])}×${n2(B0.pre[j])}`).join(' + ')}`,
        `δ4 row2 = ${[0, 1].map((j) => `${n2(W[j][1])}×${n2(B0.pre[j])}`).join(' + ')}`,
        <>{'δ4 = '}{sp(COL.org, fv(B1.d))}{'  (Wᵀ times it)'}</>]} />
    </group>
  );
}
function BpBars() {
  const t = useSceneTime(), base = -1.3, sc = 0.55;
  return (
    <group>
      <BackChain active={4} />
      {BACK.map((b, k) => {
        const i = 4 - k, f = tt(t, 0.6 + k * 1.2, 1.5 + k * 1.2);
        return (
          <group key={k}>
            {f > 0.02 && <group>
              <R x={P[i] - 0.16} y={base} w={0.32} h={Math.min(1.3, b.norm * sc) * f} color={COL.org} opacity={0.75} z={0.08} />
              {f > 0.9 && <Label position={[P[i], base + Math.min(1.3, b.norm * sc) + 0.14, 0.1]} size={0.13} color={COL.org}>{n2(b.norm)}</Label>}
            </group>}
          </group>
        );
      })}
      <Label position={[-2.0, 1.55, 0.1]} size={0.14} color={COL.slate}>size of the learning signal reaching each word</Label>
      <StepCard position={[CX, 0.3, 0]} tone="amber" title="signal size |δ| at each word" times={[0.9, 2.1, 3.3, 4.5, 5.7, 6.8]} rows={[
        ...BACK.map((b, k) => <>{WORDS[4 - k].padEnd(5)}{sp(COL.org, n2(b.norm))}{k ? `   ×${(b.norm / BACK[k - 1].norm).toFixed(2)}` : ''}</>),
        <>{'first word gets '}{sp(COL.red, `${(100 * BACK[4].norm / BACK[0].norm).toFixed(1)}%`)}</>]} />
    </group>
  );
}
const LB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 29], yr: [-17, 1] };
function BpScale() {
  const t = useSceneTime(), n = Math.floor(29 * tt(t, 0.4, 7.2)), cols = [COL.blu, COL.org, COL.grn];
  return (
    <group>
      <Axes b={LB} title="signal size, steps back (log10 scale)" xl="steps back from the end" xt={[0, 10, 20, 29]} yt={[-15, -10, -5, 0]} ts={0.11}>
        {LONG.map((l, i) => <Poly key={i} b={LB} xy={l.norms.slice(0, n + 1).map((v, j) => [j, Math.max(-17, Math.log10(Math.max(v, 1e-17)))] as [number, number])} color={cols[i]} width={2.6} />)}
      </Axes>
      <StepCard position={[CX, 0.35, 0]} tone="amber" title="30 words back, three sizes of W" times={[0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6]} rows={[
        'start: |δ| = 1 at the end',
        ...LONG.map((l, i) => <>{sp(cols[i], `W × ${SCALES[i]}`.padEnd(8))}{' 10 back '}{l.norms[10].toExponential(0)}</>),
        ...LONG.map((l, i) => <>{sp(cols[i], `W × ${SCALES[i]}`.padEnd(8))}{' 29 back '}{l.norms[29].toExponential(0)}</>)]} />
    </group>
  );
}
export function BpttMovie() {
  return <Mv<BpK> keys={['hand', 'bars', 'scale']} dur={{ hand: 8, bars: 8.4, scale: 8.4 }}
    cap={{ hand: '1 · One step back: tanh slope, then Wᵀ', bars: '2 · A few steps back, little is left', scale: '3 · The fade over 30 words, three sizes of W' }}
    names={{ hand: '1 one step back', bars: '2 it shrinks', scale: '3 30 steps, 3 sizes' }} render={(k) => (k === 'hand' ? <BpHand /> : k === 'bars' ? <BpBars /> : <BpScale />)} />;
}
