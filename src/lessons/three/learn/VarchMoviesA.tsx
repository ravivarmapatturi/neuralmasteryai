/**
 * Vision architectures, part A: the timeline, VGG (stack small filters), Inception (parallel branches, 1x1 squeeze), ResNet (skip connection).
 * Every movie starts with the arithmetic on ONE example; every number comes from visionArchStoryData.ts.
 */
import { Arrow, Axes, COL, Cap, Cells, Dot, Label, R, Seg, Sym, Win, gw, sgn, sp, useSceneTime } from './CnnKit';
import { Curve, bx, by, type Bx } from './ProbKit';
import { Mv, Slab, T, card, sci, seq } from './VarchKit';
import {
  ALEX1, ARCHS, DEGRADE, GRAD, INC, LENET, RES, RES_TABLE, VGG16, VGG_P64, VGG_PATCH, n0,
} from './visionArchStoryData';
import { type Grid } from './cnnStoryData';

const fp = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(v < 1e7 ? 1 : 0)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(v));
const col = (v: number[]): Grid => v.map((x) => [x]);

/* ================= 1. the timeline ================= */
type TlK = 'hand' | 'line' | 'size';
function TlHand() {
  const t = useSceneTime();
  const yL = 1.15, yA = -0.85;
  return (
    <group>
      <Label position={[-4.0, yL + 0.7, 0.1]} size={0.14} color="#334155">LeNet-5 (1998): first layer</Label>
      <Slab x={-4.8} y={yL - 0.45} w={0.9} h={0.9} color="#64748b" label="32×32×1" sub="input" />
      <Slab x={-3.35} y={yL - 0.15} w={0.3} h={0.3} color="#2563eb" label="5×5" above sub="6 filters" />
      <Slab x={-2.2} y={yL - 0.4} w={0.8} h={0.8} color="#0d9488" label="28×28×6" sub="output" op={0.3} />
      <Arrow a={[-3.85, yL]} b={[-3.4, yL]} /><Arrow a={[-3.0, yL]} b={[-2.25, yL]} />
      <Label position={[-4.0, yA + 0.9, 0.1]} size={0.14} color="#334155">AlexNet (2012): first layer</Label>
      <Slab x={-4.9} y={yA - 0.55} w={1.1} h={1.1} color="#64748b" label="227×227×3" sub="input" />
      <Slab x={-3.3} y={yA - 0.25} w={0.5} h={0.5} color="#ea580c" label="11×11" above sub="96 filters, s4" />
      <Slab x={-2.1} y={yA - 0.3} w={0.6} h={0.6} color="#0d9488" label="55×55×96" sub="output" op={0.3} />
      <Arrow a={[-3.75, yA]} b={[-3.35, yA]} /><Arrow a={[-2.75, yA]} b={[-2.15, yA]} />
      {t > 1 && <Label position={[-0.2, yL, 0.1]} size={0.12} color={COL.org}>{`${n0(LENET.total)} in all`}</Label>}
      {card('count a first layer', [
        `LeNet: (32 − 5) ÷ 1 + 1 = ${LENET.outSz}`, `5×5×1 = 25 weights per filter`, <>{`× 6 filters + 6 biases = `}{sp(COL.red, n0(LENET.c1))}</>,
        `AlexNet: (227 − 11) ÷ 4 + 1 = ${ALEX1.outSz}`, `11×11×3 = 363 per filter`, <>{`× 96 + 96 biases = `}{sp(COL.red, n0(ALEX1.withBias))}</>,
      ], [0.6, 1.3, 2.0, 3.4, 4.1, 4.8], 'amber', 0.05)}
    </group>
  );
}
function TlLine() {
  const t = useSceneTime();
  const x0 = -4.5, dx = 1.12;
  const reach = T(t, 0.3, 0.5 + 8 * 0.85);
  return (
    <group>
      <Seg a={[x0 - 0.3, 0]} b={[x0 - 0.3 + (8 * dx + 0.6) * reach, 0]} color="#94a3b8" width={3} z={0.04} />
      {ARCHS.map((a, i) => {
        const on = T(t, 0.5 + i * 0.85, 0.9 + i * 0.85), up = i % 2 === 0, s = up ? 1 : -1, x = x0 + i * dx;
        if (on <= 0) return null;
        return (
          <group key={a.id}>
            <Dot p={[x, 0]} r={0.09 + 0.05 * on} color={a.color} />
            <Seg a={[x, 0]} b={[x, s * 0.32]} color={a.color} width={1.6} />
            <Label position={[x, s * 0.45, 0.1]} size={0.12} color={COL.slate}>{String(a.year)}</Label>
            <Label position={[x, s * 0.72, 0.1]} size={0.16} color={a.color}>{a.name}</Label>
            <Label position={[x, s * 1.12, 0.1]} size={0.11} color={COL.ink} maxWidth={1.9}>{a.idea}</Label>
            <Label position={[x, s * 1.62, 0.1]} size={0.1} color={COL.slate}>{a.layers}</Label>
          </group>
        );
      })}
    </group>
  );
}
function TlSize() {
  const t = useSceneTime();
  const b: Bx = { x0: -4.7, y0: -1.3, w: 9.3, h: 2.7, xr: [0, 9], yr: [4, 8.5] };
  return (
    <Axes b={b} title="trainable parameters (each gridline = ×10)" yt={[[4, '10⁴'], [5, '10⁵'], [6, '10⁶'], [7, '10⁷'], [8, '10⁸']]} grid>
      {ARCHS.map((a, i) => {
        const g = T(t, 0.5 + i * 0.6, 1.2 + i * 0.6), top = Math.log10(a.params);
        const h = (by(b, top) - by(b, 4)) * g, x = bx(b, i + 0.5) - 0.28;
        return (
          <group key={a.id}>
            <R x={x} y={b.y0} w={0.56} h={h} color={a.color} opacity={0.9} z={0.05} />
            {g > 0.9 && <Label position={[x + 0.28, b.y0 + h + 0.13, 0.1]} size={0.12} color={COL.ink}>{fp(a.params)}</Label>}
            <Label position={[x + 0.28, b.y0 - 0.17, 0.1]} size={0.11} color={a.color}>{a.name}</Label>
          </group>
        );
      })}
    </Axes>
  );
}
export function TimelineMovie() {
  return <Mv<TlK> keys={['hand', 'line', 'size']} dur={{ hand: 7, line: 9, size: 7 }}
    cap={{ hand: '1 · Count the first layer of two historic networks by hand', line: '2 · Nine ideas, 1998 to 2022: each one answers a problem the one before it had', size: '3 · Size in parameters: bigger, then smarter, then leaner' }}
    names={{ hand: '1 first layers', line: '2 the timeline', size: '3 how big' }} render={(k) => (k === 'hand' ? <TlHand /> : k === 'line' ? <TlLine /> : <TlSize />)} />;
}

/* ================= 2. VGG ================= */
type VgK = 'hand' | 'params' | 'vgg16';
const V = VGG_PATCH;
function VggHand() {
  const t = useSceneTime(), cs = 0.3, top = 1.2, pX = -4.9, mX = -2.85, oX = -1.5;
  const idx = Math.min(8, Math.floor(Math.max(0, t - 0.6) / 0.5)), stage2 = t >= 5.4;
  const mi = Math.floor(idx / 3), mj = idx % 3;
  const win = (i: number, j: number) => V.patch.slice(i, i + 3).flatMap((r) => r.slice(j, j + 3));
  const w = win(mi, mj), sumW = w.reduce((a, b) => a + b, 0);
  const left = [0, 1, 2].map((r) => V.mid[r][0]), right = [0, 1, 2].map((r) => V.mid[r][2]);
  return (
    <group>
      <Cap x={pX} top={top} w={gw(V.patch, cs)} dy={0.22}>5×5 patch of the digit</Cap>
      <Cells x={pX} top={top} cs={cs} g={V.patch} />
      {t >= 0.6 && !stage2 && <Win x={pX} top={top} cs={cs} r={mi} c={mj} />}
      <Sym at={[-3.3, top - 0.75]}>→</Sym>
      <Cap x={mX} top={top} w={0.9} dy={0.22}>after layer 1</Cap>
      <Cells x={mX} top={top} cs={cs} g={V.mid} mode="div" m={60} reveal={(i, j) => i * 3 + j <= idx && t >= 0.6} />
      {stage2 && <Win x={mX} top={top} cs={cs} r={0} c={0} h={3} w={3} color={COL.vio} />}
      <Sym at={[-1.85, top - 0.45]}>→</Sym>
      <Cap x={oX} top={top} w={0.3} dy={0.22}>out</Cap>
      <Cells x={oX} top={top} cs={cs} g={[[V.out]]} mode="div" m={Math.abs(V.out) || 1} reveal={() => stage2 && t >= 6.4} numSize={0.13} />
      <Cap x={-0.4} top={top} w={1.2} dy={0.22} size={0.12}>one 5×5 kernel instead</Cap>
      <Cells x={-0.4} top={top} cs={0.24} g={V.eff} mode="div" m={3} numSize={0.1} reveal={() => t >= 7.0} />
      {t >= 7.0 && <Label position={[0.2, top - 1.55, 0.1]} size={0.12} color={COL.ink}>{`patch · kernel = ${sgn(V.out5)}`}</Label>}
      {card('two 3×3 layers = one 5×5 view', [
        <>{`layer 1 (3×3 sum): top-left = `}{sp(COL.org, String(sumW))}</>, `9 windows give the 3×3 map`,
        `layer 2: (${left.join('+')}) − (${right.join('+')})`, <>{'= '}{sp(COL.red, sgn(V.out))}</>,
        `one 5×5 kernel: ${sgn(V.out5)}, same`,
      ], [0.9, 4.4, 5.6, 6.4, 7.2], 'violet', 0.0)}
    </group>
  );
}
function VggParams() {
  const t = useSceneTime(), P = VGG_P64;
  const rows = [
    { n: 'two 3×3 layers', v: P.two, c: '#2563eb', rf: 'sees 5×5' }, { n: 'one 5×5 layer', v: P.five, c: '#94a3b8', rf: 'sees 5×5' },
    { n: 'three 3×3 layers', v: P.three, c: '#2563eb', rf: 'sees 7×7' }, { n: 'one 7×7 layer', v: P.seven, c: '#94a3b8', rf: 'sees 7×7' },
  ];
  const sc = 3.1 / P.seven;
  return (
    <group>
      <Label position={[-2.9, 1.65, 0.1]} size={0.13} color="#334155">weights, 64 channels in and out</Label>
      {rows.map((r, i) => {
        const y = 1.1 - i * 0.7, g = T(t, 0.6 + i * 1.0, 1.5 + i * 1.0);
        return (
          <group key={r.n}>
            <Label position={[-4.9, y + 0.1, 0.1]} size={0.12} color={COL.ink} anchorX="left">{r.n}</Label>
            <Label position={[-4.9, y - 0.12, 0.1]} size={0.11} color={COL.slate} anchorX="left">{r.rf}</Label>
            <R x={-3.3} y={y - 0.22} w={r.v * sc * g} h={0.42} color={r.c} opacity={0.9} z={0.05} />
            {g > 0.95 && <Label position={[-3.3 + r.v * sc + 0.1, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{n0(r.v)}</Label>}
          </group>
        );
      })}
      {card('count the weights', [
        `one 3×3 layer: 3·3·64·64 = ${n0(9 * 64 * 64)}`, <>{'two of them: '}{sp(COL.blu, n0(P.two))}</>, <>{`one 5×5: 5·5·64·64 = `}{sp(COL.slate, n0(P.five))}</>,
        `saved: ${(100 * (1 - P.two / P.five)).toFixed(0)}% fewer`, `three 3×3 vs one 7×7: ${n0(P.three)} vs ${n0(P.seven)}`, `and 2 ReLUs instead of 1`,
      ], [1.2, 2.0, 2.8, 3.6, 5.0, 5.8], 'blue', 0.1)}
    </group>
  );
}
function Vgg16Scene() {
  const t = useSceneTime(), L = VGG16.layers, b: Bx = { x0: -4.8, y0: -1.3, w: 6.3, h: 2.6, xr: [0, 16], yr: [0, 110] };
  return (
    <group>
      <Axes b={b} title="parameters per layer (millions)" yt={[[0, '0'], [50, '50'], [100, '100']]} grid>
        {L.map((l, i) => {
          const g = T(t, 0.4 + i * 0.25, 0.9 + i * 0.25), h = (by(b, l.params / 1e6) - by(b, 0)) * g, x = bx(b, i + 0.5) - 0.13;
          return <R key={l.name} x={x} y={b.y0} w={0.26} h={h} color={l.name.startsWith('fc') ? COL.red : COL.blu} opacity={0.9} z={0.05} />;
        })}
        <Label position={[bx(b, 6.5), b.y0 - 0.17, 0.1]} size={0.11} color={COL.blu}>conv1 … conv13</Label>
        <Label position={[bx(b, 14.5), b.y0 - 0.17, 0.1]} size={0.11} color={COL.red}>fc1 fc2 fc3</Label>
      </Axes>
      {card('where are the 138 million?', [
        <>{'13 conv layers: '}{sp(COL.blu, n0(VGG16.conv))}</>, `fc1: 25,088 × 4,096 + 4,096`, <>{'= '}{sp(COL.red, n0(VGG16.fc1))}</>,
        `all weights: ${n0(VGG16.total)}`, <>{`fc1 alone is `}{sp(COL.red, `${(VGG16.fc1Share * 100).toFixed(0)}%`)}</>,
      ], [4.6, 5.2, 5.8, 6.4, 7.0], 'rose', 0.3)}
    </group>
  );
}
export function VggMovie() {
  return <Mv<VgK> keys={['hand', 'params', 'vgg16']} dur={{ hand: 9, params: 8, vgg16: 9 }}
    cap={{ hand: '1 · Two small filters in a row see a 5×5 patch, exactly like one 5×5 filter', params: '2 · Same view, fewer weights, one more ReLU in between', vgg16: '3 · VGG-16 is 13 of these stacked, then three huge dense layers' }}
    names={{ hand: '1 by hand', params: '2 fewer weights', vgg16: '3 the whole VGG-16' }} render={(k) => (k === 'hand' ? <VggHand /> : k === 'params' ? <VggParams /> : <Vgg16Scene />)} />;
}

/* ================= 3. Inception ================= */
type InK = 'hand' | 'module' | 'cost';
function IncHand() {
  const s = 0.008, y1 = 0.85, y2 = -0.7;
  const iw = INC.cin * s, ox = -1.8;
  return (
    <group>
      <Label position={[-4.9, y1 + 0.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">A · direct 5×5</Label>
      <Slab x={-4.9} y={y1 - 0.3} w={iw} h={0.6} color="#64748b" label="192" sub="28×28 × 192 in" />
      <Arrow a={[-4.9 + iw + 0.05, y1]} b={[ox - 0.05, y1]} /><Label position={[-2.7, y1 + 0.2, 0.1]} size={0.11} color={COL.org}>5×5 conv</Label>
      <Slab x={ox} y={y1 - 0.3} w={32 * s * 2} h={0.6} color="#0d9488" label="32" sub="32 out" />
      <Label position={[-4.9, y2 + 0.55, 0.1]} size={0.12} color={COL.slate} anchorX="left">B · squeeze first</Label>
      <Slab x={-4.9} y={y2 - 0.3} w={iw} h={0.6} color="#64748b" label="192" />
      <Arrow a={[-4.9 + iw + 0.05, y2]} b={[-2.85, y2]} /><Label position={[-3.1, y2 + 0.2, 0.1]} size={0.11} color={COL.blu}>1×1</Label>
      <Slab x={-2.8} y={y2 - 0.3} w={16 * s * 2} h={0.6} color="#2563eb" label="16" sub="16" />
      <Arrow a={[-2.5, y2]} b={[ox - 0.05, y2]} /><Label position={[-2.15, y2 + 0.2, 0.1]} size={0.11} color={COL.org}>5×5</Label>
      <Slab x={ox} y={y2 - 0.3} w={32 * s * 2} h={0.6} color="#0d9488" label="32" sub="32 out" />
      {card('weights of the 5×5 branch', [
        <>{'A: 5·5·192·32 = '}{sp(COL.red, n0(INC.b3direct))}</>, `B: 1×1 → 16: 192·16 = ${n0(INC.b3red)}`, `   5×5 on 16 → 32: 25·16·32 = ${n0(INC.b3)}`,
        <>{'B total = '}{sp(COL.grn, n0(INC.b3red + INC.b3))}</>, <>{`A ÷ B = `}{sp(COL.red, `${(INC.b3direct / (INC.b3red + INC.b3)).toFixed(1)}×`)}</>,
      ], [0.8, 2.2, 3.0, 3.8, 4.8], 'teal', 0.1)}
    </group>
  );
}
function IncModule() {
  const t = useSceneTime();
  const br = [
    { n: '1×1 conv', o: 64, c: '#2563eb', sub: '' }, { n: '1×1 → 3×3', o: 128, c: '#0d9488', sub: '(squeeze to 96)' }, { n: '1×1 → 5×5', o: 32, c: '#d97706', sub: '(squeeze to 16)' }, { n: 'pool → 1×1', o: 32, c: '#7c3aed', sub: '' },
  ];
  return (
    <group>
      <Slab x={-4.9} y={-0.5} w={0.6} h={1.0} color="#64748b" label="in" sub="28×28×192" />
      {br.map((b, i) => {
        const y = 1.3 - i * 0.85, on = T(t, 0.5 + i * 0.7, 1.1 + i * 0.7);
        if (on <= 0) return null;
        return (
          <group key={b.n}>
            <Seg a={[-4.3, 0]} b={[-3.8, y]} color={b.c} width={1.6} /><Seg a={[-3.8, y]} b={[-3.6, y]} color={b.c} width={1.6} />
            <Slab x={-3.6} y={y - 0.25} w={1.5} h={0.5} color={b.c} label={b.n} sub={b.sub} />
            <Seg a={[-2.1, y]} b={[-1.1, y]} color={b.c} width={1.6} />
            <Slab x={-1.1} y={y - 0.2} w={b.o * 0.006} h={0.4} color={b.c} label={String(b.o)} size={0.11} />
            <Seg a={[-1.1 + b.o * 0.006, y]} b={[0.0, 0]} color={b.c} width={1.4} dashed />
          </group>
        );
      })}
      {t > 3.8 && <Slab x={0.0} y={-0.5} w={1.0} h={1.0} color="#0f172a" label="concat" sub="256 channels" op={0.12} />}
      {card('glue them by depth', [`64 + 128 + 32 + 32`, <>{'= '}{sp(COL.red, String(INC.outCh))}{' channels'}</>, 'same 28×28 for every branch', 'next layer picks what it needs'], [3.9, 4.4, 5.0, 5.6], 'violet', -1.1)}
    </group>
  );
}
function IncCost() {
  const t = useSceneTime(), sc = 3.0 / INC.macDirect5, g = T(t, 0.6, 2.4);
  return (
    <group>
      <Label position={[-2.9, 1.5, 0.1]} size={0.13} color="#334155">multiply-adds of the 5×5 branch, one image</Label>
      <Label position={[-4.9, 0.8, 0.1]} size={0.12} color={COL.ink} anchorX="left">A · direct</Label>
      <R x={-3.8} y={0.6} w={INC.macDirect5 * sc * g} h={0.42} color={COL.red} opacity={0.9} z={0.05} />
      {g > 0.95 && <Label position={[-3.7 + INC.macDirect5 * sc, 0.81, 0.1]} size={0.12} color={COL.ink} anchorX="left">{n0(INC.macDirect5)}</Label>}
      <Label position={[-4.9, -0.1, 0.1]} size={0.12} color={COL.ink} anchorX="left">B · squeeze</Label>
      <R x={-3.8} y={-0.3} w={INC.macBottle5 * sc * T(t, 2.6, 4.0)} h={0.42} color={COL.grn} opacity={0.9} z={0.05} />
      {t > 4.0 && <Label position={[-3.7 + INC.macBottle5 * sc, -0.09, 0.1]} size={0.12} color={COL.ink} anchorX="left">{n0(INC.macBottle5)}</Label>}
      {card('weights × positions', [
        `every weight is used at each of`, `28 × 28 = ${INC.pos} positions`, `A: ${n0(INC.b3direct)} × ${INC.pos} = ${n0(INC.macDirect5)}`, `B: ${n0(INC.b3red + INC.b3)} × ${INC.pos} = ${n0(INC.macBottle5)}`,
        <>{'whole module: '}{sp(COL.red, n0(INC.direct))}{' → '}{sp(COL.grn, n0(INC.withBottle))}{' weights'}</>,
      ], [0.5, 1.0, 2.0, 3.4, 4.6], 'green', 0.1)}
    </group>
  );
}
export function InceptionMovie() {
  return <Mv<InK> keys={['hand', 'module', 'cost']} dur={{ hand: 7, module: 8, cost: 7 }}
    cap={{ hand: '1 · Squeeze the 192 channels to 16 with a 1×1 filter before the expensive 5×5', module: '2 · Four branches look at the same input at different scales and are glued together', cost: '3 · Per image the saving multiplies by every position' }}
    names={{ hand: '1 the squeeze', module: '2 four branches', cost: '3 the cost' }} render={(k) => (k === 'hand' ? <IncHand /> : k === 'module' ? <IncModule /> : <IncCost />)} />;
}

/* ================= 4. ResNet ================= */
type RsK = 'hand' | 'path' | 'degrade';
const rowTxt = (W: number[][], x: number[], r: number) => W[r].map((w, i) => `${w < 0 ? `(${w})` : w}·${x[i]}`).join(' + ');
function ResHand() {
  const t = useSceneTime(), cs = 0.34, top = 0.85;
  const xs = [-4.9, -3.7, -2.5, -1.3, -0.1].map((v) => v);
  const mx = (v: number[]) => Math.max(1, ...v.map(Math.abs));
  const cols: { x: number; cap: string; v: number[]; at: number }[] = [
    { x: xs[0], cap: 'x', v: RES.x, at: 0.3 }, { x: xs[1], cap: 'W1·x', v: RES.a, at: 1.6 }, { x: xs[2], cap: 'ReLU', v: RES.h, at: 2.8 }, { x: xs[3], cap: 'F(x)=W2·h', v: RES.F, at: 4.0 }, { x: xs[4], cap: 'y=F+x', v: RES.y, at: 5.6 },
  ];
  return (
    <group>
      {cols.map((c) => (t >= c.at ? (
        <group key={c.cap}>
          <Cap x={c.x} top={top} w={cs} dy={0.2} size={0.12}>{c.cap}</Cap>
          <Cells x={c.x} top={top} cs={cs} g={col(c.v)} mode="div" m={mx(c.v)} numSize={0.15} />
        </group>
      ) : null))}
      {t >= 5.0 && <>
        <Seg a={[xs[0] + cs / 2, top - 3 * cs - 0.05]} b={[xs[0] + cs / 2, -0.5]} color={COL.vio} width={2.2} />
        <Seg a={[xs[0] + cs / 2, -0.5]} b={[xs[4] + cs / 2, -0.5]} color={COL.vio} width={2.2} />
        <Seg a={[xs[4] + cs / 2, -0.5]} b={[xs[4] + cs / 2, top - 3 * cs - 0.05]} color={COL.vio} width={2.2} />
        <Label position={[-2.2, -0.7, 0.1]} size={0.12} color={COL.vio}>the skip: x is added back unchanged</Label>
      </>}
      {t >= 7.2 && <Label position={[-2.4, -1.2, 0.1]} size={0.12} color={COL.ink}>{`if the block learns F = 0:  y = x = [${RES.y0.join(', ')}]`}</Label>}
      {card('y = F(x) + x on 3 numbers', [
        `W1·x row 1: ${rowTxt(RES.W1, RES.x, 0)} = ${sgn(RES.a[0])}`, `W1·x = [${RES.a.map(sgn).join(', ')}]`, `ReLU → h = [${RES.h.join(', ')}]`, `F(x) = W2·h = [${RES.F.map(sgn).join(', ')}]`,
        <>{'y = F + x = '}{sp(COL.red, `[${RES.y.join(', ')}]`)}</>, 'F = 0 gives y = x',
      ], [0.5, 1.7, 2.9, 4.1, 5.7, 7.3], 'violet', 0.1)}
    </group>
  );
}
function ResPath() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 6.2, h: 2.5, xr: [0, 5], yr: [0, 1] };
  return (
    <group>
      <Axes b={b} title="gradient that reaches layer 1 (1 = unchanged)" yt={[0, 0.5, 1]} grid>
        {GRAD.map((g, i) => {
          const on = T(t, 0.5 + i * 0.9, 1.1 + i * 0.9), xx = bx(b, i + 0.5);
          return (
            <group key={g.L}>
              <R x={xx - 0.4} y={b.y0} w={0.36} h={Math.max(0.008, (by(b, g.plain) - by(b, 0)) * on)} color={COL.red} opacity={0.9} z={0.05} />
              <R x={xx + 0.04} y={b.y0} w={0.36} h={(by(b, g.res) - by(b, 0)) * on} color={COL.vio} opacity={0.9} z={0.05} />
              <Label position={[xx, b.y0 - 0.17, 0.1]} size={0.11} color={COL.ink}>{`${g.L} layers`}</Label>
            </group>
          );
        })}
        <Label position={[bx(b, 3.6), by(b, 0.9), 0.1]} size={0.12} color={COL.red}>plain ×0.8 per layer</Label>
        <Label position={[bx(b, 3.6), by(b, 0.78), 0.1]} size={0.12} color={COL.vio}>residual ×0.95 per block</Label>
      </Axes>
      {card('multiply the factors', [
        `plain: 0.8 per layer`, `20 layers: 0.8^20 = ${sci(GRAD[3].plain)}`, `56 layers: ${sci(GRAD[4].plain)}`, `residual: 1 + (−0.05) = 0.95`,
        `20 blocks: ${sci(GRAD[3].res)}`, <>{'56 blocks: '}{sp(COL.vio, sci(GRAD[4].res))}</>,
      ], [1.0, 2.2, 3.2, 4.0, 4.8, 5.6], 'rose', 0.1)}
    </group>
  );
}
function ResDegrade() {
  const t = useSceneTime(), b: Bx = { x0: -4.8, y0: -1.3, w: 6.2, h: 2.5, xr: [0, 1], yr: [0, 0.6] };
  const to = T(t, 0.4, 4.5);
  const cur = [
    { n: 'plain-20', f: DEGRADE.plain20, c: '#f59e0b' }, { n: 'plain-56', f: DEGRADE.plain56, c: COL.red }, { n: 'ResNet-20', f: DEGRADE.res20, c: '#818cf8' }, { n: 'ResNet-56', f: DEGRADE.res56, c: COL.vio },
  ];
  return (
    <group>
      <Axes b={b} title="training error, schematic" xl="training time →" yt={[0, 0.2, 0.4, 0.6]} grid>
        {cur.map((c) => <Curve key={c.n} b={b} f={c.f} to={to} color={c.c} width={2.8} />)}
        {cur.map((c, i) => <Label key={c.n} position={[bx(b, 0.98), by(b, 0.55 - i * 0.07), 0.1]} size={0.12} color={c.c} anchorX="right">{c.n}</Label>)}
      </Axes>
      {card('published test error, CIFAR-10', RES_TABLE.map((r) => `${r.name}: ${r.err.toFixed(2)}%`), seq(4.6, 0.5, 5), 'violet', 0.0)}
    </group>
  );
}
export function ResNetMovie() {
  return <Mv<RsK> keys={['hand', 'path', 'degrade']} dur={{ hand: 9, path: 8, degrade: 9 }}
    cap={{ hand: '1 · A residual block on three numbers: the answer is the block\'s output plus its own input', path: '2 · Why it trains: the skip path carries the gradient back almost unchanged', degrade: '3 · The problem it solved: a deeper plain network trained worse, a deeper ResNet did not' }}
    names={{ hand: '1 by hand', path: '2 the gradient', degrade: '3 degradation' }} render={(k) => (k === 'hand' ? <ResHand /> : k === 'path' ? <ResPath /> : <ResDegrade />)} />;
}

