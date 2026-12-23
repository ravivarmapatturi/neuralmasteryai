/**
 * Audio-fundamentals story, part 2: the DFT of one frame, the spectrogram, the mel scale, the mel filterbank and log-mel.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: spfStoryData.ts.
 */
import type { ReactNode } from 'react';
import { Axes, Cell, COL, Curve, Dot, Head, Hbar, Heat, Label, R, Seg, Story, Txt, VB, bx, by, c3, useRow, type Bx, type Sc } from './SpfKit';
import {
  AMP8, BIN_HZ, CLIP_LEN, E_FILT, EDGE_HZ, EDGE_MEL, FLOOR, K1, K1_IM, K1_RE, LOGMEL, MAG8, MEL80, MEL_EX, MEL_STEP_HIGH, MEL_STEP_LOW, MFCC, N, NF, NFILT, NYQ, OPS_FFT, OPS_NAIVE, P16,
  REAL, SPEC, SPEC16, SPEC_GRID, SPEC_MAX, W_BIN, X8, hz2mel, mel2hz, nz, tri,
} from './spfStoryData';

/* ================= 5. the DFT of one frame ================= */
function D5Hand() {
  const s = useRow();
  const cw = 0.48, x0 = -3.9;
  const rows: [string, (n: number) => string][] = [['x[n]', (n) => nz(X8[n], 2)], ['cos 45n°', (n) => nz(K1[n].c, 2)], ['x·cos', (n) => nz(K1[n].re, 2)], ['−x·sin', (n) => nz(K1[n].im, 2)]];
  return (
    <group>
      <Head>the frequency-1 kHz bin of the 8-sample frame, term by term</Head>
      {Array.from({ length: N }, (_, n) => <Label key={n} position={[x0 + (n + 0.5) * cw, 1.45, 0.1]} size={0.115} color={COL.slate}>{`n=${n}`}</Label>)}
      {rows.map(([name, f], r) => (
        <group key={name}>
          <Label position={[x0 - 0.1, 1.0 - r * 0.5, 0.1]} size={0.115} color={COL.slate} anchorX="right">{name}</Label>
          {(r === 0 || (r === 1 && s(2)) || (r === 2 && s(3)) || (r === 3 && s(4))) && Array.from({ length: N }, (_, n) => <Cell key={n} x={x0 + (n + 0.5) * cw} y={1.0 - r * 0.5} w={cw} h={0.42} fill={['#e2e8f0', '#f1f5f9', '#dbeafe', '#fee2e2'][r]} text={f(n)} size={0.105} />)}
        </group>
      ))}
      {s(5) && <Label position={[x0 + 8 * cw + 0.4, 0.0, 0.1]} size={0.13} color={COL.blu}>{`Σ = ${nz(K1_RE, 1)}`}</Label>}
      {s(6) && <Label position={[x0 + 8 * cw + 0.4, -0.5, 0.1]} size={0.13} color={COL.red}>{`Σ = ${nz(K1_IM, 1)}`}</Label>}
      {s(6) && <Txt x={-4.5} y={-1.3} color={COL.ink} size={0.14}>{`X[1] = ${nz(K1_RE, 1)} ${K1_IM < 0 ? '−' : '+'} ${nz(Math.abs(K1_IM), 1)}j`}</Txt>}
    </group>
  );
}
const r5h = () => [
  `${N} samples in, ${N} complex numbers out`,
  'X[k] = Σ x[n]·(cos(45kn°) − j·sin(45kn°))',
  `k=1, real: ${K1.map((r) => nz(r.re, 2)).join(', ')}`,
  `k=1, imag: ${K1.map((r) => nz(r.im, 2)).join(', ')}`,
  `real sum = ${nz(K1_RE, 1)}`,
  `imaginary sum = ${nz(K1_IM, 1)}`,
  `|X[1]| = ${nz(MAG8[1], 1)}, amplitude 2·${nz(MAG8[1], 1)} ÷ 8 = ${nz(AMP8[1], 1)}`,
  `same way: |X[3]| = ${nz(MAG8[3], 1)}, amplitude ${nz(AMP8[3], 1)}`,
];
function D5Pic() {
  const s = useRow();
  const mx = 4.5;
  return (
    <group>
      <Head>size of each frequency bin for the 8-sample frame</Head>
      <Seg a={[-4.4, -1.0]} b={[2.0, -1.0]} color={COL.slate} width={1.5} />
      {MAG8.map((m, k) => s(k < 5 ? 1 + Math.floor(k / 2) : 4) && (
        <group key={k}>
          <VB x={-3.9 + k * 0.6} y0={-1.0} w={0.4} h={(m / mx) * 2.4} color={k <= 4 ? (k === 1 ? COL.blu : k === 3 ? COL.org : COL.slate) : '#cbd5e1'} text={nz(m, 1)} />
          <Label position={[-3.9 + k * 0.6, -1.2, 0.1]} size={0.105} color={k <= 4 ? COL.slate : '#94a3b8'}>{`k=${k}`}</Label>
          <Label position={[-3.9 + k * 0.6, -1.38, 0.1]} size={0.095} color={k <= 4 ? COL.slate : '#94a3b8'}>{`${k} kHz`}</Label>
        </group>
      ))}
      {s(5) && <Txt x={-4.3} y={1.55} size={0.115} color={COL.slate}>grey bins 5 to 7 are mirror images of 3 to 1</Txt>}
    </group>
  );
}
const r5p = () => ['bin k sits at k × 1000 Hz', `|X| = ${MAG8.slice(0, 5).map((m) => nz(m, 0)).join(', ')} for k = 0 to 4`, 'a peak at 1 kHz, height 4', 'a peak at 3 kHz, height 2', 'everything else is exactly 0', 'the frame was built from those two tones', 'so the transform gives them back'];
function D5Gen() {
  const s = useRow();
  return (
    <group>
      <Head>cost of the transform: multiplications for N samples (textbook counts)</Head>
      {s(1) && <Hbar x0={-3.3} y={1.0} len={OPS_NAIVE / 64 * 0.9} h={0.3} color={COL.red} text={`${OPS_NAIVE}`} label="N = 8, sum" lx={-3.4} />}
      {s(2) && <Hbar x0={-3.3} y={0.5} len={OPS_FFT / 64 * 0.9} h={0.3} color={COL.grn} text={`${OPS_FFT}`} label="N = 8, FFT" lx={-3.4} />}
      {s(3) && <Txt x={-4.75} y={-0.2} color={COL.ink}>{`N = 512:  ${c3(512 * 512)} against ${c3((512 / 2) * 9)}`}</Txt>}
      {s(5) && <Txt x={-4.75} y={-0.7} color={COL.slate}>{`speech frame: 400 samples, ${REAL.bins} bins, ${REAL.binHz} Hz apart`}</Txt>}
    </group>
  );
}
const r5g = () => ['bin k is at k × fs ÷ N', 'a real frame of N samples gives N ÷ 2 + 1 bins', `by hand: N² = ${OPS_NAIVE} multiplications`, `FFT: (N÷2)·log2 N = ${OPS_FFT}`, `N = 512: ${c3(512 * 512)} against ${c3(256 * 9)}`, `speech: 400 samples, ${REAL.bins} bins`, `bins ${REAL.binHz} Hz apart (16000 ÷ 400)`];
export const DftMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · One bin of an 8-sample DFT', title: 'DFT by hand', tone: 'violet', rows: r5h(), Draw: D5Hand },
  { key: 'pic', name: '2 bins', cap: '2 · The five bins', title: 'the bins', tone: 'violet', rows: r5p(), Draw: D5Pic },
  { key: 'gen', name: '3 the FFT', cap: '3 · General view and cost', title: 'in general', tone: 'violet', rows: r5g(), Draw: D5Gen },
] as Sc[]} />;

/* ================= 6. the spectrogram ================= */
const f2 = (v: number) => nz(v, 2);
function G6Hand() {
  const s = useRow();
  return (
    <group>
      <Head>two frames of the clip, Hann window, then DFT: five numbers each</Head>
      {s(3) && <Heat x={-3.4} y={-1.5} cw={0.9} ch={0.5} grid={SPEC_GRID.map((r) => [r[0]])} max={SPEC_MAX} size={0.13} rowLab={['0 kHz', '1 kHz', '2 kHz', '3 kHz', '4 kHz']} colLab={['frame 0']} rowSize={0.11} />}
      {s(4) && <Heat x={-1.9} y={-1.5} cw={0.9} ch={0.5} grid={SPEC_GRID.map((r) => [r[6]])} max={SPEC_MAX} size={0.13} colLab={['frame 6']} rowSize={0.11} />}
      {s(1) && <Txt x={-4.75} y={1.45} color={COL.ink}>{'peak height = A · N ÷ 4'}</Txt>}
      {s(2) && <Txt x={-4.75} y={1.15} color={COL.blu}>{'1 kHz: 1 × 8 ÷ 4 = 2   3 kHz: ½ × 8 ÷ 4 = 1'}</Txt>}
    </group>
  );
}
const r6h = () => ['Hann-windowed DFT of an 8-sample frame', 'tone of height A gives a peak A·N ÷ 4', `1 kHz: 1×8÷4 = 2, 3 kHz: ½×8÷4 = 1`, `frame 0 (samples 0–7): ${SPEC[0].map(f2).join(', ')}`, `frame 6 (samples 24–31): ${SPEC[6].map(f2).join(', ')}`, 'bin 2 also gets half of a neighbour peak', 'the 3 kHz tone shows only in frame 6', 'the tiny seeded noise adds about 0.02'];
const SB: Bx = { x0: -4.3, y0: -1.0, w: 4.8, h: 2.5, xr: [0, 7], yr: [0, 5] };
function G6Pic() {
  const s = useRow();
  const cw = SB.w / 7, ch = SB.h / 5;
  return (
    <group>
      <Head>the spectrogram: 7 frames across, 5 frequency bins up, blue = louder</Head>
      <Heat x={SB.x0} y={SB.y0} cw={cw} ch={ch} grid={SPEC_GRID} show={(_i, f) => s(Math.min(1 + f, 6))} max={SPEC_MAX} size={0.1} rowLab={['0', '1k', '2k', '3k', '4k']} colLab={SPEC.map((_, f) => `f${f}`)} hiCol={s(7) ? 3 : undefined} />
      <Label position={[SB.x0 + SB.w / 2, SB.y0 - 0.38, 0.1]} size={0.115} color={COL.slate}>frame number (each step is 4 samples = 0.5 ms)</Label>
    </group>
  );
}
const r6p = () => ['each column is one frame', 'a steady blue band at 1 kHz all along', 'a second band at 3 kHz from frame 4 on', 'frame 3 straddles the start (a bit of both)', 'bins 2 and 4 carry window leakage', 'time left to right, frequency up', 'a model reads this as an image'];
const GB1 = { x: -4.4, y: -1.0 };
function G6Gen() {
  const s = useRow();
  return (
    <group>
      <Head>the same clip with a longer window: finer in frequency, coarser in time</Head>
      {s(1) && <Heat x={GB1.x} y={GB1.y} cw={0.42} ch={0.28} grid={SPEC_GRID} max={SPEC_MAX} text={false} rowLab={['0', '1k', '2k', '3k', '4k']} colLab={SPEC.map((_, f) => `${f}`)} rowSize={0.1} />}
      {s(2) && <Heat x={-1.2} y={GB1.y} cw={0.6} ch={0.2} grid={SPEC16.grid} max={SPEC_MAX * 2} text={false} rowLab={['0', '', '1k', '', '2k', '', '3k', '', '4k']} colLab={SPEC16.grid[0].map((_, f) => `${f}`)} rowSize={0.1} />}
      <Txt x={GB1.x} y={0.6} size={0.115} color={COL.ink}>N = 8: 5 bins, 7 frames</Txt>
      <Txt x={-1.2} y={0.9} size={0.115} color={COL.ink}>N = 16: 9 bins, 3 frames</Txt>
    </group>
  );
}
const r6g = () => ['window N = 8: bins 1,000 Hz apart, 7 frames', `window N = 16: bins ${BIN_HZ} Hz apart, ${SPEC16.nf} frames`, 'longer window: finer pitch, blurrier time', `real speech: window ${REAL.win}, hop ${REAL.hop} at 16 kHz`, `= 25 ms and 10 ms, ${REAL.bins} bins, ${REAL.binHz} Hz apart`, `1 s of audio gives ${REAL.frames} frames (no padding)`, 'a mel spectrogram, next, squeezes the bins'];
export const SpecMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Two frames, five numbers each', title: 'frames to columns', tone: 'blue', rows: r6h(), Draw: G6Hand },
  { key: 'pic', name: '2 spectrogram', cap: '2 · All seven frames stacked', title: 'spectrogram', tone: 'blue', rows: r6p(), Draw: G6Pic },
  { key: 'gen', name: '3 window size', cap: '3 · Window length changes the picture', title: 'trade-off', tone: 'blue', rows: r6g(), Draw: G6Gen },
] as Sc[]} />;
void CLIP_LEN;

/* ================= 7. the mel scale ================= */
const MBX: Bx = { x0: -4.3, y0: -1.2, w: 4.9, h: 2.7, xr: [0, 4000], yr: [0, 2300] };
function M7Hand() {
  const s = useRow();
  return (
    <group>
      <Head>mel = 2595 · log10(1 + Hz ÷ 700): a pitch scale that follows hearing</Head>
      <GraphAxes>
        {s(1) && <Dot p={[bx(MBX, 1000), by(MBX, MEL_EX[2].m)]} r={0.09} color={COL.org} z={0.2} />}
        {s(4) && <Dot p={[bx(MBX, 4000), by(MBX, MEL_EX[4].m)]} r={0.09} color={COL.grn} z={0.2} />}
        {s(6) && <Dot p={[bx(MBX, mel2hz(EDGE_MEL[1])), by(MBX, EDGE_MEL[1])]} r={0.09} color={COL.vio} z={0.2} />}
      </GraphAxes>
    </group>
  );
}
function GraphAxes({ children }: { children?: ReactNode }) {
  return (
    <Axes b={MBX} xl="frequency (Hz)" yl="mel" xt={[0, 1000, 2000, 3000, 4000]} yt={[0, 500, 1000, 1500, 2000]} ts={0.11}>
      <Curve b={MBX} f={hz2mel} color={COL.blu} width={3} />
      {children}
    </Axes>
  );
}
const lg = (f: number) => Math.log10(1 + f / 700);
const r7h = () => [
  'f = 1000 Hz:  1 + 1000 ÷ 700 = ' + nz(1 + 1000 / 700, 4),
  `log10(${nz(1 + 1000 / 700, 4)}) = ${nz(lg(1000), 4)}`,
  `2595 × ${nz(lg(1000), 4)} = ${nz(MEL_EX[2].m, 1)}  (about 1000 mel)`,
  `f = 4000: 1 + 4000 ÷ 700 = ${nz(1 + 4000 / 700, 3)}`,
  `log10 = ${nz(lg(4000), 4)}, × 2595 = ${nz(MEL_EX[4].m, 1)} mel`,
  `back: f = 700 · (10^(m ÷ 2595) − 1)`,
  `m = ${nz(EDGE_MEL[1], 1)}: 10^${nz(EDGE_MEL[1] / 2595, 4)} = ${nz(10 ** (EDGE_MEL[1] / 2595), 4)}`,
  `f = 700 × ${nz(10 ** (EDGE_MEL[1] / 2595) - 1, 4)} = ${nz(mel2hz(EDGE_MEL[1]), 1)} Hz`,
];
function M7Pic() {
  const s = useRow();
  return (
    <group>
      <Head>equal steps in mel are unequal steps in hertz</Head>
      <GraphAxes>
        {EDGE_MEL.map((m, i) => i > 0 && s(i) && (
          <group key={i}>
            <Seg a={[bx(MBX, 0), by(MBX, m)]} b={[bx(MBX, mel2hz(m)), by(MBX, m)]} color={COL.org} width={1.5} dashed z={0.1} />
            <Seg a={[bx(MBX, mel2hz(m)), by(MBX, m)]} b={[bx(MBX, mel2hz(m)), by(MBX, 0)]} color={COL.org} width={1.5} dashed z={0.1} />
            <Label position={[bx(MBX, mel2hz(m)), by(MBX, 0) - 0.66, 0.1]} size={0.1} color={COL.org}>{nz(mel2hz(m), 0)}</Label>
          </group>
        ))}
      </GraphAxes>
    </group>
  );
}
const r7p = () => [`mel edges every ${nz(EDGE_MEL[1], 1)} mel`, ...[1, 2, 3, 4, 5].map((i) => `edge ${i}: ${nz(EDGE_MEL[i], 1)} mel = ${nz(mel2hz(EDGE_MEL[i]), 0)} Hz`), `the Hz gaps widen: ${EDGE_HZ.slice(1).map((e, i) => nz(e - EDGE_HZ[i], 0)).join(', ')}`, 'low pitches get fine bands, high ones coarse'];
function M7Gen() {
  const s = useRow();
  return (
    <group>
      <Head>the same 500 Hz step, heard very differently (length = mel)</Head>
      {s(1) && <Hbar x0={-3.0} y={1.0} len={MEL_STEP_LOW / 250} h={0.32} color={COL.grn} text={`${nz(MEL_STEP_LOW, 0)} mel`} label="0 → 500 Hz" lx={-3.1} />}
      {s(2) && <Hbar x0={-3.0} y={0.5} len={MEL_STEP_HIGH / 250} h={0.32} color={COL.org} text={`${nz(MEL_STEP_HIGH, 0)} mel`} label="3500 → 4000" lx={-3.1} />}
      {s(4) && <Hbar x0={-3.0} y={-0.3} len={MEL80.first / 100} h={0.3} color={COL.grn} text={`${nz(MEL80.first, 0)} Hz`} label="80 filters: first" lx={-3.1} />}
      {s(5) && <Hbar x0={-3.0} y={-0.8} len={MEL80.last / 100} h={0.3} color={COL.org} text={`${nz(MEL80.last, 0)} Hz`} label="80 filters: last" lx={-3.1} />}
    </group>
  );
}
const r7g = () => [`0 to 500 Hz: ${nz(MEL_STEP_LOW, 0)} mel`, `3500 to 4000 Hz: ${nz(MEL_STEP_HIGH, 0)} mel`, `${nz(MEL_STEP_LOW / MEL_STEP_HIGH, 1)} times as many mel at the bottom`, 'a mel spectrogram makes bands even in mel', `80 bands to 8 kHz: first ${nz(MEL80.first, 0)} Hz wide, last ${nz(MEL80.last, 0)}`, 'many fine bands where speech detail lives'];
export const MelMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Hertz to mel and back', title: 'mel by hand', tone: 'amber', rows: r7h(), Draw: M7Hand },
  { key: 'pic', name: '2 picture', cap: '2 · Even steps in mel', title: 'mel steps', tone: 'amber', rows: r7p(), Draw: M7Pic },
  { key: 'gen', name: '3 widths', cap: '3 · Fine at the bottom, coarse on top', title: 'band widths', tone: 'amber', rows: r7g(), Draw: M7Gen },
] as Sc[]} />;

/* ================= 8. mel filterbank, log-mel, MFCC ================= */
const FX = (f: number) => -4.3 + (f / NYQ) * 4.4;
const FC = [COL.vio, COL.blu, COL.grn, COL.org];
function F8Spec({ nfilt, tri: showTri }: { nfilt: number; tri?: boolean }) {
  return (
    <group>
      <Seg a={[-4.4, -0.8]} b={[0.2, -0.8]} color={COL.slate} width={1.5} />
      {P16.map((p, k) => <group key={k}><VB x={FX(k * BIN_HZ)} y0={-0.8} w={0.16} h={(p / 64) * 1.1} color="#475569" text={p > 0 ? nz(p, 0) : undefined} /><Label position={[FX(k * BIN_HZ), -0.97, 0.1]} size={0.09} color={COL.slate}>{`${k * BIN_HZ}`}</Label></group>)}
      {showTri && Array.from({ length: nfilt }, (_, j) => (
        <group key={j}>
          <Seg a={[FX(EDGE_HZ[j]), -0.8]} b={[FX(EDGE_HZ[j + 1]), 0.9]} color={FC[j]} width={2.2} z={0.09} />
          <Seg a={[FX(EDGE_HZ[j + 1]), 0.9]} b={[FX(EDGE_HZ[j + 2]), -0.8]} color={FC[j]} width={2.2} z={0.09} />
        </group>
      ))}
    </group>
  );
}
function F8Hand() {
  const s = useRow();
  return (
    <group>
      <Head>mel triangles over the power of a 16-sample frame</Head>
      <F8Spec nfilt={s(3) ? 4 : s(2) ? 2 : 0} tri={s(2)} />
      {s(4) && <Dot p={[FX(1000), 0.9 - 1.7 * (1 - tri(1, 1000))]} r={0.07} color={COL.blu} z={0.2} />}
      <Txt x={-4.75} y={1.45} size={0.115} color={COL.slate}>grey bars: power; coloured triangles: filters 1 to 4</Txt>
    </group>
  );
}
const E = EDGE_HZ.map((e) => nz(e, 0));
const r8h = () => [
  `${NF} samples: bins ${BIN_HZ} Hz apart, power |X|²`,
  `1 kHz: 8² = ${nz(P16[2], 0)};  3 kHz: 4² = ${nz(P16[6], 0)}`,
  `edges (Hz): ${E.join(', ')}`,
  `1 kHz is between ${E[2]} and ${E[3]}`,
  `filter 2: (${E[3]}−1000)÷(${E[3]}−${E[2]}) = ${nz(tri(1, 1000), 3)}`,
  `filter 3: (1000−${E[2]})÷(${E[3]}−${E[2]}) = ${nz(tri(2, 1000), 3)}`,
  `3 kHz, filter 4: (4000−3000)÷(4000−${E[4]}) = ${nz(tri(3, 3000), 3)}`,
  `energies: ${E_FILT.map((e) => nz(e, 1)).join(', ')}`,
  `log10(E + ${FLOOR}) = ${LOGMEL.map((v) => nz(v, 2)).join(', ')}`,
];
function F8Pic() {
  const s = useRow();
  return (
    <group>
      <Head>four energies, then their logs</Head>
      {E_FILT.map((e, j) => s(1 + j) && <Hbar key={j} x0={-3.3} y={1.3 - j * 0.35} len={(e / 46) * 2.6} h={0.24} color={FC[j]} text={nz(e, 1)} label={`filter ${j + 1}`} lx={-3.4} />)}
      {LOGMEL.map((l, j) => s(5) && <VB key={`v${j}`} x={-2.2 + j * 0.75} y0={-0.7} w={0.4} h={Math.max(l, 0) * 0.35} color={FC[j]} text={nz(l, 2)} label={`f${j + 1}`} />)}
      {s(5) && <Txt x={-4.75} y={0.0} size={0.115} color={COL.slate}>log10 of each energy:</Txt>}
      {s(6) && <Txt x={-4.75} y={-1.4} size={0.115} color={COL.red}>filter 1 had 0 energy: its log is the floor, −3</Txt>}
    </group>
  );
}
const r8p = () => ['four numbers describe the frame', `filter 2 holds most: ${nz(E_FILT[1], 1)}`, `filter 3: ${nz(E_FILT[2], 1)}, filter 4: ${nz(E_FILT[3], 1)}`, 'filter 1 (up to 800 Hz) heard nothing', 'the log squeezes the range, like loudness', 'ratios become differences', 'the floor keeps log(0) finite'];
function F8Gen() {
  const s = useRow();
  return (
    <group>
      <Head>log-mel values (toy numbers) and their cosine transform</Head>
      {MFCC.map((c, k) => s(2 + k) && <group key={k}><R x={-3.3 + k * 1.0 - 0.25} y={Math.min(0, c * 0.3)} w={0.5} h={Math.max(Math.abs(c) * 0.3, 0.015)} color={k < 2 ? COL.grn : '#cbd5e1'} z={0.05} /><Label position={[-3.3 + k * 1.0, c >= 0 ? c * 0.3 + 0.13 : c * 0.3 - 0.13, 0.1]} size={0.115} color={COL.ink}>{nz(c, 2)}</Label><Label position={[-3.3 + k * 1.0, c >= 0 ? -0.15 : 0.15, 0.1]} size={0.11} color={COL.slate}>{`c${k}`}</Label></group>)}
      {s(6) && <Txt x={-4.75} y={-1.4} size={0.115} color={COL.slate}>green: kept (the idea), grey: dropped</Txt>}
    </group>
  );
}
const r8g = () => ['MFCC idea: a cosine transform of log-mel', `c0 = ${LOGMEL.map((v) => nz(v, 2)).join(' + ')} = ${nz(MFCC[0], 2)}`, `c1 = Σ L·cos(π(j+½)÷4) = ${nz(MFCC[1], 2)}`, `c2 = ${nz(MFCC[2], 2)}, c3 = ${nz(MFCC[3], 2)}`, 'keep the first few: a short summary', 'real systems: 13 of 40 or 80 bands', 'neural models mostly take log-mel directly'];
export const FiltMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Four mel filters on one frame', title: 'filterbank', tone: 'green', rows: r8h(), Draw: F8Hand },
  { key: 'pic', name: '2 log-mel', cap: '2 · Energies and their logs', title: 'log-mel', tone: 'green', rows: r8p(), Draw: F8Pic },
  { key: 'gen', name: '3 MFCC', cap: '3 · The MFCC idea', title: 'MFCC', tone: 'green', rows: r8g(), Draw: F8Gen },
] as Sc[]} />;
void NFILT; void W_BIN; void R; void K1_IM;
