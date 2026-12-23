/** Sequence-model story movies, part 2: the LSTM cell (Colah-style), the GRU cell, the bidirectional RNN. Numbers: seqStoryData.ts. */
import {
  Arr, Axes, Cells, COL, CX, Label, Mv, Node, Op, P, Poly, Pulse, Seg, StepCard, Vec, Word, WORD_COL, fv, n2, sp, tt, useSceneTime, type Bx,
} from './SeqKit';
import {
  BI_POS, BWD, BWD_BAD, CONV, FWD, FWD_BAD, GHAND, GW, LHAND, LW, PARAMS, RNN30, W2, U2, B2, WORDS, type V,
} from './seqStoryData';

const wc = (w: string) => WORD_COL[WORDS.indexOf(w)];
/** a linear term list "0.4×0.06 + 0.2×0.01 − 1×1 + 1" */
const lin = (w: V, v: V, b = 0) => {
  const items = w.map((m, j) => ({ m, v: v[j] })); let s = '';
  items.forEach((it, i) => { const a = `${n2(Math.abs(it.m))}×${n2(it.v)}`; s += i === 0 ? (it.m < 0 ? `−${a}` : a) : it.m < 0 ? ` − ${a}` : ` + ${a}`; });
  return b ? `${s} ${b < 0 ? '−' : '+'} ${n2(Math.abs(b))}` : s;
};
const YEL = '#fef3c7', GATE = '#d97706';

/* ================= LSTM diagram, drawn the way textbooks draw it ================= */
const G = { f: -4.1, i: -3.1, g: -1.8, o: -0.5 }, GY = -0.4, CL = 1.0, BUS = -1.3, PL = -2.45;
type GateK = 'f' | 'i' | 'g' | 'o';
function LstmDiagram({ hot = [], vals = {}, cvals = {}, show = true }: { hot?: string[]; vals?: Partial<Record<GateK, V>>; cvals?: Record<string, V | undefined>; show?: boolean }) {
  if (!show) return null;
  const on = (k: string) => hot.includes(k);
  const lab = (k: GateK) => (k === 'g' ? 'tanh' : 'σ');
  const bx = (k: GateK) => (
    <group key={k}>
      <Node x={G[k]} y={GY} w={k === 'g' ? 0.52 : 0.4} h={0.34} label={lab(k)} color={on(k) ? COL.red : GATE} fill={on(k) ? '#fde68a' : YEL} size={0.13} />
      <Arr a={[G[k], BUS]} b={[G[k], GY - 0.19]} color={on(k) ? COL.red : '#94a3b8'} width={on(k) ? 2.6 : 1.4} />
      <Label position={[G[k], GY - 0.32, 0.1]} size={0.11} color={COL.slate}>{k}</Label>
      {vals[k] && <Label position={[G[k] + 0.08, GY - 0.6, 0.1]} size={0.11} color={COL.red} anchorX="left">{fv(vals[k]!)}</Label>}
    </group>
  );
  return (
    <group>
      <Node x={-1.95} y={-0.15} w={5.9} h={3.0} color="#e2e8f0" fill="#f8fafc" z={0.0} />
      {/* cell state conveyor */}
      <Arr a={[-4.85, CL]} b={[1.2, CL]} color={on('c') ? COL.vio : '#a78bfa'} width={on('c') ? 4 : 2.6} />
      <Label position={[-4.45, CL + 0.2, 0.1]} size={0.12} color={COL.vio}>c(t−1)</Label>
      <Label position={[0.85, CL + 0.2, 0.1]} size={0.12} color={COL.vio}>c(t)</Label>
      {cvals.c0 && <Label position={[-3.0, CL + 0.22, 0.1]} size={0.11} color={COL.vio}>{fv(cvals.c0)}</Label>}
      <Op x={G.f} y={CL} label="×" color={on('fc') ? COL.red : '#be185d'} />
      <Op x={PL} y={CL} label="+" color={on('plus') ? COL.red : '#be185d'} />
      {cvals.fc && <Label position={[G.f + 0.05, CL - 0.3, 0.1]} size={0.11} color={COL.red}>{fv(cvals.fc)}</Label>}
      {/* gates */}
      {(['f', 'i', 'g', 'o'] as GateK[]).map(bx)}
      <Arr a={[G.f, GY + 0.19]} b={[G.f, CL - 0.19]} color={on('f') ? COL.red : '#94a3b8'} width={on('f') ? 2.6 : 1.4} />
      {/* i and g meet in a x, then the + */}
      <Wire3 pts={[[G.i, GY + 0.19], [G.i, 0.25], [PL - 0.17, 0.25]]} hot={on('i')} />
      <Wire3 pts={[[G.g, GY + 0.19], [G.g, 0.25], [PL + 0.17, 0.25]]} hot={on('g')} />
      <Op x={PL} y={0.25} label="×" color={on('ig') ? COL.red : '#be185d'} />
      <Arr a={[PL, 0.42]} b={[PL, CL - 0.19]} color={on('ig') ? COL.red : '#94a3b8'} width={on('ig') ? 2.6 : 1.4} />
      {cvals.ig && <Label position={[PL + 0.2, 0.6, 0.1]} size={0.11} color={COL.red} anchorX="left">{fv(cvals.ig)}</Label>}
      {/* output branch */}
      <Wire3 pts={[[-0.1, CL], [-0.1, 0.6]]} hot={on('tc')} />
      <Op x={-0.1} y={0.5} label="tanh" color={on('tc') ? COL.red : '#be185d'} r={0.2} />
      <Wire3 pts={[[-0.1, 0.3], [-0.1, 0.2]]} hot={on('tc')} />
      <Op x={-0.1} y={0.05} label="×" color={on('h') ? COL.red : '#be185d'} />
      <Wire3 pts={[[G.o, GY + 0.19], [G.o, 0.05], [-0.28, 0.05]]} hot={on('o')} />
      <Arr a={[0.07, 0.05]} b={[1.2, 0.05]} color={on('h') ? COL.red : '#64748b'} width={on('h') ? 3 : 2} />
      <Label position={[0.75, -0.18, 0.1]} size={0.12} color={COL.ink}>h(t)</Label>
      {cvals.h && <Label position={[0.75, 0.25, 0.1]} size={0.11} color={COL.red}>{fv(cvals.h)}</Label>}
      {cvals.tc && <Label position={[0.2, 0.62, 0.1]} size={0.11} color={COL.red} anchorX="left">{fv(cvals.tc)}</Label>}
      {/* inputs: the bus carries [h(t−1), x(t)] */}
      <Seg1 a={[-4.4, BUS]} b={[G.o, BUS]} hot={hot.some((h) => 'figo'.includes(h) && h.length === 1)} />
      <Arr a={[-4.9, BUS]} b={[-4.4, BUS]} color={COL.blu} width={2.4} />
      <Label position={[-4.65, BUS + 0.2, 0.1]} size={0.12} color={COL.blu}>h(t−1)</Label>
      <Arr a={[-4.4, BUS - 0.38]} b={[-4.4, BUS - 0.02]} color={COL.red} width={2.4} />
      <Label position={[-4.4, BUS - 0.5, 0.1]} size={0.12} color={COL.red}>x(t)</Label>
    </group>
  );
}
const Seg1 = ({ a, b, hot }: { a: [number, number]; b: [number, number]; hot: boolean }) => <Seg a={a} b={b} color={hot ? COL.red : '#94a3b8'} width={hot ? 2.6 : 1.4} z={0.08} />;
const Wire3 = ({ pts, hot }: { pts: [number, number][]; hot: boolean }) => (
  <group>{pts.slice(0, -1).map((p, i) => <Seg1 key={i} a={p} b={pts[i + 1]} hot={hot} />)}</group>
);

type LK = 'gates' | 'update' | 'conveyor';
function LstmGates() {
  const t = useSceneTime(), L = LHAND;
  const seq: GateK[] = ['f', 'i', 'g', 'o'], at = [1.6, 3.6, 5.6, 7.4];
  const cur = seq.filter((_, i) => t >= at[i]);
  const hot = t < 9.6 ? [seq[Math.max(0, cur.length - 1)]] : [];
  const vals: Partial<Record<GateK, V>> = {}; seq.forEach((k, i) => { if (t >= at[i] + 0.8) vals[k] = L[k]; });
  const row = (k: GateK, z: V, s: V, nm: string) => [
    <>{`${nm}1 = ${lin(LW[k][0], L.cat, k === 'f' ? 1 : 0)}`}</>,
    <>{'    = '}{n2(z[0])}{k === 'g' ? ' → tanh ' : ' → σ '}{sp(COL.red, n2(s[0]))}{`   (unit 2: ${n2(s[1])})`}</>];
  return (
    <group>
      <LstmDiagram hot={hot} vals={vals} />
      {t >= 0.4 && t < 1.6 && <Pulse pts={[[-4.9, BUS], [-4.4, BUS], [G.o, BUS]]} f={tt(t, 0.4, 1.6)} color={COL.blu} />}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="four gates, reading “not”" times={[0.5, 1.6, 2.1, 3.6, 4.1, 5.6, 6.1, 7.4, 7.9]} rows={[
        <>{'[h(t−1), x(t)] = '}{fv(L.cat)}</>,
        ...row('f', L.zf, L.f, 'f'), ...row('i', L.zi, L.i, 'i'), ...row('g', L.zg, L.g, 'g'), ...row('o', L.zo, L.o, 'o')].slice(0, 9)} />
    </group>
  );
}
function LstmUpdate() {
  const t = useSceneTime(), L = LHAND;
  const hot = t < 1.2 ? [] : t < 2.8 ? ['fc', 'c'] : t < 4.4 ? ['ig'] : t < 5.6 ? ['plus', 'c'] : t < 6.8 ? ['tc'] : ['h', 'o'];
  const cv: Record<string, V | undefined> = { c0: L.c0, fc: t >= 2.0 ? L.fc : undefined, ig: t >= 3.6 ? L.ig : undefined, tc: t >= 6.0 ? L.tc : undefined, h: t >= 7.2 ? L.h : undefined };
  return (
    <group>
      <LstmDiagram hot={hot} cvals={cv} vals={{ f: L.f, i: L.i, g: L.g, o: L.o }} />
      <Pulse pts={[[-4.85, CL], [G.f, CL], [PL, CL], [-0.1, CL], [1.2, CL]]} f={tt(t, 1.0, 7.0)} color={COL.vio} />
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="update the cell state" times={[0.4, 1.2, 2.2, 3.4, 4.6, 5.6, 6.8, 7.6]} rows={[
        <>{'c(t−1) = '}{sp(COL.vio, fv(L.c0))}</>,
        <>{'f × c(t−1) = '}{`(${L.f.map((v, i) => `${n2(v)}×${n2(L.c0[i])}`).join(', ')})`}</>,
        <>{'            = '}{sp(COL.red, fv(L.fc))}</>,
        <>{'i × g = '}{`(${L.i.map((v, i) => `${n2(v)}×${n2(L.g[i])}`).join(', ')})`}</>,
        <>{'      = '}{sp(COL.red, fv(L.ig))}{'  new'}</>,
        <>{'c(t) = sum = '}{sp(COL.vio, fv(L.c))}</>,
        <>{'tanh(c) = '}{fv(L.tc)}</>,
        <>{'h(t) = o × tanh(c) = '}{sp(COL.org, fv(L.h))}</>]} />
    </group>
  );
}
const CB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 29], yr: [-17, 1] };
function LstmConveyor() {
  const t = useSceneTime(), n = Math.floor(29 * tt(t, 0.4, 7.4));
  const lg = (v: number) => Math.max(-17, Math.log10(Math.max(v, 1e-17)));
  const cur = [{ nm: 'plain RNN', xs: RNN30, col: COL.slate }, ...CONV.map((c, i) => ({ nm: `LSTM, forget bias ${c.bf}`, xs: c.prod, col: [COL.amb, COL.blu, COL.grn][i] }))];
  return (
    <group>
      <Axes b={CB} title="signal back along the memory, log10 scale" xl="steps back from the end" yl="log10 signal" xt={[0, 10, 20, 29]} yt={[-15, -10, -5, 0]} ts={0.11}>
        {cur.map((c, i) => <Poly key={i} b={CB} xy={c.xs.slice(0, n + 1).map((v, j) => [j, lg(v)] as [number, number])} color={c.col} width={2.6} />)}
      </Axes>
      <StepCard position={[CX, 0.3, 0]} tone="violet" title="what is left after 29 steps" times={[0.8, 1.8, 2.8, 3.8, 5.0, 6.4]} rows={[
        'along c: signal × f at each step',
        ...cur.map((c) => <>{sp(c.col, c.nm.padEnd(21))}{c.xs[29].toExponential(0)}</>),
        <>{'mean f: '}{CONV.map((c) => n2(c.meanF)).join(' / ')}</>]} />
    </group>
  );
}
export function LstmMovie() {
  return <Mv<LK> keys={['gates', 'update', 'conveyor']} dur={{ gates: 10.4, update: 9, conveyor: 8.4 }}
    cap={{ gates: '1 · Four gates look at [h(t−1), x(t)]', update: '2 · Keep some of c, write some, read out h', conveyor: '3 · Along c the signal only meets f' }}
    names={{ gates: '1 the gates', update: '2 update c and h', conveyor: '3 the conveyor' }} render={(k) => (k === 'gates' ? <LstmGates /> : k === 'update' ? <LstmUpdate /> : <LstmConveyor />)} />;
}

/* ================= GRU ================= */
type GK = 'hand' | 'compare';
function GruDiagram({ hot = [] as string[], v = {} as Record<string, V | undefined> }) {
  const on = (k: string) => hot.includes(k), c = (k: string) => (on(k) ? COL.red : '#94a3b8'), w = (k: string) => (on(k) ? 2.6 : 1.4);
  const gate = (k: string, x: number, label: string, bw = 0.4) => (
    <group key={k}>
      <Node x={x} y={-0.4} w={bw} h={0.34} label={label} color={on(k) ? COL.red : GATE} fill={on(k) ? '#fde68a' : YEL} size={0.13} />
      <Arr a={[x, -1.3]} b={[x, -0.59]} color={c(k)} width={w(k)} />
      <Label position={[x, -0.72, 0.1]} size={0.11} color={COL.slate}>{k}</Label>
      {v[k] && <Label position={[x + 0.08, -0.95, 0.1]} size={0.11} color={COL.red} anchorX="left">{fv(v[k]!)}</Label>}
    </group>
  );
  return (
    <group>
      <Node x={-2.15} y={-0.1} w={5.5} h={2.9} color="#e2e8f0" fill="#f8fafc" z={0} />
      <Arr a={[-4.85, 1.0]} b={[0.6, 1.0]} color={on('h') ? COL.vio : '#a78bfa'} width={on('h') ? 4 : 2.6} />
      <Label position={[-4.45, 1.22, 0.1]} size={0.12} color={COL.vio}>h(t−1)</Label>
      <Label position={[0.4, 1.22, 0.1]} size={0.12} color={COL.vio}>h(t)</Label>
      <Op x={-4.0} y={1.0} label="×" color={on('keep') ? COL.red : '#be185d'} />
      <Op x={-1.6} y={1.0} label="+" color={on('h') ? COL.red : '#be185d'} />
      {v.keep && <Label position={[-3.0, 1.24, 0.1]} size={0.11} color={COL.red}>{fv(v.keep)}</Label>}
      {v.put && <Label position={[-0.85, 1.24, 0.1]} size={0.11} color={COL.red}>{fv(v.put)}</Label>}
      <Node x={-4.0} y={0.45} w={0.62} h={0.32} label="1 − z" color={on('keep') ? COL.red : GATE} fill={YEL} size={0.12} />
      <Arr a={[-4.0, 0.62]} b={[-4.0, 0.82]} color={c('keep')} width={w('keep')} />
      <Arr a={[-4.0, -0.21]} b={[-4.0, 0.28]} color={c('z')} width={w('z')} />
      {gate('z', -4.0, 'σ')}{gate('r', -2.9, 'σ')}{gate('n', -1.6, 'tanh', 0.55)}
      <Arr a={[-2.7, -0.4]} b={[-1.88, -0.4]} color={c('r')} width={w('r')} />
      <Label position={[-2.3, -0.62, 0.1]} size={0.11} color={COL.blu}>r × h</Label>
      <Seg a={[-3.65, 0.45]} b={[-1.9, 0.45]} color={c('z')} width={w('z')} z={0.08} dashed />
      <Label position={[-2.75, 0.62, 0.1]} size={0.11} color={COL.slate}>z goes on to the blend</Label>
      <Op x={-1.6} y={0.45} label="×" color={on('put') ? COL.red : '#be185d'} />
      <Arr a={[-1.6, -0.21]} b={[-1.6, 0.28]} color={c('n')} width={w('n')} />
      <Arr a={[-1.6, 0.62]} b={[-1.6, 0.82]} color={c('put')} width={w('put')} />
      <Seg1 a={[-4.4, -1.3]} b={[-1.6, -1.3]} hot={false} />
      <Arr a={[-4.9, -1.3]} b={[-4.4, -1.3]} color={COL.blu} width={2.4} />
      <Label position={[-4.65, -1.1, 0.1]} size={0.12} color={COL.blu}>h(t−1)</Label>
      <Arr a={[-4.4, -1.68]} b={[-4.4, -1.32]} color={COL.red} width={2.4} />
      <Label position={[-4.4, -1.8, 0.1]} size={0.12} color={COL.red}>x(t)</Label>
    </group>
  );
}
function GruHand() {
  const t = useSceneTime(), g = GHAND;
  const hot = t < 1.2 ? [] : t < 3.4 ? ['z', 'r'] : t < 4.6 ? ['n'] : t < 5.8 ? ['keep'] : t < 7.0 ? ['put'] : ['h'];
  const v: Record<string, V | undefined> = { z: t >= 2.4 ? g.z : undefined, r: t >= 2.4 ? g.r : undefined, n: t >= 4.4 ? g.n : undefined, keep: t >= 5.6 ? g.keep : undefined, put: t >= 6.8 ? g.put : undefined };
  return (
    <group>
      <GruDiagram hot={hot} v={v} />
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="a GRU step, reading “not”" times={[0.4, 1.2, 1.9, 2.6, 3.6, 4.6, 5.4, 6.4, 7.4]} rows={[
        <>{'h(t−1) = '}{sp(COL.blu, fv(g.h0))}{'  x = '}{fv(g.x)}</>,
        `zz1 = ${lin(GW.z[0], [...g.h0, ...g.x])} = ${n2(g.zz[0])}`,
        <>{'z = σ(zz) = '}{sp(COL.red, fv(g.z))}{'  update'}</>,
        <>{'r = σ(…) = '}{sp(COL.red, fv(g.r))}{'  reset'}</>,
        `n1 = tanh(${lin(GW.n[0], [...g.rh, ...g.x])}) = ${n2(g.n[0])}`,
        <>{'n = '}{sp(COL.red, fv(g.n))}{'  r×h = '}{fv(g.rh)}</>,
        <>{'keep (1−z)×h = '}{fv(g.keep)}</>,
        <>{'put  z×n = '}{fv(g.put)}</>,
        <>{'h(t) = keep + put = '}{sp(COL.org, fv(g.h))}</>]} />
    </group>
  );
}
function GruCompare() {
  const t = useSceneTime(), items = [['RNN', PARAMS.rnn, COL.slate, '0 gates'], ['GRU', PARAMS.gru, COL.org, '2 gates + candidate'], ['LSTM', PARAMS.lstm, COL.vio, '3 gates + candidate']] as const;
  return (
    <group>
      <Label position={[-2.0, 1.6, 0.1]} size={0.14} color={COL.slate}>numbers to learn, for 2 hidden units and 2 inputs</Label>
      {items.map(([nm, n, col, sub], i) => {
        const f = tt(t, 0.5 + i * 1.2, 1.6 + i * 1.2), x = -4.2 + i * 1.9, h = (n / 40) * 2.2 * f;
        return (
          <group key={nm}>
            <Node x={x + 0.3} y={-1.2 + h / 2} w={0.9} h={Math.max(0.001, h)} color={col} fill={col} op={0.35} z={0.04} />
            {f > 0.9 && <Label position={[x + 0.3, -1.2 + h + 0.18, 0.1]} size={0.17} color={col}>{String(n)}</Label>}
            <Label position={[x + 0.3, -1.45, 0.1]} size={0.15} color={col}>{nm}</Label>
            <Label position={[x + 0.3, -1.7, 0.1]} size={0.11} color={COL.slate}>{sub}</Label>
          </group>
        );
      })}
      <StepCard position={[CX, 0.3, 0]} tone="rose" title="counting the numbers" times={[0.6, 1.8, 3.0, 4.4, 5.4]} rows={[
        <>{'RNN: W 4 + U 4 + b 2 = '}{sp(COL.slate, '10')}</>,
        <>{'GRU: 3 blocks × 10 = '}{sp(COL.org, '30')}</>,
        <>{'LSTM: 4 blocks × 10 = '}{sp(COL.vio, '40')}</>,
        'GRU has no separate c:',
        'h is the memory itself']} />
    </group>
  );
}
export function GruMovie() {
  return <Mv<GK> keys={['hand', 'compare']} dur={{ hand: 9, compare: 6.6 }}
    cap={{ hand: '1 · GRU: new state = blend of old and candidate', compare: '2 · How many numbers each cell has to learn' }}
    names={{ hand: '1 one step by hand', compare: '2 GRU vs LSTM' }} render={(k) => (k === 'hand' ? <GruHand /> : <GruCompare />)} />;
}

/* ================= bidirectional ================= */
type BK = 'hand' | 'both';
function BiHand() {
  const t = useSceneTime(), S = BWD[BI_POS], yc = -0.1;
  const concat = [...FWD[BI_POS].h, ...S.h];
  const rows = [
    <>{'backward reads "good" first:'}</>,
    <>{'h(after good) = '}{sp(COL.grn, fv(S.h0))}</>,
    `Wb·h1 = ${lin(W2[0], S.h0)} = ${n2(S.wh[0])}`,
    `Ub·x1 = ${lin(U2[0], S.x)} = ${n2(S.ux[0])}`,
    `z1 = ${n2(S.wh[0])} + ${n2(S.ux[0])} + ${n2(B2[0])} = ${n2(S.z[0])} → ${n2(S.h[0])}`,
    `Wb·h2 = ${lin(W2[1], S.h0)} = ${n2(S.wh[1])}`,
    `Ub·x2 = ${lin(U2[1], S.x)} = ${n2(S.ux[1])}`,
    `z2 = ${n2(S.wh[1])} + ${n2(S.ux[1])} + ${n2(B2[1])} = ${n2(S.z[1])} → ${n2(S.h[1])}`,
    <>{'forward (the film was not) = '}{sp(COL.blu, fv(FWD[BI_POS].h))}</>,
    <>{'at "not": '}{sp(COL.org, `(${concat.map(n2).join(', ')})`)}</>];
  return (
    <group>
      <Label position={[-2.0, 1.65, 0.1]} size={0.13} color={COL.slate}>two readers, one word in the middle</Label>
      {WORDS.map((w, i) => <Word key={w} x={P[i]} y={yc} label={w} color={wc(w)} on={i === BI_POS} />)}
      {WORDS.map((_, i) => (i <= BI_POS ? (
        <group key={`f${i}`}>
          <Vec x={P[i] - 0.15} top={1.25} v={FWD[i].h} show={t >= 0.6 + i * 0.7} color="#dbeafe" />
          {i > 0 && t >= 0.6 + i * 0.7 && <Arr a={[P[i - 1] + 0.2, 0.95]} b={[P[i] - 0.2, 0.95]} color={COL.blu} width={2.4} />}
        </group>) : null))}
      <Label position={[-4.7, 1.45, 0.1]} size={0.12} color={COL.blu} anchorX="left">forward →</Label>
      {WORDS.map((_, i) => (i >= BI_POS ? (
        <group key={`b${i}`}>
          <Vec x={P[i] - 0.15} top={-0.55} v={BWD[i].h} show={t >= 3.6 + (4 - i) * 1.4} color="#dcfce7" />
          {i < 4 && t >= 3.6 + (4 - i) * 1.4 && <Arr a={[P[i + 1] - 0.2, -0.85]} b={[P[i] + 0.2, -0.85]} color={COL.grn} width={2.4} />}
        </group>) : null))}
      <Label position={[-4.7, -0.6, 0.1]} size={0.12} color={COL.grn} anchorX="left">← backward</Label>
      {t >= 6.6 && (
        <group>
          <Cells x={P[BI_POS] - 1.1} top={-1.3} cs={0.55} g={[concat]} mode="div" m={1} numSize={0.13} />
          <Label position={[P[BI_POS], -1.95, 0.1]} size={0.12} color={COL.org}>forward | backward</Label>
        </group>)}
      <StepCard position={[CX, 0.15, 0]} tone="green" title="a backward step, then join" times={[0.4, 3.8, 4.6, 5.0, 5.4, 5.8, 6.0, 6.3, 6.8, 7.4]} rows={rows} />
    </group>
  );
}
function BiBoth() {
  const t = useSceneTime();
  const blocks = [{ y: 1.55, ws: WORDS, f: FWD, b: BWD, nm: 'good' }, { y: -0.55, ws: [...WORDS.slice(0, 4), 'bad'], f: FWD_BAD, b: BWD_BAD, nm: 'bad' }];
  return (
    <group>
      {blocks.map((bl, r) => (
        <group key={r}>
          {bl.ws.map((w, i) => <Word key={w + i} x={P[i]} y={bl.y} label={w} color={i === BI_POS ? COL.red : i === 4 ? (r ? COL.org : COL.grn) : '#64748b'} on={i === BI_POS || i === 4} />)}
          <Vec x={P[BI_POS] - 0.55} top={bl.y - 0.28} cs={0.4} v={bl.f[BI_POS].h} show={t >= 0.8 + r * 3.4} color="#dbeafe" under="fwd" />
          <Vec x={P[BI_POS] + 0.15} top={bl.y - 0.28} cs={0.4} v={bl.b[BI_POS].h} show={t >= 1.8 + r * 3.4} color="#dcfce7" under="bwd" />
        </group>
      ))}
      {t >= 4.8 && <Label position={[-4.8, 0.05, 0.1]} size={0.14} color={COL.blu} anchorX="left">forward at “not”: the same for both endings</Label>}
      {t >= 5.8 && <Label position={[-4.8, -0.2, 0.1]} size={0.14} color={COL.grn} anchorX="left">backward at “not”: it has seen the last word</Label>}
      <StepCard position={[CX, 0.25, 0]} tone="green" title="same word, different ending" times={[0.8, 1.8, 4.2, 5.2, 6.2, 7.0]} rows={[
        <>{'"…not good"  fwd '}{sp(COL.blu, fv(FWD[BI_POS].h))}</>,
        <>{'              bwd '}{sp(COL.grn, fv(BWD[BI_POS].h))}</>,
        <>{'"…not bad"   fwd '}{sp(COL.blu, fv(FWD_BAD[BI_POS].h))}</>,
        <>{'              bwd '}{sp(COL.org, fv(BWD_BAD[BI_POS].h))}</>,
        'forward cannot see ahead;',
        'backward can: use both']} />
    </group>
  );
}
export function BiMovie() {
  return <Mv<BK> keys={['hand', 'both']} dur={{ hand: 8.6, both: 8.4 }}
    cap={{ hand: '1 · A second RNN reads right to left', both: '2 · Forward cannot see ahead, backward can' }}
    names={{ hand: '1 read both ways', both: '2 who sees what' }} render={(k) => (k === 'hand' ? <BiHand /> : <BiBoth />)} />;
}
