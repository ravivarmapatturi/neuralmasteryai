/**
 * Training-deep-networks movies, part 2: batch norm vs layer norm, residual connections, gradient clipping,
 * the learning-rate finder, batch size. Each: the arithmetic on one example, then the picture, then the general view.
 */
import {
  Axes, C, CARD, Dot, Head, Label, Legend, LogBar, Movie, PB, R, Seg, StepCard, T, Trace, bx, by, heat, lerp, logTicks, sp, useSceneTime, FNT, type Bx,
} from './TrainKit';
import {
  BATCHRUN, BHAND, BSTAT, BSZ, CLIP, CLIPRUN, CLIP_G, CLIP_MAX, GS, LRF, LRRUNS, NM, NM_BN, NM_COL, NM_LN, NM_ROW, NOISE, NOISE_TRUE, RES, RES_F, RES_HAND, RES_N,
  SPIKES, f1, f2, f3, f4, lg, mean, pc, sci,
} from './trainStoryData';

const fix = (v: number, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);

/* ================= 5. layer norm vs batch norm ================= */
type NormK = 'hand' | 'sweep' | 'batch';
const GX = (j: number) => -4.75 + j * 1.15, GY = (i: number) => 0.95 - i * 0.78, CW = 1.08, CH = 0.7;
function Grid({ cell, num, outline }: { cell: (i: number, j: number) => string; num: (i: number, j: number) => string; outline?: (i: number, j: number) => string | null }) {
  return (
    <group>
      {NM.map((r, i) => r.map((_, j) => (
        <group key={`${i}-${j}`}>
          <R x={GX(j)} y={GY(i)} w={CW} h={CH} color={cell(i, j)} z={0.04} />
          <Label position={[GX(j) + CW / 2, GY(i) + CH / 2, 0.1]} size={0.15} color={FNT}>{num(i, j)}</Label>
          {outline?.(i, j) && <><Seg a={[GX(j), GY(i)]} b={[GX(j) + CW, GY(i)]} color={outline(i, j)!} width={3} z={0.09} /><Seg a={[GX(j), GY(i) + CH]} b={[GX(j) + CW, GY(i) + CH]} color={outline(i, j)!} width={3} z={0.09} />
            <Seg a={[GX(j), GY(i)]} b={[GX(j), GY(i) + CH]} color={outline(i, j)!} width={3} z={0.09} /><Seg a={[GX(j) + CW, GY(i)]} b={[GX(j) + CW, GY(i) + CH]} color={outline(i, j)!} width={3} z={0.09} /></>}
        </group>
      )))}
      {[0, 1, 2, 3, 4].map((j) => <Label key={j} position={[GX(j) + CW / 2, 1.9, 0.1]} size={0.12} color={C.slate}>{`feature ${j + 1}`}</Label>)}
      {NM.map((_, i) => <Label key={i} position={[-4.95, GY(i) + CH / 2, 0.1]} size={0.12} color={C.slate} anchorX="right">{`#${i + 1}`}</Label>)}
    </group>
  );
}
function NormScene({ k }: { k: NormK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const bnOn = t >= 3.0, lnOn = t >= 6.2;
    return (
      <group>
        <Grid cell={(i, j) => (j === 1 ? (bnOn ? heat(NM_COL.n[i], 2) : '#dbeafe') : i === 1 ? (lnOn ? heat(NM_ROW.n[j], 2) : '#ffedd5') : '#f1f5f9')}
          num={(i, j) => (j === 1 && bnOn ? fix(NM_COL.n[i]) : i === 1 && lnOn && j !== 1 ? fix(NM_ROW.n[j]) : String(NM[i][j]))}
          outline={(i, j) => (j === 1 && t >= 0.6 ? C.blu : i === 1 && t >= 4.4 ? C.org : null)} />
        <Label position={[-1.9, -1.5, 0.1]} size={0.12} color={C.slate}>{'blue column = batch norm (down the batch)   orange row = layer norm (across features)'}</Label>
        <StepCard position={CARD} tone="violet" title="same numbers, two axes" times={[0.7, 1.6, 3.0, 4.5, 5.3, 6.2]} rows={[
          <>{sp(C.blu, 'BN')}{' feature 2: '}{NM.map((r) => r[1]).join(' ')}</>,
          <>{'  mean '}{sp(C.blu, f1(NM_COL.m))}{'  var '}{sp(C.blu, f1(NM_COL.v))}</>,
          <>{'  → '}{sp(C.blu, NM_COL.n.map((v) => fix(v)).join(' '))}</>,
          <>{sp(C.org, 'LN')}{' example 2: '}{NM[1].join(' ')}</>,
          <>{'  mean '}{sp(C.org, f1(NM_ROW.m))}{'  var '}{sp(C.org, f1(NM_ROW.v))}</>,
          <>{'  → '}{sp(C.org, NM_ROW.n.map((v) => fix(v)).join(' '))}</>]} />
      </group>
    );
  }
  if (k === 'sweep') {
    const phase = t < 4.4 ? 0 : 1, u = phase === 0 ? t / 4.4 : (t - 4.4) / 4.4;
    const bnAll = phase === 0 ? Math.min(5, Math.floor(u * 5.4)) : 5, lnAll = phase === 1 ? Math.min(4, Math.floor(u * 4.4)) : phase === 0 ? 0 : 0;
    const bnOnCell = (j: number) => phase === 0 && j < bnAll, lnOnCell = (i: number) => phase === 1 && i < lnAll;
    return (
      <group>
        <Grid cell={(i, j) => (phase === 0 ? (bnOnCell(j) ? heat(NM_BN[j].n[i], 2) : heat(NM[i][j] - 5, 5)) : lnOnCell(i) ? heat(NM_LN[i].n[j], 2) : heat(NM[i][j] - 5, 5))}
          num={(i, j) => (phase === 0 ? (bnOnCell(j) ? fix(NM_BN[j].n[i], 1) : String(NM[i][j])) : lnOnCell(i) ? fix(NM_LN[i].n[j], 1) : String(NM[i][j]))}
          outline={(i, j) => (phase === 0 && j === bnAll && bnAll < 5 ? C.blu : phase === 1 && i === lnAll && lnAll < 4 ? C.org : null)} />
        <Label position={[-1.9, -1.5, 0.1]} size={0.13} color={phase ? C.org : C.blu}>{phase ? 'layer norm: each example is normalised on its own' : 'batch norm: each feature is normalised across the batch'}</Label>
        <StepCard position={CARD} tone="violet" title={phase ? 'layer norm sweeps rows' : 'batch norm sweeps columns'} times={[0.3, 0.3, 0.3, 0.3]} rows={phase ? [
          <>{'needs: one example'}</>, <>{'works with batch size '}{sp(C.org, '1')}</>, <>{'same at train and test'}</>, 'used in transformers'] : [
          <>{'needs: a whole batch'}</>, <>{'at test time: running mean'}</>, <>{'sees across examples'}</>, 'used in CNNs']} />
      </group>
    );
  }
  const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 6], yr: [0, 1.1] }, g = T(t, 0.4, 3.2);
  return (
    <group>
      <Axes b={B} title="how noisy is the batch mean? (true sd of one value = 1)" xl="batch size" yl="spread of the estimated mean" xt={[]} yt={[0, 0.25, 0.5, 0.75, 1]}>
        {BSTAT.map((s, i) => (
          <group key={s.b}>
            <R x={bx(B, i) + 0.18} y={B.y0} w={0.64} h={(s.sd / 1.1) * B.h * g} color={C.blu} opacity={0.85} z={0.05} />
            <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.12} color={C.slate}>{String(s.b)}</Label>
            {g > 0.95 && <Label position={[bx(B, i) + 0.5, by(B, s.sd) + 0.14, 0.1]} size={0.12} color={FNT}>{f2(s.sd)}</Label>}
          </group>
        ))}
        <Seg a={[B.x0, B.y0 + 0.01]} b={[B.x0 + B.w, B.y0 + 0.01]} color={C.org} width={4} z={0.09} />
      </Axes>
      <Label position={[-1.9, 1.78, 0.1]} size={0.12} color={C.org}>orange line: layer norm never looks at the batch, so its noise is 0</Label>
      <StepCard position={CARD} tone="violet" title="why layer norm in sequences" times={[1.5, 1.5, 3.4, 3.4, 4.6]} rows={[
        <>{'batch of 1: sd '}{sp(C.blu, f2(BSTAT[0].sd))}{' (useless)'}</>, <>{'batch of 8: sd '}{sp(C.blu, f2(BSTAT[3].sd))}</>,
        <>{'batch of 128: sd '}{sp(C.blu, f2(BSTAT[5].sd))}</>, 'shrinks like 1 / √batch',
        'LN: no batch, no problem']} />
    </group>
  );
}
export function NormMovie() {
  return (
    <Movie<NormK> order={['hand', 'sweep', 'batch']} dur={{ hand: 8.4, sweep: 9, batch: 7 }}
      cap={{ hand: '1 · Same numbers, two ways to normalise', sweep: '2 · Batch norm sweeps columns, layer norm sweeps rows', batch: '3 · Batch statistics get noisy when the batch is small' }}
      names={{ hand: '1 one grid', sweep: '2 two sweeps', batch: '3 small batches' }} render={(k) => <NormScene k={k} />} />
  );
}

/* ================= 6. residual connections ================= */
type ResK = 'hand' | 'layers' | 'train';
function ResScene({ k }: { k: ResK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 7], yr: [-6, 1] }, times = RES_HAND.map((_, i) => 0.6 + i * 0.75);
    return (
      <group>
        <Axes b={B} title="gradient after passing k layers (log scale)" xl="layers passed going backward" xt={[]} yt={logTicks(-6, 1)}>
          {RES_HAND.map((r, i) => (
            <group key={i}>
              <Label position={[bx(B, i) + 0.5, B.y0 - 0.15, 0.1]} size={0.12} color={C.slate}>{String(i)}</Label>
              {t >= times[i] && <LogBar x={bx(B, i) + 0.06} y0={B.y0} w={0.4} h={B.h} v={r.plain} lo={-6} hi={1} color={C.red} />}
              {t >= times[i] && <LogBar x={bx(B, i) + 0.48} y0={B.y0} w={0.4} h={B.h} v={r.skip} lo={-6} hi={1} color={C.grn} />}
            </group>
          ))}
        </Axes>
        <Legend items={[[C.red, 'plain: x 0.2 per layer'], [C.grn, 'skip: x (1 + 0.2)']]} y={2.1} gap={2.3} />
        <StepCard position={CARD} tone="green" title={`${RES_N} layers, f' = ${RES_F} each`} times={[0.6, 1.6, 3.4, 4.6, 5.8, 6.6]} rows={[
          <>{'plain: y = f(x), slope '}{sp(C.red, String(RES_F))}</>, <>{'  six layers: '}{RES_F}{'^6 = '}{sp(C.red, sci(RES_HAND[6].plain))}</>,
          <>{'skip: y = x + f(x)'}</>, <>{'  slope = 1 + '}{RES_F}{' = '}{sp(C.grn, f1(1 + RES_F))}</>,
          <>{'  six layers: '}{(1 + RES_F).toFixed(1)}{'^6 = '}{sp(C.grn, f2(RES_HAND[6].skip))}</>, <>{'the "1" is a straight road back'}</>]} />
      </group>
    );
  }
  if (k === 'layers') {
    const B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 20], yr: [-4, 1] }, g = T(t, 0.4, 2.2);
    const ratio = RES.skip.layer0[0] / RES.plain.layer0[0];
    return (
      <group>
        <Axes b={B} title="20-layer tanh net, step 0: gradient per layer (log)" xl="layer (1 = closest to the input)" xt={[]} yt={logTicks(-4, 1)}>
          {RES.plain.layer0.map((v, l) => <LogBar key={`p${l}`} x={bx(B, l) + 0.02} y0={B.y0} w={0.14} h={B.h * g} v={v} lo={-4} hi={1} color={C.red} />)}
          {RES.skip.layer0.map((v, l) => <LogBar key={`s${l}`} x={bx(B, l) + 0.16} y0={B.y0} w={0.14} h={B.h * g} v={v} lo={-4} hi={1} color={C.grn} />)}
          {[1, 5, 10, 15, 20].map((l) => <Label key={l} position={[bx(B, l - 0.5), B.y0 - 0.15, 0.1]} size={0.11} color={C.slate}>{`L${l}`}</Label>)}
        </Axes>
        <Legend items={[[C.red, 'no skip'], [C.grn, 'skip connections']]} y={2.1} gap={1.9} />
        <StepCard position={CARD} tone="green" title="layer 1 of 20" times={[1.8, 1.8, 3.2, 4.2]} rows={[
          <>{'no skip: '}{sp(C.red, sci(RES.plain.layer0[0]))}</>, <>{'skip: '}{sp(C.grn, sci(RES.skip.layer0[0]))}</>,
          <>{'skip gives '}{sp(C.grn, `${Math.round(ratio)}x`)}{' more signal'}</>, 'the early layers can learn']} />
      </group>
    );
  }
  const B = PB([0, 150], [0, 0.8]), n = 149 * T(t, 0.4, 5.4), i = Math.min(149, Math.floor(n));
  return (
    <group>
      <Axes b={B} title="20 layers, same data, same lr" xl="training step" yl="loss" xt={[0, 50, 100, 150]} yt={[0, 0.2, 0.4, 0.6, 0.8]}>
        <Trace b={B} ys={RES.plain.loss} k={n} color={C.red} /><Trace b={B} ys={RES.skip.loss} k={n} color={C.grn} />
        <Head b={B} ys={RES.plain.loss} k={n} color={C.red} /><Head b={B} ys={RES.skip.loss} k={n} color={C.grn} />
      </Axes>
      <Legend items={[[C.red, 'no skip'], [C.grn, 'skip connections']]} y={2.1} gap={1.9} />
      <StepCard position={CARD} tone="green" title={`step ${i}`} times={[0.3, 0.3, 4.6, 4.6]} rows={[
        <>{'no skip: loss '}{sp(C.red, f3(RES.plain.loss[i]))}</>, <>{'skip: loss '}{sp(C.grn, f3(RES.skip.loss[i]))}</>,
        <>{'val accuracy '}{sp(C.red, pc(RES.plain.acc))}{' vs '}{sp(C.grn, pc(RES.skip.acc))}</>, 'same weights count, better path']} />
    </group>
  );
}
export function ResMovie() {
  return (
    <Movie<ResK> order={['hand', 'layers', 'train']} dur={{ hand: 8, layers: 6.4, train: 7.4 }}
      cap={{ hand: '1 · Why x + f(x) keeps the gradient alive', layers: '2 · Per-layer gradients with and without the skip', train: '3 · The deep net trains faster with it' }}
      names={{ hand: '1 the arithmetic', layers: '2 20 layers', train: '3 training' }} render={(k) => <ResScene k={k} />} />
  );
}

/* ================= 7. gradient clipping ================= */
type ClipK = 'hand' | 'trace' | 'effect';
function ClipScene({ k }: { k: ClipK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.5, y0: -1.6, w: 3.2, h: 3.2, xr: [-9, 9], yr: [-9, 9] }, a = T(t, 1.2, 2.2), s = T(t, 4.4, 5.6);
    const sc = lerp(1, CLIP.s, s), cr = (CLIP_MAX * B.w) / 18;
    const circ = Array.from({ length: 41 }, (_, i) => [bx(B, 0) + cr * Math.cos((i / 40) * 6.283), by(B, 0) + cr * Math.sin((i / 40) * 6.283)] as [number, number]);
    return (
      <group>
        <Axes b={B} title="the gradient as an arrow" xt={[-8, -4, 0, 4, 8]} yt={[-8, -4, 0, 4, 8]}>
          {circ.slice(1).map((p, i) => <Seg key={i} a={circ[i]} b={p} color={C.grn} width={2} z={0.08} />)}
          <Seg a={[bx(B, 0), by(B, 0)]} b={[bx(B, CLIP_G[0] * a * sc), by(B, CLIP_G[1] * a * sc)]} color={s > 0.9 ? C.grn : C.red} width={4} z={0.1} />
          <Dot p={[bx(B, CLIP_G[0] * a * sc), by(B, CLIP_G[1] * a * sc)]} r={0.08} color={s > 0.9 ? C.grn : C.red} z={0.12} />
        </Axes>
        <Label position={[bx(B, 0) + cr + 0.1, by(B, 0) + 0.2, 0.1]} size={0.11} color={C.grn} anchorX="left">{'limit = 1'}</Label>
        <StepCard position={[CARD[0] - 0.5, 0.4, 0]} tone="rose" title="clip by norm, one gradient" times={[0.6, 1.8, 3.2, 4.6, 5.8]} rows={[
          <>{'g = ('}{sp(C.red, `${CLIP_G[0]}, ${fix(CLIP_G[1], 0)}`)}{')'}</>, <>{'norm = √(36 + 64) = '}{sp(C.red, String(CLIP.n))}</>,
          <>{'limit 1, so scale = 1/10 = '}{sp(C.org, f1(CLIP.s))}</>, <>{'g′ = 0.1·g = ('}{sp(C.grn, `${f1(CLIP.out[0])}, ${fix(CLIP.out[1], 1)}`)}{')'}</>,
          <>{'norm now '}{sp(C.grn, '1.0')}{', same direction'}</>]} />
      </group>
    );
  }
  if (k === 'trace') {
    const B = PB([0, 100], [0, 11]), n = 99 * T(t, 0.4, 6.4), i = Math.floor(n);
    return (
      <group>
        <Axes b={B} title="size of the gradient at every step" xl="training step" yl="gradient norm" xt={[0, 25, 50, 75, 100]} yt={[0, 3, 6, 9]}>
          <Seg a={[bx(B, 0), by(B, CLIP_MAX)]} b={[bx(B, 100), by(B, CLIP_MAX)]} color={C.grn} dashed width={1.5} z={0.06} />
          <Trace b={B} ys={CLIPRUN.raw} k={n} color={C.red} width={2} /><Trace b={B} ys={CLIPRUN.after} k={n} color={C.grn} width={2.6} z={0.09} />
          {SPIKES.map((s) => n >= s && <Label key={s} position={[bx(B, s) + 0.1, by(B, CLIPRUN.raw[s]) + 0.18, 0.1]} size={0.11} color={C.red}>{'outlier batch'}</Label>)}
        </Axes>
        <Legend items={[[C.red, 'before clipping'], [C.grn, 'after (limit 1)']]} y={2.1} gap={2} />
        <StepCard position={CARD} tone="rose" title={`step ${i}`} times={[0.3, 0.3, 2.6, 2.6, 4.0]} rows={[
          <>{'norm before: '}{sp(C.red, f2(CLIPRUN.raw[i]))}</>, <>{'norm after: '}{sp(C.grn, f2(CLIPRUN.after[i]))}</>,
          <>{'step 30 spike: '}{sp(C.red, f2(CLIPRUN.raw[30]))}{' → '}{sp(C.grn, '1.00')}</>, <>{'step 62 spike: '}{sp(C.red, f2(CLIPRUN.raw[62]))}{' → '}{sp(C.grn, '1.00')}</>,
          'normal steps are untouched']} />
      </group>
    );
  }
  const B = PB([0, 100], [0, 1.2]), n = 99 * T(t, 0.4, 6), i = Math.floor(n);
  return (
    <group>
      <Axes b={B} title="the same run, with and without clipping" xl="training step" yl="loss" xt={[0, 25, 50, 75, 100]} yt={[0, 0.4, 0.8, 1.2]}>
        <Trace b={B} ys={CLIPRUN.noLoss} k={n} color={C.red} /><Trace b={B} ys={CLIPRUN.cLoss} k={n} color={C.grn} />
        <Head b={B} ys={CLIPRUN.noLoss} k={n} color={C.red} /><Head b={B} ys={CLIPRUN.cLoss} k={n} color={C.grn} />
      </Axes>
      <Legend items={[[C.red, 'no clipping'], [C.grn, 'clip at 1']]} y={2.1} gap={1.9} />
      <StepCard position={CARD} tone="rose" title={`step ${i}`} times={[0.3, 0.3, 4.4, 4.4]} rows={[
        <>{'no clip: loss '}{sp(C.red, f3(CLIPRUN.noLoss[i]))}</>, <>{'clip: loss '}{sp(C.grn, f3(CLIPRUN.cLoss[i]))}</>,
        <>{'val accuracy '}{sp(C.red, pc(CLIPRUN.noAcc))}{' vs '}{sp(C.grn, pc(CLIPRUN.cAcc))}</>, 'one bad batch cannot wreck it']} />
    </group>
  );
}
export function ClipMovie() {
  return (
    <Movie<ClipK> order={['hand', 'trace', 'effect']} dur={{ hand: 7.2, trace: 8, effect: 7.4 }}
      cap={{ hand: '1 · Shrink an oversized gradient to the limit', trace: '2 · Clipping only touches the spikes', effect: '3 · The run survives the outlier batches' }}
      names={{ hand: '1 one gradient', trace: '2 norm per step', effect: '3 the loss' }} render={(k) => <ClipScene k={k} />} />
  );
}

/* ================= 8. learning-rate finder ================= */
type LrK = 'hand' | 'sweep' | 'pick';
function LrScene({ k }: { k: LrK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 120], yr: [-4, 1] }, times = LRF.rows.map((_, i) => 0.8 + i * 1.1);
    return (
      <group>
        <Axes b={B} title="the learning rate grows every step" xl="step" yl="lr (log)" xt={[0, 30, 60, 90, 120]} yt={logTicks(-4, 1)}>
          <Seg a={[bx(B, 0), by(B, lg(LRF.lr[0]))]} b={[bx(B, 119), by(B, lg(LRF.lr[119]))]} color="#cbd5e1" width={2} z={0.06} />
          {LRF.rows.map((r, i) => t >= times[i] && (
            <group key={i}>
              <Dot p={[bx(B, r.i), by(B, lg(r.lr))]} r={0.09} color={C.org} z={0.12} />
              <Label position={[bx(B, r.i) + (i === 0 ? 0.05 : 0), by(B, lg(r.lr)) + 0.25, 0.1]} size={0.12} color={C.red} anchorX={i === 0 ? 'left' : 'center'}>{`loss ${f2(r.loss)}`}</Label>
            </group>
          ))}
        </Axes>
        <StepCard position={CARD} tone="amber" title="a sweep, row by row" times={[0.4, ...times, 6.8]} rows={[
          <>{'lr × '}{sp(C.org, '1.09')}{' every step'}</>,
          ...LRF.rows.map((r) => <>{`step ${String(r.i).padStart(3)}  lr `}{sp(C.org, sci(r.lr))}{`  loss `}{sp(C.red, f2(r.loss))}</>),
          'loss flat, falls, then jumps']} />
      </group>
    );
  }
  if (k === 'sweep') {
    const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-4, 0.5], yr: [0.2, 0.9] }, n = 119 * T(t, 0.4, 5.4), i = Math.floor(n);
    const xs = LRF.lr.map(lg);
    return (
      <group>
        <Axes b={B} title="loss against learning rate, one sweep" xl="learning rate (log)" yl="loss" xt={[[-4, '1e-4'], [-3, '1e-3'], [-2, '1e-2'], [-1, '0.1'], [0, '1']]} yt={[0.2, 0.4, 0.6, 0.8]}>
          <Trace b={B} ys={LRF.loss} xs={xs} k={n} color={C.blu} /><Head b={B} ys={LRF.loss} xs={xs} k={n} color={C.org} />
          {n > LRF.imin && <Seg a={[bx(B, lg(LRF.lrMin)), B.y0]} b={[bx(B, lg(LRF.lrMin)), B.y0 + B.h]} color={C.red} dashed width={1.5} z={0.07} />}
          {n > LRF.imin && <Seg a={[bx(B, lg(LRF.lrPick)), B.y0]} b={[bx(B, lg(LRF.lrPick)), B.y0 + B.h]} color={C.grn} width={2.5} z={0.08} />}
          {n > LRF.imin && <Label position={[bx(B, lg(LRF.lrPick)) - 0.08, B.y0 + B.h - 0.15, 0.1]} size={0.12} color={C.grn} anchorX="right">pick</Label>}
          {n > LRF.imin && <Label position={[bx(B, lg(LRF.lrMin)) + 0.08, B.y0 + B.h - 0.15, 0.1]} size={0.12} color={C.red} anchorX="left">lowest</Label>}
        </Axes>
        <StepCard position={CARD} tone="amber" title={`step ${i}`} times={[0.3, 0.3, 5.0, 5.0, 5.8]} rows={[
          <>{'lr = '}{sp(C.org, sci(LRF.lr[i]))}</>, <>{'loss = '}{sp(C.blu, f3(LRF.loss[i]))}</>,
          <>{'lowest loss at lr '}{sp(C.red, f2(LRF.lrMin))}</>, <>{'pick ÷10: '}{sp(C.grn, f2(LRF.lrPick))}</>, 'beyond the low point it diverges']} />
      </group>
    );
  }
  const B = PB([0, 100], [0, 0.8]), n = 99 * T(t, 0.4, 6), i = Math.floor(n), keys = ['0.001', '0.1', '2.5'], cc = [C.slate, C.grn, C.red];
  return (
    <group>
      <Axes b={B} title="three full runs, 100 steps each" xl="training step" yl="loss" xt={[0, 25, 50, 75, 100]} yt={[0, 0.2, 0.4, 0.6, 0.8]}>
        {keys.map((q, j) => <group key={q}><Trace b={B} ys={LRRUNS[q]} k={n} color={cc[j]} /><Head b={B} ys={LRRUNS[q]} k={n} color={cc[j]} /></group>)}
      </Axes>
      <Legend items={keys.map((q, j) => [cc[j], `lr ${q}`])} y={2.1} gap={1.6} />
      <StepCard position={CARD} tone="amber" title={`step ${i}`} times={[0.3, 0.3, 0.3, 4.8]} rows={[
        <>{'lr 0.001: '}{sp(C.slate, f3(LRRUNS['0.001'][i]))}{' too slow'}</>, <>{'lr 0.1: '}{sp(C.grn, f3(LRRUNS['0.1'][i]))}{' in the band'}</>, <>{'lr 2.5: '}{sp(C.red, f3(LRRUNS['2.5'][i]))}{' too big'}</>,
        'the finder found the band']} />
    </group>
  );
}
export function LrFindMovie() {
  return (
    <Movie<LrK> order={['hand', 'sweep', 'pick']} dur={{ hand: 8.4, sweep: 7, pick: 7.2 }}
      cap={{ hand: '1 · Raise the learning rate a little every step', sweep: '2 · Read the curve: take about a tenth of the low point', pick: '3 · Too small, in the band, too big' }}
      names={{ hand: '1 the sweep', sweep: '2 the curve', pick: '3 three runs' }} render={(k) => <LrScene k={k} />} />
  );
}

/* ================= 9. batch size, noise, generalisation ================= */
type BatchK = 'hand' | 'noise' | 'size';
const sdOf = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
function BatchScene({ k }: { k: BatchK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-0.4, 0.4], yr: [0, 1] }, rows = [0.7, 0.2];
    const sets = [BHAND.one, BHAND.sixteen], cc = [C.red, C.blu];
    return (
      <group>
        <Axes b={B} title="the gradient of one weight, same model" xl="gradient value" xt={[-0.4, -0.2, 0, 0.2, 0.4]} yt={[]} grid={false}>
          <Seg a={[bx(B, NOISE_TRUE), B.y0]} b={[bx(B, NOISE_TRUE), B.y0 + B.h]} color={C.grn} dashed width={2} z={0.07} />
          <Label position={[bx(B, NOISE_TRUE) + 0.08, B.y0 + B.h - 0.12, 0.1]} size={0.12} color={C.grn} anchorX="left">true gradient 0.048</Label>
          {sets.map((s, r) => s.map((v, i) => t >= 0.8 + r * 3 + i * 0.5 && <Dot key={`${r}${i}`} p={[bx(B, v), by(B, rows[r] * 1.0 + 0.1)]} r={0.1} color={cc[r]} z={0.12} />))}
          <Label position={[B.x0 + 0.1, by(B, 0.95), 0.1]} size={0.12} color={C.red} anchorX="left">batches of 1 example</Label>
          <Label position={[B.x0 + 0.1, by(B, 0.45), 0.1]} size={0.12} color={C.blu} anchorX="left">batches of 16 examples</Label>
        </Axes>
        <StepCard position={CARD} tone="blue" title="four batches of each size" times={[0.8, 1.2, 2.8, 3.8, 4.8, 5.8]} rows={[
          <>{'1 example: '}{sp(C.red, BHAND.one.map((v) => fix(v)).join(' '))}</>, <>{'  spread (sd) '}{sp(C.red, f2(sdOf(BHAND.one)))}</>,
          <>{'16 examples: '}{sp(C.blu, BHAND.sixteen.map((v) => fix(v)).join(' '))}</>, <>{'  spread (sd) '}{sp(C.blu, f2(sdOf(BHAND.sixteen)))}</>,
          <>{'true gradient ≈ '}{sp(C.grn, '0.048')}</>, 'a bigger batch = a calmer guess']} />
      </group>
    );
  }
  if (k === 'noise') {
    const B: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-0.8, 0.8], yr: [0, 5] };
    return (
      <group>
        <Axes b={B} title="60 batches at each size, gradient of one weight" xl="gradient value" xt={[-0.8, -0.4, 0, 0.4, 0.8]} yt={[]} grid={false}>
          <Seg a={[bx(B, NOISE_TRUE), B.y0]} b={[bx(B, NOISE_TRUE), B.y0 + B.h]} color={C.grn} dashed width={1.5} z={0.07} />
          {BSZ.map((bs, r) => t >= 0.4 + r * 1.2 && GS[`g${bs}`].map((v, i) => <Dot key={`${r}${i}`} p={[bx(B, Math.max(-0.8, Math.min(0.8, v))), by(B, 4.5 - r * 0.9) + ((i * 7) % 5) * 0.025]} r={0.04} color={[C.red, C.org, C.amb, C.teal, C.blu][r]} z={0.1} />))}
          {BSZ.map((bs, r) => <Label key={bs} position={[-4.85, by(B, 4.5 - r * 0.9) + 0.2, 0.1]} size={0.12} color={FNT} anchorX="left">{`batch ${bs}`}</Label>)}
        </Axes>
        <StepCard position={CARD} tone="blue" title="spread of the 300 estimates" times={BSZ.map((_, r) => 1.2 + r * 1.2).concat([7])} rows={[
          ...BSZ.map((bs) => <>{`batch ${String(bs).padStart(3)}: sd `}{sp(C.blu, f3(NOISE[String(bs)][1]))}</>), '4x the batch = half the noise']} />
      </group>
    );
  }
  const keys = ['4', '32', '400'], B: Bx = { x0: -4.9, y0: -1.5, w: 6.0, h: 3.0, xr: [0, 3], yr: [0.7, 1.0] }, g = T(t, 0.4, 2.4);
  return (
    <group>
      <Axes b={B} title="validation accuracy: same 25 epochs, same lr 0.1" xl="batch size" xt={[]} yt={[[0.7, '70%'], [0.8, '80%'], [0.9, '90%'], [1.0, '100%']]}>
        {keys.map((q, i) => (
          <group key={q}>
            <R x={bx(B, i) + 0.5} y={B.y0} w={1.0} h={((BATCHRUN[q].va - 0.7) / 0.3) * B.h * g} color={[C.red, C.grn, C.blu][i]} opacity={0.85} z={0.05} />
            <Label position={[bx(B, i) + 1.0, B.y0 - 0.15, 0.1]} size={0.13} color={FNT}>{`batch ${q}`}</Label>
            {g > 0.95 && <Label position={[bx(B, i) + 1.0, by(B, BATCHRUN[q].va) + 0.15, 0.1]} size={0.14} color={FNT}>{pc(BATCHRUN[q].va)}</Label>}
          </group>
        ))}
      </Axes>
      <StepCard position={CARD} tone="blue" title="25 epochs each" times={[1.6, 1.6, 1.6, 3.6, 3.6]} rows={[
        ...keys.map((q, i) => <>{`batch ${q.padStart(3)}: `}{sp([C.red, C.grn, C.blu][i], `${BATCHRUN[q].steps}`)}{' updates'}</>),
        <>{'val loss '}{keys.map((q) => f2(BATCHRUN[q].vl)).join(' / ')}</>, 'small batches: more updates + noise']} />
    </group>
  );
}
export function BatchMovie() {
  return (
    <Movie<BatchK> order={['hand', 'noise', 'size']} dur={{ hand: 7.4, noise: 8.6, size: 7 }}
      cap={{ hand: '1 · A batch gradient is a guess; bigger batches guess better', noise: '2 · The noise shrinks with the square root of the batch', size: '3 · Small batches reached better accuracy in the same epochs' }}
      names={{ hand: '1 four guesses', noise: '2 noise', size: '3 the trade' }} render={(k) => <BatchScene k={k} />} />
  );
}
export { f4 };
