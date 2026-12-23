/** Sequence-model story movies, part 3: encoder-decoder, teacher forcing, and the step to attention. Numbers: seqStoryData.ts. */
import {
  Arr, Axes, Cells, COL, CX, Dot, Label, Mat, Mv, Node, P, Poly, Pulse, R, Seg, StepCard, Sym, Vec, WORD_COL, Word, fv, n2, sp, tt, useSceneTime, type Bx,
} from './SeqKit';
import {
  ATT_CTX, ATT_H, ATT_Q, ATT_SCORE, ATT_W, BACK, CONTEXT, DEC, FIRST_WORD, FIT_A, FIT_C, FREE, FREE_ERR, TF, TF_ERR, TRUTH, UD, VD, WD, WORDS,
} from './seqStoryData';

const wc = (w: string) => WORD_COL[WORDS.indexOf(w)];
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

/* ================= seq2seq ================= */
type SK = 'hand' | 'flow' | 'bottleneck';
function SeqHand() {
  const t = useSceneTime(), d = DEC[0];
  const rows = [
    <>{'s(0) = context = '}{sp(COL.vio, fv(d.s0))}</>,
    <>{'y(in) = 0   (start signal)'}</>,
    `Wd·s1 = ${WD[0].map((m, j) => `${n2(m)}×${n2(d.s0[j])}`).join(' + ')} = ${n2(d.ws[0])}`,
    `Ud·y1 = ${n2(UD[0])}×${n2(d.yin)} = ${n2(d.uy[0])}`,
    <>{`s1 = tanh(${n2(d.ws[0])} + ${n2(d.uy[0])}) = `}{sp(COL.org, n2(d.s[0]))}</>,
    `Wd·s2 = ${WD[1].map((m, j) => `${n2(m)}×${n2(d.s0[j])}`).join(' + ')} = ${n2(d.ws[1])}`,
    <>{`s2 = tanh(${n2(d.ws[1])} + ${n2(UD[1])}×0) = `}{sp(COL.org, n2(d.s[1]))}</>,
    `y = ${n2(VD[0])}×${n2(d.s[0])} + ${n2(VD[1])}×${n2(d.s[1])} = ${n2(d.y)}`,
    <>{'first output  '}{sp(COL.red, n2(d.y))}{'  → feeds step 2'}</>];
  const cs2 = 0.42, t1 = 1.55, t2 = 0.4;
  return (
    <group>
      <Mat x={-4.8} top={t1} m={WD} cs={cs2} name="Wd" />
      <Sym at={[-3.82, t1 - cs2]}>×</Sym>
      <Vec x={-3.55} top={t1} v={d.s0} cs={cs2} name="s(0)" color="#ede9fe" />
      <Sym at={[-2.88, t1 - cs2]}>+</Sym>
      <Vec x={-2.6} top={t1} v={UD} cs={cs2} name="Ud" color="#f1f5f9" />
      <Sym at={[-2.0, t1 - cs2 / 2]}>×</Sym>
      <Cells x={-1.75} top={t1} cs={cs2} g={[[d.yin]]} mode="div" m={1} numSize={0.115} />
      <Label position={[-1.54, t1 + 0.14, 0.05]} size={0.12} color="#334155">y(in)</Label>
      <Sym at={[-4.6, t2 - cs2]}>=</Sym>
      <Vec x={-4.38} top={t2} v={d.z} cs={cs2} name="z" rev={(t >= 2.6 ? 1 : 0) + (t >= 4.4 ? 1 : 0)} />
      <Sym at={[-3.45, t2 - cs2]} size={0.15}>tanh →</Sym>
      <Vec x={-2.75} top={t2} v={d.s} cs={cs2} name="s(1)" color="#ffedd5" rev={(t >= 3.2 ? 1 : 0) + (t >= 5.0 ? 1 : 0)} />
      <Sym at={[-1.85, t2 - cs2]} size={0.15}>y = vd·s =</Sym>
      <Cells x={-1.2} top={t2} cs={cs2} g={[[d.y]]} mode="div" m={1} numSize={0.115} reveal={() => t >= 6.0} />
      <Node x={-1.9} y={-1.2} w={1.3} h={0.5} label="decoder cell" color={COL.vio} fill="#ede9fe" size={0.14} />
      <Arr a={[-3.6, -1.2]} b={[-2.58, -1.2]} color={COL.vio} width={2.6} />
      <Label position={[-4.2, -1.2, 0.1]} size={0.13} color={COL.vio}>context</Label>
      <Arr a={[-1.25, -1.2]} b={[-0.5, -1.2]} color={COL.org} width={2.6} />
      <Label position={[0.0, -1.2, 0.1]} size={0.13} color={COL.org}>y(1)</Label>
      <StepCard position={[CX, 0.2, 0]} tone="violet" title="first decoder step, by hand" times={[0.4, 0.9, 1.5, 2.1, 3.0, 3.8, 4.8, 5.6, 6.4]} rows={rows} />
    </group>
  );
}
function SeqFlow() {
  const t = useSceneTime(), cy = 0.8, dy = -0.85;
  return (
    <group>
      {WORDS.map((w, i) => {
        const on = t >= 0.5 + i * 0.9;
        return (
          <group key={w}>
            <Word x={P[i]} y={1.6} label={w} color={wc(w)} />
            <Arr a={[P[i], 1.42]} b={[P[i], cy + 0.27]} color={COL.red} width={on ? 2.4 : 1.2} />
            <Node x={P[i]} y={cy} w={0.7} h={0.5} label="enc" color={on ? COL.teal : '#cbd5e1'} fill={on ? '#ccfbf1' : '#f8fafc'} size={0.14} />
            {i < 4 && <Arr a={[P[i] + 0.35, cy]} b={[P[i + 1] - 0.35, cy]} color={on ? COL.blu : '#cbd5e1'} width={on ? 2.4 : 1.2} />}
          </group>
        );
      })}
      <Arr a={[P[4] + 0.36, cy]} b={[0.9, cy]} color={COL.vio} width={2.6} />
      <Vec x={0.92} top={cy + 0.3} v={CONTEXT} show={t >= 5.2} color="#ede9fe" name="context" />
      {t >= 5.2 && <Label position={[-2.0, 0.15, 0.1]} size={0.13} color={COL.vio}>the whole sentence, squeezed into these 2 numbers</Label>}
      {t >= 5.6 && <Seg a={[1.07, cy - 0.35]} b={[1.07, 0.0]} color={COL.vio} width={3} z={0.1} />}
      {t >= 5.6 && <Seg a={[1.07, 0.0]} b={[P[0], 0.0]} color={COL.vio} width={3} z={0.1} />}
      {t >= 5.6 && <Arr a={[P[0], 0.0]} b={[P[0], dy + 0.28]} color={COL.vio} width={3} />}
      <Pulse pts={[[1.07, cy - 0.35], [1.07, 0.0], [P[0], 0.0], [P[0], dy + 0.28]]} f={tt(t, 5.8, 7.0)} color={COL.vio} />
      {DEC.map((d, k) => {
        const on = t >= 7.0 + k * 1.2;
        return (
          <group key={k}>
            <Node x={P[k]} y={dy} w={0.7} h={0.5} label="dec" color={on ? COL.vio : '#cbd5e1'} fill={on ? '#ede9fe' : '#f8fafc'} size={0.14} />
            {k < 3 && <Arr a={[P[k] + 0.35, dy]} b={[P[k + 1] - 0.35, dy]} color={on ? COL.blu : '#cbd5e1'} width={on ? 2.4 : 1.2} />}
            {on && <Arr a={[P[k], dy - 0.27]} b={[P[k], -1.5]} color={COL.org} width={2} />}
            <Cells x={P[k] - 0.15} top={-1.5} cs={0.3} g={[[d.y]]} mode="div" m={1} numSize={0.115} reveal={() => on && t >= 7.5 + k * 1.2} />
          </group>
        );
      })}
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="encoder → context → decoder" times={[0.6, 5.2, 7.0, 8.2, 9.4, 10.6]} rows={[
        'encoder reads 5 words',
        <>{'context = '}{sp(COL.vio, fv(CONTEXT))}</>,
        ...DEC.map((d, k) => <>{`output ${k + 1}  `}{sp(COL.org, n2(d.y))}</>)]} />
    </group>
  );
}
const FB: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [-0.5, 7.5], yr: [0, 0.7] };
function SeqBottleneck() {
  const t = useSceneTime();
  return (
    <group>
      <Axes b={FB} title="how far one changed first word moves the final state" xl="sentence length (words)" xt={FIRST_WORD.map((f, i) => [i, String(f.n)] as [number, string])} yt={[0, 0.2, 0.4, 0.6]} ts={0.12}>
        {FIRST_WORD.map((f, i) => {
          const a = tt(t, 0.5 + i * 0.7, 1.3 + i * 0.7), h = (f.d / 0.7) * FB.h * a, x = FB.x0 + ((i + 0.5) / 8) * FB.w;
          return (
            <group key={f.n}>
              <R x={x - 0.22} y={FB.y0} w={0.44} h={h} color={COL.vio} opacity={0.7} z={0.06} />
              {a > 0.9 && <Label position={[x, FB.y0 + h + 0.12, 0.1]} size={0.12} color={COL.vio}>{n2(f.d)}</Label>}
            </group>
          );
        })}
      </Axes>
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="first word “the” → “good”" times={[0.8, 1.6, 2.6, 3.8, 5.0, 6.2]} rows={[
        'change the first word, read on,',
        'compare the last state:',
        `length 1: moved ${n2(FIRST_WORD[0].d)}`,
        `length 5: moved ${n2(FIRST_WORD[4].d)}`,
        <>{'length 10: moved '}{sp(COL.red, n2(FIRST_WORD[7].d))}</>,
        'a fixed-size context forgets']} />
    </group>
  );
}
export function Seq2SeqMovie() {
  return <Mv<SK> keys={['hand', 'flow', 'bottleneck']} dur={{ hand: 8, flow: 12.6, bottleneck: 8 }}
    cap={{ hand: '1 · The decoder writes its first output', flow: '2 · Encoder reads, decoder writes, one at a time', bottleneck: '3 · A fixed-size context forgets early words' }}
    names={{ hand: '1 first decoder step', flow: '2 encoder → decoder', bottleneck: '3 the bottleneck' }} render={(k) => (k === 'hand' ? <SeqHand /> : k === 'flow' ? <SeqFlow /> : <SeqBottleneck />)} />;
}

/* ================= teacher forcing ================= */
type TK = 'hand' | 'run';
const TB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-0.3, 15.3], yr: [-1.2, 1.2] };
const pt = (b: Bx, x: number, y: number): [number, number] => [b.x0 + ((x - b.xr[0]) / (b.xr[1] - b.xr[0])) * b.w, b.y0 + ((y - b.yr[0]) / (b.yr[1] - b.yr[0])) * b.h];
const KH = 5; // the worked prediction: output number 5 (index 5 of the true series)
function TfHand() {
  const t = useSceneTime(), k = KH;
  const a = TRUTH[k - 1], c = TRUTH[k - 2], fa = FREE[k - 3], fc = FREE[k - 4], tf = TF[k - 2], fr = FREE[k - 2], tr = TRUTH[k];
  const upto = k + 1;
  return (
    <group>
      <Axes b={TB} title="the true outputs and one prediction" xl="output number" xt={[0, 5, 10, 15]} yt={[-1, 0, 1]} ts={0.11}>
        <Poly b={TB} xy={TRUTH.slice(0, upto).map((y, i) => [i, y] as [number, number])} color="#cbd5e1" width={2.4} />
        {TRUTH.slice(0, upto).map((y, i) => <Dot key={i} p={pt(TB, i, y)} r={0.06} color={COL.slate} z={0.1} />)}
        {t >= 3.2 && <Dot p={pt(TB, k, tf)} r={0.09} color={COL.blu} z={0.14} />}
        {t >= 3.2 && <Seg a={pt(TB, k, tr)} b={pt(TB, k, tf)} color={COL.blu} width={2} z={0.12} />}
        {t >= 5.6 && <Dot p={pt(TB, k, fr)} r={0.09} color={COL.org} z={0.14} />}
        {t >= 5.6 && <Seg a={pt(TB, k + 0.12, tr)} b={pt(TB, k + 0.12, fr)} color={COL.org} width={2} z={0.12} />}
      </Axes>
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="predict output 5 two ways" times={[0.4, 1.2, 2.2, 3.4, 4.2, 5.0, 6.0, 7.0]} rows={[
        <>{'model: ŷ = '}{n2(FIT_A)}{'·y(k−1) '}{FIT_C < 0 ? '−' : '+'}{` ${n2(Math.abs(FIT_C))}·y(k−2)`}</>,
        <>{'true outputs 3, 4 = '}{fv([c, a])}</>,
        <>{'teacher forcing: inputs true'}</>,
        <>{`ŷ = ${n2(FIT_A)}×${n2(a)} − ${n2(Math.abs(FIT_C))}×${n2(c)} = `}{sp(COL.blu, n2(tf))}</>,
        <>{`error |${n2(tf)} − ${n2(tr)}| = `}{sp(COL.blu, n2(TF_ERR[k - 2]))}</>,
        <>{'free-running: inputs its own'}</>,
        <>{`ŷ = ${n2(FIT_A)}×${n2(fa)} − ${n2(Math.abs(FIT_C))}×${n2(fc)} = `}{sp(COL.org, n2(fr))}</>,
        <>{`error |${n2(fr)} − ${n2(tr)}| = `}{sp(COL.org, n2(FREE_ERR[k - 2]))}</>]} />
    </group>
  );
}
function TfRun() {
  const t = useSceneTime(), n = Math.floor(14 * tt(t, 0.5, 8.0));
  const m = (a: number[], i0: number, i1: number) => mean(a.slice(i0, i1));
  return (
    <group>
      <Axes b={TB} title="teacher forcing against free-running" xl="output number" xt={[0, 5, 10, 15]} yt={[-1, 0, 1]} ts={0.11}>
        <Poly b={TB} xy={TRUTH.map((y, i) => [i, y] as [number, number])} color="#cbd5e1" width={3} />
        {TF.slice(0, n).map((y, i) => <Dot key={i} p={pt(TB, i + 2, y)} r={0.07} color={COL.blu} z={0.12} />)}
        <Poly b={TB} xy={[[1, TRUTH[1]] as [number, number], ...FREE.slice(0, n).map((y, i) => [i + 2, y] as [number, number])]} color={COL.org} width={2.6} />
      </Axes>
      <StepCard position={[CX, 0.3, 0]} tone="blue" title="average error" times={[0.8, 1.6, 2.4, 4.0, 6.0, 8.0, 8.6]} rows={[
        'grey line: the true series',
        'blue dots: fed true inputs',
        'orange line: fed its own',
        <>{'first 4:  TF '}{sp(COL.blu, n2(m(TF_ERR, 0, 4)))}{'  free '}{sp(COL.org, n2(m(FREE_ERR, 0, 4)))}</>,
        <>{'last 4:   TF '}{sp(COL.blu, n2(m(TF_ERR, 10, 14)))}{'  free '}{sp(COL.org, n2(m(FREE_ERR, 10, 14)))}</>,
        'a free-running slip is fed back',
        'and never corrected']} />
    </group>
  );
}
export function ForcingMovie() {
  return <Mv<TK> keys={['hand', 'run']} dur={{ hand: 8.4, run: 9.4 }}
    cap={{ hand: '1 · One prediction, two kinds of input', run: '2 · Free-running errors pile up' }}
    names={{ hand: '1 one prediction', run: '2 the whole output' }} render={(k) => (k === 'hand' ? <TfHand /> : <TfRun />)} />;
}

/* ================= attention ================= */
type AK = 'hand' | 'why';
function AttHand() {
  const t = useSceneTime(), yc = -1.55;
  return (
    <group>
      <Node x={-2.0} y={1.6} w={2.2} h={0.4} label="decoder asks q" color={COL.vio} fill="#ede9fe" size={0.14} />
      <Label position={[-0.4, 1.6, 0.1]} size={0.12} color={COL.vio} anchorX="left">{`q = ${fv(ATT_Q)}`}</Label>
      {WORDS.map((w, i) => {
        const a = tt(t, 3.4 + i * 0.3, 4.4 + i * 0.3), h = ATT_W[i] * 1.1 * a;
        return (
          <group key={w}>
            <Word x={P[i]} y={yc} label={w} color={wc(w)} />
            <Vec x={P[i] - 0.15} top={yc + 0.85} v={ATT_H[i]} show={t >= 0.5 + i * 0.4} color="#ccfbf1" />
            {t >= 2.6 && <Label position={[P[i], -0.52, 0.1]} size={0.12} color={ATT_SCORE[i] > 1 ? COL.red : COL.slate}>{`score ${n2(ATT_SCORE[i])}`}</Label>}
            {a > 0.02 && <R x={P[i] - 0.18} y={-0.35} w={0.36} h={h} color={COL.vio} opacity={0.7} z={0.07} />}
            {a > 0.9 && <Label position={[P[i], -0.35 + h + 0.13, 0.1]} size={0.13} color={COL.vio}>{n2(ATT_W[i])}</Label>}
            {t >= 5.6 && <Seg a={[P[i], -0.35 + h + 0.28]} b={[-2.0, 1.4]} color={COL.vio} width={Math.max(0.8, ATT_W[i] * 7)} z={0.05} />}
          </group>
        );
      })}
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="one attention step, by hand" times={[0.5, 1.2, 1.8, 2.4, 3.0, 3.6, 4.4, 5.0, 6.0, 6.8]} rows={[
        <>{'q = '}{sp(COL.vio, fv(ATT_Q))}{'  (the question)'}</>,
        ...WORDS.map((w, i) => `${w.padEnd(5)}q·h = ${n2(ATT_Q[0])}×${n2(ATT_H[i][0])} + ${n2(ATT_Q[1])}×${n2(ATT_H[i][1])} = ${n2(ATT_SCORE[i])}`).slice(0, 3),
        '… (scores for all five)',
        <>{'softmax → '}{sp(COL.vio, `(${ATT_W.map(n2).join(', ')})`)}</>,
        `mix1 = ${ATT_H.slice(0, 3).map((h, i) => `${n2(ATT_W[i])}×${n2(h[0])}`).join(' + ')}`,
        `     + ${ATT_H.slice(3).map((h, i) => `${n2(ATT_W[i + 3])}×${n2(h[0])}`).join(' + ')} = ${n2(ATT_CTX[0])}`,
        <>{'mix = Σ weight × h = '}{sp(COL.red, fv(ATT_CTX))}</>]} />
    </group>
  );
}
function AttWhy() {
  const t = useSceneTime(), first = (100 * BACK[4].norm) / BACK[0].norm;
  return (
    <group>
      <Label position={[-2.0, 1.78, 0.1]} size={0.13} color={COL.slate}>steps between each word and the decoder</Label>
      {WORDS.map((w, i) => {
        const hops = 5 - i, a = tt(t, 0.5 + i * 0.5, 1.4 + i * 0.5);
        return (
          <group key={w}>
            <Word x={P[i]} y={-1.55} label={w} color={wc(w)} />
            <R x={P[i] - 0.3} y={-1.2} w={0.26} h={(hops / 5) * 2.0 * a} color={COL.slate} opacity={0.65} z={0.06} />
            <R x={P[i] + 0.04} y={-1.2} w={0.26} h={(1 / 5) * 2.0 * tt(t, 4.0 + i * 0.3, 4.8 + i * 0.3)} color={COL.vio} opacity={0.75} z={0.06} />
            {a > 0.9 && <Label position={[P[i] - 0.17, -1.2 + (hops / 5) * 2.0 + 0.12, 0.1]} size={0.12} color={COL.slate}>{String(hops)}</Label>}
            {t >= 4.8 + i * 0.3 && <Label position={[P[i] + 0.17, -1.2 + 0.4 + 0.12, 0.1]} size={0.12} color={COL.vio}>1</Label>}
          </group>
        );
      })}
      <Label position={[-4.7, 1.5, 0.1]} size={0.12} color={COL.slate} anchorX="left">grey: through the recurrent chain</Label>
      <Label position={[-4.7, 1.3, 0.1]} size={0.12} color={COL.vio} anchorX="left">violet: straight to the word with attention</Label>
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="why attention came next" times={[0.6, 2.2, 4.2, 5.8, 7.0]} rows={[
        'recurrent: the first word is',
        <>{'5 steps away, '}{sp(COL.red, `${first.toFixed(1)}%`)}{' of the signal'}</>,
        'attention: 1 step for every',
        'word, mixed fresh each step',
        'next: attention and the transformer']} />
    </group>
  );
}
export function AttnNextMovie() {
  return <Mv<AK> keys={['hand', 'why']} dur={{ hand: 8.4, why: 8.4 }}
    cap={{ hand: '1 · Score every word, then mix by weight', why: '2 · Every word is one step away' }}
    names={{ hand: '1 look at every word', why: '2 why it won' }} render={(k) => (k === 'hand' ? <AttHand /> : <AttWhy />)} />;
}
