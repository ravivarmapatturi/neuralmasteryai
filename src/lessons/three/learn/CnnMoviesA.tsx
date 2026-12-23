/**
 * CNN story movies, part A: why not dense, convolution by hand, edge kernels, stride and padding, RGB channels, pooling.
 * One running 8x8 digit. Every number comes from cnnStoryData.ts; each movie starts with the arithmetic on ONE example.
 */
import type { ReactNode } from 'react';
import {
  Axes, CAM, COL, CX, Cap, Cells, CycleMovie, Label, Outline, R, StepCard, Sym, Win, chCol, ctr, ease, gw, imgCol, seg, sgn, sp, useSceneTime, Seg,
} from './CnnKit';
import {
  BIG_CONV, BIG_DENSE, CONV_8, DENSE_8, DIGIT7, HAND, K_HORZ, K_VERT, KERNELS, MAPS, MAP_HORZ, MAP_RGB, MAP_VERT, N, POOL_AVG, POOL_HAND, POOL_MAX, RELU_V, RELU_V_SHIFT,
  POOL_MAX_SHIFT, RGB, RGB_HAND, SCALE, SHIFT_STATS, SP_OUT, K3, absMax, conv2, outSize, padGrid, patchAt, samplePositions, type Grid,
} from './cnnStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const n = (v: number) => v.toLocaleString('en-US');
type Cfg<K extends string> = { keys: readonly K[]; dur: Record<K, number>; cap: Record<K, string>; names: Record<K, string>; render: (k: K) => ReactNode };
function Mv<K extends string>({ keys, dur, cap, names, render }: Cfg<K>) {
  return <CycleMovie<K> keys={keys} dur={(k) => dur[k]} cap={(k) => cap[k]} name={(k) => names[k]} label="Scene" render={render} camera={CAM} />;
}
const IX = -4.9, IT = 1.15, CS = 0.3;
const card = (title: string, rows: ReactNode[], times: number[], tone: 'amber' | 'teal' | 'violet' | 'rose' | 'blue' = 'amber', y = 0.2) => <StepCard position={[CX, y, 0]} tone={tone} title={title} rows={rows} times={times} />;
const sumStr = (v: number[]) => v.map((x, i) => (i === 0 ? sgn(x) : x < 0 ? `− ${-x}` : `+ ${x}`)).join(' ');
const seq = (from: number, gap: number, len: number) => Array.from({ length: len }, (_, i) => from + i * gap);
const rgbOf = (i: number, j: number) => `rgb(${RGB.map((c) => Math.round((c[i][j] * 255) / 9)).join(',')})`;

/* ================= 1. why not a dense layer ================= */
type DenseK = 'dense' | 'conv' | 'scale';
function DenseScene({ k }: { k: DenseK }) {
  const t = useSceneTime();
  if (k === 'scale') {
    const B = { x0: -4.9, y0: -1.45, w: 6.0, h: 3.0, xr: [0, 3] as [number, number], yr: [0, 10] as [number, number] };
    const yv = (v: number) => (Math.log10(v) / 10) * B.h;
    return (
      <group>
        <Axes b={B} title="weights needed (each step up = ×10)" yt={[[0, '1'], [2, '100'], [4, '10⁴'], [6, '10⁶'], [8, '10⁸'], [10, '10¹⁰']]}>
          {SCALE.map((s, i) => {
            const g = T(t, 0.5 + i * 1.2, 1.6 + i * 1.2), x = B.x0 + (i + 0.5) * 2;
            return (
              <group key={s.n}>
                <R x={x - 0.65} y={B.y0} w={0.55} h={yv(s.dense) * g} color={COL.org} opacity={0.9} z={0.05} />
                <R x={x - 0.05} y={B.y0} w={0.55} h={yv(s.conv) * g} color={COL.blu} opacity={0.9} z={0.05} />
                <Label position={[x - 0.02, B.y0 - 0.17, 0.1]} size={0.13} color={COL.ink}>{`${s.n}×${s.n} image`}</Label>
              </group>
            );
          })}
          <Label position={[-4.0, 1.3, 0.1]} size={0.13} color={COL.org}>dense layer</Label>
          <Label position={[-2.7, 1.3, 0.1]} size={0.13} color={COL.blu}>one 3×3 filter</Label>
        </Axes>
        {card('same-size output map', [`8×8:  ${n(SCALE[0].dense)}  vs  10`, `28×28:  ${n(SCALE[1].dense)}  vs  10`, `224×224:  ${n(SCALE[2].dense)}  vs  10`, <>{'with 3 colours, 64 maps: '}{sp(COL.red, `${n(BIG_DENSE)}`)}</>, <>{'conv layer: '}{sp(COL.blu, n(BIG_CONV))}</>], [1.6, 2.8, 4.0, 5.2, 5.8], 'amber', 0.4)}
      </group>
    );
  }
  const dense = k === 'dense';
  const q = dense ? Math.floor(64 * T(t, 0.5, 3.2)) : Math.min(35, Math.floor(36 * seg(t, 0.6, 6.2)));
  const oi = Math.floor(q / 6), oj = q % 6;
  const ux = -0.9, uy = 0;
  return (
    <group>
      <Cap x={IX} top={IT} w={gw(DIGIT7, CS)} dy={0.22}>the 8×8 image</Cap>
      <Cells x={IX} top={IT} cs={CS} g={DIGIT7} />
      {dense
        ? DIGIT7.flat().slice(0, q).map((_, p) => { const c = ctr(IX, IT, CS, Math.floor(p / 8), p % 8); return <Seg key={p} a={[c[0] + CS * 0.5, c[1]]} b={[ux, uy]} color="#fb923c" width={0.7} z={0.07} />; })
        : <>
          <Win x={IX} top={IT} cs={CS} r={oi} c={oj} />
          {[0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => { const c = ctr(IX, IT, CS, oi + a, oj + b); return <Seg key={`${a}${b}`} a={[c[0] + CS * 0.5, c[1]]} b={[ux, uy]} color="#60a5fa" width={0.9} z={0.07} />; }))}
        </>}
      <mesh position={[ux, uy, 0.1]}><circleGeometry args={[0.17, 28]} /><meshBasicMaterial color={dense ? '#ea580c' : '#2563eb'} /></mesh>
      <Label position={[ux, uy - 0.34, 0.1]} size={0.13} color={COL.ink}>one output unit</Label>
      {!dense && <Cells x={0.15} top={0.95} cs={0.2} g={Array.from({ length: 6 }, () => Array(6).fill(0))} nums={false} reveal={(i, j) => i * 6 + j <= q} color={() => '#60a5fa'} />}
      {!dense && <Cap x={0.15} top={0.95} w={1.2} dy={0.2}>6×6 map of units</Cap>}
      {dense
        ? card('one dense unit', ['it looks at', <>{'every pixel: '}{sp(COL.org, `${q}`)}{' of 64'}</>, 'each pixel has its own weight', `36 units × 64 = ${n(DENSE_8.weights)}`, `+ 36 biases = ${n(DENSE_8.withBias)}`], seq(0.5, 1.1, 5), 'amber')
        : card('one conv unit', ['it looks at a 3×3 window', 'that is 9 pixels, 9 weights', <>{'same 9 weights for all '}{sp(COL.blu, '36')}{' units'}</>, `9 + 1 bias = ${CONV_8.withBias} numbers`, <>{`dense ${n(DENSE_8.withBias)}  vs  conv `}{sp(COL.blu, '10')}</>], seq(0.5, 1.2, 5), 'blue')}
    </group>
  );
}
export function DenseMovie() {
  return <Mv<DenseK> keys={['dense', 'conv', 'scale']} dur={{ dense: 6.5, conv: 7.5, scale: 8 }}
    cap={{ dense: '1 · A dense unit connects to all 64 pixels: 64 weights, for every unit', conv: '2 · A conv unit sees 3×3 pixels and every unit reuses the same 9 weights', scale: '3 · On bigger images the gap becomes absurd' }}
    names={{ dense: '1 dense', conv: '2 convolution', scale: '3 real sizes' }} render={(k) => <DenseScene k={k} />} />;
}

/* ================= 2. convolution by hand ================= */
const PX = -2.2, PTOP = 1.15, OX = -0.85;
function HandScene() {
  const t = useSceneTime();
  const q = Math.min(8, Math.max(-1, Math.floor((t - 0.5) / 0.6)));
  const done = t >= 6.2;
  const showOut = t >= 6.4;
  const P = HAND.prods;
  const rows: ReactNode[] = P.map((r) => <>{`${r.v} × ${r.w < 0 ? `(−${-r.w})` : r.w} = `}{sp(r.p < 0 ? COL.blu : r.p > 0 ? COL.org : COL.slate, sgn(r.p))}</>);
  rows.push(`sum: ${sumStr(P.map((r) => r.p))}`);
  rows.push(<>{'output pixel = '}{sp(COL.red, sgn(HAND.sum))}</>);
  const qi = Math.min(8, Math.max(0, q));
  return (
    <group>
      <Cap x={IX} top={IT} w={gw(DIGIT7, CS)} dy={0.22}>the 8×8 digit</Cap>
      <Cells x={IX} top={IT} cs={CS} g={DIGIT7} />
      <Win x={IX} top={IT} cs={CS} r={HAND.i} c={HAND.j} />
      <Cap x={PX} top={PTOP} w={0.9} dy={0.2}>this 3×3 patch</Cap>
      <Cells x={PX} top={PTOP} cs={CS} g={HAND.patch} />
      <Cap x={PX} top={-0.35} w={0.9} dy={0.2}>the kernel</Cap>
      <Cells x={PX} top={-0.35} cs={CS} g={K_VERT} mode="div" m={1} />
      {q >= 0 && !done && <Win x={PX} top={PTOP} cs={CS} r={Math.floor(qi / 3)} c={qi % 3} h={1} w={1} color={COL.vio} />}
      {q >= 0 && !done && <Win x={PX} top={-0.35} cs={CS} r={Math.floor(qi / 3)} c={qi % 3} h={1} w={1} color={COL.vio} />}
      <Sym at={[-1.05, 0.4]}>→</Sym>
      <Cap x={OX} top={IT} w={1.8} dy={0.22}>the 6×6 feature map</Cap>
      <Cells x={OX} top={IT} cs={CS} g={MAP_VERT} mode="div" m={absMax(MAP_VERT)} nums={false} reveal={(i, j) => showOut && i === HAND.i && j === HAND.j} />
      {showOut && <Label position={[...ctr(OX, IT, CS, HAND.i, HAND.j), 0.1]} size={0.14} color={COL.ink}>{sgn(HAND.sum)}</Label>}
      <Win x={OX} top={IT} cs={CS} r={HAND.i} c={HAND.j} h={1} w={1} />
      <StepCard position={[CX, 0.05, 0]} tone="amber" title="nine products, one sum" rows={rows} times={[...seq(0.5, 0.6, 9).map((v) => v + 0.3), 5.9, 6.4]} />
    </group>
  );
}

/* the kernel sliding over an (optionally padded) image; used for step 2 and step 4 */
function SlideScene({ pad, stride, kernel = K_VERT, kname = 'vertical-edge kernel' }: { pad: number; stride: number; kernel?: Grid; kname?: string }) {
  const t = useSceneTime();
  const g = padGrid(DIGIT7, pad), np = g.length, m = outSize(N, 3, pad, stride), raw = N + 2 * pad - 3;
  const cs = Math.min(0.3, 2.65 / np), ocs = Math.min(0.32, 2.1 / m);
  const total = m * m, run = Math.max(3.2, total * 0.09);
  const idx = Math.min(total - 1, Math.floor(seg(t, 0.8, 0.8 + run) * total));
  const oi = Math.floor(idx / m), oj = idx % m;
  const out = conv2(DIGIT7, kernel, pad, stride);
  const fin = t >= 0.8 + run;
  const x = IX, top = 1.2, OXX = -1.55, OT = 1.2;
  const live = out[oi][oj];
  const tms = [0.4, 1.0, 1.6, 2.2, 2.9];
  return (
    <group>
      <Cap x={x} top={top} w={gw(g, cs)} dy={0.22}>{pad ? `image + ring of zeros (${np}×${np})` : 'the 8×8 digit'}</Cap>
      <Cells x={x} top={top} cs={cs} g={g} numSize={0.11} color={(v, i, j) => (pad && (i < pad || j < pad || i >= np - pad || j >= np - pad) ? '#e2e8f0' : imgCol(v))} mode="img" />
      <Win x={x} top={top} cs={cs} r={oi * stride} c={oj * stride} />
      <Cap x={OXX} top={OT} w={m * ocs} dy={0.22}>{`${m}×${m} feature map`}</Cap>
      <Cells x={OXX} top={OT} cs={ocs} g={out} mode="div" m={absMax(MAP_VERT)} nums={m <= 6} numSize={0.1} reveal={(i, j) => i * m + j <= idx} />
      <Win x={OXX} top={OT} cs={ocs} r={oi} c={oj} h={1} w={1} />
      <Cap x={OXX} top={-1.2} w={0.6} dy={0.2} size={0.12}>{kname}</Cap>
      <Cells x={OXX} top={-1.2} cs={0.2} g={kernel} mode="div" m={1} numSize={0.1} />
      <StepCard position={[CX, 0.25, 0]} tone="teal" title={pad === 0 && stride === 1 ? 'the same kernel, 36 spots' : 'how big is the output?'} rows={[
        `input 8×8, kernel 3×3`,
        `padding p = ${pad}, stride s = ${stride}`,
        `(8 + ${2 * pad} − 3) = ${raw}`,
        `${raw} ÷ ${stride} → ${Math.floor(raw / stride)}, then + 1`,
        <>{'output '}{sp(COL.red, `${m}×${m}`)}{fin ? '  done' : ''}</>,
        <>{`now (${oi},${oj}): `}{sp(live < 0 ? COL.blu : COL.org, sgn(live))}</>,
      ]} times={[...tms.slice(0, 5), 1.2]} />
    </group>
  );
}

type ConvK = 'hand' | 'slide';
export function ConvHandMovie() {
  return <Mv<ConvK> keys={['hand', 'slide']} dur={{ hand: 7.8, slide: 6.8 }}
    cap={{ hand: '1 · One 3×3 patch times the kernel: nine products, added into one output pixel', slide: '2 · Slide the kernel to every spot and the whole feature map fills in' }}
    names={{ hand: '1 one patch by hand', slide: '2 slide it everywhere' }} render={(k) => (k === 'hand' ? <HandScene /> : <SlideScene pad={0} stride={1} />)} />;
}

/* ================= 3. edge kernels ================= */
type EdK = 'vert' | 'horz' | 'many';
const colSum = (p: Grid, vert: boolean) => (vert ? [0, 1, 2].map((r) => p[r][0]).reduce((a, b) => a + b, 0) : p[0].reduce((a, b) => a + b, 0));
const colSumB = (p: Grid, vert: boolean) => (vert ? [0, 1, 2].map((r) => p[r][2]).reduce((a, b) => a + b, 0) : p[2].reduce((a, b) => a + b, 0));
function EdgeScene({ k }: { k: 'vert' | 'horz' }) {
  const t = useSceneTime(), vert = k === 'vert';
  const ker = vert ? K_VERT : K_HORZ, map = vert ? MAP_VERT : MAP_HORZ, m = absMax(map);
  const idx = Math.min(35, Math.floor(36 * seg(t, 0.4, 3.4))), oi = Math.floor(idx / 6), oj = idx % 6;
  const smp = samplePositions(map, DIGIT7);
  const lab = ['flat', 'orange', 'blue'], cols = [COL.slate, COL.org, COL.blu];
  const row = (q: number): ReactNode => {
    const s = smp[q], p = patchAt(DIGIT7, s.i, s.j), a = colSum(p, vert), b = colSumB(p, vert);
    return <>{`${lab[q]} (${s.i},${s.j}): ${a} − ${b} = `}{sp(cols[q], sgn(s.v))}</>;
  };
  const OXX = -0.85;
  return (
    <group>
      <Cap x={IX} top={IT} w={gw(DIGIT7, CS)} dy={0.22}>the digit</Cap>
      <Cells x={IX} top={IT} cs={CS} g={DIGIT7} />
      <Win x={IX} top={IT} cs={CS} r={oi} c={oj} />
      <Cap x={-2.2} top={IT} w={0.9} dy={0.22}>kernel</Cap>
      <Cells x={-2.2} top={IT} cs={CS} g={ker} mode="div" m={1} />
      <Label position={[-1.75, 0.0, 0.1]} size={0.12} color={COL.slate}>{vert ? 'left − right' : 'top − bottom'}</Label>
      <Cap x={OXX} top={IT} w={1.8} dy={0.22}>feature map</Cap>
      <Cells x={OXX} top={IT} cs={CS} g={map} mode="div" m={m} numSize={0.11} reveal={(i, j) => i * 6 + j <= idx} />
      {t > 3.6 && smp.map((s, q) => (t > 3.6 + q * 0.6 ? <Win key={q} x={OXX} top={IT} cs={CS} r={s.i} c={s.j} h={1} w={1} color={cols[q]} width={3} /> : null))}
      {t > 3.6 && smp.map((s, q) => (t > 3.6 + q * 0.6 ? <Win key={`i${q}`} x={IX} top={IT} cs={CS} r={s.i} c={s.j} color={cols[q]} width={2.2} dashed /> : null))}
      {card(vert ? 'finds vertical edges' : 'finds horizontal edges', [vert ? 'sum of left column' : 'sum of top row', vert ? '− sum of right column' : '− sum of bottom row', row(0), row(1), row(2)], [0.5, 1.0, 3.6, 4.2, 4.8], 'amber', 0.05)}
    </group>
  );
}
function ManyScene() {
  const t = useSceneTime();
  const pos = [[-2.95, 1.25], [-0.65, 1.25], [-2.95, -0.4], [-0.65, -0.4]];
  return (
    <group>
      <Cap x={IX} top={0.9} w={1.6} dy={0.2}>the digit</Cap>
      <Cells x={IX} top={0.9} cs={0.2} g={DIGIT7} nums={false} />
      {KERNELS.map((kk, q) => {
        const [px, py] = pos[q], st = 0.5 + q * 1.5, m = absMax(MAPS[q]);
        return (
          <group key={kk.id}>
            <Label position={[px + 1.0, py + 0.2, 0.1]} size={0.12} color={COL.ink}>{kk.name}</Label>
            <Cells x={px} top={py} cs={0.16} g={kk.k} mode="div" m={1} nums={false} />
            <Sym at={[px + 0.62, py - 0.24]} size={0.2}>→</Sym>
            <Cells x={px + 0.8} top={py} cs={0.22} g={MAPS[q]} mode="div" m={m} nums={false} reveal={(i, j) => (t - st) * 30 > i * 6 + j} />
          </group>
        );
      })}
      {card('four kernels, four maps', [<>{'orange: kernel '}{sp(COL.org, 'matches')}</>, <>{'blue: matches the '}{sp(COL.blu, 'opposite')}</>, 'vertical: stems of the 7', 'horizontal: its top bar', 'diagonal: its slanted stroke'], [0.6, 1.1, 2.0, 3.5, 5.0], 'violet', 0.0)}
    </group>
  );
}
export function EdgeMovie() {
  return <Mv<EdK> keys={['vert', 'horz', 'many']} dur={{ vert: 7, horz: 7, many: 8 }}
    cap={{ vert: '1 · Left column minus right column: big where dark turns bright, 0 on flat paper', horz: '2 · Turn the kernel on its side and it finds the top bar instead', many: '3 · Many kernels give many feature maps: each one answers a different question' }}
    names={{ vert: '1 vertical edges', horz: '2 horizontal edges', many: '3 many kernels' }} render={(k) => (k === 'many' ? <ManyScene /> : <EdgeScene k={k} />)} />;
}

/* ================= 4. stride and padding ================= */
type SpK = 'valid' | 'same' | 'stride';
export function StrideMovie() {
  return <Mv<SpK> keys={['valid', 'same', 'stride']} dur={{ valid: 6.5, same: 8.6, stride: 6.2 }}
    cap={{ valid: '1 · No padding: the window must stay inside, so 8×8 shrinks to 6×6', same: '2 · A ring of zeros lets the window centre on the border: output stays 8×8', stride: '3 · Stride 2 jumps two pixels at a time: the map is about half as big' }}
    names={{ valid: '1 no padding', same: '2 padding 1', stride: '3 stride 2' }}
    render={(k) => { const c = SP_OUT.find((s) => s.id === k)!; return <SlideScene pad={c.p} stride={c.s} />; }} />;
}

/* ================= 5. several channels ================= */
type RgbK = 'hand' | 'map' | 'count';
const RX = -2.75, KX = -1.7, PXX = -0.65, SX = 0.55, RS = 0.26;
const rtop = [1.4, 0.4, -0.6];
function RgbHand() {
  const t = useSceneTime(), H = RGB_HAND;
  const starts = [0.5, 2.7, 4.9];
  return (
    <group>
      <Cap x={IX} top={IT} w={1.76} dy={0.22}>the colour digit</Cap>
      <Cells x={IX} top={IT} cs={0.22} g={RGB[0]} nums={false} color={(_, i, j) => rgbOf(i, j)} />
      <Win x={IX} top={IT} cs={0.22} r={H.i} c={H.j} />
      <Label position={[RX + 0.39, 1.58, 0.1]} size={0.12} color={COL.slate}>patch</Label>
      <Label position={[KX + 0.39, 1.58, 0.1]} size={0.12} color={COL.slate}>kernel</Label>
      <Label position={[PXX + 0.39, 1.58, 0.1]} size={0.12} color={COL.slate}>products</Label>
      <Label position={[SX + 0.3, 1.58, 0.1]} size={0.12} color={COL.slate}>sum</Label>
      {[0, 1, 2].map((c) => {
        const st = starts[c], cnt = Math.floor((t - st) / 0.18);
        return (
          <group key={c}>
            <Label position={[RX - 0.22, rtop[c] - 0.39, 0.1]} size={0.2} color={['#dc2626', '#16a34a', '#2563eb'][c]}>{['R', 'G', 'B'][c]}</Label>
            <Cells x={RX} top={rtop[c]} cs={RS} g={H.patches[c]} mode="div" color={(v) => chCol(c, v)} />
            <Cells x={KX} top={rtop[c]} cs={RS} g={K3[c]} mode="div" m={1} />
            <Cells x={PXX} top={rtop[c]} cs={RS} g={H.prods[c]} mode="div" m={9} reveal={(i, j) => cnt > i * 3 + j} />
            {t >= st + 2.0 && <Label position={[SX + 0.3, rtop[c] - 0.39, 0.1]} size={0.18} color={COL.ink}>{`= ${sgn(H.parts[c])}`}</Label>}
          </group>
        );
      })}
      {card('3×3×3 = 27 products', [<>{'R: '}{sp('#dc2626', sgn(H.parts[0]))}</>, <>{'G: '}{sp('#16a34a', sgn(H.parts[1]))}</>, <>{'B: '}{sp('#2563eb', sgn(H.parts[2]))}{'  (kernel flipped)'}</>, <>{`${sumStr(H.parts)} = `}{sp(COL.red, sgn(H.total))}</>, 'one number for the whole stack'], [2.7, 4.9, 7.1, 7.7, 8.3], 'rose', 0.1)}
    </group>
  );
}
function RgbMap() {
  const t = useSceneTime();
  const idx = Math.floor(36 * seg(t, 0.6, 4.6)), oi = Math.floor(Math.min(35, idx) / 6), oj = Math.min(35, idx) % 6;
  return (
    <group>
      <Cap x={IX} top={IT} w={2.4} dy={0.22}>the colour digit (3 grids)</Cap>
      <Cells x={IX} top={IT} cs={CS} g={RGB[0]} nums={false} color={(_, i, j) => rgbOf(i, j)} />
      <Win x={IX} top={IT} cs={CS} r={oi} c={oj} />
      <Cap x={-1.6} top={IT} w={2.04} dy={0.22}>ONE feature map</Cap>
      <Cells x={-1.6} top={IT} cs={0.34} g={MAP_RGB} mode="div" m={absMax(MAP_RGB)} numSize={0.105} reveal={(i, j) => i * 6 + j <= idx} />
      {card('three channels in, one map out', ['the filter has 3 slices', 'one for each of R, G, B', 'slice products add together', <>{'cell (1,4) = '}{sp(COL.red, sgn(RGB_HAND.total))}</>, 'so 1 filter → 1 map'], seq(0.6, 1.1, 5), 'rose')}
    </group>
  );
}
function Stack({ x, y, n: k, w, color, label, sub }: { x: number; y: number; n: number; w: number; color: string; label: string; sub: string }) {
  return (
    <group>
      {Array.from({ length: k }, (_, i) => <R key={i} x={x + (k - 1 - i) * 0.1} y={y + (k - 1 - i) * 0.1} w={w} h={w} color={color} opacity={0.35 + 0.6 * ((i + 1) / k)} z={0.05 + (k - i) * 0.001} />)}
      {Array.from({ length: k }, (_, i) => <Outline key={i} x={x + (k - 1 - i) * 0.1} y={y + (k - 1 - i) * 0.1} w={w} h={w} color="#475569" width={1} z={0.08} />)}
      <Label position={[x + w / 2, y - 0.2, 0.1]} size={0.13} color={COL.ink}>{label}</Label>
      <Label position={[x + w / 2, y - 0.4, 0.1]} size={0.11} color={COL.slate}>{sub}</Label>
    </group>
  );
}
function RgbCount() {
  const t = useSceneTime(), a = T(t, 0.4, 1.2), b = T(t, 2.0, 2.8), c = T(t, 4.0, 4.8);
  return (
    <group>
      {a > 0.5 && <Stack x={-4.7} y={-0.3} n={3} w={1.0} color="#f59e0b" label="image" sub="3 channels" />}
      {a > 0.5 && <Sym at={[-3.1, 0.2]}>*</Sym>}
      {b > 0.5 && <Stack x={-2.8} y={-0.1} n={3} w={0.6} color="#7c3aed" label="one filter" sub="3×3×3 = 27" />}
      {c > 0.5 && <Sym at={[-1.6, 0.2]}>×64</Sym>}
      {c > 0.5 && <Stack x={-1.1} y={-0.3} n={7} w={1.0} color="#0d9488" label="64 maps" sub="64 channels" />}
      {card('how many weights?', ['one filter: 3×3×3 = 27', '+ 1 bias = 28', '× 64 filters = 1,792', <>{'a dense layer would need '}{sp(COL.red, n(BIG_DENSE))}</>, 'image size never appears'], [1.5, 2.8, 4.4, 5.8, 6.8], 'rose')}
    </group>
  );
}
export function RgbMovie() {
  return <Mv<RgbK> keys={['hand', 'map', 'count']} dur={{ hand: 10, map: 7, count: 8.5 }}
    cap={{ hand: '1 · A colour patch is 3×3×3: nine products per channel, 27 in all, added into one number', map: '2 · Slide it: still one feature map, whatever the channel count', count: '3 · 27 weights per filter, 64 filters: 1,792 numbers in total' }}
    names={{ hand: '1 one patch, 27 products', map: '2 slide', count: '3 count weights' }} render={(k) => (k === 'hand' ? <RgbHand /> : k === 'map' ? <RgbMap /> : <RgbCount />)} />;
}

/* ================= 6. pooling ================= */
type PoolK = 'hand' | 'map' | 'shift';
function PoolHand() {
  const t = useSceneTime(), P = POOL_HAND, r0 = 2 * P.i, c0 = 2 * P.j;
  const w2: Grid = [[P.w[0], P.w[1]], [P.w[2], P.w[3]]];
  return (
    <group>
      <Cap x={IX} top={IT} w={1.8} dy={0.22}>map after ReLU</Cap>
      <Cells x={IX} top={IT} cs={CS} g={RELU_V} mode="div" m={absMax(RELU_V)} numSize={0.11} />
      <Win x={IX} top={IT} cs={CS} r={r0} c={c0} h={2} w={2} />
      <Cap x={-2.5} top={0.9} w={1.1} dy={0.2}>one 2×2 window</Cap>
      <Cells x={-2.5} top={0.9} cs={0.55} g={w2} mode="div" m={P.max} />
      <Sym at={[-1.2, 0.35]}>→</Sym>
      {t > 3.2 && <><Cap x={-0.8} top={0.9} w={0.6} dy={0.2}>max</Cap><Cells x={-0.8} top={0.9} cs={0.6} g={[[P.max]]} mode="div" m={P.max} /></>}
      {t > 5.6 && <><Cap x={-0.8} top={-0.1} w={0.6} dy={0.2}>average</Cap><Cells x={-0.8} top={-0.1} cs={0.6} g={[[P.avg]]} mode="div" m={P.max} numSize={0.13} /></>}
      <StepCard position={[CX, 0.15, 0]} tone="blue" title="one 2×2 window" rows={[
        `values: ${P.w.join(', ')}`, <>{'largest = '}{sp(COL.red, String(P.max))}</>, `max pool keeps ${P.max}`, `sum = ${P.w.join(' + ')} = ${P.sum}`, `${P.sum} ÷ 4 = ${P.avg}`, `average pool keeps ${P.avg}`]}
        times={[0.6, 2.0, 3.4, 4.2, 5.4, 6.4]} />
    </group>
  );
}
function PoolMap() {
  const t = useSceneTime();
  const idx = Math.min(8, Math.floor(9 * seg(t, 0.6, 5.2))), pi = Math.floor(idx / 3), pj = idx % 3;
  return (
    <group>
      <Cap x={IX} top={IT} w={1.8} dy={0.22}>6×6 map (36 numbers)</Cap>
      <Cells x={IX} top={IT} cs={CS} g={RELU_V} mode="div" m={absMax(RELU_V)} numSize={0.11} />
      <Win x={IX} top={IT} cs={CS} r={2 * pi} c={2 * pj} h={2} w={2} />
      <Cap x={-2.4} top={0.95} w={1.38} dy={0.22}>max pool 3×3</Cap>
      <Cells x={-2.4} top={0.95} cs={0.46} g={POOL_MAX} mode="div" m={absMax(RELU_V)} numSize={0.13} reveal={(i, j) => i * 3 + j <= idx} />
      <Cap x={-0.6} top={0.95} w={1.38} dy={0.22}>average pool 3×3</Cap>
      <Cells x={-0.6} top={0.95} cs={0.46} g={POOL_AVG} mode="div" m={absMax(RELU_V)} numSize={0.12} reveal={(i, j) => i * 3 + j <= idx} />
      {card('36 numbers become 9', ['each 2×2 block → 1 number', 'no weights to learn', 'max: keep the strongest hit', 'average: keep the typical level', 'the map is now half as wide'], seq(0.6, 1.0, 5), 'blue', 0.0)}
    </group>
  );
}
function PoolShift() {
  const t = useSceneTime(), a = T(t, 0.4, 1.4);
  const diffsC = RELU_V.flatMap((r, i) => r.map((v, j) => (v !== RELU_V_SHIFT[i][j] ? [i, j] : null))).filter(Boolean) as number[][];
  const diffsP = POOL_MAX.flatMap((r, i) => r.map((v, j) => (v !== POOL_MAX_SHIFT[i][j] ? [i, j] : null))).filter(Boolean) as number[][];
  const m = absMax(RELU_V);
  return (
    <group>
      <Cap x={-4.9} top={1.0} w={1.3} dy={0.2}>map, original</Cap>
      <Cells x={-4.9} top={1.0} cs={0.22} g={RELU_V} mode="div" m={m} nums={false} />
      <Cap x={-3.35} top={1.0} w={1.3} dy={0.2}>moved 1 right</Cap>
      <Cells x={-3.35} top={1.0} cs={0.22} g={RELU_V_SHIFT} mode="div" m={m} nums={false} />
      {a > 0.9 && diffsC.map(([i, j]) => <Win key={`c${i}${j}`} x={-3.35} top={1.0} cs={0.22} r={i} c={j} h={1} w={1} color={COL.red} width={0.9} />)}
      <Cap x={-1.5} top={0.95} w={1.1} dy={0.2}>pooled, original</Cap>
      <Cells x={-1.5} top={0.95} cs={0.36} g={POOL_MAX} mode="div" m={m} numSize={0.11} />
      <Cap x={0.0} top={0.95} w={1.1} dy={0.2}>pooled, moved</Cap>
      <Cells x={0.0} top={0.95} cs={0.36} g={POOL_MAX_SHIFT} mode="div" m={m} numSize={0.11} />
      {t > 2.4 && diffsP.map(([i, j]) => <Win key={`p${i}${j}`} x={0.0} top={0.95} cs={0.36} r={i} c={j} h={1} w={1} color={COL.red} width={2.4} />)}
      {card('move the digit one pixel', [<>{`map: ${SHIFT_STATS.convSame} of ${SHIFT_STATS.convN} cells same`}</>, <>{`pooled: ${SHIFT_STATS.poolSame} of ${SHIFT_STATS.poolN} cells same`}</>, 'red = changed cells', 'pooling forgives small shifts'], [1.6, 2.8, 3.4, 4.6], 'blue', 0.0)}
    </group>
  );
}
export function PoolMovie() {
  return <Mv<PoolK> keys={['hand', 'map', 'shift']} dur={{ hand: 8.2, map: 7.4, shift: 6.5 }}
    cap={{ hand: '1 · One 2×2 window: max keeps the largest of four, average divides the sum by four', map: '2 · Slide the window in steps of 2: 36 numbers become 9', shift: '3 · Shift the digit by one pixel: pooled map barely changes' }}
    names={{ hand: '1 one window', map: '2 whole map', shift: '3 shift the input' }} render={(k) => (k === 'hand' ? <PoolHand /> : k === 'map' ? <PoolMap /> : <PoolShift />)} />;
}
