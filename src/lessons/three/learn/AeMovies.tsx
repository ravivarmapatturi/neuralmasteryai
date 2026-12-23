/**
 * Autoencoder movies, part 1: encoder-bottleneck-decoder, the reconstruction loss, the latent map, and "a linear autoencoder is PCA".
 * Every scene is ordered the same way: the arithmetic on one concrete example first, then the picture, then the general view.
 * All numbers come from aeStoryData.ts (trained once by scripts/gen-ae-runs.ts).
 */
import {
  Arrow, Axes, C, CARD, Dot, FNT, Grid, Label, Legend, Movie, Poly, R, Seg, StepCard, T, bx, by, KIND_COLORS, lerp, mapBox, sp, useSceneTime, KindDot, type Bx,
} from './AeKit';
import {
  ALL, CODES, CODE_HAND, ENC_DIMS, H2, HAND_IMG, KIND, KIND_MEAN, KINDS, LAT_GRID, LAT_NN, LAT_SNAPS, LAT_VIEW, LIN, LOSS1, LOSS_CURVE, LOSS_SNAP, IMG_ERR, MAIN, N, NN_SAME,
  SNAP_RECON, SNAP_STEPS, TOY, TRAIN, f2, f3, f4, pc, sg,
} from './aeStoryData';

const kk = (k: number) => KIND_COLORS[k];
const ttl = (x: number, y: number, s: string, c = '#334155') => <Label position={[x, y, 0.1]} size={0.13} color={c}>{s}</Label>;

/* ================= 1. encoder - bottleneck - decoder ================= */
type ArchK = 'hand' | 'net' | 'set';
function ArchScene({ k }: { k: ArchK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const g = 0.5, gy = -0.1, s = [0.4, 1.7, 2.7, 4.0, 5.4, 6.8];
    const on = (i: number) => t >= s[i];
    return (
      <group>
        <mesh position={[-1.9, 0.3, -0.04]}><planeGeometry args={[6.4, 3.3]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        {ttl(-4.4, 1.2, 'input x (4 pixels)')}
        <Grid x={-4.8} y={gy} cell={g} v={H2.x} side={2} nums fmt={(v) => v.toFixed(2)} ns={0.11} show={on(0) ? 1 : 0} />
        {ttl(-2.8, 1.2, 'code z')}
        {[0, 1].map((i) => (
          <group key={i}>
            <R x={-3.3} y={0.65 - i * 0.62} w={1.0} h={0.5} color={on(1 + i) ? '#fde68a' : '#f1f5f9'} z={0.05} />
            {on(1 + i) && <Label position={[-2.8, 0.9 - i * 0.62, 0.1]} size={0.13} color={FNT}>{`z${i + 1} = ${f2(H2.z[i])}`}</Label>}
          </group>
        ))}
        {on(1) && <Arrow a={[-3.8, 0.4]} b={[-3.4, 0.6]} color={C.org} />}
        {ttl(-1.2, 1.2, 'output x̂')}
        {on(3) && <Arrow a={[-2.2, 0.4]} b={[-1.8, 0.4]} color={C.org} />}
        <Grid x={-1.7} y={gy} cell={g} v={H2.xh} side={2} nums fmt={(v) => v.toFixed(2)} ns={0.11} show={on(3) ? 1 : 0} />
        {ttl(0.35, 1.2, 'error (x̂ − x)²', C.red)}
        {on(4) && <Arrow a={[-0.65, 0.4]} b={[-0.35, 0.4]} color={C.red} />}
        <Grid x={-0.3} y={gy - 0.06} cell={0.62} v={H2.se} side={2} mode="diff" m={0.02} nums fmt={(v) => v.toFixed(4)} ns={0.09} frame="#fca5a5" show={on(4) ? 1 : 0} />
        <Label position={[-3.6, -0.65, 0.1]} size={0.11} color={C.slate}>z1 = ½(x1 + x4)   z2 = ½(x2 + x3)</Label>
        <Label position={[-0.6, -0.65, 0.1]} size={0.11} color={C.slate}>x̂ = (z1, z2, z2, z1)</Label>
        {on(5) && <Label position={[-2.0, -1.2, 0.1]} size={0.14} color={C.red}>{`loss = mean of the 4 squares = ${(H2.mse).toFixed(5)}`}</Label>}
        <StepCard position={CARD} tone="amber" title="4 pixels → 2 numbers → 4 pixels" times={s.concat([6.8])} rows={[
          <>{'x = '}{H2.x.map(f2).join(', ')}</>,
          <>{'z1 = ½·'}{f2(H2.x[0])}{' + ½·'}{f2(H2.x[3])}{' = '}{sp(C.org, f2(H2.z[0]))}</>,
          <>{'z2 = ½·'}{f2(H2.x[1])}{' + ½·'}{f2(H2.x[2])}{' = '}{sp(C.org, f2(H2.z[1]))}</>,
          <>{'x̂ = (z1, z2, z2, z1) = '}{H2.xh.map(f2).join(', ')}</>,
          <>{'squares: '}{H2.se.map((v) => v.toFixed(4)).join(' ')}</>,
          <>{'loss = '}{sp(C.red, `${H2.se.reduce((a, b) => a + b, 0).toFixed(4)} / 4 = ${H2.mse.toFixed(5)}`)}</>]} />
      </group>
    );
  }
  if (k === 'net') {
    const s = [0.4, 1.4, 2.4, 3.4, 4.4], on = (i: number) => t >= s[i];
    const cell = 0.24, hy = (j: number, n: number) => (j - (n - 1) / 2) * 0.2;
    const X1 = -3.0, X2 = -2.0, X3 = -1.0, z = CODES[HAND_IMG];
    const dots = (x: number, n: number, i: number) => Array.from({ length: n }, (_, j) => <Dot key={j} p={[x, hy(j, n) + 0.1]} r={0.07} color={on(i) ? C.blu : '#cbd5e1'} z={0.1} />);
    return (
      <group>
        <mesh position={[-1.6, 0.1, -0.04]}><planeGeometry args={[7.0, 3.5]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        <Grid x={-4.9} y={-0.6} cell={cell} v={TRAIN[HAND_IMG]} frame={kk(KIND[HAND_IMG])} show={on(0) ? 1 : 0} />
        {on(0) && <Label position={[-4.3, 1.0, 0.1]} size={0.12} color={FNT}>input: 25 numbers</Label>}
        {dots(X1, 12, 1)}
        {on(1) && Array.from({ length: 12 }, (_, j) => <Seg key={j} a={[-3.7, 0.1]} b={[X1, hy(j, 12) + 0.1]} color="#94a3b8" width={0.8} z={0.03} />)}
        {[0, 1].map((j) => (
          <group key={j}>
            <Dot p={[X2, 0.1 + (j ? -0.4 : 0.4)]} r={0.2} color={on(2) ? C.org : '#cbd5e1'} z={0.1} />
            {on(2) && <Label position={[X2, 0.1 + (j ? -0.4 : 0.4), 0.2]} size={0.1} color="#fff">{sg(z[j], 1)}</Label>}
            {on(2) && Array.from({ length: 12 }, (_, q) => <Seg key={q} a={[X1, hy(q, 12) + 0.1]} b={[X2, 0.1 + (j ? -0.4 : 0.4)]} color="#cbd5e1" width={0.6} z={0.03} />)}
          </group>
        ))}
        {dots(X3, 12, 3)}
        {on(3) && [0, 1].flatMap((j) => Array.from({ length: 12 }, (_, q) => <Seg key={`${j}-${q}`} a={[X2, 0.1 + (j ? -0.4 : 0.4)]} b={[X3, hy(q, 12) + 0.1]} color="#cbd5e1" width={0.6} z={0.03} />))}
        <Grid x={-0.6} y={-0.6} cell={cell} v={MAIN.recon[HAND_IMG]} frame={kk(KIND[HAND_IMG])} show={on(4) ? 1 : 0} />
        {on(4) && <Label position={[0.0, 1.0, 0.1]} size={0.12} color={FNT}>output: 25 numbers</Label>}
        {on(1) && <Label position={[X1, -1.15, 0.1]} size={0.11} color={C.slate}>12 units</Label>}
        {on(2) && <Label position={[X2, -1.15, 0.1]} size={0.12} color={C.org}>2 numbers</Label>}
        {on(3) && <Label position={[X3, -1.15, 0.1]} size={0.11} color={C.slate}>12 units</Label>}
        {on(1) && <Label position={[-3.5, 1.55, 0.1]} size={0.13} color={C.blu}>encoder</Label>}
        {on(3) && <Label position={[-0.45, 1.55, 0.1]} size={0.13} color={C.blu}>decoder</Label>}
        {on(2) && <Label position={[X2, 1.55, 0.1]} size={0.13} color={C.org}>bottleneck</Label>}
        <StepCard position={CARD} tone="amber" title={`the same idea at 5×5 (${ENC_DIMS.join(' → ')})`} times={[0.5, 1.5, 2.5, 3.5, 4.5, 5.5]} rows={[
          <>{'input: a '}{KINDS[KIND[HAND_IMG]]}{', 25 pixels'}</>, '25 → 12: encoder layer', <>{'12 → 2: the code z = ('}{sp(C.org, `${sg(z[0])}, ${sg(z[1])}`)}{')'}</>,
          '2 → 12: decoder layer', '12 → 25: pixels back', <>{sp(C.org, '25 numbers squeezed through 2')}</>]} />
      </group>
    );
  }
  const rowsOn = Math.floor(T(t, 0.3, 4.6) * 5 + 0.99);
  return (
    <group>
      {KINDS.map((nm, r) => (
        <group key={nm}>
          <Label position={[-3.85, 1.35 - r * 0.62 + 0.0, 0.1]} size={0.12} color={kk(r)} anchorX="right">{nm}</Label>
          {Array.from({ length: 8 }, (_, j) => <Grid key={j} x={-3.65 + j * 0.62} y={1.12 - r * 0.62} cell={0.09} v={TRAIN[r * 8 + j]} frame={kk(r)} show={r < rowsOn ? 1 : 0} />)}
        </group>
      ))}
      {ttl(-1.3, 1.95, 'the 40 training images')}
      <StepCard position={CARD} tone="amber" title="what the network is given" times={[0.5, 1.5, 2.5, 3.5, 4.5, 5.5]} rows={[
        '40 images, 5 kinds × 8', '25 pixels each, values 0 to 1', <>{'code: only '}{sp(C.org, '2 numbers')}{' per image'}</>,
        <>{'25 / 2 = '}{sp(C.org, '12.5× smaller')}</>, 'no labels: the image is its own target', <>{'loss = mean (x̂ − x)²'}</>]} />
    </group>
  );
}
export function ArchMovie() {
  return (
    <Movie<ArchK> order={['hand', 'net', 'set']} dur={{ hand: 8.6, net: 7, set: 7 }}
      cap={{ hand: '1 · One tiny image, squeezed to 2 numbers and rebuilt', net: '2 · The same idea for a 5×5 image', set: '3 · The forty images one network learns from' }}
      names={{ hand: '1 by hand', net: '2 the network', set: '3 the image set' }} render={(k) => <ArchScene k={k} />} />
  );
}

/* ================= 2. the reconstruction loss ================= */
type LossK = 'hand' | 'train' | 'all';
function LossScene({ k }: { k: LossK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const cell = 0.4, gy = -0.5, st = [0.4, 1.4, 2.6, 3.4, 4.2, 5.0, 5.8, 6.6, 7.4];
    const sh = LOSS1.shown;
    const nShown = t < st[3] ? 0 : Math.min(4, 1 + Math.floor((t - st[3]) / 0.8));
    const marks = sh.slice(0, nShown);
    return (
      <group>
        {ttl(-3.9, 1.95, 'input x')}
        <Grid x={-4.9} y={gy} cell={cell} v={LOSS1.x} nums={LOSS1.shown} ns={0.085} frame={kk(KIND[HAND_IMG])} marks={marks} show={t >= st[0] ? 1 : 0} />
        {ttl(-1.85, 1.95, `output x̂ (step ${SNAP_STEPS[LOSS_SNAP]})`)}
        <Grid x={-2.85} y={gy} cell={cell} v={LOSS1.xh} nums={LOSS1.shown} ns={0.085} frame="#2563eb" marks={marks} show={t >= st[1] ? 1 : 0} />
        {ttl(0.2, 1.95, 'error (x̂ − x)²', C.red)}
        <Grid x={-0.8} y={gy} cell={cell} v={LOSS1.se} mode="diff" m={0.3} nums={LOSS1.shown} fmt={(v) => (v < 0.0005 ? '0' : v.toFixed(3))} ns={0.085} frame="#fca5a5" marks={marks} show={t >= st[2] ? 1 : 0} />
        {t >= st[7] && <Label position={[-1.8, -1.2, 0.1]} size={0.13} color={C.red}>{`loss = ${f3(LOSS1.sum)} ÷ 25 = ${f4(LOSS1.mse)}`}</Label>}
        <StepCard position={CARD} tone="rose" title="the loss, one image" times={[1.4, 2.6, 3.4, 4.2, 5.0, 5.8, 6.6, 7.4]} rows={[
          'x̂ = what the decoder drew',
          'square each pixel’s difference',
          ...sh.map((i) => <>{`pixel ${i + 1}: (${f2(LOSS1.xh[i])} − ${f2(LOSS1.x[i])})² = `}{sp(C.red, f3(LOSS1.se[i]))}</>),
          <>{`other ${25 - sh.length} pixels: `}{sp(C.red, f3(LOSS1.rest))}</>,
          <>{'sum '}{f3(LOSS1.sum)}{', ÷ 25 = '}{sp(C.red, f4(LOSS1.mse))}</>]} />
      </group>
    );
  }
  if (k === 'train') {
    const prog = T(t, 0.4, 7.2), step = Math.pow(10, 3.61 * prog), n = Math.min(LOSS_CURVE.length - 1, Math.max(0, Math.round((step - 1) / 20)));
    const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 1.6, xr: [0, 3.7], yr: [-3.5, -0.5] };
    const pts = LOSS_CURVE.slice(0, n + 1).map((l, i) => [Math.log10(i * 20 + 1), Math.log10(l)] as [number, number]);
    const cur = LOSS_CURVE[n];
    return (
      <group>
        {SNAP_STEPS.map((s, i) => (
          <group key={s}>
            <Grid x={-4.9 + i * 1.0} y={0.8} cell={0.17} v={SNAP_RECON[i]} frame={step >= Math.max(1, s) ? '#2563eb' : '#e2e8f0'} show={step >= Math.max(1, s) ? 1 : 0} />
            <Label position={[-4.9 + i * 1.0 + 0.43, 0.62, 0.1]} size={0.11} color={step >= Math.max(1, s) ? FNT : '#cbd5e1'}>{`step ${s}`}</Label>
          </group>
        ))}
        <Label position={[-1.9, 1.85, 0.1]} size={0.12} color={C.slate}>the same image, redrawn by the network as it learns</Label>
        <Axes b={B} title="loss during training (log scale)" xl="training step" yl="loss" xt={[[0, '1'], [1, '10'], [2, '100'], [3, '1000']]} yt={[[-3, '0.001'], [-2, '0.01'], [-1, '0.1']]}>
          {pts.length > 1 && <Poly b={B} xy={pts} color={C.blu} width={2.6} />}
          <Dot p={[bx(B, Math.log10(Math.max(1, step))), by(B, Math.log10(cur))]} r={0.075} color={C.org} z={0.12} />
        </Axes>
        <StepCard position={CARD} tone="rose" title="the loss goes down" times={[0.4, 0.4, 0.4, 3.0, 5.0]} rows={[
          <>{`step ${Math.min(4000, Math.round(step))}`}</>, <>{'loss (mean over 40 images) '}{sp(C.blu, f4(cur))}</>, 'start: about 0.2, a grey smudge',
          'step 400: the bar is clear', <>{'step 4000: '}{sp(C.grn, f4(MAIN.mse))}</>]} />
      </group>
    );
  }
  const B: Bx = { x0: -4.9, y0: -1.3, w: 6.0, h: 2.9, xr: [0, 40], yr: [0, 0.002] };
  const u = T(t, 0.4, 3.0), mean = MAIN.mse;
  return (
    <group>
      <Axes b={B} title="loss of each of the 40 images" xl="" yl="mean (x̂ − x)²" xt={[]} yt={[[0, '0'], [0.001, '0.001'], [0.002, '0.002']]}>
        {IMG_ERR.slice(0, N).map((e, i) => <R key={i} x={bx(B, i) + 0.02} y={B.y0} w={B.w / 40 - 0.04} h={Math.min(0.002, e) / 0.002 * B.h * u} color={kk(KIND[i])} opacity={0.9} z={0.05} />)}
        {t > 3.4 && <Seg a={[B.x0, by(B, mean)]} b={[B.x0 + B.w, by(B, mean)]} color={C.red} dashed width={2} z={0.09} />}
        {t > 3.4 && <Label position={[B.x0 + B.w - 0.05, by(B, mean) + 0.14, 0.1]} size={0.12} color={C.red} anchorX="right">{`mean ${f4(mean)}`}</Label>}
      </Axes>
      {KINDS.map((nm, r) => <Label key={nm} position={[bx(B, r * 8 + 4), B.y0 - 0.2, 0.1]} size={0.11} color={kk(r)}>{nm}</Label>)}
      <StepCard position={CARD} tone="rose" title="the loss over all images" times={[0.6, 3.4, 4.4, 5.4]} rows={[
        'each bar: one image’s 25-pixel loss', <>{'mean of the 40 bars = '}{sp(C.red, f4(mean))}</>,
        <>{'worst image '}{f4(Math.max(...IMG_ERR.slice(0, N)))}{', best '}{f4(Math.min(...IMG_ERR.slice(0, N)))}</>, 'training pushes this one number down']} />
    </group>
  );
}
export function LossMovie() {
  return (
    <Movie<LossK> order={['hand', 'train', 'all']} dur={{ hand: 9, train: 8, all: 7.5 }}
      cap={{ hand: '1 · The reconstruction loss, pixel by pixel', train: '2 · The same image, redrawn better and better', all: '3 · One number for all forty images' }}
      names={{ hand: '1 one image', train: '2 training', all: '3 all images' }} render={(k) => <LossScene k={k} />} />
  );
}

/* ================= 3. the latent map ================= */
type LatK = 'hand' | 'train' | 'map';
const LV = (x0: number, y0: number, w: number, h: number) => mapBox(x0, y0, w, h, LAT_VIEW.lo, LAT_VIEW.hi);
const LTICKS = [-3, -2, -1, 0, 1, 2];
function LatScene({ k }: { k: LatK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B = LV(-2.0, -1.6, 3.1, 3.4), ys = [0.95, -0.15, -1.25], s = [0.5, 2.3, 4.1];
    return (
      <group>
        {CODE_HAND.map((c, j) => (
          <group key={j}>
            <Grid x={-4.9} y={ys[j]} cell={0.2} v={ALL[c.i]} frame={kk(KIND[c.i])} show={t >= s[j] ? 1 : 0} />
            {t >= s[j] + 0.6 && <Label position={[-3.75, ys[j] + 0.4, 0.1]} size={0.11} color={FNT} anchorX="left">{`z = (${sg(c.z[0])}, ${sg(c.z[1])})`}</Label>}
            {t >= s[j] + 0.6 && <Label position={[-3.75, ys[j] + 0.68, 0.1]} size={0.11} color={kk(KIND[c.i])} anchorX="left">{`image ${'ABC'[j]}`}</Label>}
          </group>
        ))}
        <Axes b={B} title="the map: first number across, second up" xl="z1" yl="z2" xt={LTICKS} yt={LTICKS}>
          {CODE_HAND.map((c, j) => t >= s[j] + 1.2 && (
            <group key={j}>
              <Dot p={[bx(B, c.z[0]), by(B, c.z[1])]} r={0.1 + 0.08 * (1 - T(t, s[j] + 1.2, s[j] + 1.8))} color={kk(KIND[c.i])} z={0.12} />
              <Label position={[bx(B, c.z[0]) + 0.17, by(B, c.z[1]) + 0.15, 0.2]} size={0.13} color={FNT}>{'ABC'[j]}</Label>
            </group>
          ))}
        </Axes>
        <StepCard position={CARD} tone="amber" title="an image becomes a point" times={[0.8, 2.6, 4.4, 5.8, 6.6]} rows={[
          ...CODE_HAND.map((c, j) => <>{`${'ABC'[j]} (${KINDS[KIND[c.i]]}): `}{sp(kk(KIND[c.i]), `(${sg(c.z[0])}, ${sg(c.z[1])})`)}</>),
          'two numbers = a spot on a flat map', 'A and C land far apart']} />
      </group>
    );
  }
  if (k === 'train') {
    const B = LV(-4.9, -1.6, 6.0, 3.3), u = T(t, 0.4, 7.4) * (LAT_SNAPS.length - 1), a = Math.min(LAT_SNAPS.length - 2, Math.floor(u)), f = u - a, e = f * f * (3 - 2 * f);
    const nn = lerp(LAT_NN[a], LAT_NN[a + 1], e), step = Math.round(lerp(SNAP_STEPS[a], SNAP_STEPS[a + 1], e));
    return (
      <group>
        <Legend items={KINDS.map((nm, i) => [kk(i), nm] as [string, string])} x={-4.8} y={2.0} gap={1.4} />
        <Axes b={B} title="" xl="z1" yl="z2" xt={LTICKS} yt={LTICKS}>
          {Array.from({ length: N }, (_, i) => {
            const p0 = LAT_SNAPS[a][i], p1 = LAT_SNAPS[a + 1][i];
            return <KindDot key={i} k={KIND[i]} p={[bx(B, lerp(p0[0], p1[0], e)), by(B, lerp(p0[1], p1[1], e))]} />;
          })}
        </Axes>
        <StepCard position={CARD} tone="amber" title="the map while training" times={[0.4, 0.4, 0.4, 2.5, 6.0]} rows={[
          <>{`training step ${step}`}</>, <>{'nearest neighbour same kind: '}{sp(C.grn, pc(nn))}</>, 'start: every code near one spot', 'then the kinds pull apart', 'end: five tidy groups']} />
      </group>
    );
  }
  const B = LV(-4.9, -1.55, 2.5, 2.9), cs = 0.1, pitch = 0.6, px0 = -2.15, py0 = -1.45;
  const reveal = T(t, 0.4, 3.4) * 25;
  const sp2 = (z: number[]): [number, number] => [bx(B, z[0]), by(B, z[1])];
  return (
    <group>
      <Axes b={B} title="" xl="z1" yl="z2" xt={[]} yt={[]}>
        {LAT_GRID.map((g, i) => <Dot key={`g${i}`} p={sp2(g.z)} r={0.04} color={i < reveal ? '#475569' : '#cbd5e1'} z={0.08} />)}
        {Array.from({ length: N }, (_, i) => <KindDot key={i} k={KIND[i]} p={sp2(CODES[i])} r={0.06} />)}
        {t > 4 && KIND_MEAN.map((m, i) => <Label key={i} position={[bx(B, m[0]), by(B, m[1]) + 0.32, 0.2]} size={0.11} color={kk(i)}>{KINDS[i]}</Label>)}
      </Axes>
      {ttl(-3.65, 1.6, 'the map')}
      {ttl(-0.7, 1.6, 'what the decoder draws at the grey spots')}
      {LAT_GRID.map((g, i) => (
        <Grid key={i} x={px0 + (i % 5) * pitch} y={py0 + Math.floor(i / 5) * pitch} cell={cs} v={g.img} frame={i < reveal ? '#94a3b8' : '#e2e8f0'} show={i < reveal ? 1 : 0} />
      ))}
      <StepCard position={CARD} tone="amber" title="the map, all 40 images" times={[0.6, 3.6, 4.6, 5.6]} rows={[
        'grey spots → images the decoder draws', <>{'nearest neighbour is the same kind: '}{sp(C.grn, pc(NN_SAME))}</>, 'similar images are close, bright ones far out', 'the map is a picture of what the network learned']} />
    </group>
  );
}
export function LatentMovie() {
  return (
    <Movie<LatK> order={['hand', 'train', 'map']} dur={{ hand: 8, train: 8.4, map: 7.4 }}
      cap={{ hand: '1 · Three images, three points on a map', train: '2 · All forty images find their places while training', map: '3 · The finished map and what each spot draws' }}
      names={{ hand: '1 three images', train: '2 training', map: '3 the map' }} render={(k) => <LatScene k={k} />} />
  );
}

/* ================= 4. a linear autoencoder is PCA ================= */
type PcaK = 'hand' | 'same' | 'plane';
function PcaScene({ k }: { k: PcaK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.3, xr: [-3.2, 3.2], yr: [-2.3, 2.3] };
    const s = [0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4, 7.4], on = (i: number) => t >= s[i], q = 3;
    const d = TOY.d, m = TOY.m, p = TOY.pts[q], c = TOY.c[q], z = TOY.z[q], r = TOY.rec[q];
    const P = (v: [number, number]): [number, number] => [bx(B, v[0]), by(B, v[1])];
    return (
      <group>
        <Axes b={B} title="six points and the best straight line" xl="x" yl="y" xt={[-3, -2, -1, 0, 1, 2, 3]} yt={[-2, -1, 0, 1, 2]}>
          {TOY.pts.map((pt, i) => on(0) && <Dot key={i} p={P(pt)} r={0.07} color={on(3) && i === q ? C.org : C.blu} z={0.1} />)}
          {on(1) && <Dot p={P(m)} r={0.09} color={C.slate} z={0.12} />}
          {on(1) && <Label position={[P(m)[0] + 0.12, P(m)[1] - 0.2, 0.2]} size={0.11} color={C.slate} anchorX="left">mean m</Label>}
          {on(2) && <Seg a={P([m[0] - 3.4 * d[0], m[1] - 3.4 * d[1]])} b={P([m[0] + 3.4 * d[0], m[1] + 3.4 * d[1]])} color={C.grn} width={2.4} z={0.08} />}
          {on(2) && <Label position={[P([m[0] + 2.5 * d[0], m[1] + 2.5 * d[1]])[0] - 0.1, P([m[0] + 2.5 * d[0], m[1] + 2.5 * d[1]])[1] + 0.25, 0.2]} size={0.11} color={C.grn}>direction d</Label>}
          {on(4) && <Seg a={P(m)} b={P(p)} color={C.org} dashed width={2} z={0.09} />}
          {on(5) && <Dot p={P(r)} r={0.08} color={C.grn} z={0.12} />}
          {on(6) && <Seg a={P(p)} b={P(r)} color={C.red} width={2.4} z={0.1} />}
          {on(6) && <Label position={[P(r)[0] + 0.15, P(r)[1] - 0.2, 0.2]} size={0.11} color={C.red} anchorX="left">x̂</Label>}
        </Axes>
        <StepCard position={CARD} tone="teal" title="one line as a linear autoencoder" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4, 7.4]} rows={[
          <>{'6 points; mean m = ('}{f2(m[0])}{', '}{f2(m[1])}{')'}</>, <>{'best line direction d = ('}{sp(C.grn, `${f2(d[0])}, ${f2(d[1])}`)}{')'}</>,
          <>{'one point x = ('}{f2(p[0])}{', '}{f2(p[1])}{')'}</>, <>{'x − m = ('}{sg(c[0])}{', '}{sg(c[1])}{')'}</>,
          <>{'z = '}{sg(c[0])}{'·'}{f2(d[0])}{' + '}{sg(c[1])}{'·'}{f2(d[1])}{' = '}{sp(C.org, sg(z))}</>,
          <>{'x̂ = m + z·d = ('}{f2(r[0])}{', '}{f2(r[1])}{')'}</>, <>{'error² = '}{sp(C.red, f3(TOY.err[q]))}</>,
          'encoder weights = d, decoder weights = d']} />
      </group>
    );
  }
  const im = HAND_IMG, pr = LIN.pcaRecon[im], lr = LIN.linRecon[im], df = pr.map((v, i) => v - lr[i]);
  if (k === 'same') {
    const s = [0.4, 1.6, 2.8, 4.0, 5.2], on = (i: number) => t >= s[i], cell = 0.26, pitch = 1.5, mse3 = [LIN.pcaMse, LIN.linMse, MAIN.mse];
    const nm = ['PCA, 2 axes', 'linear AE, 2 numbers', 'nonlinear AE, 2 numbers'];
    const u = T(t, 4.0, 5.2);
    return (
      <group>
        {[['input x', TRAIN[im], 'gray'], ['PCA (2)', pr, 'gray'], ['linear AE (2)', lr, 'gray'], ['PCA − AE', df, 'diff']].map(([nme, v, mode], i) => (
          <group key={nme as string}>
            {ttl(-4.9 + i * pitch + 0.65, 1.8, nme as string)}
            <Grid x={-4.9 + i * pitch} y={0.35} cell={cell} v={v as number[]} mode={mode as 'gray' | 'diff'} m={0.05} nums={i === 3} fmt={(q) => (Math.abs(q) < 0.005 ? '0' : q.toFixed(2))} ns={0.085} frame={i === 3 ? '#cbd5e1' : kk(KIND[im])} show={on(i) ? 1 : 0} />
          </group>
        ))}
        {mse3.map((e, i) => (
          <group key={i}>
            <Label position={[-4.9, -0.35 - i * 0.42, 0.1]} size={0.12} color={FNT} anchorX="left">{nm[i]}</Label>
            <R x={-1.9} y={-0.45 - i * 0.42} w={Math.min(2.0, (e / 0.02) * 2.0) * u} h={0.26} color={i < 2 ? C.grn : C.org} z={0.05} />
            {u > 0.99 && <Label position={[-1.8 + Math.min(2.0, (e / 0.02) * 2.0), -0.32 - i * 0.42, 0.1]} size={0.12} color={FNT} anchorX="left">{e.toFixed(5)}</Label>}
          </group>
        ))}
        <StepCard position={CARD} tone="teal" title="linear autoencoder = PCA" times={[0.8, 2.0, 3.2, 4.4, 5.6, 6.4]} rows={[
          'same image, three ways to draw it', <>{'PCA (2 axes) loss '}{sp(C.grn, f4(LIN.pcaMse))}</>, <>{'linear autoencoder loss '}{sp(C.grn, f4(LIN.linMse))}</>,
          <>{'difference picture: all '}{sp(C.slate, '0.00')}</>, <>{'curved code (nonlinear) '}{sp(C.org, f4(MAIN.mse))}</>, 'a line can only keep flat structure']} />
      </group>
    );
  }
  const pcs = LIN.pcs, q = LIN.decCols, dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
  const co = pcs.map((p) => [dot(p, q[0]), dot(p, q[1])]);
  const rebuilt = pcs.map((_, i) => q[0].map((v, j) => co[i][0] * v + co[i][1] * q[1][j]));
  const s = [0.4, 1.6, 2.8, 4.0, 5.2], on = (i: number) => t >= s[i], cell = 0.24, pitch = 1.45;
  return (
    <group>
      {pcs.map((p, r) => (
        <group key={r}>
          {[[`PCA axis ${r + 1}`, p], ['AE col 1', q[0]], ['AE col 2', q[1]], [`${f2(co[r][0])}·c1 ${co[r][1] < 0 ? '−' : '+'} ${f2(Math.abs(co[r][1]))}·c2`, rebuilt[r]]].map(([nme, v], i) => (
            <group key={i}>
              <Grid x={-4.9 + i * pitch} y={0.5 - r * 1.75} cell={cell} v={v as number[]} mode="diff" m={0.7} frame={i === 3 ? '#16a34a' : '#94a3b8'} show={on(r * 2 + (i === 3 ? 1 : 0)) ? 1 : 0} />
              <Label position={[-4.9 + i * pitch + 0.6, 0.3 - r * 1.75, 0.1]} size={0.1} color={i === 3 ? C.grn : FNT}>{nme as string}</Label>
            </group>
          ))}
        </group>
      ))}
      <StepCard position={CARD} tone="teal" title="same plane, different pictures" times={[0.6, 1.8, 3.0, 4.2, 5.2]} rows={[
        'PCA’s two axes (blue/orange pictures)', 'the autoencoder learns two other pictures', <>{'but PCA axis 1 = '}{f2(co[0][0])}{'·col1 '}{co[0][1] < 0 ? '−' : '+'}{' '}{f2(Math.abs(co[0][1]))}{'·col2'}</>,
        <>{'angles between the planes: cos = '}{sp(C.grn, `${LIN.cosAngles[0].toFixed(3)}, ${LIN.cosAngles[1].toFixed(3)}`)}</>, 'cos 1 = no angle at all: the same plane']} />
    </group>
  );
}
export function PcaMovie() {
  return (
    <Movie<PcaK> order={['hand', 'same', 'plane']} dur={{ hand: 9, same: 8, plane: 7.4 }}
      cap={{ hand: '1 · A line as an encoder and a decoder', same: '2 · The 5×5 images: PCA and a linear autoencoder agree', plane: '3 · Different axes, the very same plane' }}
      names={{ hand: '1 by hand', same: '2 same loss', plane: '3 same plane' }} render={(k) => <PcaScene k={k} />} />
  );
}
