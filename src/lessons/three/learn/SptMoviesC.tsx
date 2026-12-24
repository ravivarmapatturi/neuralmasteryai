/**
 * Speech-audio-tasks story, part 3: spectral subtraction, MOS, the streaming latency budget, the summary.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: sptStoryData.ts.
 */
import { Arr, COL, Head, Hbar, Label, Node, R, Seg, Dot, Story, Txt, VB, useRow, type Sc } from './SpfKit';
import { ENH, LAT, MOS, ROWS, nz } from './sptStoryData';

/* ================= 10. spectral subtraction ================= */
const BXN = (i: number) => -4.0 + i * 0.95;
const BASE = -1.0, K = 0.4;
function N10Hand() {
  const s = useRow();
  return (
    <group>
      <Head>one frame of 5 frequency bins: magnitude per bin (made up)</Head>
      {ENH.noisy.map((v, i) => s(0) && <VB key={i} x={BXN(i)} y0={BASE} w={0.5} h={v * K} color="#cbd5e1" text={nz(v, 1)} label={`bin ${i}`} />)}
      {ENH.noise.map((v, i) => s(1) && <Seg key={i} a={[BXN(i) - 0.32, BASE + v * K]} b={[BXN(i) + 0.32, BASE + v * K]} color={COL.red} width={3} z={0.2} />)}
      {s(1) && <Txt x={-4.75} y={1.45} size={0.11} color={COL.red}>red tick: noise estimate</Txt>}
      <group position={[0, 0, 0.15]}>{ENH.clean.map((v, i) => s(5) && <VB key={i} x={BXN(i)} y0={BASE} w={0.26} h={v * K} color={COL.grn} />)}</group>
      {s(3) && <Txt x={BXN(3) - 0.35} y={BASE + 0.95} size={0.11} color={COL.org}>−0.2 → 0.05</Txt>}
      {s(6) && <Txt x={-4.75} y={-1.75} size={0.12} color={COL.ink}>{`energy ${nz(ENH.eNoisy, 2)} → ${nz(ENH.eClean, 2)}`}</Txt>}
    </group>
  );
}
function N10Pic() {
  const s = useRow();
  return (
    <group>
      <Head>grey: noisy frame. green: after subtracting the noise</Head>
      {ENH.noisy.map((v, i) => s(0) && <VB key={i} x={BXN(i) - 0.16} y0={BASE} w={0.3} h={v * K} color="#cbd5e1" />)}
      {ENH.clean.map((v, i) => s(1) && <VB key={i} x={BXN(i) + 0.16} y0={BASE} w={0.3} h={v * K} color={COL.grn} label={`bin ${i}`} />)}
      {ENH.mask.map((v, i) => s(2) && <Label key={i} position={[BXN(i), -1.6, 0.1]} size={0.11} color={COL.vio}>{nz(v, 2)}</Label>)}
      {s(2) && <Txt x={-4.75} y={-1.85} size={0.11} color={COL.vio}>gain per bin (cleaned ÷ noisy):</Txt>}
    </group>
  );
}
function N10Gen() {
  const s = useRow();
  const n: [string, string][] = [['noisy frame', COL.slate], ['network', COL.vio], ['mask 0..1', COL.org], ['clean frame', COL.grn]];
  return (
    <group>
      <Head>a learned mask replaces the fixed subtraction</Head>
      {n.map(([a, c], i) => s(Math.min(i, 3)) && (
        <group key={a}><Node x={-4.1 + i * 1.25} y={0.7} w={1.1} h={0.5} label={a} color={c} size={0.1} />{i > 0 && <Arr a={[-4.1 + i * 1.25 - 0.7, 0.7]} b={[-4.1 + i * 1.25 - 0.58, 0.7]} />}</group>
      ))}
      {s(1) && <Txt x={-4.75} y={-0.1} color={COL.ink}>trained on clean speech with noise added</Txt>}
      {s(3) && <Txt x={-4.75} y={-0.5} color={COL.slate}>calls allow only tens of ms of look-ahead</Txt>}
    </group>
  );
}
export const EnhMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Subtracting the noise from one frame', title: 'subtraction by hand', tone: 'teal', rows: ROWS.enhH, Draw: N10Hand },
  { key: 'pic', name: '2 before after', cap: '2 · Before and after', title: 'before and after', tone: 'teal', rows: ROWS.enhP, Draw: N10Pic },
  { key: 'gen', name: '3 mask', cap: '3 · A learned mask', title: 'mask', tone: 'teal', rows: ROWS.enhG, Draw: N10Gen },
] as Sc[]} />;

/* ================= 11. TTS: mean opinion score ================= */
const RX = (r: number) => -3.8 + (r - 1) * 0.75;
const counts = (a: number[]) => [1, 2, 3, 4, 5].map((r) => a.filter((v) => v === r).length);
const IX = (v: number) => RX(v);
function Hist({ a, base, color, label }: { a: number[]; base: number; color: string; label: string }) {
  return (
    <group>
      {counts(a).map((c, i) => c > 0 && <R key={i} x={RX(i + 1) - 0.25} y={base} w={0.5} h={c * 0.14} color={color} opacity={0.75} z={0.05} />)}
      {[1, 2, 3, 4, 5].map((r) => <Label key={r} position={[RX(r), base - 0.14, 0.1]} size={0.1} color={COL.slate}>{String(r)}</Label>)}
      <Txt x={-4.75} y={base + 0.95} size={0.12} color={color}>{label}</Txt>
    </group>
  );
}
function M11Hand() {
  const s = useRow();
  return (
    <group>
      <Head>ten listeners rate each voice from 1 to 5 (made up)</Head>
      {s(0) && <Hist a={MOS.a} base={0.35} color={COL.blu} label="system A: how many gave each rating" />}
      {s(1) && <Dot p={[IX(MOS.A.m), -0.05]} r={0.1} color={COL.ink} z={0.2} />}
      {s(3) && <Seg a={[IX(MOS.A.lo), -0.05]} b={[IX(MOS.A.hi), -0.05]} color={COL.ink} width={3} z={0.2} />}
      {s(5) && <Hist a={MOS.b} base={-1.25} color={COL.amb} label="system B" />}
      {s(6) && <><Dot p={[IX(MOS.B.m), -1.65]} r={0.1} color={COL.ink} z={0.2} /><Seg a={[IX(MOS.B.lo), -1.65]} b={[IX(MOS.B.hi), -1.65]} color={COL.ink} width={3} z={0.2} /></>}
    </group>
  );
}
function M11Pic() {
  const s = useRow();
  const row = (y: number, m: typeof MOS.A, c: string, l: string) => (
    <group>
      <Label position={[-4.0, y, 0.1]} size={0.12} color={c} anchorX="left">{l}</Label>
      <Seg a={[IX(m.lo) + 0.5, y]} b={[IX(m.hi) + 0.5, y]} color={c} width={4} />
      <Dot p={[IX(m.m) + 0.5, y]} r={0.1} color={c} />
    </group>
  );
  return (
    <group>
      <Head>mean and its range (about 95%), on the 1 to 5 scale</Head>
      <Seg a={[IX(1) + 0.5, -0.2]} b={[IX(5) + 0.5, -0.2]} color={COL.slate} width={2} />
      {[1, 2, 3, 4, 5].map((r) => <Label key={r} position={[IX(r) + 0.5, -0.45, 0.1]} size={0.11} color={COL.slate}>{String(r)}</Label>)}
      {s(0) && row(0.9, MOS.A, COL.blu, 'A')}
      {s(1) && row(0.4, MOS.B, COL.amb, 'B')}
      {s(2) && <Txt x={-4.75} y={-0.9} color={COL.ink}>the ranges do not touch</Txt>}
    </group>
  );
}
function M11Gen() {
  const s = useRow();
  const n: [string, string][] = [['text', COL.slate], ['TTS', COL.grn], ['audio', COL.blu], ['ASR', COL.vio], ['text again', COL.slate]];
  return (
    <group>
      <Head>two checks: listeners for naturalness, a recogniser for clarity</Head>
      {n.map(([a, c], i) => s(Math.min(i, 2)) && (
        <group key={a}><Node x={-4.2 + i * 0.95} y={0.6} w={0.85} h={0.45} label={a} color={c} size={0.095} />{i > 0 && <Arr a={[-4.2 + i * 0.95 - 0.52, 0.6]} b={[-4.2 + i * 0.95 - 0.44, 0.6]} />}</group>
      ))}
      {s(3) && <Txt x={-4.75} y={-0.1} color={COL.ink}>MOS = naturalness. WER of the round trip = clarity</Txt>}
      {s(4) && <Txt x={-4.75} y={-0.5} color={COL.slate}>a robotic voice can still score WER 0</Txt>}
    </group>
  );
}
export const MosMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Mean opinion score from ten ratings', title: 'MOS by hand', tone: 'rose', rows: ROWS.mosH, Draw: M11Hand },
  { key: 'pic', name: '2 ranges', cap: '2 · Two voices compared', title: 'the ranges', tone: 'rose', rows: ROWS.mosP, Draw: M11Pic },
  { key: 'gen', name: '3 two checks', cap: '3 · Naturalness and clarity', title: 'two checks', tone: 'rose', rows: ROWS.mosG, Draw: M11Gen },
] as Sc[]} />;

/* ================= 12. streaming latency ================= */
const PC = [COL.blu, COL.vio, COL.org, COL.grn, COL.slate];
const LS = 4.4 / 300;
function Lat12Hand() {
  const s = useRow();
  let x = -4.5;
  return (
    <group>
      <Head>from the end of a word to its text on screen (ms, made up except the chunk)</Head>
      {LAT.parts.map(([n, v], i) => { const x0 = x; x += v * LS; return s(i) ? (
        <group key={n}><R x={x0} y={0.3} w={v * LS - 0.02} h={0.5} color={PC[i]} z={0.05} /><Label position={[x0 + (v * LS) / 2, 0.55, 0.1]} size={0.1} color="#ffffff">{String(v)}</Label></group>
      ) : null; })}
      {s(5) && <Txt x={-4.5} y={-0.2} size={0.13} color={COL.ink}>{`total ${LAT.total} ms`}</Txt>}
      {s(6) && <><Seg a={[-4.5 + LAT.budget * LS, 0.1]} b={[-4.5 + LAT.budget * LS, 1.0]} color={COL.red} width={2.4} dashed /><Txt x={-4.5 + LAT.budget * LS} y={1.15} size={0.11} color={COL.red} anchor="center">budget 300</Txt></>}
    </group>
  );
}
function Lat12Pic() {
  const s = useRow();
  return (
    <group>
      <Head>each piece of the delay (bar length = ms)</Head>
      {LAT.parts.map(([n, v], i) => s(i) && <Hbar key={n} x0={-2.6} y={1.2 - i * 0.4} len={v * 0.014} h={0.26} color={PC[i]} text={`${v}`} label={n} lx={-2.7} />)}
      {s(5) && <Txt x={-4.75} y={-1.0} color={COL.ink}>{`the chunk is ${nz((LAT.chunkFrames * LAT.frameMs / LAT.total) * 100, 0)}% of the total`}</Txt>}
    </group>
  );
}
function Lat12Gen() {
  const s = useRow();
  const L = 4.2 / 700;
  let x = -4.5;
  return (
    <group>
      <Head>three ways to answer a spoken question (ms)</Head>
      {s(0) && <Txt x={-4.75} y={1.25} size={0.12} color={COL.red}>{`encoder-decoder window: ${LAT.window.toLocaleString('en-US')} ms before any text`}</Txt>}
      {s(1) && <Txt x={-4.75} y={0.85} size={0.11} color={COL.slate}>cascade: ASR, then LLM, then TTS</Txt>}
      {s(1) && LAT.cascade.map(([n, v], i) => { const x0 = x; x += v * L; return <group key={n}><R x={x0} y={0.4} w={v * L - 0.02} h={0.35} color={[COL.vio, COL.blu, COL.grn][i]} z={0.05} /><Label position={[x0 + (v * L) / 2, 0.57, 0.1]} size={0.095} color="#ffffff">{`${n.split(' ')[0]} ${v}`}</Label></group>; })}
      {s(2) && <><Txt x={-4.75} y={-0.1} size={0.11} color={COL.slate}>speech-native model</Txt><R x={-4.5} y={-0.55} w={LAT.nativeMs * L} h={0.35} color={COL.org} z={0.05} /></>}
      {s(3) && <Txt x={-4.75} y={-1.0} color={COL.ink}>smaller chunks: less delay, less context</Txt>}
    </group>
  );
}
export const LatMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Adding up the delay', title: 'latency by hand', tone: 'amber', rows: ROWS.latH, Draw: Lat12Hand },
  { key: 'pic', name: '2 pieces', cap: '2 · Where the milliseconds go', title: 'the pieces', tone: 'amber', rows: ROWS.latP, Draw: Lat12Pic },
  { key: 'gen', name: '3 designs', cap: '3 · Three designs compared', title: 'designs', tone: 'amber', rows: ROWS.latG, Draw: Lat12Gen },
] as Sc[]} />;

/* ================= 13. summary ================= */
function Sum13() {
  const s = useRow();
  const FL: [string, string][] = [['VAD', COL.teal], ['ASR', COL.blu], ['beam', COL.amb], ['fusion', COL.vio], ['verify', COL.grn], ['diarise', COL.org], ['enhance', COL.slate]];
  return (
    <group>
      <Head>the tasks of the page, each worked on one small example</Head>
      {FL.map(([a, c], i) => s(Math.min(i, 6)) && (
        <group key={a}><Node x={-4.3 + i * 0.78} y={0.5} w={0.72} h={0.46} label={a} color={c} size={0.09} />{i > 0 && <Arr a={[-4.3 + i * 0.78 - 0.4, 0.5]} b={[-4.3 + i * 0.78 - 0.37, 0.5]} />}</group>
      ))}
    </group>
  );
}
export const SumMovie = () => <Story scenes={[{ key: 'hand', name: 'the chain', cap: 'The page, in numbers', title: 'what we worked out', tone: 'blue', rows: ROWS.sum, Draw: Sum13 }] as Sc[]} />;
