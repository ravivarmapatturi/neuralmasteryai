/**
 * Speech-audio-tasks story, part 1: ASR designs, greedy against beam search, language-model fusion, speaker cosine.
 * Every scene order: the arithmetic on one concrete example (card rows appear), then the picture, then the general view. Numbers: sptStoryData.ts.
 */
import { Arr, Axes, COL, Cell, Curve, Dot, Head, Hbar, Heat, Label, Node, R, Seg, Story, Txt, bx, by, c3, useRow, type Bx, type Sc } from './SpfKit';
import { ASR, BEAM, BIG_PATHS, COSV, EMB, FUSE, GREEDY, POST, ROWS, SYM, TEXTS, nz } from './sptStoryData';

const rev = <T,>(a: T[]) => a.slice().reverse();

/* ================= 1. three ASR designs ================= */
function A1Hand() {
  const s = useRow();
  const bars: [string, number, string, string, string][] = [
    ['frames', ASR.frames, COL.slate, String(ASR.frames), '200 frames'],
    ['encoder steps', ASR.T, COL.blu, String(ASR.T), '50'],
    ['text symbols', ASR.U, COL.grn, String(ASR.U), '19'],
    ['CTC blank/repeat', ASR.blankOrRepeat, COL.org, String(ASR.blankOrRepeat), '31'],
    ['decoder steps', ASR.decSteps, COL.vio, String(ASR.decSteps), '20'],
  ];
  return (
    <group>
      <Head>one 2-second clip, "turn the lights off": how many steps each design takes</Head>
      {bars.map(([l, v, c, t], i) => s(i) && <Hbar key={l} x0={-3.0} y={1.2 - i * 0.42} len={(v / 200) * 2.8} h={0.26} color={c} text={t} label={l} lx={-3.1} />)}
      {s(5) && <Txt x={-4.75} y={-1.0} color={COL.ink}>{`encoder-decoder: ${c3(ASR.attW)} attention weights`}</Txt>}
      {s(6) && <Txt x={-4.75} y={-1.3} color={COL.ink}>{`transducer: ${c3(ASR.lattice)} grid cells`}</Txt>}
      {s(7) && <Txt x={-4.75} y={-1.6} color={COL.ink}>{`transducer path: ${ASR.pathLen} steps`}</Txt>}
    </group>
  );
}
function A1Pic() {
  const s = useRow();
  return (
    <group>
      <Head>one encoder, three ways to turn its output into text</Head>
      {s(0) && <Node x={-4.4} y={0.3} w={0.75} h={0.5} label="audio" color={COL.slate} size={0.12} />}
      {s(0) && <Arr a={[-4.0, 0.3]} b={[-3.7, 0.3]} />}
      {s(0) && <Node x={-3.25} y={0.3} w={0.85} h={0.5} label="encoder" color={COL.blu} size={0.12} />}
      {s(1) && <><Arr a={[-2.8, 0.45]} b={[-2.3, 1.15]} /><Node x={-1.6} y={1.15} w={1.4} h={0.45} label="CTC: softmax" color={COL.org} size={0.11} /><Arr a={[-0.9, 1.15]} b={[-0.55, 1.15]} /><Txt x={-0.5} y={1.15} size={0.11}>text + blanks</Txt></>}
      {s(2) && <><Arr a={[-2.8, 0.3]} b={[-2.3, 0.3]} /><Node x={-1.6} y={0.3} w={1.4} h={0.45} label="decoder" color={COL.vio} size={0.11} /><Arr a={[-0.9, 0.3]} b={[-0.55, 0.3]} /><Txt x={-0.5} y={0.3} size={0.11}>asks the frames</Txt></>}
      {s(3) && <><Arr a={[-2.8, 0.15]} b={[-2.3, -0.55]} /><Node x={-1.6} y={-0.55} w={1.4} h={0.45} label="joint + text net" color={COL.grn} size={0.1} /><Arr a={[-0.9, -0.55]} b={[-0.55, -0.55]} /><Txt x={-0.5} y={-0.55} size={0.11}>frame or text step</Txt></>}
      {s(4) && <Txt x={-4.75} y={-1.25} color={COL.ink}>only the right-hand part changes</Txt>}
    </group>
  );
}
function A1Gen() {
  const s = useRow();
  const rows: [string, string, string, string, string][] = [
    ['CTC', 'yes', 'no', COL.org, COL.slate], ['encoder-decoder', 'no', 'yes', COL.vio, COL.slate], ['transducer', 'yes', 'yes', COL.grn, COL.slate],
  ];
  const idx = [0, 1, 1];
  return (
    <group>
      <Head>what each design can do</Head>
      <Txt x={-1.7} y={1.4} size={0.11} color={COL.slate}>streams?</Txt><Txt x={-0.5} y={1.4} size={0.11} color={COL.slate}>sees its text?</Txt>
      {rows.map(([n, a, b, c], i) => s(idx[i]) && (
        <group key={n}>
          <Txt x={-4.75} y={1.0 - i * 0.45} color={c} size={0.13}>{n}</Txt>
          <Cell x={-1.4} y={1.0 - i * 0.45} w={0.9} h={0.36} fill={a === 'yes' ? '#bbf7d0' : '#fecaca'} text={a} size={0.12} />
          <Cell x={-0.2} y={1.0 - i * 0.45} w={0.9} h={0.36} fill={b === 'yes' ? '#bbf7d0' : '#fecaca'} text={b} size={0.12} />
        </group>
      ))}
      {s(2) && <Txt x={-4.75} y={-0.6} color={COL.ink}>{`a ${30} s window = ${c3(ASR.win)} frames, all before the first word`}</Txt>}
      {s(4) && <Txt x={-4.75} y={-1.0} color={COL.ink}>live captions: CTC or transducer</Txt>}
    </group>
  );
}
export const AsrMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Counting the steps of three designs', title: 'ASR by hand', tone: 'blue', rows: ROWS.asrH, Draw: A1Hand },
  { key: 'pic', name: '2 picture', cap: '2 · One encoder, three heads', title: 'the designs', tone: 'blue', rows: ROWS.asrP, Draw: A1Pic },
  { key: 'gen', name: '3 compare', cap: '3 · Streaming and text memory', title: 'compare', tone: 'blue', rows: ROWS.asrG, Draw: A1Gen },
] as Sc[]} />;

/* ================= 2. greedy against beam ================= */
const PX = -4.1, PY = -0.2, PCW = 0.85, PCH = 0.42;
function B2Hand() {
  const s = useRow();
  return (
    <group>
      <Head>two frames, three symbols (made-up posteriors)</Head>
      <Heat x={PX} y={PY} cw={PCW} ch={PCH} grid={rev(POST)} max={1} size={0.12} rowLab={rev(SYM)} colLab={['frame 1', 'frame 2']} rowSize={0.12} />
      {s(1) && [0, 1].map((t) => <R key={t} x={PX + t * PCW} y={PY} w={PCW} h={PCH} color={COL.org} opacity={0.4} z={0.12} />)}
      {s(1) && <Txt x={-2.0} y={0.1} size={0.12} color={COL.org}>{`greedy: ε ε = ${nz(GREEDY.p, 2)}`}</Txt>}
      {s(3) && <Txt x={-2.0} y={0.55} size={0.12} color={COL.blu}>{'"a" = aε + εa + aa'}</Txt>}
      {s(4) && <Txt x={-2.0} y={0.9} size={0.12} color={COL.blu}>{`= ${nz(TEXTS[0].p, 4)}`}</Txt>}
      {s(5) && <Txt x={-4.75} y={-1.1} size={0.12} color={COL.grn}>{`beam of 2 after frame 1: ε ${nz(BEAM.hist[0][0].p, 2)}, a ${nz(BEAM.hist[0][1].p, 2)}`}</Txt>}
      {s(6) && <Txt x={-4.75} y={-1.45} size={0.12} color={COL.grn}>{`after frame 2: "${BEAM.best.text}" ${nz(BEAM.best.p, 4)}`}</Txt>}
    </group>
  );
}
function B2Pic() {
  const s = useRow();
  return (
    <group>
      <Head>the five possible texts (bar length = total probability)</Head>
      {TEXTS.map((t, i) => s(i) && <Hbar key={t.text} x0={-3.3} y={1.2 - i * 0.45} len={t.p * 8} h={0.28} color={t.text === '(empty)' ? COL.org : COL.blu} text={`${nz(t.p, 4)}  (${t.n} path${t.n > 1 ? 's' : ''})`} label={t.text} lx={-3.4} />)}
      {s(6) && <Txt x={-4.75} y={-1.2} color={COL.org}>greedy picked the orange one, the best single path</Txt>}
    </group>
  );
}
function B2Gen() {
  const s = useRow();
  const steps: [string, string][] = [['all paths', '3^T'], ['merge same text', 'add up'], ['keep best K', 'prune']];
  return (
    <group>
      <Head>why a beam: the paths are too many to add up</Head>
      {steps.map(([a, b], i) => s(i) && (
        <group key={a}>
          <Node x={-4.0 + i * 1.55} y={0.7} w={1.35} h={0.5} label={a} color={[COL.slate, COL.blu, COL.grn][i]} size={0.11} />
          <Label position={[-4.0 + i * 1.55, 0.25, 0.1]} size={0.1} color={COL.slate}>{b}</Label>
          {i > 0 && <Arr a={[-4.0 + i * 1.55 - 0.9, 0.7]} b={[-4.0 + i * 1.55 - 0.7, 0.7]} />}
        </group>
      ))}
      {s(1) && <Txt x={-4.75} y={-0.3} color={COL.ink}>{`2 frames: 9 paths. 3 frames: 27. ${BIG_PATHS.T} frames: ${BIG_PATHS.digits} digits`}</Txt>}
      {s(3) && <Txt x={-4.75} y={-0.7} color={COL.ink}>K = 1 is greedy; bigger K costs K times more</Txt>}
    </group>
  );
}
export const BeamMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Greedy against beam on a tiny table', title: 'greedy and beam', tone: 'amber', rows: ROWS.begH, Draw: B2Hand },
  { key: 'pic', name: '2 texts', cap: '2 · Probability of each text', title: 'the texts', tone: 'amber', rows: ROWS.begP, Draw: B2Pic },
  { key: 'gen', name: '3 why', cap: '3 · Many paths, few kept', title: 'beam', tone: 'amber', rows: ROWS.begG, Draw: B2Gen },
] as Sc[]} />;

/* ================= 3. language-model fusion ================= */
const COLS = ['acoustic', 'LM', '½ LM', '½ words', 'total'];
function L3Hand() {
  const s = useRow();
  const cx = (j: number) => -3.3 + j * 0.82;
  const cell = (r: number, j: number): string => {
    const h = FUSE.hyps[r], w = FUSE.rows[r];
    return [nz(h.ac, 1), nz(h.lm, 1), nz(w.lmPart, 2), nz(w.wordPart, 1), nz(w.total, 2)][j];
  };
  return (
    <group>
      <Head>two candidate texts, scored with natural-log numbers (made up)</Head>
      {COLS.map((c, j) => <Label key={c} position={[cx(j), 1.2, 0.1]} size={0.105} color={COL.slate}>{c}</Label>)}
      {FUSE.hyps.map((h, r) => (
        <group key={h.text}>
          <Label position={[-4.75, 0.75 - r * 0.45, 0.1]} size={0.12} color={r ? COL.grn : COL.org} anchorX="left">{r ? 'B' : 'A'}</Label>
          {COLS.map((_, j) => ((j < 2 && s(r)) || (j >= 2 && s(4 + r))) && <Cell key={j} x={cx(j)} y={0.75 - r * 0.45} w={0.78} h={0.38} fill={j === 4 ? (r && s(6) ? '#bbf7d0' : '#fef3c7') : '#f1f5f9'} text={cell(r, j)} size={0.115} />)}
        </group>
      ))}
      <Txt x={-4.75} y={-0.1} size={0.115} color={COL.slate}>A = wreck a nice beach     B = recognise speech</Txt>
      {s(2) && <Txt x={-4.75} y={-0.6} color={COL.ink}>acoustics alone: A wins by 0.7</Txt>}
      {s(6) && <Txt x={-4.75} y={-1.0} color={COL.grn}>fused: B wins by 0.55</Txt>}
    </group>
  );
}
function L3Pic() {
  const s = useRow();
  const L = (v: number) => Math.abs(v) / 20 * 3.0;
  return (
    <group>
      <Head>bar length = how negative the score is (shorter wins)</Head>
      {s(0) && <Hbar x0={-3.0} y={1.2} len={L(FUSE.noLm[0])} h={0.28} color={COL.org} text={nz(FUSE.noLm[0], 1)} label="A acoustic" lx={-3.1} />}
      {s(1) && <Hbar x0={-3.0} y={0.8} len={L(FUSE.noLm[1])} h={0.28} color={COL.grn} text={nz(FUSE.noLm[1], 1)} label="B acoustic" lx={-3.1} />}
      {s(3) && <Hbar x0={-3.0} y={0.1} len={L(FUSE.rows[0].total)} h={0.28} color={COL.org} text={nz(FUSE.rows[0].total, 2)} label="A fused" lx={-3.1} />}
      {s(3) && <Hbar x0={-3.0} y={-0.3} len={L(FUSE.rows[1].total)} h={0.28} color={COL.grn} text={nz(FUSE.rows[1].total, 2)} label="B fused" lx={-3.1} />}
      {s(2) && <Txt x={-4.75} y={-0.9} color={COL.slate}>the LM pulls the winner toward real sentences</Txt>}
    </group>
  );
}
const LB: Bx = { x0: -4.2, y0: -1.2, w: 4.6, h: 2.3, xr: [0, 1], yr: [-23, -7] };
function L3Gen() {
  const s = useRow();
  const A = FUSE.hyps[0], B = FUSE.hyps[1];
  return (
    <group>
      <Head>total score as the language-model weight λ grows</Head>
      <Axes b={LB} title="orange A, green B" xl="λ" xt={[0, 0.5, 1]} yt={[[-20, '−20'], [-10, '−10']]} ts={0.11}>
        {s(1) && <Curve b={LB} f={(l) => A.ac + FUSE.beta * A.words + l * A.lm} color={COL.org} width={2.4} />}
        {s(2) && <Curve b={LB} f={(l) => B.ac + FUSE.beta * B.words + l * B.lm} color={COL.grn} width={2.4} />}
        {s(6) && <Dot p={[bx(LB, FUSE.flip), by(LB, A.ac + FUSE.beta * A.words + FUSE.flip * A.lm)]} r={0.09} color={COL.ink} z={0.2} />}
      </Axes>
      {s(6) && <Txt x={-1.9} y={0.8} size={0.115} color={COL.ink}>{`tie at λ = ${nz(FUSE.flip, 3)}`}</Txt>}
    </group>
  );
}
export const FuseMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Fusing acoustic and language scores', title: 'fusion by hand', tone: 'violet', rows: ROWS.lmH, Draw: L3Hand },
  { key: 'pic', name: '2 bars', cap: '2 · Who wins, before and after', title: 'the bars', tone: 'violet', rows: ROWS.lmP, Draw: L3Pic },
  { key: 'gen', name: '3 weight', cap: '3 · Sweeping the LM weight', title: 'λ sweep', tone: 'violet', rows: ROWS.lmG, Draw: L3Gen },
] as Sc[]} />;

/* ================= 4. speaker cosine ================= */
const VBX: Bx = { x0: -4.5, y0: -1.6, w: 4.8, h: 3.2, xr: [-4, 11], yr: [-4.5, 5.5] };
const vec = (v: readonly number[], c: string, lab: string) => (
  <group>
    <Arr a={[bx(VBX, 0), by(VBX, 0)]} b={[bx(VBX, v[0]), by(VBX, v[1])]} color={c} width={3} />
    <Label position={[bx(VBX, v[0]) + 0.12, by(VBX, v[1]) + 0.12, 0.2]} size={0.12} color={c} anchorX="left">{lab}</Label>
  </group>
);
function V4Hand() {
  const s = useRow();
  return (
    <group>
      <Head>each voice clip becomes a point; a toy of 2 numbers instead of hundreds</Head>
      <Axes b={VBX} xl="first number" xt={[0, 5, 10]} yt={[-4, 0, 5]} ts={0.1}>
        {s(0) && vec(EMB.enrol, COL.blu, 'e (enrolled)')}
        {s(1) && vec(EMB.genuine, COL.grn, 'g')}
        {s(4) && vec(EMB.impostor, COL.red, 'x')}
      </Axes>
      {s(3) && <Txt x={-2.3} y={-0.7} size={0.12} color={COL.grn}>{`cos(e, g) = ${nz(COSV.g.cos, 2)}`}</Txt>}
      {s(5) && <Txt x={-2.3} y={-1.05} size={0.12} color={COL.red}>{`cos(e, x) = ${nz(COSV.i.cos, 2)}`}</Txt>}
    </group>
  );
}
function V4Pic() {
  const s = useRow();
  const X = (v: number) => -3.0 + v * 3.0;
  return (
    <group>
      <Head>similarity to the enrolled voice (bar length = cosine)</Head>
      {s(0) && <Hbar x0={-3.0} y={0.9} len={COSV.g.cos * 3.0} h={0.3} color={COL.grn} text={nz(COSV.g.cos, 2)} label="clip g" lx={-3.1} />}
      {s(1) && <Hbar x0={-3.0} y={0.4} len={COSV.i.cos * 3.0} h={0.3} color={COL.red} text={nz(COSV.i.cos, 2)} label="clip x" lx={-3.1} />}
      {s(2) && <><Seg a={[X(COSV.thr), 0.05]} b={[X(COSV.thr), 1.3]} color={COL.org} width={2.4} dashed /><Txt x={X(COSV.thr)} y={1.45} size={0.11} color={COL.org} anchor="center">threshold 0.7</Txt></>}
      {s(3) && <Txt x={-4.75} y={-0.4} color={COL.ink}>length does not matter, only direction</Txt>}
    </group>
  );
}
function V4Gen() {
  const s = useRow();
  return (
    <group>
      <Head>two jobs from the same embedding</Head>
      {s(0) && <Txt x={-4.75} y={1.2} color={COL.blu}>verification: is this the claimed person? one cosine</Txt>}
      {s(1) && <Txt x={-4.75} y={0.8} color={COL.vio}>identification: who is it? the largest of several</Txt>}
      {s(2) && COSV.ident.map((v, i) => <Hbar key={i} x0={-3.0} y={0.3 - i * 0.4} len={Math.abs(v) * 3} h={0.25} color={s(3) && i === 0 ? COL.grn : v < 0 ? COL.red : COL.slate} text={nz(v, 2)} label={`speaker ${i + 1}`} lx={-3.1} />)}
      {s(4) && <Txt x={-4.75} y={-1.2} color={COL.ink}>identification always names someone from the list</Txt>}
    </group>
  );
}
export const CosMovie = () => <Story scenes={[
  { key: 'hand', name: '1 by hand', cap: '1 · Cosine of two voice embeddings', title: 'cosine by hand', tone: 'green', rows: ROWS.spkH, Draw: V4Hand },
  { key: 'pic', name: '2 threshold', cap: '2 · Accept above the line', title: 'the threshold', tone: 'green', rows: ROWS.spkP, Draw: V4Pic },
  { key: 'gen', name: '3 two jobs', cap: '3 · Verification and identification', title: 'two jobs', tone: 'green', rows: ROWS.spkG, Draw: V4Gen },
] as Sc[]} />;
