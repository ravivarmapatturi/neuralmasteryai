/**
 * Audio-fundamentals story, part 3: the acoustic model and the CTC collapse, CTC path counting, word error rate, text to speech, the summary.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: spfStoryData.ts.
 */
import { Arr, COL, Head, Hbar, Heat, Label, Node, R, Story, Txt, c3, useRow, type Sc } from './SpfKit';
import {
  ALL3, ALPHA, BIG10, CER, CHAR, COUNTS, COUNT_AB, DP_CHECK, ENC, EDIT, HYP, HYP2, LOSS_AB, MERGED, MIN_FRAMES, OPS, OUT, OUT_NOBLANK, PATH, PATH_NOBLANK, PATH_P, POST, POST3, P_AB, P_PATH, REAL, REF, REF2, SYM, SYM3,
  T9, TTS, TTS_FRAMES, TTS_KEPT, TTS_MEL_NUMS, TTS_RATIO, TTS_SAMPLES, TTS_SECONDS, WER, WER2, collapse, nz, BEST, Q3,
} from './spfStoryData';

const rev = <T,>(a: T[]) => a.slice().reverse();

/* ================= 9. acoustic model output and the CTC collapse ================= */
const PX = -3.7, PY = -1.6, PCW = 0.62, PCH = 0.32;
function C9Hand() {
  const s = useRow();
  return (
    <group>
      <Head>the model's guess for each of 7 frames (made-up numbers; each column adds to 1)</Head>
      <Heat x={PX} y={PY} cw={PCW} ch={PCH} grid={rev(POST)} max={1} size={0.1} rowLab={rev(SYM)} colLab={Array.from({ length: T9 }, (_, t) => `t${t}`)} />
      {s(1) && BEST.map((b, t) => <R key={t} x={PX + t * PCW} y={PY + (4 - b) * PCH} w={PCW} h={PCH} color={COL.org} opacity={0.35} z={0.12} />)}
      {PATH.map((p, t) => s(1) && <Node key={t} x={PX + (t + 0.5) * PCW} y={0.8} w={0.5} h={0.3} label={p} color={p === 'ε' ? COL.slate : COL.blu} size={0.14} />)}
      {s(1) && <Txt x={-4.75} y={0.8} size={0.115} color={COL.slate}>path</Txt>}
      {s(2) && <Txt x={-4.75} y={0.35} size={0.115} color={COL.slate}>merged</Txt>}
      {s(2) && MERGED.map((p, t) => <Node key={t} x={-3.5 + t * 0.5} y={0.35} w={0.42} h={0.28} label={p} color={p === 'ε' ? COL.slate : COL.blu} size={0.13} />)}
    </group>
  );
}
const r9h = () => [
  'per frame, take the likeliest symbol',
  `path: ${PATH.join(' ')}`,
  `merge repeats: ${MERGED.join(' ')}`,
  `drop blanks ε: ${collapse(PATH).split('').join(' ')}`,
  'the blank between the two l\'s keeps them apart',
  `no blank: ${PATH_NOBLANK.join(' ')} gives ${OUT_NOBLANK}`,
  `P(path) = ${BEST.map((b, t) => nz(POST[b][t], 2)).join(' × ')}`,
  `= ${nz(P_PATH, 4)}`,
  `${T9} frames for ${OUT.length} letters`,
];
function C9Pic() {
  const s = useRow();
  const stages: [string, string, string][] = [['audio', `${c3(16000)}/s`, COL.slate], ['log-mel', `~${ENC.fps} × 80`, COL.amb], ['encoder', `CNN/RNN/attn`, COL.vio], ['softmax', `${ENC.outFps} × ${ENC.vocab}`, COL.grn], ['collapse', 'text', COL.org]];
  return (
    <group>
      <Head>from sound to letters: one second of audio (sizes are typical choices, not fixed)</Head>
      {stages.map(([a, b, c], i) => s(i + 1) && (
        <group key={a}>
          <Node x={-4.2 + i * 1.0} y={0.3} w={0.9} h={0.55} label={a} color={c} size={0.12} />
          <Label position={[-4.2 + i * 1.0, -0.2, 0.1]} size={0.095} color={COL.slate}>{b}</Label>
          {i > 0 && <Arr a={[-4.2 + i * 1.0 - 0.55, 0.3]} b={[-4.2 + i * 1.0 - 0.47, 0.3]} />}
        </group>
      ))}
    </group>
  );
}
const r9p = () => [`1 s of audio: ${c3(16000)} samples`, `log-mel: about ${ENC.fps} frames × 80 bands`, 'an encoder reads the frames (a CNN, an LSTM or attention)', `it keeps every ${ENC.sub}th frame: ${ENC.outFps} a second`, `softmax over ${ENC.vocab} symbols (letters, space, ε)`, 'collapse rule turns the path into text', 'training needs the transcript only'];
const ALT: string[][] = [PATH, PATH_NOBLANK, ['h', 'e', 'l', 'ε', 'l', 'l', 'o'], ['ε', 'h', 'e', 'l', 'ε', 'l', 'o']];
function C9Gen() {
  const s = useRow();
  return (
    <group>
      <Head>four paths of 7 frames and what each collapses to</Head>
      {ALT.map((p, i) => s(i + 1) && (
        <group key={i}>
          {p.map((c, t) => <Node key={t} x={-4.3 + t * 0.5} y={1.05 - i * 0.55} w={0.42} h={0.3} label={c} color={c === 'ε' ? COL.slate : COL.blu} size={0.13} />)}
          <Label position={[-0.6, 1.05 - i * 0.55, 0.1]} size={0.15} color={collapse(p) === 'hello' ? COL.grn : COL.red} anchorX="left">{`→ ${collapse(p)}`}</Label>
        </group>
      ))}
    </group>
  );
}
const r9g = () => ['same letters can come from many paths', ...ALT.map((p) => `${p.join('')} → ${collapse(p)}`), `"hello" needs at least ${MIN_FRAMES} frames`, '5 letters + 1 blank between the l\'s', 'so CTC wants at least that many frames'];
export const CtcMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Collapsing one frame path', title: 'CTC collapse', tone: 'violet', rows: r9h(), Draw: C9Hand },
  { key: 'pic', name: '2 pipeline', cap: '2 · From audio to the path', title: 'the pipeline', tone: 'violet', rows: r9p(), Draw: C9Pic },
  { key: 'gen', name: '3 many paths', cap: '3 · Different paths, same text', title: 'one text, many paths', tone: 'violet', rows: r9g(), Draw: C9Gen },
] as Sc[]} />;

/* ================= 10. CTC path counting ================= */
const ORDER = ['aab', 'abb', 'aεb', 'εab', 'abε'];
const PP = ORDER.map((n) => PATH_P.find((r) => r.s === n)!);
function P10Hand() {
  const s = useRow();
  return (
    <group>
      <Head>3 frames, symbols ε a b (made-up chances), target text "ab"</Head>
      <Heat x={-4.2} y={-0.2} cw={0.8} ch={0.4} grid={rev(POST3)} max={1} size={0.12} rowLab={rev(SYM3)} colLab={['t0', 't1', 't2']} rowSize={0.12} />
      {PP.map((r, i) => s(2 + i) && (
        <group key={r.s}>
          <Label position={[-1.35, 1.2 - i * 0.42, 0.1]} size={0.15} color={COL.ink} anchorX="left">{r.s}</Label>
          <Label position={[-0.7, 1.2 - i * 0.42, 0.1]} size={0.13} color={COL.slate} anchorX="left">{`= ${nz(r.p, 3)}`}</Label>
        </group>
      ))}
      {s(7) && <Txt x={-1.35} y={-1.0} size={0.15} color={COL.grn}>{`total ${nz(P_AB, 3)}`}</Txt>}
    </group>
  );
}
const r10h = () => [
  `${ALL3} paths of 3 symbols; ${PP.length} collapse to ab`,
  `they are ${ORDER.join(', ')}`,
  ...PP.map((r) => `${r.s} = ${r.s.split('').map((c, t) => nz(POST3[SYM3.indexOf(c)][t], 1)).join(' × ')} = ${nz(r.p, 3)}`),
  `P(ab) = ${PP.map((r) => nz(r.p, 3)).join(' + ')} = ${nz(P_AB, 3)}`,
  `loss = −ln ${nz(P_AB, 3)} = ${nz(LOSS_AB, 3)}`,
];
function P10Pic() {
  const s = useRow();
  const ext = ['ε', 'a', 'ε', 'b', 'ε'];
  return (
    <group>
      <Head>forward table: chance of each state after each frame</Head>
      <Heat x={-3.9} y={-1.0} cw={1.0} ch={0.42} grid={rev(ALPHA)} show={(_i, t) => s(Math.min(1 + t, 4))} max={0.5} size={0.12} rowLab={rev(ext)} colLab={['t0', 't1', 't2']} rowSize={0.13} />
      {s(6) && <Txt x={-4.75} y={1.45} size={0.13} color={COL.grn}>{`last two cells of t2: ${nz(ALPHA[3][2], 3)} + ${nz(ALPHA[4][2], 3)} = ${nz(ALPHA[3][2] + ALPHA[4][2], 3)}`}</Txt>}
    </group>
  );
}
const r10p = () => ['states: ε a ε b ε (text with blanks between)', `t0 starts at ε or a: ${nz(ALPHA[0][0], 1)}, ${nz(ALPHA[1][0], 1)}`, `t1: ${ALPHA.map((r) => nz(r[1], 2)).join(', ')}`, `t2: ${ALPHA.map((r) => nz(r[2], 3)).join(', ')}`, 'each cell adds the cells that may lead to it', `end: ${nz(ALPHA[3][2], 3)} + ${nz(ALPHA[4][2], 3)} = ${nz(ALPHA[3][2] + ALPHA[4][2], 3)}`, 'same answer, no list of paths'];
function P10Gen() {
  const s = useRow();
  return (
    <group>
      <Head>paths for "ab" among all 3^T paths (bar = share, counted by brute force)</Head>
      {COUNT_AB.map((r, i) => s(1 + Math.min(i, 4)) && <Hbar key={r.T} x0={-3.2} y={1.25 - i * 0.38} len={(r.count / r.all) * 4.2} h={0.24} color={COL.vio} text={`${r.count} of ${c3(r.all)}`} label={`T = ${r.T}`} lx={-3.3} />)}
      {s(6) && <Txt x={-4.75} y={-1.5} size={0.115} color={COL.slate}>{`T = 100, 20 letters: ${c3(BIG10.cells)} table cells`}</Txt>}
    </group>
  );
}
const r10g = () => [`T = 3: ${COUNT_AB[1].count} of ${COUNT_AB[1].all} paths`, `T = 8: ${COUNT_AB[6].count} of ${c3(COUNT_AB[6].all)}`, `counts: ${COUNT_AB.map((r) => r.count).join(', ')}`, 'listing paths grows far too fast', `forward table: T × (2L + 1) cells`, `T = 100, L = 20: ${c3(BIG10.cells)} cells`, `the paths: a ${BIG10.digits}-digit count, of ${BIG10.allDigits} digits in all${DP_CHECK ? '' : ' (check failed)'}`];
export const PathMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Five paths for the text ab', title: 'CTC by hand', tone: 'amber', rows: r10h(), Draw: P10Hand },
  { key: 'pic', name: '2 table', cap: '2 · The same sum as a table', title: 'forward table', tone: 'amber', rows: r10p(), Draw: P10Pic },
  { key: 'gen', name: '3 growth', cap: '3 · Why the table is needed', title: 'counting', tone: 'amber', rows: r10g(), Draw: P10Gen },
] as Sc[]} />;

/* ================= 11. word error rate ================= */
const WX = -3.6, WY = -1.1, WCW = 0.62, WCH = 0.3;
const walk = (() => { const cells: [number, number][] = [[0, 0]]; let i = 0, j = 0; OPS.forEach((o) => { if (o.op === 'ok' || o.op === 'sub') { i++; j++; } else if (o.op === 'del') i++; else j++; cells.push([i, j]); }); return cells; })();
function W11Hand() {
  const s = useRow();
  return (
    <group>
      <Head>edit-distance table: reference words down, heard words across</Head>
      <Heat x={WX} y={WY} cw={WCW} ch={WCH} grid={rev(EDIT)} show={(ri, j) => ri === 6 || j === 0 || s(4)} max={6} size={0.11} rowLab={rev(['', ...REF])} colLab={['', ...HYP]} rowSize={0.115} />
      {s(5) && <R x={WX + 3 * WCW} y={WY + (6 - 3) * WCH} w={WCW} h={WCH} color={COL.org} opacity={0.4} z={0.12} />}
      {s(7) && walk.map(([i, j], k) => <R key={k} x={WX + j * WCW} y={WY + (6 - i) * WCH} w={WCW} h={WCH} color={COL.grn} opacity={0.35} z={0.11} />)}
    </group>
  );
}
const r11h = () => [
  `ref: ${REF.join(' ')}  (${REF.length} words)`,
  `hyp: ${HYP.join(' ')}  (${HYP.length} words)`,
  'D[i][j] = edits for the first i ref and j hyp words',
  'edge cells count 0, 1, 2, …: only inserts or deletes',
  'D = min(up + 1, left + 1, diagonal + (differ ? 1 : 0))',
  `D[3][3] (sat vs sit) = D[2][2] + 1 = ${EDIT[2][2]} + 1 = ${EDIT[3][3]}`,
  `bottom right D[6][5] = ${EDIT[6][5]}`,
  `walk back: ${OPS.map((o) => (o.op === 'ok' ? o.r : o.op === 'sub' ? `${o.r}→${o.h}` : `−${o.r}`)).join(' · ')}`,
  `WER = (${COUNTS.sub} + ${COUNTS.del} + ${COUNTS.ins}) ÷ ${REF.length} = ${nz(WER, 3)}`,
];
function W11Pic() {
  const s = useRow();
  const colr = { ok: COL.grn, sub: COL.org, del: COL.red, ins: COL.vio };
  return (
    <group>
      <Head>reference above, heard below; colour shows the kind of error</Head>
      {OPS.map((o, i) => s(1 + Math.min(i, 5)) && (
        <group key={i}>
          <Node x={-4.3 + i * 0.9} y={0.6} w={0.8} h={0.34} label={o.r ?? '—'} color={COL.slate} size={0.13} />
          <Node x={-4.3 + i * 0.9} y={-0.1} w={0.8} h={0.34} label={o.h ?? '—'} color={colr[o.op]} size={0.13} />
          <Label position={[-4.3 + i * 0.9, -0.5, 0.1]} size={0.1} color={colr[o.op]}>{o.op === 'ok' ? 'right' : o.op === 'sub' ? 'wrong word' : o.op === 'del' ? 'missed' : 'extra'}</Label>
        </group>
      ))}
    </group>
  );
}
const r11p = () => [`${OPS.filter((o) => o.op === 'ok').length} of ${REF.length} reference words are right`, `1 substituted: ${OPS.find((o) => o.op === 'sub')?.r} heard as ${OPS.find((o) => o.op === 'sub')?.h}`, `1 deleted: ${OPS.find((o) => o.op === 'del')?.r} never heard`, '0 inserted', `WER = 2 ÷ 6 = ${nz(WER, 3)}`, `letters instead of words: ${Math.round(CER * CHAR.ref.length)} edits ÷ ${CHAR.ref.length} = ${nz(CER, 3)}`, `same speech: ${nz(WER, 3)} on words, ${nz(CER, 3)} on letters`];
function W11Gen() {
  const s = useRow();
  return (
    <group>
      <Head>three scores (bar length = value)</Head>
      {s(1) && <Hbar x0={-3.2} y={1.0} len={WER * 0.9} h={0.3} color={COL.org} text={nz(WER, 3)} label="WER, example" lx={-3.3} />}
      {s(2) && <Hbar x0={-3.2} y={0.5} len={CER * 0.9} h={0.3} color={COL.blu} text={nz(CER, 3)} label="CER, example" lx={-3.3} />}
      {s(4) && <Hbar x0={-3.2} y={-0.1} len={WER2 * 0.9} h={0.3} color={COL.red} text={nz(WER2, 1)} label={`"${REF2.join(' ')}" → 4 words`} lx={-3.3} />}
    </group>
  );
}
const r11g = () => ['WER = (S + D + I) ÷ words in the reference', 'lower is better; 0 means a perfect copy', `ref: ${REF2.join(' ')}   hyp: ${HYP2.join(' ')}`, '3 extra words: 3 inserts', `WER = 3 ÷ 1 = ${nz(WER2, 1)}: it can pass 100%`, 'lowercase and strip punctuation first', 'letters (CER) judge long or rare words fairer'];
export const WerMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Edit distance between two sentences', title: 'WER by hand', tone: 'rose', rows: r11h(), Draw: W11Hand },
  { key: 'pic', name: '2 errors', cap: '2 · Which words went wrong', title: 'the errors', tone: 'rose', rows: r11p(), Draw: W11Pic },
  { key: 'gen', name: '3 scores', cap: '3 · WER can pass 100%', title: 'scores', tone: 'rose', rows: r11g(), Draw: W11Gen },
] as Sc[]} />;

/* ================= 12. text to speech ================= */
function T12Hand() {
  const s = useRow();
  let x = -4.3;
  return (
    <group>
      <Head>"hello": made-up number of mel frames per letter, then the sizes that follow</Head>
      {[...TTS.text].map((ch, i) => { const w = TTS.dur[i] * 0.2; const x0 = x; x += w; return s(1 + Math.min(i, 2)) ? (
        <group key={i}><R x={x0 + 0.01} y={0.4} w={w - 0.02} h={0.5} color={['#bfdbfe', '#bbf7d0', '#fde68a', '#fbcfe8', '#ddd6fe'][i]} z={0.05} /><Label position={[x0 + w / 2, 0.65, 0.1]} size={0.17} color={COL.ink}>{ch}</Label><Label position={[x0 + w / 2, 0.2, 0.1]} size={0.11} color={COL.slate}>{String(TTS.dur[i])}</Label></group>
      ) : null; })}
      {s(4) && <Txt x={-4.3} y={-0.35} size={0.13} color={COL.ink}>{`mel: ${TTS_FRAMES} frames × ${TTS.mels} bands = ${c3(TTS_MEL_NUMS)} numbers`}</Txt>}
      {s(6) && <Txt x={-4.3} y={-0.8} size={0.13} color={COL.grn}>{`waveform: ${c3(TTS_SAMPLES)} samples = ${nz(TTS_SECONDS, 2)} s`}</Txt>}
    </group>
  );
}
const r12h = () => [`text: ${TTS.text} (${TTS.text.length} letters)`, `frames per letter (made up): ${TTS.dur.join(', ')}`, `sum: ${TTS.dur.join(' + ')} = ${TTS_FRAMES} frames`, `mel: ${TTS_FRAMES} × ${TTS.mels} = ${c3(TTS_MEL_NUMS)} numbers`, `each frame stands for ${TTS.hop} samples`, `${TTS_FRAMES} × ${TTS.hop} = ${c3(TTS_SAMPLES)} samples`, `${c3(TTS_SAMPLES)} ÷ ${c3(TTS.fs)} = ${nz(TTS_SECONDS, 2)} s`];
function T12Pic() {
  const s = useRow();
  const st: [string, string, string][] = [['text', `${TTS.text.length} letters`, COL.slate], ['acoustic', 'text to mel', COL.vio], ['mel', `${TTS_FRAMES} × ${TTS.mels}`, COL.amb], ['vocoder', 'mel to wave', COL.blu], ['waveform', `${c3(TTS_SAMPLES)} smp`, COL.grn]];
  return (
    <group>
      <Head>text to speech runs the recognition pipeline backwards</Head>
      {st.map(([a, b, c], i) => s(i + 1) && (
        <group key={a}>
          <Node x={-4.2 + i * 1.1} y={0.4} w={1.0} h={0.6} label={a} color={c} size={0.115} />
          <Label position={[-4.2 + i * 1.1, -0.1, 0.1]} size={0.1} color={COL.slate}>{b}</Label>
          {i > 0 && <Arr a={[-4.2 + i * 1.1 - 0.6, 0.4]} b={[-4.2 + i * 1.1 - 0.52, 0.4]} />}
        </group>
      ))}
    </group>
  );
}
const r12p = () => ['text in, a mel spectrogram out', 'the vocoder turns mel into a waveform', 'recognition: wave → mel → text', 'synthesis: text → mel → wave', 'the same mel is the meeting point', 'details in /docs/speech-audio/speech-audio-tasks'];
function T12Gen() {
  const s = useRow();
  return (
    <group>
      <Head>what a mel spectrogram keeps and loses, per frame</Head>
      {s(1) && <Hbar x0={-3.0} y={1.0} len={201 / 110} h={0.3} color={COL.blu} text="201 (+ 201 phases)" label="STFT frame" lx={-3.1} />}
      {s(2) && <Hbar x0={-3.0} y={0.5} len={80 / 110} h={0.3} color={COL.amb} text="80 (no phase)" label="mel frame" lx={-3.1} />}
    </group>
  );
}
const r12g = () => ['an STFT frame: 201 complex numbers', 'a mel frame: 80 magnitudes only', `magnitudes kept: 80 ÷ 201 = ${nz(TTS_KEPT * 100, 0)}%, phase none`, 'so the vocoder must invent detail', `it makes ${nz(TTS_RATIO, 0)} samples per mel number here`, 'the mel is not exactly reversible', 'durations and pitch are what a TTS model learns'];
export const TtsMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Sizes for the word hello', title: 'TTS sizes', tone: 'green', rows: r12h(), Draw: T12Hand },
  { key: 'pic', name: '2 pipeline', cap: '2 · Text to mel to waveform', title: 'pipeline', tone: 'green', rows: r12p(), Draw: T12Pic },
  { key: 'gen', name: '3 what is lost', cap: '3 · Mel keeps magnitudes only', title: 'lost detail', tone: 'green', rows: r12g(), Draw: T12Gen },
] as Sc[]} />;

/* ================= 13. summary ================= */
function Sum13() {
  const s = useRow();
  const FL: [string, string][] = [['sample', '8000/s'], ['frame', 'hop 4'], ['DFT', '5 bins'], ['mel', '4 bands'], ['log', 'floor'], ['model', 'softmax'], ['CTC', 'rule'], ['WER', 'edits']];
  return (
    <group>
      <Head>one signal, from air pressure to a score</Head>
      {FL.map(([a, b], i) => s(Math.min(i, 7)) && (
        <group key={a}>
          <Node x={-4.4 + i * 0.68} y={0.5} w={0.62} h={0.5} label={a} color={['#64748b', COL.blu, COL.vio, COL.amb, COL.grn, COL.org, COL.red, COL.teal][i]} size={0.115} />
          <Label position={[-4.4 + i * 0.68, 0.05, 0.1]} size={0.09} color={COL.slate}>{b}</Label>
          {i > 0 && <Arr a={[-4.4 + i * 0.68 - 0.36, 0.5]} b={[-4.4 + i * 0.68 - 0.32, 0.5]} />}
        </group>
      ))}
    </group>
  );
}
const r13 = () => ['8 samples: 0, 1.061, 0.5, 1.061, …', `Nyquist ${c3(4000)} Hz; 7 kHz folds to 1 kHz`, `3 bits: ${nz(Q3.sqnr, 1)} dB; about 6 dB per bit`, `DFT: peaks 4 and 2 at 1 and 3 kHz`, 'mel: 1000 Hz ≈ 1000 mel, 4000 Hz = 2146', `CTC: helεloo → ${OUT}`, `WER ${nz(WER, 3)}; ${REAL.frames} frames per second`];
export const SummaryMovie = () => <Story scenes={[{ key: 'hand', name: 'the chain', cap: 'From one wave to a word error rate', title: 'what we worked out', tone: 'blue', rows: r13(), Draw: Sum13 }] as Sc[]} />;
void REAL; void HYP2;
