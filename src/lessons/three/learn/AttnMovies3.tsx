/**
 * Attention story movies, part 3: the feed-forward network, the stacked block, encoder / decoder families, next-token
 * prediction and the cost of attention with the KV cache. Arithmetic on one word first, then the picture, then the general view.
 */
import { Outline } from './LossKit';
import { Axes, BarTable, CAM, C, CycleMovie, Grid, Label, Poly, R, StepCard, VecRow, ease, rows, seg, seqCol, sgn, sp, useSceneTime, v4, type Bx } from './AttnKit';
import { CARD } from './AttnMovies1';
import {
  A_ALL, A_MASKED, CROSS, CROSS_HAND_I, DEC_Q, DEC_TOK, FFN, KV_BYTES_PER_TOKEN, KV_CTX, LN1, LN2, MHA_OUT, MODELS, NBLOCKS, NEXT, NEXT_STEPS, QI, RES1, RES2, STACK, TOK, TOK_COL, VOCAB, W1, X, cells, gb, proj, termsOf,
} from './attnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const nCells = (t: number, a: number, gap: number, max: number) => Math.max(0, Math.min(max, Math.floor((t - a) / gap) + 1));
const big = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(n >= 1e11 ? 0 : 1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)}M` : n.toLocaleString('en-US'));
const reluFill = (v: number) => (v > 0 ? seqCol(v / 2, C.grn) : '#e2e8f0');

/* ================= 10. feed-forward ================= */
type FfK = 'hand' | 'tokens' | 'size';
function FfnHand() {
  const t = useSceneTime(), h = LN1[QI].out, F = FFN[QI], x0 = -5.0, cw = 0.62, ch = 0.4, zeros = F.u.filter((v) => v <= 0).length;
  return (
    <group>
      <VecRow x={x0} y={1.95} v={h} cw={cw} ch={ch} label="h (sat)" lc={C.teal} />
      {t > 1.4 && <VecRow x={x0} y={1.05} v={F.u} cw={cw} ch={ch} n={nCells(t, 1.4, 0.35, 8)} label="u = h W1" lc={C.slate} />}
      {t > 4.8 && <VecRow x={x0} y={0.15} v={F.a} cw={cw} ch={ch} n={nCells(t, 4.8, 0.2, 8)} label="ReLU(u)" lc={C.grn} fill={reluFill} />}
      {t > 6.4 && <VecRow x={x0} y={-0.75} v={F.f} cw={cw} ch={ch} n={nCells(t, 6.4, 0.35, 4)} label="f = a W2" lc={C.org} />}
      {t > 8.6 && <VecRow x={x0} y={-1.65} v={LN2[QI].out} cw={cw} ch={ch} n={nCells(t, 8.6, 0.35, 4)} label="LN(h + f)" lc={C.teal} />}
      {t > 1.4 && <Label position={[x0 + 8 * cw + 0.15, 1.25, 0.1]} size={0.13} color={C.slate} anchorX="left">8 numbers: wider</Label>}
      {t > 4.8 && <Label position={[x0 + 8 * cw + 0.15, 0.35, 0.1]} size={0.13} color={C.grn} anchorX="left">negatives → 0</Label>}
      <StepCard position={[CARD, 0.2, 0]} tone="green" title="feed-forward on one word" times={[0.4, 1.4, 2.8, 4.2, 5.2, 6.6, 8.8]} rows={rows(
        <>h = {sp(C.teal, v4(h))}</>, <>u1: {termsOf(h, W1, 0).map(sgn).join(' ')} = {sp(C.slate, sgn(F.u[0]))}</>, <>u2: {termsOf(h, W1, 1).map(sgn).join(' ')} = {sp(C.slate, sgn(F.u[1]))}</>,
        <>u3 … u8 the same way (see bars)</>, <>ReLU: {zeros} of 8 become 0</>, <>f = Σ a_j · (row j of W2)</>, <>{'  = '}{sp(C.org, v4(F.f))}</>)} />
    </group>
  );
}
function FfnTokens() {
  const t = useSceneTime(), ch = 0.44, y0 = 1.35;
  const part = (a: number) => (i: number) => t > a + i * 0.5;
  const outs = FFN.map((f) => f.f);
  return (
    <group>
      <Grid x={-5.5} y={y0} m={LN1.map((l) => l.out)} cw={0.5} ch={ch} rows={TOK} rowCols={TOK_COL} show={part(0.3)} title="h (in)" hiRow={QI} size={0.11} />
      {t > 2.0 && <Label position={[-2.95, y0 - 2 * ch, 0.1]} size={0.13} color={C.slate}>W1 →</Label>}
      <Grid x={-2.5} y={y0} m={FFN.map((f) => f.a)} cw={0.3} ch={ch} noText color={reluFill} show={part(2.2)} title="after ReLU: 8 units" hiRow={t > 4.5 ? QI : undefined} />
      {t > 4.4 && <Label position={[0.3, y0 - 2 * ch, 0.1]} size={0.13} color={C.slate}>W2 →</Label>}
      <Grid x={0.75} y={y0} m={outs} cw={0.5} ch={ch} show={part(4.6)} title="f (out)" titleColor={C.org} hiRow={t > 6.4 ? QI : undefined} size={0.11} />
      <StepCard position={[CARD, 0.4, 0]} tone="green" title="each word on its own" times={[0.6, 2.4, 4.4, 6.2]} rows={rows(
        'the same W1 and W2 for every word', 'no word looks at another here', 'attention moves information between', 'words; this step thinks about one')} />
    </group>
  );
}
function FfnSize() {
  const t = useSceneTime(), g = MODELS[1], bars = [{ name: 'this page: hidden = 2d, d = 4', a: 64, f: 64 }, { name: `real: hidden = 4d, GPT-2 small d = ${g.width}`, a: 4 * g.width * g.width, f: 8 * g.width * g.width }];
  return (
    <group>
      {bars.map((b, k) => {
        const y = 1.1 - k * 1.5, w = 6.4, grow = T(t, 0.4 + k * 2.6, 1.8 + k * 2.6), tot = b.a + b.f, aw = (b.a / tot) * w * grow, fw = (b.f / tot) * w * grow;
        return (
          <group key={k}>
            <Label position={[-5.2, y + 0.75, 0.1]} size={0.14} color="#334155" anchorX="left">{b.name}</Label>
            <R x={-5.2} y={y} w={aw} h={0.6} color={C.blu} opacity={0.75} z={0.03} />
            <R x={-5.2 + aw} y={y} w={fw} h={0.6} color={C.grn} opacity={0.75} z={0.03} />
            {grow > 0.95 && <Label position={[-5.2 + aw / 2, y + 0.3, 0.1]} size={0.14} color="#ffffff">{`attention ${big(b.a)}`}</Label>}
            {grow > 0.95 && <Label position={[-5.2 + aw + fw / 2, y + 0.3, 0.1]} size={0.14} color="#ffffff">{`feed-forward ${big(b.f)}`}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="green" title="where the weights sit" times={[0.6, 1.8, 3.2, 5.0, 6.0]} rows={rows(
        'attention: W_Q, W_K, W_V, W_O', <>{'  '}4 matrices d × d = {sp(C.blu, '4d²')}</>, <>feed-forward: d×4d and 4d×d = {sp(C.grn, '8d²')}</>, 'so two thirds of a real block is', 'feed-forward weights')} />
    </group>
  );
}
export function FfnMovie() {
  return (
    <CycleMovie<FfK> keys={['hand', 'tokens', 'size']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.2 : k === 'tokens' ? 8.2 : 8.0)}
      name={(k) => (k === 'hand' ? '1 one word by hand' : k === 'tokens' ? '2 all four words' : '3 how big it is')}
      cap={(k) => (k === 'hand' ? '1 · Widen to 8, cut negatives, shrink back to 4' : k === 'tokens' ? '2 · Same two matrices for every word' : '3 · Most of a block\'s weights are feed-forward')}
      render={(k) => (k === 'hand' ? <FfnHand /> : k === 'tokens' ? <FfnTokens /> : <FfnSize />)} />
  );
}

/* ================= 11. the block, stacked ================= */
type StK = 'hand' | 'layers' | 'sizes';
function StackHand() {
  const t = useSceneTime(), x0 = -3.6, cw = 0.66, ch = 0.4;
  const st = [
    { l: 'x  (input)', v: X[QI], c: C.slate, note: '' },
    { l: 'r1 = x + o', v: RES1[QI], c: C.teal, note: 'attention, then add x back' },
    { l: 'h = LN(r1)', v: LN1[QI].out, c: C.teal, note: 'layer norm' },
    { l: 'r2 = h + f', v: RES2[QI], c: C.grn, note: 'feed-forward, then add h back' },
    { l: 'y = LN(r2)', v: LN2[QI].out, c: C.org, note: 'layer norm: the block\'s output' },
  ];
  return (
    <group>
      {st.map((s, k) => {
        const y = 1.95 - k * 0.9, a = 0.4 + k * 1.7;
        return t > a ? (
          <group key={k}>
            <VecRow x={x0} y={y} v={s.v} cw={cw} ch={ch} n={nCells(t, a, 0.2, 4)} label={s.l} lc={s.c} />
            {s.note && <Label position={[x0 + 4 * cw + 0.25, y + 0.5, 0.1]} size={0.13} color={C.slate} anchorX="left">{`↑ ${s.note}`}</Label>}
          </group>
        ) : null;
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="one block on the word sat" times={[0.6, 2.3, 4.0, 5.7, 7.4, 8.4]} rows={rows(
        <>x = {sp(C.slate, v4(X[QI]))}</>, <>o = {sp(C.teal, v4(MHA_OUT[QI]))}</>, <>h = LN(x + o) {sp(C.teal, v4(LN1[QI].out))}</>, <>f = {sp(C.grn, v4(FFN[QI].f))}</>, <>y = LN(h + f) {sp(C.org, v4(LN2[QI].out))}</>, 'y goes into the next block')} />
    </group>
  );
}
function StackLayers() {
  const t = useSceneTime(), S = STACK(), cw = 0.36, ch = 0.3, names = ['input X', 'after block 1', 'after block 2', 'after block 3'];
  return (
    <group>
      {S.xs.map((m, k) => (
        <group key={k}>
          <Grid x={-4.9 + k * 1.95} y={1.7} m={m} cw={cw} ch={ch} noText show={(i) => t > 0.3 + k * 1.6 + i * 0.2} rows={k === 0 ? TOK : undefined} rowCols={TOK_COL} title={names[k]} />
          {k > 0 && <Grid x={-4.9 + k * 1.95} y={-0.1} m={S.atts[k - 1]} cw={cw} ch={ch} noText color={(v) => seqCol(v)} show={(i) => t > 0.9 + k * 1.6 + i * 0.2} title={`block ${k} attention`} />}
        </group>
      ))}
      <Label position={[-5.0, -1.6, 0.1]} size={0.13} color={C.slate} anchorX="left">block 1 has hand-set weights; blocks 2 and 3 are random here (learned in real models)</Label>
      <StepCard position={[CARD, 0.4, 0]} tone="slate" title="the word sat, block by block" times={[0.6, 2.2, 3.8, 5.4, 7.0]} rows={rows(
        <>input {sp(C.slate, v4(S.xs[0][QI]))}</>, ...[1, 2, 3].map((k) => <>block {k} {sp(C.org, v4(S.xs[k][QI]))}</>), `the same block shape, ${NBLOCKS} times`)} />
    </group>
  );
}
function StackSizes() {
  const t = useSceneTime(), tot = MODELS.map((m) => m.attn + m.ffn), mx = Math.log10(Math.max(...tot));
  return (
    <group>
      <Label position={[-1.6, 1.95, 0.1]} size={0.14} color="#334155">weights in the blocks (log scale: each tick is 10 times more)</Label>
      {MODELS.map((m, k) => {
        const y = 1.3 - k * 0.8, w = (Math.log10(tot[k]) / mx) * 4.3 * T(t, 0.4 + k * 1.2, 1.6 + k * 1.2);
        return (
          <group key={m.name}>
            <Label position={[-2.7, y + 0.2, 0.1]} size={0.14} color="#334155" anchorX="right">{m.name}</Label>
            <R x={-2.6} y={y} w={w} h={0.4} color={[C.slate, C.blu, C.vio, C.org][k]} opacity={0.75} z={0.03} />
            {t > 1.6 + k * 1.2 && <Label position={[-2.6 + w + 0.1, y + 0.2, 0.1]} size={0.14} color="#0f172a" anchorX="left">{big(tot[k])}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="size ≈ 12 × layers × width²" times={[0.6, 2.0, 3.2, 4.4, 5.6]} rows={rows(
        ...MODELS.map((m, k) => <>{m.layers}×{m.width}² → {sp([C.slate, C.blu, C.vio, C.org][k], big(tot[k]))}</>), 'attention 4d² + feed-forward 8d²')} />
    </group>
  );
}
export function StackMovie() {
  return (
    <CycleMovie<StK> keys={['hand', 'layers', 'sizes']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 10.2 : k === 'layers' ? 8.6 : 8.0)}
      name={(k) => (k === 'hand' ? '1 one block by hand' : k === 'layers' ? '2 three blocks' : '3 real sizes')}
      cap={(k) => (k === 'hand' ? '1 · The whole block on "sat", vector by vector' : k === 'layers' ? '2 · Stack the block: vectors are rewritten each time' : '3 · Real models: the same block, many times, wider')}
      render={(k) => (k === 'hand' ? <StackHand /> : k === 'layers' ? <StackLayers /> : <StackSizes />)} />
  );
}

/* ================= 12. encoder, decoder, cross-attention ================= */
type FmK = 'hand' | 'masks' | 'families';
function FamHand() {
  const t = useSceneTime(), i = CROSS_HAND_I, h = CROSS[i], n = t > 6.2 ? 4 : t > 4.4 ? 3 : t > 2.6 ? 2 : t > 1.0 ? 1 : 0;
  return (
    <group>
      <VecRow x={-4.6} y={1.85} v={DEC_Q[i]} cw={0.62} ch={0.36} label="q (chat)" lc={C.vio} />
      <Label position={[-1.8, 2.03, 0.1]} size={0.13} color={C.vio} anchorX="left">from the decoder (the French being written)</Label>
      <Label position={[-4.6, 1.42, 0.1]} size={0.13} color={C.blu} anchorX="left">keys and values: from the encoder (the English sentence), table below</Label>
      <BarTable x={-4.6} y={1.0} rows={TOK} rowCols={TOK_COL} n={n} cw={1.5} ch={0.46} stages={[
        { head: 'score s', vals: h.s, max: 6, color: C.vio }, { head: 's ÷ 2', vals: h.sc, max: 6, color: C.blu },
        { head: 'e^x', vals: h.ex, max: 8, color: C.org, text: (v) => v.toFixed(2) }, { head: `÷ ${h.sum} = weight`, vals: h.w, max: 1, color: C.grn, text: (v) => v.toFixed(2) },
      ]} />
      {t > 7.4 && <VecRow x={-3.0} y={-1.25} v={h.out} cw={0.62} ch={0.36} label="out" lc={C.org} n={nCells(t, 7.4, 0.3, 4)} />}
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title='cross-attention for "chat"' times={[0.6, 1.4, 4.4, 6.4, 7.6, 9.0]} rows={rows(
        <>q = {sp(C.vio, v4(DEC_Q[i]))}</>, <>s/2 = {sp(C.blu, v4(h.sc))}</>, <>(s = q · k of each English word)</>, <>w = {sp(C.grn, v4(h.w))}</>, <>out = Σ w · v {sp(C.org, v4(h.out))}</>, 'most weight on cat: chat = cat')} />
    </group>
  );
}
function FamMasks() {
  const t = useSceneTime(), cw = 0.5, ch = 0.44, y0 = 1.3, part = (a: number) => (i: number) => t > a + i * 0.3;
  return (
    <group>
      <Grid x={-5.9} y={y0} m={A_ALL} cw={cw} ch={ch} color={(v) => seqCol(v)} fmt={(v) => v.toFixed(2)} rows={TOK} rowCols={TOK_COL} cols={TOK} colCols={TOK_COL} show={part(0.3)} title="encoder: sees all" titleColor={C.blu} />
      <Grid x={-3.2} y={y0} m={A_MASKED} cw={cw} ch={ch} color={(v) => seqCol(v, C.grn)} fmt={(v) => v.toFixed(2)} cols={TOK} colCols={TOK_COL} mask={(i, j) => j > i} show={part(2.4)} title="decoder: past only" titleColor={C.grn} />
      <Grid x={-0.4} y={y0} m={CROSS.map((r) => r.w)} cw={cw} ch={ch} color={(v) => seqCol(v, C.vio)} fmt={(v) => v.toFixed(2)} rows={DEC_TOK} rowCols={DEC_TOK.map(() => C.vio)} cols={TOK} colCols={TOK_COL} show={part(4.6)} title="cross: French asks English" titleColor={C.vio} />
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="the same softmax, three masks" times={[0.6, 2.6, 4.8, 6.6]} rows={rows(
        <>{sp(C.blu, 'encoder')} no mask (BERT)</>, <>{sp(C.grn, 'decoder')} causal mask (GPT, Llama)</>, <>{sp(C.vio, 'cross')} q: decoder, k, v: encoder</>, 'encoder + decoder + cross = T5')} />
    </group>
  );
}
function FamColumns() {
  const t = useSceneTime();
  const stack = (x: number, w: number, y0: number, n: number, col: string, label: string, a: number) => (
    <group>
      {Array.from({ length: n }, (_, k) => (
        <group key={k}>
          <R x={x} y={y0 + k * 0.55} w={w} h={0.44} color={col} opacity={t > a + k * 0.25 ? 0.8 : 0} z={0.03} />
          {t > a + k * 0.25 && <Label position={[x + w / 2, y0 + k * 0.55 + 0.22, 0.1]} size={0.12} color="#ffffff">{label}</Label>}
        </group>
      ))}
    </group>
  );
  const col = (x: number, title: string, c: string, a: number, line: string, ex: string) => (
    t > a ? (
      <group>
        <Label position={[x, 2.05, 0.1]} size={0.15} color={c}>{title}</Label>
        <Label position={[x, -0.95, 0.1]} size={0.13} color="#334155">{line}</Label>
        <Label position={[x, -1.3, 0.1]} size={0.13} color={C.slate}>{ex}</Label>
      </group>
    ) : null
  );
  return (
    <group>
      {col(-4.4, 'encoder only', C.blu, 0.3, 'reads the whole text', 'BERT: classify, search, tag')}
      {stack(-5.4, 2.0, -0.2, 3, C.blu, 'full attention', 0.5)}
      {col(-1.7, 'decoder only', C.grn, 3.0, 'writes the next word', 'GPT, Llama: chat, code')}
      {stack(-2.7, 2.0, -0.2, 3, C.grn, 'causal attention', 3.2)}
      {col(1.25, 'encoder + decoder', C.vio, 5.6, 'reads, then writes', 'T5, BART: translate, summarise')}
      {stack(-0.4, 1.1, -0.2, 3, C.blu, 'full', 5.8)}
      {stack(1.9, 1.1, -0.2, 3, C.grn, 'causal', 6.2)}
      {t > 6.6 && <Label position={[1.35, 0.4, 0.1]} size={0.14} color={C.vio}>cross →</Label>}
      <StepCard position={[CARD, 0.4, 0]} tone="violet" title="three ways to use the block" times={[0.6, 3.2, 5.8]} rows={rows(
        <>{sp(C.blu, 'encoder')} → understand text</>, <>{sp(C.grn, 'decoder')} → continue text</>, <>{sp(C.vio, 'both')} → turn text into text</>)} />
    </group>
  );
}
export function FamiliesMovie() {
  return (
    <CycleMovie<FmK> keys={['hand', 'masks', 'families']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.0 : k === 'masks' ? 8.4 : 9.0)}
      name={(k) => (k === 'hand' ? '1 cross-attention by hand' : k === 'masks' ? '2 three attention maps' : '3 three families')}
      cap={(k) => (k === 'hand' ? '1 · "chat" asks the English words: cross-attention' : k === 'masks' ? '2 · Who asks whom: encoder, decoder, cross' : '3 · The same block in three layouts')}
      render={(k) => (k === 'hand' ? <FamHand /> : k === 'masks' ? <FamMasks /> : <FamColumns />)} />
  );
}

/* ================= 13. next-token prediction ================= */
type NxK = 'hand' | 'train' | 'gen';
const IS_TGT = (c: number) => c === 3;
function NextHand() {
  const t = useSceneTime(), N_ = NEXT(), h = N_.hand, n = t > 5.6 ? 3 : t > 3.2 ? 2 : t > 1.2 ? 1 : 0;
  return (
    <group>
      <VecRow x={-4.6} y={2.0} v={h.h} cw={0.62} ch={0.36} label="h (sat)" lc={C.teal} />
      <Label position={[-1.9, 2.18, 0.1]} size={0.13} color={C.slate} anchorX="left">the last block's vector for the word "sat"</Label>
      <BarTable x={-4.6} y={1.5} rows={VOCAB} rowCols={VOCAB.map((_, c) => (IS_TGT(c) ? C.org : '#475569'))} n={n} cw={1.6} ch={0.4} stages={[
        { head: 'score z = h · column', vals: h.z, max: 1.5, color: C.vio },
        { head: 'e^z', vals: h.ex, max: 4, color: C.org, text: (v) => v.toFixed(2) },
        { head: `÷ ${h.tot} = prob`, vals: h.p, max: 0.5, color: C.grn, text: (v) => v.toFixed(2) },
      ]} />
      {t > 7.6 && <Label position={[-3.0, -1.35, 0.1]} size={0.16} color={C.red}>{`the right answer is "down": loss = -ln ${h.p[3].toFixed(2)} = ${h.loss.toFixed(2)}`}</Label>}
      <StepCard position={[CARD, 0.2, 0]} tone="rose" title="from a vector to probabilities" times={[0.4, 1.2, 2.6, 4.2, 5.6, 7.0, 7.8]} rows={rows(
        <>h = {sp(C.teal, v4(h.h))}</>, <>z(the) {h.terms[0].map(sgn).join(' ')} = {sp(C.vio, sgn(h.z[0]))}</>, <>z(down) {h.terms[3].map(sgn).join(' ')} = {sp(C.vio, sgn(h.z[3]))}</>,
        <>(four more scores like these)</>, <>sum of e^z = {sp(C.org, String(h.tot))}</>, <>p(down) = {h.ex[3].toFixed(2)} / {h.tot} = {sp(C.grn, h.p[3].toFixed(2))}</>, <>loss = -ln p = {sp(C.red, h.loss.toFixed(2))}</>)} />
    </group>
  );
}
function NextTrain() {
  const t = useSceneTime(), N_ = NEXT(), s = Math.floor(NEXT_STEPS * T(t, 0.4, 5.0)), cols = [C.slate, C.org, C.blu, C.grn];
  const b1: Bx = { x0: -5.4, y0: 0.2, w: 7.0, h: 1.6, xr: [0, NEXT_STEPS], yr: [0, 2.2] }, b2: Bx = { x0: -5.4, y0: -2.0, w: 7.0, h: 1.6, xr: [0, NEXT_STEPS], yr: [0, 1] };
  const upto = <TT extends number[]>(a: TT) => a.slice(0, s + 1);
  const tgtW = ['cat', 'sat', 'down', '.'];
  return (
    <group>
      <Axes b={b1} title="loss (average over the four examples)" xt={[0, 100, 200, 300]} yt={[0, 1, 2]} ts={0.12}>
        <Poly b={b1} xy={upto(N_.lossCurve).map((v, i) => [i, v] as [number, number])} color={C.red} width={3.4} />
      </Axes>
      <Axes b={b2} title="probability of the right next word" xl="training step" xt={[0, 100, 200, 300]} yt={[0, 0.5, 1]} ts={0.12}>
        {[0, 1, 2, 3].map((k) => <Poly key={k} b={b2} xy={N_.pTgt.slice(0, s + 1).map((r, i) => [i, r[k]] as [number, number])} color={cols[k]} width={3} />)}
      </Axes>
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="push the right word up" times={[0.8, 1.6, 2.4, 3.2, 4.0, 5.2]} rows={rows(
        ...[0, 1, 2, 3].map((k) => <>{sp(cols[k], `${TOK[k]} → ${tgtW[k]}`.padEnd(13))}{N_.initP[k][N_.tgt[k]].toFixed(2)} → {sp(cols[k], N_.trainedP[k][N_.tgt[k]].toFixed(2))}</>),
        <>loss {N_.lossCurve[0].toFixed(2)} → {sp(C.red, N_.lossCurve[NEXT_STEPS].toFixed(2))}</>, `step ${s} of ${NEXT_STEPS}`)} />
    </group>
  );
}
function NextGen() {
  const t = useSceneTime(), N_ = NEXT(), seq = ['the', 'cat', 'sat', 'down', '.'], s = Math.max(0, Math.min(3, Math.floor((t - 0.4) / 2.5))), ph = t - 0.4 - s * 2.5, shown = s + 1 + (ph > 1.5 ? 1 : 0);
  const pick = N_.tgt[s];
  return (
    <group>
      <Label position={[-5.2, 2.2, 0.1]} size={0.14} color={C.slate} anchorX="left">the text so far:</Label>
      {seq.slice(0, shown).map((w, i) => (
        <group key={i}>
          <R x={-5.2 + i * 1.0} y={1.45} w={0.9} h={0.5} color={i === shown - 1 && ph > 1.5 ? C.org : '#64748b'} opacity={0.85} z={0.03} />
          <Label position={[-5.2 + i * 1.0 + 0.45, 1.7, 0.1]} size={0.14} color="#ffffff">{w}</Label>
        </group>
      ))}
      <BarTable x={-4.6} y={0.9} rows={VOCAB} rowCols={VOCAB.map((_, c) => (ph > 1.5 && c === pick ? C.org : '#475569'))} n={1} cw={2.2} ch={0.4} stages={[
        { head: `next-word probabilities after "${seq.slice(0, s + 1).join(' ')}"`, vals: N_.trainedP[s], max: 1, color: C.grn, text: (v) => v.toFixed(2) }]} />
      <StepCard position={[CARD, 0.3, 0]} tone="rose" title="write, append, repeat" times={[1.9, 4.4, 6.9, 9.4, 9.9]} rows={rows(
        ...[0, 1, 2, 3].map((k) => <>{seq.slice(0, k + 1).join(' ')} → {sp(C.org, seq[k + 1])} ({N_.trainedP[k][N_.tgt[k]].toFixed(2)})</>), 'each new word is fed back in')} />
    </group>
  );
}
export function NextTokenMovie() {
  return (
    <CycleMovie<NxK> keys={['hand', 'train', 'gen']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 11.0 : k === 'train' ? 8.0 : 11.2)}
      name={(k) => (k === 'hand' ? '1 vector → probabilities' : k === 'train' ? '2 training' : '3 writing text')}
      cap={(k) => (k === 'hand' ? '1 · Score each vocabulary word, softmax, loss' : k === 'train' ? '2 · Training raises the right words\' probability' : '3 · Pick a word, append it, run again')}
      render={(k) => (k === 'hand' ? <NextHand /> : k === 'train' ? <NextTrain /> : <NextGen />)} />
  );
}

/* ================= 14. cost and the KV cache ================= */
type KvK = 'hand' | 'grid' | 'cache';
function KvHand() {
  const t = useSceneTime(), sq = 0.4;
  const panel = (x0: number, cache: boolean, title: string, col: string) => (
    <group>
      <Label position={[x0 + 0.9, 2.0, 0.1]} size={0.15} color={col}>{title}</Label>
      {[0, 1, 2, 3].map((s) => (t > 0.6 + s * 1.5 ? (
        <group key={s}>
          <Label position={[x0 - 0.1, 1.45 - s * 0.55 + sq / 2, 0.1]} size={0.13} color={C.slate} anchorX="right">{`step ${s + 1}`}</Label>
          {Array.from({ length: s + 1 }, (_, j) => <R key={j} x={x0 + j * 0.48} y={1.45 - s * 0.55} w={sq} h={sq} color={j === s ? C.grn : cache ? '#cbd5e1' : C.red} opacity={0.85} z={0.03} />)}
          <Label position={[x0 + 4 * 0.48 + 0.2, 1.45 - s * 0.55 + sq / 2, 0.1]} size={0.14} color={col} anchorX="left">{cache ? '1' : String(proj(s + 1, false) - proj(s, false))}</Label>
        </group>
      ) : null))}
      {t > 7.0 && <Label position={[x0 + 0.9, -0.95, 0.1]} size={0.16} color={col}>{`total ${proj(4, cache)}`}</Label>}
    </group>
  );
  return (
    <group>
      {panel(-5.0, false, 'no cache: redo every word', C.red)}
      {panel(-1.9, true, 'cache: keep old keys, values', C.grn)}
      <Label position={[-2.6, -1.55, 0.1]} size={0.13} color={C.slate}>square = one word's k and v computed this step; red = repeated, grey = reused, green = new</Label>
      <StepCard position={[CARD, 0.4, 0]} tone="slate" title="writing 4 words, counting work" times={[0.6, 2.1, 3.6, 5.1, 6.6, 7.6]} rows={rows(
        'step 1: 1 word to project', 'step 2: 2 words (1 new)', 'step 3: 3 words (1 new)', 'step 4: 4 words (1 new)', <>no cache: 1+2+3+4 = {sp(C.red, String(proj(4, false)))}</>, <>with cache: 1+1+1+1 = {sp(C.grn, String(proj(4, true)))}</>)} />
    </group>
  );
}
function KvGrid() {
  const t = useSceneTime(), cs = 0.18, ns = [4, 8, 16], xs = [-5.4, -3.8, -1.7], yb = -1.3;
  return (
    <group>
      {ns.map((n, k) => {
        const g = T(t, 0.4 + k * 1.8, 1.6 + k * 1.8), shown = Math.floor(n * n * g);
        return (
          <group key={n}>
            {Array.from({ length: n * n }, (_, c) => (c < shown ? <R key={c} x={xs[k] + (c % n) * cs} y={yb + (n - 1 - Math.floor(c / n)) * cs} w={cs - 0.02} h={cs - 0.02} color={C.blu} opacity={0.6} z={0.03} /> : null))}
            <Outline x={xs[k]} y={yb} w={n * cs} h={n * cs} color="#475569" width={1.2} z={0.06} />
            {g > 0.95 && <Label position={[xs[k] + (n * cs) / 2, yb - 0.25, 0.1]} size={0.14} color="#334155">{`${n} × ${n} = ${cells(n)}`}</Label>}
          </group>
        );
      })}
      <StepCard position={[CARD, 0.4, 0]} tone="slate" title="every word looks at every word" times={[0.6, 2.4, 4.2, 5.6, 6.8]} rows={rows(
        <>4 words: {sp(C.blu, String(cells(4)))} scores</>, <>8 words: {sp(C.blu, String(cells(8)))} scores</>, <>16 words: {sp(C.blu, String(cells(16)))} scores</>, 'double the text: 4 times the work', <>1,000 words: {sp(C.red, cells(1000).toLocaleString('en-US'))} per head</>)} />
    </group>
  );
}
function KvCache() {
  const t = useSceneTime(), s = Math.max(0, Math.min(3, Math.floor((t - 0.4) / 2.4))), ph = t - 0.4 - s * 2.4, ch = 0.5;
  const kv = (j: number) => (j === 0 ? '#bfdbfe' : '#bfdbfe');
  return (
    <group>
      <Label position={[-5.0, -1.55, 0.1]} size={0.14} color="#334155" anchorX="left">KV cache: keys and values kept for each word so far</Label>
      {TOK.map((tk, j) => (j <= s ? (
        <group key={j}>
          <Label position={[-5.1, 1.3 - j * 0.62 + ch / 2, 0.1]} size={0.14} color={TOK_COL[j]} anchorX="right">{tk}</Label>
          {[0, 1, 2, 3].map((c) => <R key={`k${c}`} x={-5.0 + c * 0.3} y={1.3 - j * 0.62} w={0.27} h={ch} color={kv(j)} z={0.03} />)}
          {[0, 1, 2, 3].map((c) => <R key={`v${c}`} x={-3.6 + c * 0.3} y={1.3 - j * 0.62} w={0.27} h={ch} color="#bbf7d0" z={0.03} />)}
          {j === s && <Outline x={-5.05} y={1.28 - j * 0.62} w={3.55} h={ch + 0.04} color={C.vio} width={3} z={0.1} />}
          {ph > 0.9 && <R x={-1.3} y={1.3 - j * 0.62} w={A_MASKED[s][j] * 2.0} h={ch} color={C.org} opacity={0.7} z={0.03} />}
          {ph > 0.9 && <Label position={[-1.25, 1.3 - j * 0.62 + ch / 2, 0.1]} size={0.13} color="#0f172a" anchorX="left">{A_MASKED[s][j].toFixed(2)}</Label>}
        </group>
      ) : null))}
      <Label position={[-4.4, 1.82, 0.1]} size={0.13} color={C.blu}>k (4 numbers)</Label>
      <Label position={[-3.0, 1.82, 0.1]} size={0.13} color={C.grn}>v (4 numbers)</Label>
      {ph > 0.9 && <Label position={[-1.3, 1.82, 0.1]} size={0.13} color={C.org} anchorX="left">{`weights for q of "${TOK[s]}"`}</Label>}
      <StepCard position={[CARD, 0.3, 0]} tone="slate" title="memory per word, 16-bit numbers" times={[0.6, 1.8, 3.0, 4.2, 5.4, 6.4]} rows={rows(
        '32 layers, width 4096', <>2 × 32 × 4096 × 2 B = {sp(C.red, `${KV_BYTES_PER_TOKEN.toLocaleString('en-US')} B`)}</>, <>= {(KV_BYTES_PER_TOKEN / 1048576).toFixed(1)} MB for every word</>,
        <>{KV_CTX[1].toLocaleString('en-US')} words: {sp(C.red, `${gb(KV_BYTES_PER_TOKEN * KV_CTX[1]).toFixed(1)} GB`)}</>, <>{KV_CTX[2].toLocaleString('en-US')} words: {sp(C.red, `${gb(KV_BYTES_PER_TOKEN * KV_CTX[2]).toFixed(0)} GB`)}</>, 'the cache grows with every word')} />
    </group>
  );
}
export function KvMovie() {
  return (
    <CycleMovie<KvK> keys={['hand', 'grid', 'cache']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'grid' ? 8.0 : 10.4)}
      name={(k) => (k === 'hand' ? '1 counting the work' : k === 'grid' ? '2 n × n' : '3 the KV cache')}
      cap={(k) => (k === 'hand' ? '1 · Without a cache, old words are redone each step' : k === 'grid' ? '2 · The score grid grows with n squared' : '3 · The cache saves work; memory grows per word')}
      render={(k) => (k === 'hand' ? <KvHand /> : k === 'grid' ? <KvGrid /> : <KvCache />)} />
  );
}
