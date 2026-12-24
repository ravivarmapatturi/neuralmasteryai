/**
 * Speech-audio-tasks story, part 2: equal error rate, voice activity detection, keyword spotting, diarisation, audio classification.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: sptStoryData.ts.
 */
import { Arr, Axes, COL, Cell, Dot, Head, Hbar, Label, Node, Outline, R, Seg, Story, Txt, VB, bx, by, useRow, type Bx, type Sc } from './SpfKit';
import { Poly } from './ProbKit';
import { CLS, DER, DIAR, DIST, EER, GEN, IMP, KWS, ROWS, SEGS, VAD, nz } from './sptStoryData';

/* ================= 5. equal error rate ================= */
const EX = (v: number) => -4.0 + v * 4.6;
function E5Hand() {
  const s = useRow();
  return (
    <group>
      <Head>ten trials: how similar each test clip was to the enrolled voice</Head>
      <Seg a={[EX(0), 0.5]} b={[EX(1), 0.5]} color={COL.slate} width={2} />
      {[0, 0.25, 0.5, 0.75, 1].map((v) => <Label key={v} position={[EX(v), 0.28, 0.1]} size={0.1} color={COL.slate}>{nz(v, 2)}</Label>)}
      {s(0) && GEN.map((v) => <Dot key={v} p={[EX(v), 0.8]} r={0.07} color={COL.grn} />)}
      {s(0) && <Txt x={EX(0)} y={1.25} size={0.12} color={COL.grn}>real speaker (genuine)</Txt>}
      {s(1) && IMP.map((v) => <Dot key={v} p={[EX(v), 0.2]} r={0.07} color={COL.red} />)}
      {s(1) && <Txt x={EX(0)} y={-0.15} size={0.12} color={COL.red}>someone else (impostor)</Txt>}
      {s(2) && <><Seg a={[EX(0.5), -0.05]} b={[EX(0.5), 1.1]} color={COL.org} width={2.4} dashed /><Outline x={EX(0.55) - 0.12} y={0.08} w={0.24} h={0.24} color={COL.org} width={2.4} z={0.2} /></>}
      {s(3) && <Outline x={EX(0.48) - 0.12} y={0.68} w={0.24} h={0.24} color={COL.org} width={2.4} z={0.2} />}
      {s(6) && <Txt x={-4.75} y={-0.75} size={0.14} color={COL.ink}>{`EER = ${nz(EER.best.far * 100, 0)}%  (the threshold where both errors are equal)`}</Txt>}
    </group>
  );
}
const EB: Bx = { x0: -4.0, y0: -1.2, w: 4.4, h: 2.4, xr: [0.1, 0.9], yr: [0, 1] };
function E5Pic() {
  const s = useRow();
  const T = EER.table;
  return (
    <group>
      <Head>false accepts fall and false rejects rise as the threshold goes up</Head>
      <Axes b={EB} title="green: false reject rate.  red: false accept rate" xl="threshold" xt={[0.2, 0.4, 0.6, 0.8]} yt={[0, 0.5, 1]} ts={0.11}>
        <Poly b={EB} xy={T.filter((_, i) => s(i)).map((r) => [r.t, r.far] as [number, number])} color={COL.red} width={2.4} />
        <Poly b={EB} xy={T.filter((_, i) => s(i)).map((r) => [r.t, r.frr] as [number, number])} color={COL.grn} width={2.4} />
        {T.map((r, i) => s(i) && <group key={r.t}><Dot p={[bx(EB, r.t), by(EB, r.far)]} r={0.06} color={COL.red} z={0.2} /><Dot p={[bx(EB, r.t), by(EB, r.frr)]} r={0.06} color={COL.grn} z={0.2} /></group>)}
      </Axes>
      {s(3) && <Dot p={[bx(EB, EER.best.t), by(EB, EER.best.far)]} r={0.13} color={COL.org} z={0.3} />}
    </group>
  );
}
function E5Gen() {
  const s = useRow();
  const pick = [1, 5, 3];
  const idx = [0, 1, 2];
  return (
    <group>
      <Head>three operating points on the same system</Head>
      <Txt x={-2.2} y={1.4} size={0.11} color={COL.slate}>false accept</Txt><Txt x={-0.9} y={1.4} size={0.11} color={COL.slate}>false reject</Txt>
      {pick.map((k, i) => s(idx[i]) && (
        <group key={k}>
          <Txt x={-4.75} y={1.0 - i * 0.45} size={0.13} color={COL.ink}>{`threshold ${nz(EER.table[k].t, 1)}`}</Txt>
          <Cell x={-1.75} y={1.0 - i * 0.45} w={1.1} h={0.36} fill="#fecaca" text={nz(EER.table[k].far, 1)} size={0.12} />
          <Cell x={-0.45} y={1.0 - i * 0.45} w={1.1} h={0.36} fill="#bbf7d0" text={nz(EER.table[k].frr, 1)} size={0.12} />
        </group>
      ))}
      {s(2) && <Txt x={-4.75} y={-0.2} size={0.11} color={COL.org}>the threshold 0.5 row is the EER point</Txt>}
      {s(3) && <Txt x={-4.75} y={-0.5} color={COL.ink}>choose by the cost of each kind of mistake</Txt>}
      {s(4) && <Txt x={-4.75} y={-0.9} color={COL.slate}>ten trials only; real tests use thousands</Txt>}
    </group>
  );
}
export const EerMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Counting mistakes at one threshold', title: 'EER by hand', tone: 'rose', rows: ROWS.eerH, Draw: E5Hand },
  { key: 'pic', name: '2 sweep', cap: '2 · Both error rates, every threshold', title: 'the sweep', tone: 'rose', rows: ROWS.eerP, Draw: E5Pic },
  { key: 'gen', name: '3 choose', cap: '3 · Picking an operating point', title: 'operating points', tone: 'rose', rows: ROWS.eerG, Draw: E5Gen },
] as Sc[]} />;

/* ================= 6. voice activity detection ================= */
const FX = (i: number) => -4.35 + i * 0.6;
function V6Hand() {
  const s = useRow();
  return (
    <group>
      <Head>8 frames of 4 samples (made up); energy row is × 1000</Head>
      {VAD.frames.map((f, i) => (
        <group key={i}>
          <Label position={[FX(i), 1.5, 0.1]} size={0.1} color={COL.slate}>{`f${i}`}</Label>
          {s(0) && f.map((v, k) => <Cell key={k} x={FX(i)} y={1.2 - k * 0.28} w={0.56} h={0.26} fill={Math.abs(v) > 0.2 ? '#fde68a' : '#f1f5f9'} text={nz(v, 2)} size={0.085} />)}
          {s(2) && <Label position={[FX(i), -0.2, 0.1]} size={0.09} color={COL.ink}>{nz(VAD.energy[i] * 1000, 2)}</Label>}
          {!s(2) && s(1) && i === 0 && <Label position={[FX(i), -0.2, 0.1]} size={0.09} color={COL.ink}>{nz(VAD.energy[0] * 1000, 2)}</Label>}
          {s(6) && <Cell x={FX(i)} y={-0.6} w={0.56} h={0.3} fill={VAD.raw[i] ? '#bbf7d0' : '#e2e8f0'} text={VAD.raw[i] ? 'speech' : '—'} size={0.085} />}
        </group>
      ))}
      {s(4) && <Txt x={-4.75} y={-1.1} size={0.12} color={COL.org}>{`threshold ${nz(VAD.thr, 4)}`}</Txt>}
      {s(5) && <Outline x={FX(4) - 0.29} y={-0.07} w={0.58} h={1.6} color={COL.org} width={2.4} z={0.2} />}
    </group>
  );
}
function V6Pic() {
  const s = useRow();
  const k = 3, base = -1.0, th = Math.sqrt(VAD.thr) * k;
  return (
    <group>
      <Head>bar height = √energy (so the quiet frames still show)</Head>
      {VAD.energy.map((e, i) => s(0) && <VB key={i} x={FX(i)} y0={base} w={0.4} h={Math.sqrt(e) * k} color={s(1) && VAD.raw[i] ? COL.grn : COL.slate} label={`f${i}`} />)}
      {s(0) && <Seg a={[-4.7, base + th]} b={[0.6, base + th]} color={COL.org} width={2} dashed />}
      {s(2) && <Outline x={FX(4) - 0.25} y={base - 0.03} w={0.5} h={0.5} color={COL.org} width={2.4} z={0.2} />}
      {s(3) && VAD.smooth.map((v, i) => (v && !VAD.raw[i]) && <Outline key={i} x={FX(i) - 0.25} y={base - 0.03} w={0.5} h={0.5} color={COL.blu} width={2.4} z={0.2} />)}
      {s(3) && <Txt x={-4.75} y={-1.75} size={0.11} color={COL.blu}>blue: kept by the hangover</Txt>}
    </group>
  );
}
function V6Gen() {
  const s = useRow();
  const nodes: [string, string][] = [['audio', COL.slate], ['VAD', COL.grn], ['ASR', COL.blu]];
  return (
    <group>
      <Head>where VAD sits</Head>
      {nodes.map(([a, c], i) => s(0) && (
        <group key={a}><Node x={-3.6 + i * 1.7} y={0.8} w={1.1} h={0.5} label={a} color={c} size={0.12} />{i > 0 && <Arr a={[-3.6 + i * 1.7 - 0.95, 0.8]} b={[-3.6 + i * 1.7 - 0.6, 0.8]} />}</group>
      ))}
      {s(1) && <Txt x={-4.75} y={0.1} color={COL.ink}>silent stretches never reach the recogniser</Txt>}
      {s(1) && <Txt x={-4.75} y={-0.25} color={COL.slate}>so no words appear out of silence or music</Txt>}
      {s(2) && <Txt x={-4.75} y={-0.8} color={COL.ink}>steady loud noise fools an energy rule</Txt>}
      {s(3) && <Txt x={-4.75} y={-1.15} color={COL.slate}>the floor is re-estimated as the room changes</Txt>}
    </group>
  );
}
export const VadMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Frame energy against a threshold', title: 'VAD by hand', tone: 'teal', rows: ROWS.vadH, Draw: V6Hand },
  { key: 'pic', name: '2 bars', cap: '2 · Which frames cross the line', title: 'the bars', tone: 'teal', rows: ROWS.vadP, Draw: V6Pic },
  { key: 'gen', name: '3 role', cap: '3 · VAD before ASR', title: 'role', tone: 'teal', rows: ROWS.vadG, Draw: V6Gen },
] as Sc[]} />;

/* ================= 7. keyword spotting ================= */
const KX = (i: number) => -4.3 + i * 0.42;
function K7Chart({ p, sm, base, h, rows }: { p: number[]; sm: number[]; base: number; h: number; rows: { bars: boolean; line: boolean } }) {
  return (
    <group>
      {rows.bars && p.map((v, i) => <VB key={i} x={KX(i)} y0={base} w={0.28} h={v * h} color="#cbd5e1" label={String(i)} />)}
      {rows.line && sm.map((v, i) => !Number.isNaN(v) && <Dot key={i} p={[KX(i), base + v * h]} r={0.07} color={COL.blu} z={0.2} />)}
      {rows.line && sm.slice(2).map((v, i) => i > 0 && <Seg key={i} a={[KX(i + 1), base + sm[i + 1] * h]} b={[KX(i + 2), base + v * h]} color={COL.blu} width={2} z={0.15} />)}
    </group>
  );
}
function K7Hand() {
  const s = useRow();
  const base = -1.0, h = 2.0;
  return (
    <group>
      <Head>probability that each 10 ms frame holds the keyword (made up)</Head>
      {s(0) && <K7Chart p={KWS.real} sm={[]} base={base} h={h} rows={{ bars: true, line: false }} />}
      {s(1) && <Outline x={KX(2) - 0.22} y={base - 0.05} w={KX(4) - KX(2) + 0.44} h={h + 0.1} color={COL.org} width={2.2} z={0.2} />}
      {[4, 5, 6].map((i) => s(i - 2) && <Dot key={i} p={[KX(i), base + KWS.sr[i] * h]} r={0.09} color={COL.blu} z={0.2} />)}
      {s(5) && <><Seg a={[-4.6, base + KWS.thr * h]} b={[-0.3, base + KWS.thr * h]} color={COL.org} width={2} dashed /><Txt x={-4.75} y={base + KWS.thr * h + 0.12} size={0.1} color={COL.org}>0.7</Txt></>}
      {s(6) && <Txt x={-2.6} y={1.3} size={0.12} color={COL.red}>{`a lone spike averages ${nz(KWS.maxSpike, 2)}`}</Txt>}
    </group>
  );
}
function K7Pic() {
  const s = useRow();
  return (
    <group>
      <Head>top: the word. bottom: a click. grey raw, blue 3-frame average</Head>
      {s(0) && <K7Chart p={KWS.real} sm={KWS.sr} base={0.1} h={1.2} rows={{ bars: true, line: s(1) }} />}
      {s(2) && <K7Chart p={KWS.spike} sm={KWS.ss} base={-1.6} h={1.2} rows={{ bars: true, line: true }} />}
      {s(1) && <Seg a={[-4.6, 0.1 + KWS.thr * 1.2]} b={[-0.3, 0.1 + KWS.thr * 1.2]} color={COL.org} width={1.6} dashed />}
      {s(2) && <Seg a={[-4.6, -1.6 + KWS.thr * 1.2]} b={[-0.3, -1.6 + KWS.thr * 1.2]} color={COL.org} width={1.6} dashed />}
    </group>
  );
}
function K7Gen() {
  const s = useRow();
  return (
    <group>
      <Head>the threshold sets how eager the device is</Head>
      <Txt x={-1.9} y={1.4} size={0.11} color={COL.slate}>the word</Txt><Txt x={-0.6} y={1.4} size={0.11} color={COL.slate}>the click</Txt>
      {KWS.sweep.map((r, i) => s(i) && (
        <group key={r.th}>
          <Txt x={-4.75} y={1.0 - i * 0.45} size={0.13} color={COL.ink}>{`threshold ${r.th}`}</Txt>
          <Cell x={-1.4} y={1.0 - i * 0.45} w={1.15} h={0.36} fill={r.at < 0 ? '#fecaca' : '#bbf7d0'} text={r.at < 0 ? 'missed' : `frame ${r.at}`} size={0.11} />
          <Cell x={-0.15} y={1.0 - i * 0.45} w={1.15} h={0.36} fill={r.spikeAt < 0 ? '#bbf7d0' : '#fecaca'} text={r.spikeAt < 0 ? 'ignored' : 'fires'} size={0.11} />
        </group>
      ))}
      {s(3) && <Txt x={-4.75} y={-0.5} color={COL.ink}>low: quick but false alarms</Txt>}
      {s(4) && <Txt x={-4.75} y={-0.9} color={COL.ink}>high: quiet but misses the word</Txt>}
    </group>
  );
}
export const KwsMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Smoothing a keyword probability', title: 'keyword by hand', tone: 'amber', rows: ROWS.kwsH, Draw: K7Hand },
  { key: 'pic', name: '2 word and click', cap: '2 · A word against a click', title: 'word and click', tone: 'amber', rows: ROWS.kwsP, Draw: K7Pic },
  { key: 'gen', name: '3 threshold', cap: '3 · Threshold trade-off', title: 'threshold', tone: 'amber', rows: ROWS.kwsG, Draw: K7Gen },
] as Sc[]} />;

/* ================= 8. diarisation ================= */
const DB: Bx = { x0: -4.5, y0: -1.2, w: 3.9, h: 2.5, xr: [-1.3, 1.6], yr: [-0.1, 1.4] };
const DP = (i: number): [number, number] => [bx(DB, SEGS[i][0]), by(DB, SEGS[i][1])];
const SC = [COL.blu, COL.blu, COL.amb, COL.blu, COL.amb, COL.amb];
function D8Hand() {
  const s = useRow();
  const link = (a: number, b: number, c = COL.slate, dashed = false) => <Seg a={DP(a)} b={DP(b)} color={c} width={2.2} dashed={dashed} z={0.1} />;
  return (
    <group>
      <Head>six speaker-turn embeddings (made up) joined nearest first</Head>
      <Axes b={DB} xl="first number" xt={[-1, 0, 1]} yt={[0, 1]} ts={0.1}>
        {s(0) && SEGS.map((_, i) => <group key={i}><Dot p={DP(i)} r={0.08} color={s(8) ? SC[i] : COL.slate} z={0.2} /><Label position={[DP(i)[0] + (i % 2 ? 0.16 : -0.2), DP(i)[1] + (i % 2 ? -0.16 : 0.14), 0.2]} size={0.11} color={COL.ink}>{String(i)}</Label></group>)}
        {s(1) && link(0, 1, COL.grn)}
        {s(2) && link(0, 3, COL.slate, true)}
        {s(2) && link(0, 2, COL.red, true)}
        {s(4) && link(2, 4, COL.grn)}
        {s(5) && link(0, 3, COL.grn)}
        {s(6) && link(2, 5, COL.grn)}
      </Axes>
      {s(7) && <Txt x={-2.9} y={0.95} size={0.11} color={COL.org}>{`next merge at ${nz(DIAR.next, 2)}`}</Txt>}
    </group>
  );
}
function D8Pic() {
  const s = useRow();
  const shown = (i: number) => (SC[i] === COL.blu ? s(1) : s(2));
  return (
    <group>
      <Head>the same recording laid out in time, one box per turn</Head>
      {SEGS.map((_, i) => s(0) && <Node key={i} x={-4.2 + i * 0.72} y={0.5} w={0.66} h={0.5} label={`turn ${i}`} color={shown(i) ? SC[i] : COL.slate} fill={shown(i) ? (SC[i] === COL.blu ? '#dbeafe' : '#fef3c7') : '#ffffff'} size={0.09} />)}
      {s(1) && <Txt x={-4.75} y={-0.1} size={0.12} color={COL.blu}>speaker 1: turns 0, 1, 3</Txt>}
      {s(2) && <Txt x={-4.75} y={-0.45} size={0.12} color={COL.amb}>speaker 2: turns 2, 4, 5</Txt>}
      {s(3) && <Txt x={-4.75} y={-0.9} size={0.12} color={COL.ink}>an overlapped turn would sit in both groups</Txt>}
    </group>
  );
}
function D8Gen() {
  const s = useRow();
  return (
    <group>
      <Head>the stopping distance decides how many speakers appear</Head>
      {DIAR.counts.map((c, i) => s(i) && <Hbar key={c.t} x0={-3.0} y={1.2 - i * 0.4} len={c.k * 0.45} h={0.26} color={c.k === 2 ? COL.grn : COL.slate} text={`${c.k}`} label={`stop at ${nz(c.t, 1)}`} lx={-3.1} />)}
      {s(4) && <><Txt x={-4.75} y={-0.55} size={0.12} color={COL.ink}>DER over 50 s of speech (made up):</Txt>
        <R x={-4.7} y={-0.95} w={DER.miss / DER.ref * 5} h={0.25} color={COL.red} z={0.1} /><R x={-4.7 + DER.miss / DER.ref * 5} y={-0.95} w={DER.fa / DER.ref * 5} h={0.25} color={COL.org} z={0.1} /><R x={-4.7 + (DER.miss + DER.fa) / DER.ref * 5} y={-0.95} w={DER.conf / DER.ref * 5} h={0.25} color={COL.vio} z={0.1} /></>}
      {s(5) && <Txt x={-4.75} y={-1.35} size={0.11} color={COL.slate}>red missed 3, orange false alarm 2, violet confused 4</Txt>}
    </group>
  );
}
export const DiarMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Merging the closest turns', title: 'clustering by hand', tone: 'violet', rows: ROWS.diaH, Draw: D8Hand },
  { key: 'pic', name: '2 timeline', cap: '2 · Who spoke which turn', title: 'the timeline', tone: 'violet', rows: ROWS.diaP, Draw: D8Pic },
  { key: 'gen', name: '3 knob', cap: '3 · Stopping distance and DER', title: 'the knob', tone: 'violet', rows: ROWS.diaG, Draw: D8Gen },
] as Sc[]} />;
void DIST;

/* ================= 9. audio classification ================= */
const CCX = [-2.6, -1.55, -0.5, 0.55];
function C9Hand() {
  const s = useRow();
  const cols: [string, string[]][] = [['logit', CLS.logits.map((v) => nz(v, 1))], ['e^logit', CLS.ex.map((v) => nz(v, 2))], ['softmax', CLS.soft.map((v) => nz(v, 3))], ['sigmoid', CLS.sig.map((v) => nz(v, 3))]];
  const show = [s(0), s(1), s(3), s(4)];
  return (
    <group>
      <Head>one clip, three labels: two ways to turn scores into probabilities</Head>
      {cols.map(([h], j) => show[j] && <Label key={h} position={[CCX[j], 1.25, 0.1]} size={0.105} color={COL.slate}>{h}</Label>)}
      {CLS.names.map((n, i) => (
        <group key={n}>
          <Txt x={-4.75} y={0.85 - i * 0.42} size={0.115} color={COL.ink}>{n}</Txt>
          {cols.map(([, vals], j) => show[j] && <Cell key={j} x={CCX[j]} y={0.85 - i * 0.42} w={0.95} h={0.34} fill={j === 3 && s(5) && CLS.sig[i] > CLS.thr ? '#bbf7d0' : '#f1f5f9'} text={vals[i]} size={0.11} />)}
        </group>
      ))}
      {s(2) && <Txt x={-4.75} y={-0.6} size={0.12} color={COL.ink}>{`sum of e^logit = ${nz(CLS.z, 2)}`}</Txt>}
    </group>
  );
}
function C9Pic() {
  const s = useRow();
  return (
    <group>
      <Head>blue softmax (compete), orange sigmoid (independent)</Head>
      {CLS.names.map((n, i) => (
        <group key={n}>
          <Label position={[-3.1, 1.05 - i * 0.7, 0.1]} size={0.115} color={COL.slate} anchorX="right">{n}</Label>
          {s(0) && <Hbar x0={-3.0} y={1.1 - i * 0.7} len={CLS.soft[i] * 3.6} h={0.22} color={COL.blu} text={nz(CLS.soft[i], 2)} />}
          {s(1) && <Hbar x0={-3.0} y={0.85 - i * 0.7} len={CLS.sig[i] * 3.6} h={0.22} color={COL.org} text={nz(CLS.sig[i], 2)} />}
        </group>
      ))}
      {s(1) && <Seg a={[-3.0 + 0.5 * 3.6, -0.5]} b={[-3.0 + 0.5 * 3.6, 1.3]} color={COL.slate} width={1.6} dashed />}
      {s(2) && <Txt x={-4.75} y={-0.9} color={COL.ink}>a clip with a dog and speech needs orange</Txt>}
    </group>
  );
}
function C9Gen() {
  const s = useRow();
  const cols = 12, rows = 8;
  return (
    <group>
      <Head>a spectrogram cut into patches (drawn smaller than the real count)</Head>
      {s(0) && <Txt x={-4.75} y={1.4} size={0.12} color={COL.ink}>{`${CLS.secs} s clip: ${CLS.secs * CLS.fps} frames × ${CLS.mels} bands`}</Txt>}
      {s(1) && Array.from({ length: cols * rows }, (_, k) => <R key={k} x={-4.7 + (k % cols) * 0.3} y={-0.9 + Math.floor(k / cols) * 0.27} w={0.27} h={0.24} color="#bfdbfe" z={0.05} />)}
      {s(1) && <Txt x={-4.7} y={-1.2} size={0.1} color={COL.slate}>each square: one 16 × 16 patch</Txt>}
      {s(2) && <><Arr a={[-1.0, 0.2]} b={[-0.65, 0.2]} /><Node x={-0.15} y={0.2} w={0.9} h={0.5} label="tokens" color={COL.vio} size={0.12} /></>}
      {s(3) && <Txt x={-4.7} y={-1.5} size={0.1} color={COL.slate}>or a CNN reads the spectrogram as an image</Txt>}
    </group>
  );
}
export const ClsMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Softmax and sigmoid on three scores', title: 'labels by hand', tone: 'green', rows: ROWS.clsH, Draw: C9Hand },
  { key: 'pic', name: '2 bars', cap: '2 · Compete or not', title: 'the bars', tone: 'green', rows: ROWS.clsP, Draw: C9Pic },
  { key: 'gen', name: '3 patches', cap: '3 · The spectrogram as an image', title: 'patches', tone: 'green', rows: ROWS.clsG, Draw: C9Gen },
] as Sc[]} />;
