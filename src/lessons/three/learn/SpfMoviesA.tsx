/**
 * Audio-fundamentals story, part 1: sampling, aliasing, quantising, framing and windowing.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: spfStoryData.ts.
 */
import { Arr, Axes, COL, Curve, Dot, Head, Hbar, Label, Node, R, Seg, Stems, Story, Txt, VB, WB, bx, by, c3, useRow, type Sc } from './SpfKit';
import { ALIAS_TABLE, A1, A2, F1, F2, FS, HANN8, LEAK, LEAK_FAR, NYQ, PER_BIT, Q3, Q3_STEP_IDX, SQNR, TERMS, TONE1, TONE7, X8, X8_HANN, CLIP, CLIP_LEN, HOP, N, N_FRAMES, xs, nz } from './spfStoryData';
import { Poly } from './ProbKit';

const sumCurve = (x: number) => xs(x / FS);
const XT = [0, 1, 2, 3, 4, 5, 6, 7];

/* ================= 1. sampling ================= */
function S1Hand() {
  const s = useRow();
  const upto = s(5) ? 8 : s(4) ? 5 : s(3) ? 4 : s(2) ? 3 : s(1) ? 2 : 1;
  return (
    <group>
      <Head>one millisecond of a sum of two tones, measured every 0.125 ms</Head>
      <Axes b={WB} title="x(t) = sin(2π·1000·t) + ½ sin(2π·3000·t)" xl="sample number n  (n = 0 is t = 0, n = 1 is 0.125 ms)" xt={XT} yt={[-1, 0, 1]} ts={0.11}>
        <Curve b={WB} f={sumCurve} color="#94a3b8" width={2} />
        <Stems ys={X8} upto={upto} />
      </Axes>
      {X8.slice(0, upto).map((v, n) => <Label key={n} position={[bx(WB, n), by(WB, v) + (v >= 0 ? 0.17 : -0.17), 0.2]} size={0.105} color={COL.ink}>{nz(v, 2)}</Label>)}
    </group>
  );
}
const T = TERMS;
const r1h = () => [
  `t = n ÷ ${c3(FS)} s, so one step is ${nz(T[1].t, 3)} ms`,
  `n=1: ${nz(T[1].a)} + ${nz(T[1].b)} = ${nz(X8[1])}`,
  `n=2: ${nz(T[2].a)} + ${nz(T[2].b)} = ${nz(X8[2])}`,
  `n=3: ${nz(T[3].a)} + ${nz(T[3].b)} = ${nz(X8[3])}`,
  `n=0 and n=4 are both ${nz(X8[0])}`,
  `n=5, 6, 7: ${nz(X8[5])}, ${nz(X8[6])}, ${nz(X8[7])}`,
  'the first half-cycle, upside down',
  `${c3(FS)} numbers a second like these`,
];
function S1Pic() {
  const s = useRow();
  return (
    <group>
      <Head>the sum, and the two tones it is made of</Head>
      <Axes b={WB} title="blue 1 kHz  +  orange ½ × 3 kHz  =  grey sum" xl="sample number n" xt={XT} yt={[-1, 0, 1]} ts={0.11}>
        {s(1) && <Curve b={WB} f={(x) => A1 * Math.sin((2 * Math.PI * F1 * x) / FS)} color={COL.blu} width={2} />}
        {s(2) && <Curve b={WB} f={(x) => A2 * Math.sin((2 * Math.PI * F2 * x) / FS)} color={COL.org} width={2} />}
        {s(3) && <Curve b={WB} f={sumCurve} color="#475569" width={3} />}
        {s(4) && <Stems ys={X8} color={COL.grn} />}
      </Axes>
    </group>
  );
}
const r1p = () => ['blue: 1 kHz, height 1', 'orange: 3 kHz, height ½', 'grey: their sum, what a microphone gives', 'green dots: the eight samples', 'blue peaks at n = 2, orange has 3 cycles', 'from the dots alone, the later steps', 'must pull the two tones apart again'];
const RATES = [[8000, 'telephone'], [16000, 'speech models'], [44100, 'CD music'], [48000, 'video']] as const;
function S1Gen() {
  const s = useRow();
  return (
    <group>
      <Head>numbers per second at common sampling rates (bar length = rate)</Head>
      {RATES.map(([r, n], i) => s(i + 1) && <Hbar key={r} x0={-3.0} y={1.1 - i * 0.55} len={r / 20000} h={0.3} color={[COL.slate, COL.grn, COL.blu, COL.vio][i]} text={`${c3(r)}  ${n}`} label={`${nz(r / 1000, 1)} kHz`} lx={-3.1} />)}
      {s(5) && <Txt x={-4.75} y={-1.2} color={COL.ink}>{`16 kHz, 16 bit: ${c3(16000 * 2)} bytes a second, ${c3(16000 * 2 * 60)} bytes a minute`}</Txt>}
    </group>
  );
}
const r1g = () => ['sampling rate fs = samples per second', `fs = ${c3(FS)}: ${c3(FS / 1000)} samples each millisecond`, 'speech models usually take 16,000', 'music uses 44,100 or 48,000', 'each sample is one number', `16 kHz × 2 bytes (16 bit) = ${c3(32000)} B/s`, `one minute: ${c3(16000 * 2 * 60)} bytes`];
export const SampleMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Eight samples of one signal, worked out', title: 'sampling by hand', tone: 'blue', rows: r1h(), Draw: S1Hand },
  { key: 'pic', name: '2 picture', cap: '2 · The sum and its two tones', title: 'the signal', tone: 'blue', rows: r1p(), Draw: S1Pic },
  { key: 'gen', name: '3 rates', cap: '3 · Sampling rates in use', title: 'rates', tone: 'blue', rows: r1g(), Draw: S1Gen },
] as Sc[]} />;

/* ================= 2. Nyquist and aliasing ================= */
function S2Hand() {
  const s = useRow();
  return (
    <group>
      <Head>a 7 kHz tone, measured eight times per millisecond</Head>
      <Axes b={WB} title="red: the real 7 kHz tone  (dots: what the sampler records)" xl="sample number n" xt={XT} yt={[-1, 0, 1]} ts={0.11}>
        <Curve b={WB} f={(x) => Math.sin((2 * Math.PI * 7000 * x) / FS)} color={COL.red} width={2} n={400} />
        <Stems ys={TONE7} upto={s(4) ? 8 : s(3) ? 4 : s(2) ? 3 : s(1) ? 2 : 1} color={COL.red} />
      </Axes>
    </group>
  );
}
const r2h = () => [
  `fs = ${c3(FS)} Hz, so Nyquist = fs ÷ 2 = ${c3(NYQ)} Hz`,
  `7 kHz tone: n=1 is sin(2π·7/8) = sin 315° = ${nz(TONE7[1])}`,
  `n=2: sin 630° = sin 270° = ${nz(TONE7[2])}`,
  `n=3: sin 945° = sin 225° = ${nz(TONE7[3])}`,
  `a 1 kHz tone gives ${nz(TONE1[1])}, ${nz(TONE1[2])}, ${nz(TONE1[3])}`,
  'the 7 kHz samples are minus the 1 kHz ones',
  `seen at |7000 − ${c3(FS)}| = ${c3(Math.abs(7000 - FS))} Hz`,
];
function S2Pic() {
  const s = useRow();
  return (
    <group>
      <Head>two different waves, one set of dots</Head>
      <Axes b={WB} title="red: 7 kHz.  blue: 1 kHz turned upside down" xl="sample number n" xt={XT} yt={[-1, 0, 1]} ts={0.11}>
        {s(1) && <Curve b={WB} f={(x) => Math.sin((2 * Math.PI * 7000 * x) / FS)} color={COL.red} width={2} n={400} />}
        {s(2) && <Curve b={WB} f={(x) => -Math.sin((2 * Math.PI * 1000 * x) / FS)} color={COL.blu} width={2.6} />}
        {s(3) && <Stems ys={TONE7} color={COL.grn} />}
      </Axes>
    </group>
  );
}
const r2p = () => ['red wiggles 7 times per 1 ms', 'blue wiggles once, flipped', 'green dots sit on both curves', 'the sampler only keeps the dots', 'so it records "1 kHz" for a 7 kHz tone', 'the fold cannot be undone afterwards', 'filter above fs ÷ 2 before sampling'];
function S2Gen() {
  const s = useRow();
  const X = (f: number) => -4.3 + (f / 9000) * 4.9;
  return (
    <group>
      <Head>where a tone lands after sampling at 8 kHz</Head>
      <Seg a={[X(0), 0]} b={[X(9000), 0]} color={COL.slate} width={2} />
      {[0, 2000, 4000, 6000, 8000].map((f) => <Label key={f} position={[X(f), -0.22, 0.1]} size={0.11} color={COL.slate}>{`${f / 1000} kHz`}</Label>)}
      <Seg a={[X(NYQ), -0.1]} b={[X(NYQ), 1.3]} color={COL.org} width={2} dashed />
      <Txt x={X(NYQ)} y={-0.5} size={0.11} color={COL.org} anchor="center">Nyquist 4 kHz</Txt>
      {ALIAS_TABLE.map((r, i) => s(i + 1) && (
        <group key={r.f}>
          <Dot p={[X(r.f), 0]} r={0.08} color={r.over ? COL.red : COL.grn} />
          {r.over && <Seg a={[X(r.f), 0.1]} b={[X(r.f), 0.45 + (i - 3) * 0.36]} color={COL.red} width={1.2} dashed />}
          {r.over && <Arr a={[X(r.f), 0.45 + (i - 3) * 0.36]} b={[X(r.seen), 0.45 + (i - 3) * 0.36]} color={COL.red} />}
          {r.over && <Seg a={[X(r.seen), 0.45 + (i - 3) * 0.36]} b={[X(r.seen), 0.1]} color={COL.red} width={1.2} dashed />}
          {r.over && <Txt x={(X(r.f) + X(r.seen)) / 2} y={0.58 + (i - 3) * 0.36} size={0.105} color={COL.red} anchor="center">{`${r.f / 1000} kHz → ${r.seen / 1000} kHz`}</Txt>}
        </group>
      ))}
      {s(7) && <Txt x={-4.75} y={-1.2} color={COL.ink}>speech at 16 kHz: Nyquist 8 kHz, above almost all speech energy</Txt>}
    </group>
  );
}
const r2g = () => ['seen = |f − k·fs|, k the nearest whole number', ...ALIAS_TABLE.slice(3, 6).map((r) => `${c3(r.f)} Hz is recorded as ${c3(r.seen)} Hz`), 'tones up to 4,000 Hz come through unchanged', 'folded tones look like real low tones', 'rule: fs must exceed twice the highest tone', 'speech at 16 kHz keeps everything below 8 kHz'];
export const AliasMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · A 7 kHz tone sampled at 8 kHz', title: 'aliasing by hand', tone: 'rose', rows: r2h(), Draw: S2Hand },
  { key: 'pic', name: '2 picture', cap: '2 · Two waves through the same dots', title: 'same dots', tone: 'rose', rows: r2p(), Draw: S2Pic },
  { key: 'gen', name: '3 the rule', cap: '3 · Where each tone lands', title: 'the fold', tone: 'rose', rows: r2g(), Draw: S2Gen },
] as Sc[]} />;

/* ================= 3. quantisation ================= */
const QB = { ...WB, yr: [-1.6, 1.6] as [number, number] };
function S3Hand() {
  const s = useRow();
  const n = s(5) ? 8 : s(4) ? 3 : s(3) ? 2 : 1;
  return (
    <group>
      <Head>each sample is rounded to the nearest of 8 allowed heights</Head>
      <Axes b={QB} title="grey lines: the 8 levels, 0.375 apart" xl="sample number n" xt={XT} yt={[-1.5, -0.75, 0, 0.75, 1.5]} ts={0.11} grid={false}>
        {Array.from({ length: 8 }, (_, i) => -1.5 + i * Q3.delta).map((l) => <Seg key={l} a={[bx(QB, -0.4), by(QB, l)]} b={[bx(QB, 7.4), by(QB, l)]} color="#cbd5e1" width={1} z={0.02} />)}
        <Stems b={QB} ys={X8} upto={Math.max(n, 2)} color={COL.blu} />
        {Q3.q.slice(0, n).map((q, i) => s(2) && <R key={i} x={bx(QB, i) - 0.09} y={by(QB, q) - 0.05} w={0.18} h={0.1} color={COL.org} z={0.15} />)}
      </Axes>
    </group>
  );
}
const r3h = () => [
  '3 bits is 2³ = 8 levels over −1.5 to 1.5',
  `step Δ = 3 ÷ 8 = ${nz(Q3.delta, 3)}`,
  `x[1] = ${nz(X8[1])};  ${nz(X8[1])} ÷ ${nz(Q3.delta)} = ${nz(X8[1] / Q3.delta, 2)}`,
  `round to ${Q3_STEP_IDX[1]}, store ${Q3_STEP_IDX[1]} × ${nz(Q3.delta)} = ${nz(Q3.q[1])}`,
  `error = ${nz(Q3.q[1])} − ${nz(X8[1])} = ${nz(Q3.e[1])}`,
  `x[2] = 0.5 → ${nz(X8[2] / Q3.delta, 2)} → ${Q3_STEP_IDX[2]} → ${nz(Q3.q[2])}, error ${nz(Q3.e[2])}`,
  `all errors fit inside ±Δ/2 = ±${nz(Q3.delta / 2, 4)}`,
  `energy: signal ${nz(Q3.sig, 2)}, error ${nz(Q3.noise, 4)}`,
  `SQNR = 10 log10(${nz(Q3.sig, 2)} ÷ ${nz(Q3.noise, 4)}) = ${nz(Q3.sqnr, 1)} dB`,
];
const EB = { ...WB, yr: [-0.3, 0.3] as [number, number] };
function S3Pic() {
  const s = useRow();
  return (
    <group>
      <Head>the error left behind: stored minus true</Head>
      <Axes b={EB} title="error per sample, with the ±Δ/2 limit as grey lines" xl="sample number n" xt={XT} yt={[-0.1875, 0, 0.1875]} ts={0.11}>
        <Seg a={[bx(EB, -0.4), by(EB, Q3.delta / 2)]} b={[bx(EB, 7.4), by(EB, Q3.delta / 2)]} color="#94a3b8" width={1.5} />
        <Seg a={[bx(EB, -0.4), by(EB, -Q3.delta / 2)]} b={[bx(EB, 7.4), by(EB, -Q3.delta / 2)]} color="#94a3b8" width={1.5} />
        <Stems b={EB} ys={Q3.e} upto={s(1) ? 8 : 0} color={COL.org} />
      </Axes>
    </group>
  );
}
const r3p = () => ['stems: the eight errors', `largest: ${nz(Math.max(...Q3.e.map(Math.abs)))}, the limit is ${nz(Q3.delta / 2, 4)}`, 'errors repeat with the signal here', 'because eight samples are all we have', 'for long recordings the error looks like', 'a faint hiss spread over all frequencies', 'more bits means a lower hiss'];
function S3Gen() {
  const s = useRow();
  return (
    <group>
      <Head>measured on the same two tones sampled at 48 kHz for 0.1 s</Head>
      {SQNR.map((r, i) => s(i + 1) && <Hbar key={r.bits} x0={-3.3} y={1.2 - i * 0.5} len={r.measured * 0.04} h={0.3} color={COL.grn} text={`${nz(r.measured, 1)} dB`} label={`${r.bits} bits`} lx={-3.4} />)}
    </group>
  );
}
const r3g = () => ['SQNR = signal power ÷ rounding-error power', ...SQNR.slice(0, 5).map((r) => `${r.bits} bits (${c3(r.levels)} levels): ${nz(r.measured, 1)} dB`), `3 to 6 bits: ${nz(PER_BIT, 1)} dB per bit`, 'rule of thumb: about 6 dB per bit'];
export const QuantMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Rounding eight samples to 3 bits', title: 'quantising', tone: 'amber', rows: r3h(), Draw: S3Hand },
  { key: 'pic', name: '2 error', cap: '2 · The rounding error', title: 'the error', tone: 'amber', rows: r3p(), Draw: S3Pic },
  { key: 'gen', name: '3 bit depth', cap: '3 · Bits against noise', title: 'bit depth', tone: 'amber', rows: r3g(), Draw: S3Gen },
] as Sc[]} />;

/* ================= 4. framing and windowing ================= */
function S4Hand() {
  const s = useRow();
  const GB = { ...WB, yr: [-1.5, 1.5] as [number, number] };
  return (
    <group>
      <Head>one frame of 8 samples, multiplied by a Hann window</Head>
      <Axes b={GB} title="blue: frame  ·  green: Hann window  ·  orange: product" xl="sample number n within the frame" xt={XT} yt={[-1, 0, 1]} ts={0.11}>
        <Stems b={GB} ys={X8} color={COL.blu} />
        {s(2) && <Curve b={GB} f={(x) => 0.5 - 0.5 * Math.cos((2 * Math.PI * x) / N)} from={0} to={7} color={COL.grn} width={2.4} />}
        {s(5) && <Stems b={GB} ys={X8_HANN} color={COL.org} r={0.05} />}
      </Axes>
    </group>
  );
}
const r4h = () => [
  `frame = ${N} samples (1 ms), hop = ${HOP} samples`,
  'Hann: w[n] = 0.5 − 0.5·cos(2πn ÷ 8)',
  `w = ${HANN8.map((v) => nz(v, 2)).join(', ')}`,
  `n=1: ${nz(X8[1])} × ${nz(HANN8[1], 3)} = ${nz(X8_HANN[1])}`,
  `n=3: ${nz(X8[3])} × ${nz(HANN8[3], 3)} = ${nz(X8_HANN[3])}`,
  `n=2: ${nz(X8[2])} × ${nz(HANN8[2], 1)} = ${nz(X8_HANN[2])}`,
  'edges are squeezed to zero, middle is kept',
];
function S4Pic() {
  const s = useRow();
  const CB = { x0: -4.3, y0: -0.2, w: 5.1, h: 1.3, xr: [0, CLIP_LEN] as [number, number], yr: [-1.6, 1.6] as [number, number] };
  return (
    <group>
      <Head>a 32-sample clip cut into overlapping frames (hop 4)</Head>
      <Axes b={CB} title="clip: 1 kHz, plus 3 kHz from sample 16 (seeded noise)" xt={[0, 8, 16, 24, 32]} ts={0.11} yt={[-1, 0, 1]}>
        <Poly b={CB} xy={CLIP.map((v, n) => [n, v] as [number, number])} color="#475569" width={2} />
      </Axes>
      {Array.from({ length: N_FRAMES }, (_, f) => s(Math.min(2 + f, 6)) ? (
        <group key={f}>
          <R x={bx(CB, f * HOP)} y={-0.6 - f * 0.17} w={(bx(CB, N) - bx(CB, 0))} h={0.13} color={['#93c5fd', '#fdba74'][f % 2]} opacity={0.85} z={0.05} />
          <Label position={[bx(CB, f * HOP) - 0.12, -0.535 - f * 0.17, 0.1]} size={0.095} color={COL.slate} anchorX="right">{`f${f}`}</Label>
        </group>
      ) : null)}
    </group>
  );
}
const r4p = () => [`clip length ${CLIP_LEN}, frame ${N}, hop ${HOP}`, `frames = (${CLIP_LEN} − ${N}) ÷ ${HOP} + 1 = ${N_FRAMES}`, 'frame 0 covers samples 0 to 7', 'frame 1 covers samples 4 to 11', `frame ${N_FRAMES - 1} covers ${HOP * (N_FRAMES - 1)} to ${HOP * (N_FRAMES - 1) + N - 1}`, 'frames overlap so no sound falls on an edge only', 'frames 4 to 6 contain both tones'];
function S4Gen() {
  const s = useRow();
  const mx = Math.max(...LEAK.rect, ...LEAK.hann);
  return (
    <group>
      <Head>a 1.5 kHz tone, which does not fit the frame: size of each frequency bin</Head>
      {LEAK.rect.map((v, k) => <group key={k}>{s(1) && <VB x={-3.6 + k * 1.0} y0={-1.0} w={0.34} h={(v / mx) * 1.8} color={COL.org} text={nz(v, 2)} />}{s(3) && <VB x={-3.25 + k * 1.0} y0={-1.0} w={0.34} h={(LEAK.hann[k] / mx) * 1.8} color={COL.grn} text={nz(LEAK.hann[k], 2)} />}<Label position={[-3.4 + k * 1.0, -1.2, 0.1]} size={0.115} color={COL.slate}>{`${k} kHz`}</Label></group>)}
      <Txt x={-4.75} y={1.5} size={0.115} color={COL.org}>orange: no window</Txt>
      <Txt x={-2.6} y={1.5} size={0.115} color={COL.grn}>green: Hann window</Txt>
    </group>
  );
}
const r4g = () => ['the 1.5 kHz tone lies between bins', `no window, bin 4: ${nz(LEAK.rect[4], 2)} (${nz(LEAK_FAR.rect * 100, 0)}% of the peak)`, `Hann, bin 4: ${nz(LEAK.hann[4], 2)} (${nz(LEAK_FAR.hann * 100, 0)}% of the peak)`, 'the cut edge looks like extra sound; Hann hides it', 'cost: a slightly wider peak', 'speech: 25 ms window, 10 ms hop', 'at 16 kHz that is 400 samples, hop 160'];
export const FrameMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · One frame times a Hann window', title: 'windowing', tone: 'green', rows: r4h(), Draw: S4Hand },
  { key: 'pic', name: '2 frames', cap: '2 · A clip cut into overlapping frames', title: 'framing', tone: 'green', rows: r4p(), Draw: S4Pic },
  { key: 'gen', name: '3 leakage', cap: '3 · Why a window', title: 'leakage', tone: 'green', rows: r4g(), Draw: S4Gen },
] as Sc[]} />;
void Node; void Arr;
