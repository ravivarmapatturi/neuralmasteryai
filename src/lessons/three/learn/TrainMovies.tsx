/**
 * Training-deep-networks movies, part 1: the training loop, gradients per layer, activation and gradient histograms,
 * batch normalisation. Every scene order is: the arithmetic on one concrete example, then the picture, then the general view.
 * Numbers: trainStoryData.ts.
 */
import {
  Axes, C, CARD, Dot, Head, Label, LogBar, Movie, Legend, PB, Poly, R, Seg, StepCard, T, Trace, bx, by, lerp, logTicks, sp, useSceneTime, FNT, type Bx,
} from './TrainKit';
import {
  BN, BNLOW, BNRUN, BN_B, BN_COLS, BN_G, BN_Z, CHAIN, GRAD, GRAD_LR, GRAD_NAME, HA, HBINS, HCNT, HIST, HIST_NAME, HZ, LOOP, RUN, STEPS_PER_EPOCH, f1, f2, f3, lg, pc, sci,
  type GradKey, type HistKey,
} from './trainStoryData';

const fix = (v: number, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);

/* ================= 1. the training loop ================= */
type LoopK = 'hand' | 'loop' | 'run';
const STAGES = ['1 batch', '2 forward', '3 loss', '4 backward', '5 step'];
function LoopScene({ k }: { k: LoopK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const st = [0.6, 1.8, 3.2, 5.0, 6.4], on = (i: number) => t >= st[i];
    const colx = (i: number) => -4.65 + i * 1.12;
    const wb: Bx = { x0: -4.9, y0: -1.55, w: 6.0, h: 0.3, xr: [-0.205, -0.185], yr: [0, 1] };
    const mv = T(t, 6.4, 7.4);
    return (
      <group>
        <mesh position={[-1.9, 0, -0.04]}><planeGeometry args={[6.2, 3.6]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        {STAGES.map((s, i) => (
          <group key={s}>
            <R x={-4.75 + i * 1.2} y={1.2} w={1.08} h={0.34} color={on(i) ? C.org : '#e2e8f0'} opacity={on(i) ? 0.95 : 0.8} z={0.05} />
            <Label position={[-4.21 + i * 1.2, 1.37, 0.1]} size={0.12} color={on(i) ? '#fff' : C.slate}>{s}</Label>
          </group>
        ))}
        {LOOP.x.map((_, i) => (
          <group key={i}>
            {on(0) && <Label position={[colx(i) + 0.42, 0.9, 0.1]} size={0.12} color={FNT}>{`y=${LOOP.y[i]}`}</Label>}
            {on(1) && <R x={colx(i)} y={-0.35} w={0.4} h={LOOP.p[i] * 1.2 * T(t, st[1], st[1] + 1)} color={C.blu} opacity={0.85} z={0.05} />}
            {on(1) && <Label position={[colx(i) + 0.2, -0.35 + LOOP.p[i] * 1.2 + 0.13, 0.1]} size={0.1} color={C.blu}>{f2(LOOP.p[i])}</Label>}
            {on(2) && <R x={colx(i) + 0.45} y={-0.35} w={0.4} h={LOOP.li[i] * 1.2 * T(t, st[2], st[2] + 1)} color={C.red} opacity={0.85} z={0.05} />}
            {on(2) && <Label position={[colx(i) + 0.65, -0.35 + LOOP.li[i] * 1.2 + 0.13, 0.1]} size={0.1} color={C.red}>{f2(LOOP.li[i])}</Label>}
            <Label position={[colx(i) + 0.42, -0.5, 0.1]} size={0.1} color={C.slate}>{`point ${i + 1}`}</Label>
          </group>
        ))}
        {on(2) && <Seg a={[-4.7, -0.35 + LOOP.loss * 1.2]} b={[-0.5, -0.35 + LOOP.loss * 1.2]} color={C.red} dashed width={2} z={0.09} />}
        {on(2) && <Label position={[-0.45, -0.35 + LOOP.loss * 1.2, 0.1]} size={0.12} color={C.red} anchorX="left">{`mean ${f3(LOOP.loss)}`}</Label>}
        <Label position={[-1.9, -0.72, 0.1]} size={0.11} color={C.slate}>blue = probability the model gave, red = cost of it</Label>
        <Axes b={wb} title={on(3) ? 'one weight of the last layer, zoomed in' : ''} xt={[[-0.2, '−0.200'], [-0.19, '−0.190']]} yt={[]} grid={false}>
          {on(3) && <Dot p={[bx(wb, LOOP.w), by(wb, 0.5)]} r={0.07} color={C.slate} z={0.1} />}
          {on(4) && <Dot p={[bx(wb, lerp(LOOP.w, LOOP.wNew, mv)), by(wb, 0.5)]} r={0.09} color={C.org} z={0.12} />}
          {on(4) && mv > 0.9 && <Label position={[bx(wb, LOOP.wNew) + 0.15, by(wb, 0.5), 0.1]} size={0.12} color={C.org} anchorX="left">new w</Label>}
        </Axes>
        <StepCard position={CARD} tone="amber" title="one training step, by hand" times={[0.7, 1.9, 3.2, 4.0, 5.0, 6.4, 7.0]} rows={[
          'batch: 4 points, labels 1 0 1 0',
          <>{'forward: p = '}{sp(C.blu, LOOP.p.map(f2).join(' '))}</>,
          <>{'cost −ln: '}{sp(C.red, LOOP.li.map(f2).join(' '))}</>,
          <>{'loss = mean = '}{sp(C.red, f3(LOOP.loss))}</>,
          <>{'backward: dL/dw = '}{sp(C.org, fix(LOOP.g, 4))}</>,
          <>{'step: w − 0.1·g = '}{fix(LOOP.w, 4)}{' − '}{f3(0.1 * LOOP.g)}</>,
          <>{'new w = '}{sp(C.org, fix(LOOP.wNew, 4))}</>]} />
      </group>
    );
  }
  if (k === 'loop') {
    const lap = 0.62, n = Math.min(11, Math.floor(t / lap)), ph = (t / lap) % 1, cx = -3.6, cy = 0.1, r = 1.15;
    const pos = (i: number) => [cx + r * Math.cos(Math.PI / 2 - (i / 5) * Math.PI * 2), cy + r * Math.sin(Math.PI / 2 - (i / 5) * Math.PI * 2)] as [number, number];
    const cur = Math.min(4, Math.floor(ph * 5)), p = pos(cur);
    const B: Bx = { x0: -1.2, y0: -1.2, w: 2.3, h: 2.4, xr: [0, 12], yr: [0, 0.8] };
    return (
      <group>
        <mesh position={[cx, cy, -0.04]}><circleGeometry args={[r + 0.3, 40]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        {STAGES.map((s, i) => { const q = pos(i); return (
          <group key={s}>
            <Dot p={q} r={0.2} color={i === cur ? C.org : '#cbd5e1'} z={0.08} />
            <Label position={[q[0] + (i === 0 ? 0 : i < 3 ? 0.3 : -0.3), q[1] + (i === 0 ? 0.36 : 0), 0.1]} size={0.12} color={FNT} anchorX={i === 0 ? 'center' : i < 3 ? 'left' : 'right'}>{s}</Label>
          </group>
        ); })}
        <Dot p={[lerp(p[0], pos((cur + 1) % 5)[0], (ph * 5) % 1), lerp(p[1], pos((cur + 1) % 5)[1], (ph * 5) % 1)]} r={0.1} color={C.red} z={0.12} />
        <Label position={[cx, cy, 0.1]} size={0.16} color={C.ink}>{`step ${n + 1}`}</Label>
        <Axes b={B} title="loss at each lap" xl="step" yl="loss" xt={[0, 4, 8, 12]} yt={[0, 0.4, 0.8]}>
          {RUN.loss.slice(0, n + 1).map((l, i) => <R key={i} x={bx(B, i) + 0.02} y={B.y0} w={B.w / 12 - 0.04} h={Math.min(0.8, l) / 0.8 * B.h} color={C.blu} opacity={0.8} z={0.05} />)}
        </Axes>
        <StepCard position={CARD} tone="amber" title="the loop repeats" times={[0.4, 1.2, 2.4, 3.6, 4.8, 6.2]} rows={[
          'one lap = one training step',
          <>{`step ${n + 1}: loss `}{sp(C.blu, f3(RUN.loss[n]))}</>,
          '1 grab 32 training points',
          '2-3 predict, measure the loss',
          '4-5 push weights downhill',
          <>{'400 points / 32 = '}{sp(C.org, `${STEPS_PER_EPOCH} steps`)}{' = 1 epoch'}</>]} />
      </group>
    );
  }
  const B = PB([0, 200], [0, 0.8]), n = 199 * T(t, 0.4, 6.4), i = Math.floor(n), ev = RUN.evals.filter((e) => e.s <= n).slice(-1)[0] ?? RUN.evals[0];
  return (
    <group>
      <Axes b={B} title="the same loop, 200 steps = 16 epochs" xl="epoch" yl="training loss" xt={[[0, '0'], [50, '4'], [100, '8'], [150, '12'], [200, '16']]} yt={[0, 0.2, 0.4, 0.6, 0.8]}>
        <Trace b={B} ys={RUN.loss} k={n} color="#cbd5e1" width={1.2} />
        <Trace b={B} ys={RUN.smooth} k={n} color={C.blu} />
        <Head b={B} ys={RUN.smooth} k={n} color={C.org} />
      </Axes>
      <StepCard position={CARD} tone="amber" title="what one run looks like" times={[0.4, 0.4, 0.4, 0.4, 3.0]} rows={[
        <>{`step ${i}  (epoch ${(i / STEPS_PER_EPOCH).toFixed(1)})`}</>, <>{'loss (smoothed) '}{sp(C.blu, f3(RUN.smooth[i]))}</>, <>{'val accuracy '}{sp(C.grn, pc(ev.va))}</>,
        'grey = single noisy batches', 'noisy per step, steady overall']} />
    </group>
  );
}
export function LoopMovie() {
  return (
    <Movie<LoopK> order={['hand', 'loop', 'run']} dur={{ hand: 8.4, loop: 8, run: 7.4 }}
      cap={{ hand: '1 · One step: batch, forward, loss, backward, step', loop: '2 · The same five stages, lap after lap', run: '3 · Two hundred laps: the loss falls' }}
      names={{ hand: '1 one step', loop: '2 the loop', run: '3 a whole run' }} render={(k) => <LoopScene k={k} />} />
  );
}

/* ================= 2. gradients per layer ================= */
type GradK = 'hand' | 'layers' | 'train';
const GK: GradKey[] = ['sigmoid', 'healthy', 'explode'], GC = [C.red, C.grn, C.org];
const GB = (): Bx => ({ x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 6], yr: [-5, 2] });
function LayerBars({ vals, show = 1 }: { vals: number[][]; show?: number }) {
  const b = GB();
  return (
    <Axes b={b} title="gradient size reaching each layer (log scale)" xl="layer (1 = closest to the input)" xt={[]} yt={logTicks(-5, 2)}>
      {[1, 2, 3, 4, 5, 6].map((l) => <Label key={l} position={[bx(b, l - 0.5), b.y0 - 0.15, 0.1]} size={0.11} color={C.slate}>{`L${l}`}</Label>)}
      {vals.map((row, g) => row.map((v, l) => <LogBar key={`${g}-${l}`} x={bx(b, l) + 0.07 + g * 0.3} y0={b.y0} w={0.28} h={b.h * show} v={v} lo={-5} hi={2} color={GC[g]} />))}
    </Axes>
  );
}
function GradScene({ k }: { k: GradK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const b = GB(), times = [0.6, 1.6, 2.6, 3.6, 4.6, 5.6];
    return (
      <group>
        <Axes b={b} title="sigmoid net: gradient on the way back" xl="layers passed, output first" xt={[]} yt={logTicks(-5, 0)}>
          {CHAIN.map((c, i) => (
            <group key={c.layer}>
              <LogBar x={bx(b, i) + 0.12} y0={b.y0} w={0.75} h={b.h * (5 / 7)} v={c.g} lo={-5} hi={0} color={C.red} opacity={t >= times[i] ? 0.9 : 0} />
              <Label position={[bx(b, i) + 0.5, b.y0 - 0.15, 0.1]} size={0.11} color={C.slate}>{`L${c.layer}`}</Label>
              {t >= times[i] && i > 0 && <Label position={[bx(b, i) + 0.5, b.y0 + b.h * (5 / 7) * Math.max(0, (lg(c.g) + 5) / 5) + 0.14, 0.1]} size={0.11} color={C.ink}>{`x${f2(c.ratio)}`}</Label>}
            </group>
          ))}
        </Axes>
        <StepCard position={CARD} tone="rose" title="one backward pass, 6 layers" times={[0.6, 1.6, 2.6, 3.6, 4.6, 5.6, 6.6]} rows={[
          ...CHAIN.map((c, i) => <>{`layer ${c.layer}: `}{sp(C.red, sci(c.g))}{i ? `  x${f2(c.ratio)}` : ''}</>),
          <>{'from top to bottom: '}{sp(C.red, `÷${Math.round(CHAIN[0].g / CHAIN[5].g).toLocaleString('en-US')}`)}</>]} />
      </group>
    );
  }
  if (k === 'layers') {
    const g = T(t, 0.4, 2.2);
    return (
      <group>
        <LayerBars vals={GK.map((x) => GRAD[x].layer[0])} show={g} />
        <Legend items={GK.map((x, i) => [GC[i], GRAD_NAME[x]])} y={2.1} gap={1.7} />
        <StepCard position={CARD} tone="rose" title="step 0, same 6-layer net" times={[1.6, 1.6, 2.6, 2.6, 3.6, 4.4]} rows={[
          <>{sp(C.red, 'sigmoid')}{': layer 1 gets'}</>, <>{'  '}{sp(C.red, sci(GRAD.sigmoid.layer[0][0]))}{' vs top '}{sci(GRAD.sigmoid.layer[0][5])}</>,
          <>{sp(C.grn, 'ReLU + He')}{': all layers'}</>, <>{'  '}{sp(C.grn, `${sci(Math.min(...GRAD.healthy.layer[0]))} to ${sci(Math.max(...GRAD.healthy.layer[0]))}`)}</>,
          <>{sp(C.org, 'init too big')}{': up to '}{sp(C.org, sci(Math.max(...GRAD.explode.layer[0])))}</>, 'vanish, steady, explode']} />
      </group>
    );
  }
  const n = Math.min(119, Math.floor(119 * T(t, 0.4, 7)));
  return (
    <group>
      <LayerBars vals={GK.map((x) => GRAD[x].layer[n])} />
      <Legend items={GK.map((x, i) => [GC[i], GRAD_NAME[x]])} y={2.1} gap={1.7} />
      <StepCard position={CARD} tone="rose" title={`training step ${n}`} times={[0.3, 0.3, 0.3, 3.2, 3.2]} rows={GK.map((x, i) => <>{sp(GC[i], GRAD_NAME[x])}{`  loss `}{sp(GC[i], f3(GRAD[x].loss[n]))}</>).concat(
        [<>{'sigmoid ends at '}{sp(C.red, pc(GRAD.sigmoid.acc))}</>, <>{`the big init needed lr ${GRAD_LR.explode}`}</>])} />
    </group>
  );
}
export function GradMovie() {
  return (
    <Movie<GradK> order={['hand', 'layers', 'train']} dur={{ hand: 7.6, layers: 6, train: 8 }}
      cap={{ hand: '1 · One backward pass: each layer keeps about a fifth', layers: '2 · Sigmoid fades, ReLU + He holds, a big init explodes', train: '3 · Through training: the same shapes stay' }}
      names={{ hand: '1 one backward pass', layers: '2 three nets', train: '3 over training' }} render={(k) => <GradScene k={k} />} />
  );
}

/* ================= 3. activation and gradient histograms ================= */
type HistK = 'hand' | HistKey;
function HistScene({ k }: { k: HistK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B = PB([-3, 3], [-1, 1]), rows = HZ.map((_, i) => 0.6 + i * 0.7);
    return (
      <group>
        <Axes b={B} title="8 neurons of one layer, one example" xl="z (before tanh)" yl="tanh(z)" xt={[-3, -2, -1, 0, 1, 2, 3]} yt={HBINS}>
          <Poly b={B} xy={Array.from({ length: 61 }, (_, i) => [-3 + i * 0.1, Math.tanh(-3 + i * 0.1)] as [number, number])} color={C.slate} width={2} />
          {HZ.map((z, i) => t >= rows[i] && (
            <group key={i}>
              <Dot p={[bx(B, z), by(B, HA[i])]} r={0.08} color={C.org} z={0.12} />
              <Seg a={[bx(B, z), by(B, HA[i])]} b={[B.x0 + B.w, by(B, HA[i])]} color={C.org} dashed width={1} z={0.08} />
            </group>
          ))}
          {HCNT.map((_, j) => { const have = HA.filter((a, i) => t >= rows[i] && a >= HBINS[j] && (a < HBINS[j + 1] || (j === 4 && a <= 1))).length; return <R key={j} x={B.x0 + B.w - have * 0.3} y={by(B, HBINS[j]) + 0.03} w={have * 0.3} h={by(B, HBINS[j + 1]) - by(B, HBINS[j]) - 0.06} color={C.blu} opacity={0.55} z={0.06} />; })}
        </Axes>
        <StepCard position={CARD} tone="blue" title="tanh squashes, bins count" times={[...rows.map((r) => r + 0.1), 6.8]} rows={[
          ...HZ.map((z, i) => <>{`z ${fix(z, 1).padStart(5)} → `}{sp(C.org, fix(HA[i]))}</>),
          <>{'bins of 0.4: counts '}{sp(C.blu, HCNT.join(' '))}</>]} />
      </group>
    );
  }
  const snaps = HIST[k].snaps, si = t < 3 ? 0 : t < 6 ? 1 : 2, S = snaps[si];
  const ox = (j: number) => -4.85 + j * 1.0, W = 0.9;
  const row = (title: string, y0: number, rowsData: number[][], color: string, sc: number) => (
    <group>
      <Label position={[-4.85, y0 + 1.05, 0.1]} size={0.12} color={FNT} anchorX="left">{title}</Label>
      {rowsData.map((h, j) => (
        <group key={j}>
          <R x={ox(j)} y={y0} w={W} h={0.012} color="#94a3b8" z={0.04} />
          {h.map((v, q) => <R key={q} x={ox(j) + (q * W) / h.length} y={y0 + 0.012} w={W / h.length - 0.01} h={Math.min(1, v * sc) * 0.95} color={color} opacity={0.85} z={0.05} />)}
          <Label position={[ox(j) + W / 2, y0 - 0.14, 0.1]} size={0.11} color={C.slate}>{`L${j + 1}`}</Label>
        </group>
      ))}
    </group>
  );
  return (
    <group>
      <mesh position={[-1.9, 0.05, -0.04]}><planeGeometry args={[6.2, 3.8]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      {row('what each layer outputs (tanh, from −1 to +1)', 0.5, S.acts, C.blu, 4)}
      {row('gradient on each layer’s weights (log axis, 1e-9 to 10)', -1.1, S.grads, C.red, 3.5)}
      <Label position={[-4.85, 1.78, 0.1]} size={0.16} color={C.ink} anchorX="left">{`${HIST_NAME[k]}   ·   step ${S.s}`}</Label>
      <StepCard position={CARD} tone="blue" title={`step ${S.s}`} times={[0.3, 0.3, 0.3, 0.3, 3.2]} rows={[
        <>{'loss '}{sp(C.blu, f3(HIST[k].loss[S.s]))}</>,
        <>{'layer 1 gradient '}{sp(C.red, sci(S.ln[0]))}</>, <>{'layer 6 gradient '}{sp(C.red, sci(S.ln[5]))}</>,
        k === 'small' ? 'activations collapse to 0' : k === 'good' ? 'spread over (−1, 1)' : '7 in 10 stuck at ±1',
        <>{'accuracy after 120 steps '}{sp(k === 'good' ? C.grn : C.red, pc(HIST[k].acc))}</>]} />
    </group>
  );
}
export function HistMovie() {
  return (
    <Movie<HistK> order={['hand', 'small', 'good', 'big']} dur={{ hand: 8.4, small: 9, good: 9, big: 9 }}
      cap={{ hand: '1 · A histogram is just counting neurons per bin', small: '2 · Weights too small: everything collapses to 0', good: '3 · Healthy scale: spread and similar gradients', big: '4 · Weights too big: neurons saturate at ±1' }}
      names={{ hand: '1 counting', small: '2 too small', good: '3 healthy', big: '4 too big' }} render={(k) => <HistScene k={k} />} />
  );
}

/* ================= 4. batch normalisation ================= */
type BnK = 'hand' | 'cols' | 'sig' | 'lr';
function BnScene({ k }: { k: BnK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const xr: [number, number] = [-3, 4], B = (y: number): Bx => ({ x0: -4.9, y0: y, w: 6.0, h: 0.01, xr, yr: [0, 1] });
    const ys = [0.95, 0.0, -0.95];
    const m2 = T(t, 4.2, 5.2), m3 = T(t, 6.2, 7.2);
    const labels = ['raw z', 'normalised ẑ', 'scaled γẑ + β'];
    return (
      <group>
        <mesh position={[-1.9, 0, -0.04]}><planeGeometry args={[6.2, 3.4]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        {ys.map((y, i) => (
          <group key={i}>
            <Seg a={[-4.9, y]} b={[1.1, y]} color="#94a3b8" width={1.5} z={0.05} />
            <Label position={[-4.85, y + 0.28, 0.1]} size={0.12} color={FNT} anchorX="left">{labels[i]}</Label>
            {[-2, 0, 2, 4].map((v) => <Label key={v} position={[bx(B(y), v), y - 0.27, 0.1]} size={0.1} color={C.slate}>{String(v)}</Label>)}
          </group>
        ))}
        {t > 2.4 && <Seg a={[bx(B(0.95), BN.m), 0.7]} b={[bx(B(0.95), BN.m), 1.2]} color={C.red} width={3} z={0.09} />}
        {t > 2.4 && <Label position={[bx(B(0.95), BN.m), 1.35, 0.1]} size={0.11} color={C.red}>mean</Label>}
        {BN_Z.map((z, i) => (
          <group key={i}>
            <Dot p={[bx(B(0), z), 0.95]} r={0.1} color={C.blu} z={0.12} />
            {m2 > 0 && <Dot p={[bx(B(0), lerp(z, BN.zh[i], m2)), lerp(0.95, 0, m2)]} r={0.1} color={C.org} z={0.13} />}
            {m3 > 0 && <Dot p={[bx(B(0), lerp(BN.zh[i], BN.out[i], m3)), lerp(0, -0.95, m3)]} r={0.1} color={C.red} z={0.14} />}
          </group>
        ))}
        <StepCard position={CARD} tone="violet" title="batch norm on 4 values" times={[0.5, 1.6, 3.0, 3.8, 4.6, 6.2, 6.8]} rows={[
          <>{'z = '}{sp(C.blu, BN_Z.map((v) => fix(v, 1)).join(' '))}</>,
          <>{'mean = '}{sp(C.red, fix(BN.m, 3))}</>,
          <>{'var = '}{sp(C.red, f3(BN.v))}{`  (sd ${f3(BN.sd)})`}</>,
          <>{`ẑ = (z ${BN.m < 0 ? '+' : '−'} ${Math.abs(BN.m).toFixed(3)}) / ${f3(BN.sd)}`}</>,
          <>{'  = '}{sp(C.org, BN.zh.map((v) => fix(v)).join(' '))}</>,
          <>{`out = ${BN_G}·ẑ + ${BN_B}  (γ, β learned)`}</>,
          <>{'    = '}{sp(C.red, BN.out.map((v) => fix(v)).join(' '))}</>]} />
      </group>
    );
  }
  if (k === 'cols') {
    const m = T(t, 1.4, 4.2), B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 6], yr: [-9, 11] };
    const cc = [C.blu, C.org, C.grn, C.vio, C.red, C.teal];
    const show = m > 0.98;
    return (
      <group>
        <Axes b={B} title="6 features x 8 examples of one layer" xl="feature" xt={[]} yt={[-8, -4, 0, 4, 8]}>
          {BN_COLS.map((c, j) => (
            <group key={j}>
              <Label position={[bx(B, j + 0.5), B.y0 - 0.15, 0.1]} size={0.11} color={C.slate}>{`f${j + 1}`}</Label>
              <Seg a={[bx(B, j + 0.5), by(B, -9)]} b={[bx(B, j + 0.5), by(B, 11)]} color="#e2e8f0" width={1} z={0.03} />
              {c.raw.map((v, i) => <Dot key={i} p={[bx(B, j + 0.5) + (i % 2 ? 0.07 : -0.07), by(B, lerp(v, c.norm[i], m))]} r={0.06} color={cc[j]} z={0.1} />)}
              <Label position={[bx(B, j + 0.5), by(B, 10.4), 0.1]} size={0.1} color={cc[j]}>{show ? 'mean 0' : `mean ${fix(c.m, 1)}`}</Label>
              <Label position={[bx(B, j + 0.5), by(B, 9.0), 0.1]} size={0.1} color={cc[j]}>{show ? 'sd 1' : `sd ${f1(c.s)}`}</Label>
            </group>
          ))}
          {m > 0.02 && <Seg a={[B.x0, by(B, 0)]} b={[B.x0 + B.w, by(B, 0)]} color={C.slate} dashed width={1} z={0.08} />}
        </Axes>
        <StepCard position={CARD} tone="violet" title="every feature, same recipe" times={[0.4, 1.4, 4.6, 5.4, 6.4]} rows={[
          'before: each feature has its',
          'own centre and spread',
          <>{'after: all centred, sd '}{sp(C.grn, '1')}</>,
          'then γ, β let the layer',
          'undo it if that is better']} />
      </group>
    );
  }
  const sig = k === 'sig', run = sig ? BNRUN : { plain: BNLOW.plain, bn: BNLOW.bn, pAcc: 0, bAcc: 0 };
  const B = PB([0, 150], [0, 0.8]), n = 149 * T(t, 0.4, 5.4);
  const i = Math.min(149, Math.floor(n));
  return (
    <group>
      <Axes b={B} title={sig ? 'sigmoid net, lr 0.5 (6 layers)' : 'ReLU net, lr 1.5 (15x the usual 0.1)'} xl="training step" yl="loss" xt={[0, 50, 100, 150]} yt={[0, 0.2, 0.4, 0.6, 0.8]}>
        <Trace b={B} ys={run.plain} k={n} color={C.red} />
        <Trace b={B} ys={run.bn} k={n} color={C.grn} />
        <Head b={B} ys={run.plain} k={n} color={C.red} /><Head b={B} ys={run.bn} k={n} color={C.grn} />
      </Axes>
      <Legend items={[[C.red, 'no batch norm'], [C.grn, 'with batch norm']]} y={2.1} />
      <StepCard position={CARD} tone="violet" title={`step ${i}`} times={[0.3, 0.3, 4.4, 4.4]} rows={[
        <>{'without: loss '}{sp(C.red, f3(run.plain[i]))}</>, <>{'with: loss '}{sp(C.grn, f3(run.bn[i]))}</>,
        sig ? <>{'val accuracy '}{sp(C.red, pc(BNRUN.pAcc))}{' vs '}{sp(C.grn, pc(BNRUN.bAcc))}</> : 'plain net blows up at once',
        sig ? 'normalising keeps sigmoids awake' : 'batch norm keeps it stable']} />
    </group>
  );
}
export function BnMovie() {
  return (
    <Movie<BnK> order={['hand', 'cols', 'sig', 'lr']} dur={{ hand: 9.2, cols: 7.6, sig: 7, lr: 7 }}
      cap={{ hand: '1 · One feature, four values: centre, scale, then γ and β', cols: '2 · Every feature gets the same treatment', sig: '3 · It lets a sigmoid net learn at all', lr: '4 · And it tolerates a far bigger learning rate' }}
      names={{ hand: '1 four values', cols: '2 six features', sig: '3 sigmoid net', lr: '4 big lr' }} render={(k) => <BnScene k={k} />} />
  );
}
