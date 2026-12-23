/**
 * Autoencoder movies, part 2: the bottleneck size, denoising, sparse codes and anomaly detection.
 * Same order in every scene: one concrete example with its arithmetic, then the picture, then the general view.
 */
import { Arrow, Axes, C, CARD, Dot, FNT, Grid, KIND_COLORS, Label, Movie, Poly, R, Seg, StepCard, T, bx, by, sp, useSceneTime, type Bx } from './AeKit';
import {
  ALL, DAE, DAE_HAND, DAE_SHOW, ERR_ODD, ERR_TRAIN_MAX, HAND_IMG, IMG_ERR, KIND, KINDS, MAIN, N, ODD_NAMES, SPARSE, SPARSE_HAND, SPARSE_UNITS, SWEEP, SWEEP_K, SWEEP_PCA, SWEEP_SHOW, THR, TRAIN,
  f1, f2, f3, f4, mseImg,
} from './aeStoryData';

const kk = (k: number) => KIND_COLORS[k];
const ttl = (x: number, y: number, s: string, c = '#334155') => <Label position={[x, y, 0.1]} size={0.13} color={c}>{s}</Label>;

/* ================= 5. the bottleneck knob ================= */
type BnK = 'hand' | 'knob' | 'copy';
function BnScene({ k }: { k: BnK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const x = TRAIN[HAND_IMG], r1 = SWEEP[0].recon[0], r2 = SWEEP[1].recon[0], lit = [7, 12, 17], st = [0.4, 1.4, 2.6, 3.6, 4.6, 5.6, 6.6];
    const m1 = mseImg(x, r1), m2 = mseImg(x, r2), c = 12;
    return (
      <group>
        {ttl(-3.9, 1.95, 'input x')}
        <Grid x={-4.9} y={-0.5} cell={0.4} v={x} nums={lit} ns={0.09} frame={kk(KIND[HAND_IMG])} marks={lit} show={t >= st[0] ? 1 : 0} />
        {ttl(-1.85, 1.95, 'rebuilt from k = 1')}
        <Grid x={-2.85} y={-0.5} cell={0.4} v={r1} nums={lit} ns={0.09} frame="#2563eb" marks={t >= st[2] ? lit : []} show={t >= st[1] ? 1 : 0} />
        {ttl(0.2, 1.95, 'rebuilt from k = 2')}
        <Grid x={-0.8} y={-0.5} cell={0.4} v={r2} nums={lit} ns={0.09} frame="#16a34a" marks={t >= st[3] ? lit : []} show={t >= st[3] ? 1 : 0} />
        <StepCard position={CARD} tone="teal" title="same image, code of size 1, then 2" times={[0.4, 1.4, 2.6, 3.6, 4.6, 5.6, 6.6]} rows={[
          'input: a bar down, 25 pixels', <>{'k = 1: ONE number must carry everything'}</>,
          <>{`centre pixel: (${f2(r1[c])} − ${f2(x[c])})² = `}{sp(C.red, f4((r1[c] - x[c]) ** 2))}</>,
          <>{'k = 2: two numbers per image'}</>, <>{`centre pixel: (${f2(r2[c])} − ${f2(x[c])})² = `}{sp(C.grn, f4((r2[c] - x[c]) ** 2))}</>,
          <>{'whole image, k = 1: '}{sp(C.red, f4(m1))}</>, <>{'whole image, k = 2: '}{sp(C.grn, f4(m2))}</>]} />
      </group>
    );
  }
  if (k === 'knob') {
    const pitch = 0.82, cx = (i: number) => -4.55 + pitch * i, rowY = [1.2, 0.62, 0.04];
    const B: Bx = { x0: -4.9, y0: -1.55, w: 6.0, h: 1.25, xr: [-0.427, -0.427 + 6.0 / pitch], yr: [-3.7, -1.4] };
    const nOn = Math.min(SWEEP.length, Math.floor((t - 0.4) / 0.85) + 1);
    const pts = SWEEP.slice(0, Math.max(0, nOn)).map((s, i) => [i, Math.log10(s.mse)] as [number, number]);
    return (
      <group>
        {SWEEP.map((s, i) => i < nOn && (
          <group key={s.k}>
            <Label position={[cx(i), 1.75, 0.1]} size={0.13} color={C.blu}>{`k = ${s.k}`}</Label>
            {s.recon.map((r, q) => <Grid key={q} x={cx(i) - 0.25} y={rowY[q]} cell={0.1} v={r} frame={kk(KIND[SWEEP_SHOW[q]])} />)}
          </group>
        ))}
        <Axes b={B} title="" xl="" yl="loss (log scale)" xt={[]} yt={[[-3, '0.001'], [-2, '0.01']]}>
          {pts.length > 1 && <Poly b={B} xy={pts} color={C.blu} width={2.6} />}
          {pts.map((p, i) => <Dot key={i} p={[bx(B, p[0]), by(B, p[1])]} r={0.07} color={C.org} z={0.12} />)}
          {nOn >= 3 && [1, 2, 3].map((kv) => { const i = SWEEP_K.indexOf(kv); return i < nOn ? <R key={kv} x={bx(B, i) - 0.06} y={by(B, Math.log10(SWEEP_PCA[kv])) - 0.06} w={0.12} h={0.12} color={C.vio} z={0.11} /> : null; })}
        </Axes>
        {nOn >= 3 && <Label position={[-4.9, -1.78, 0.2]} size={0.11} color={C.vio} anchorX="left">purple squares: PCA with k axes</Label>}
        <StepCard position={CARD} tone="teal" title="how wide should the code be?" times={[0.6, 1.5, 2.6, 4.5, 6.2]} rows={[
          <>{'k = 1: loss '}{sp(C.red, f4(SWEEP[0].mse))}</>, <>{'k = 2: loss '}{sp(C.org, f4(SWEEP[1].mse))}{' (PCA: '}{f4(SWEEP_PCA[2])}{')'}</>,
          <>{'k = 4: '}{sp(C.org, f4(SWEEP[3].mse))}</>, <>{'k = 16: '}{sp(C.grn, f4(SWEEP[6].mse))}</>,
          'steep at first, flat after: a few numbers carry the picture']} />
      </group>
    );
  }
  const cell = 0.1, ox = -3.3, oy = -1.4;
  return (
    <group>
      <R x={ox - 0.03} y={oy - 0.03} w={25 * cell + 0.06} h={25 * cell + 0.06} color="#cbd5e1" z={0.01} />
      <R x={ox} y={oy} w={25 * cell} h={25 * cell} color="#f8fafc" z={0.02} />
      {Array.from({ length: 25 }, (_, i) => <R key={i} x={ox + i * cell} y={oy + (24 - i) * cell} w={cell} h={cell} color={C.org} opacity={T(t, 0.4 + i * 0.1, 0.7 + i * 0.1)} z={0.05} />)}
      <Label position={[ox + 1.25, oy - 0.2, 0.1]} size={0.12} color={C.slate}>encoder weights: output pixel j copies input pixel j</Label>
      <Label position={[ox + 1.25, oy + 2.75, 0.1]} size={0.13} color="#334155">k = 25: the code is as big as the image</Label>
      <StepCard position={CARD} tone="teal" title="when the code is not smaller" times={[0.6, 2.0, 3.4, 4.8]} rows={[
        'k = 25 can simply copy', <>{'loss 0, and nothing is learned'}</>, <>{'k = 16 already reaches '}{sp(C.grn, f4(SWEEP[6].mse))}</>, 'rule: squeeze below the input size']} />
    </group>
  );
}
export function BottleneckMovie() {
  return (
    <Movie<BnK> order={['hand', 'knob', 'copy']} dur={{ hand: 8, knob: 8, copy: 6.4 }}
      cap={{ hand: '1 · One image through a code of 1, then 2 numbers', knob: '2 · Seven code sizes, seven rebuilt pictures', copy: '3 · A code as wide as the image just copies' }}
      names={{ hand: '1 one image', knob: '2 the knob', copy: '3 too wide' }} render={(k) => <BnScene k={k} />} />
  );
}

/* ================= 6. denoising ================= */
type DnK = 'hand' | 'gallery' | 'bars';
function DnScene({ k }: { k: DnK }) {
  const t = useSceneTime();
  const H = DAE_HAND;
  if (k === 'hand') {
    const st = [0.4, 1.4, 2.8, 4.6, 6.2, 7.2];
    const n = t < st[1] ? 0 : Math.min(4, 1 + Math.floor((t - st[1]) / 0.7)), mk = H.shown.slice(0, n);
    return (
      <group>
        {ttl(-3.9, 1.95, 'clean x')}
        <Grid x={-4.9} y={-0.5} cell={0.4} v={H.clean} nums={H.shown} ns={0.085} frame={kk(KIND[DAE_SHOW[H.i]])} marks={mk} show={t >= st[0] ? 1 : 0} />
        {ttl(-1.85, 1.95, 'noisy x̃ = x + noise')}
        <Grid x={-2.85} y={-0.5} cell={0.4} v={H.noisy} nums={H.shown} ns={0.085} frame="#dc2626" marks={mk} show={t >= st[1] ? 1 : 0} />
        {ttl(0.2, 1.95, 'network output')}
        <Grid x={-0.8} y={-0.5} cell={0.4} v={H.out} nums={H.shown} ns={0.085} frame="#16a34a" marks={mk} show={t >= st[3] ? 1 : 0} />
        <StepCard position={CARD} tone="teal" title="noise in, clean target" times={[0.4, 1.4, 2.1, 2.8, 3.5, 4.6, 6.2, 7.2]} rows={[
          'every pixel gets noise; 4 shown:',
          ...H.shown.map((i) => <>{`p${i + 1}: ${f2(H.clean[i])} ${H.nz[i] < 0 ? '−' : '+'} ${Math.abs(H.nz[i]).toFixed(2)} = `}{sp(C.red, f2(H.noisy[i]))}{' → '}{sp(C.grn, f2(H.out[i]))}</>),
          <>{'error vs CLEAN: '}{sp(C.red, f4(H.mseIn))}{' → '}{sp(C.grn, f4(H.mseOut))}</>, 'it never sees the clean image as input']} />
      </group>
    );
  }
  if (k === 'gallery') {
    const rows: [string, number[][], string][] = [['clean', DAE_SHOW.map((i) => TRAIN[i]), '#64748b'], ['noisy input', DAE.noisy, '#dc2626'], ['plain AE', DAE.plain, '#d97706'], ['denoising AE', DAE.dae, '#16a34a']];
    const nOn = Math.floor(T(t, 0.4, 5.6) * 8 + 0.99);
    return (
      <group>
        {rows.map(([nm, imgs, col], r) => (
          <group key={nm}>
            <Label position={[-4.95, 1.4 - r * 0.78, 0.1]} size={0.115} color={col} anchorX="left">{nm}</Label>
            {imgs.map((im, j) => <Grid key={j} x={-3.45 + j * 0.55} y={1.15 - r * 0.78} cell={0.09} v={im} frame={col} show={j < nOn ? 1 : 0} />)}
          </group>
        ))}
        <StepCard position={CARD} tone="teal" title="eight test images" times={[0.8, 2.0, 3.2, 4.4, 6.0]} rows={[
          'row 1: the clean image', <>{'row 2: add noise (sd '}{f2(0.35)}{')'}</>, 'row 3: a plain autoencoder passes noise on', 'row 4: the denoising one draws a clean glyph', 'it learned what an image looks like']} />
      </group>
    );
  }
  const bars: [string, number, string][] = [['noisy input', DAE.evIn, C.red], ['plain AE output', DAE.evPlain, C.amb], ['denoising AE output', DAE.evDae, C.grn]];
  const u = T(t, 3.0, 5.4), mx = 0.14;
  return (
    <group>
      <Grid x={-4.9} y={0.45} cell={0.2} v={DAE.noisy[0]} frame="#dc2626" show={T(t, 0.3, 0.6) > 0 ? 1 : 0} />
      <Label position={[-4.4, 0.25, 0.1]} size={0.11} color={C.red}>noisy input</Label>
      {t > 1.0 && <Arrow a={[-3.8, 0.95]} b={[-3.5, 0.95]} color={C.slate} />}
      {t > 1.0 && <R x={-3.4} y={0.65} w={1.2} h={0.6} color="#dbeafe" z={0.05} />}
      {t > 1.0 && <Label position={[-2.8, 0.95, 0.1]} size={0.12} color={FNT}>autoencoder</Label>}
      {t > 1.6 && <Arrow a={[-2.1, 0.95]} b={[-1.8, 0.95]} color={C.slate} />}
      {t > 1.6 && <Grid x={-1.7} y={0.45} cell={0.2} v={DAE.dae[0]} frame="#16a34a" />}
      {t > 1.6 && <Label position={[-1.2, 0.25, 0.1]} size={0.11} color={C.grn}>output</Label>}
      {t > 2.2 && <Label position={[-0.35, 0.95, 0.1]} size={0.12} color={FNT}>vs</Label>}
      {t > 2.2 && <Grid x={-0.1} y={0.45} cell={0.2} v={TRAIN[DAE_SHOW[0]]} frame={kk(KIND[DAE_SHOW[0]])} />}
      {t > 2.2 && <Label position={[0.4, 0.25, 0.1]} size={0.11} color={FNT}>CLEAN image</Label>}
      {bars.map(([nm, v, col], i) => (
        <group key={nm}>
          <Label position={[-4.9, -0.45 - i * 0.45, 0.1]} size={0.12} color={FNT} anchorX="left">{nm}</Label>
          <R x={-2.6} y={-0.55 - i * 0.45} w={(v / mx) * 3.2 * u} h={0.26} color={col} z={0.05} />
          {u > 0.99 && <Label position={[-2.5 + (v / mx) * 3.2, -0.42 - i * 0.45, 0.1]} size={0.12} color={FNT} anchorX="left">{f4(v)}</Label>}
        </group>
      ))}
      <StepCard position={CARD} tone="teal" title="error against the clean image" times={[0.6, 2.4, 3.4, 4.4, 5.4]} rows={[
        'training pairs: noisy in, clean out', 'average over 400 fresh noisy images:', <>{'noisy input '}{sp(C.red, f4(DAE.evIn))}</>, <>{'plain AE '}{sp(C.amb, f4(DAE.evPlain))}</>,
        <>{'denoising AE '}{sp(C.grn, f4(DAE.evDae))}</>]} />
    </group>
  );
}
export function DenoiseMovie() {
  return (
    <Movie<DnK> order={['hand', 'gallery', 'bars']} dur={{ hand: 8.6, gallery: 7.4, bars: 7.2 }}
      cap={{ hand: '1 · Noise added to one image, the clean one asked for', gallery: '2 · Eight test images, four rows', bars: '3 · Measured on 400 fresh noisy images' }}
      names={{ hand: '1 one image', gallery: '2 gallery', bars: '3 the numbers' }} render={(k) => <DnScene k={k} />} />
  );
}

/* ================= 7. sparse autoencoder ================= */
type SpK = 'hand' | 'activity' | 'features';
function SpScene({ k }: { k: SpK }) {
  const t = useSceneTime();
  const SH = SPARSE_HAND;
  if (k === 'hand') {
    const B1: Bx = { x0: -4.9, y0: -1.2, w: 2.8, h: 2.4, xr: [0, 12], yr: [0, 1.3] }, B2: Bx = { ...B1, x0: -1.8 };
    const u = T(t, 0.6, 2.4), u2 = T(t, 3.4, 5.0);
    const bars = (B: Bx, h: number[], uu: number, col: string) => h.map((v, i) => <R key={i} x={bx(B, i) + 0.03} y={B.y0} w={B.w / 12 - 0.06} h={Math.min(1.3, v) / 1.3 * B.h * uu} color={v > 0.05 ? col : '#cbd5e1'} z={0.05} />);
    return (
      <group>
        <Axes b={B1} title={`plain: ${SH.dense.h.filter((v) => v > 0.05).length} units fire`} xl="hidden unit 1 … 12" yl="activation" xt={[]} yt={[0, 0.5, 1]}>{bars(B1, SH.dense.h, u, C.blu)}</Axes>
        <Axes b={B2} title={`sparse: ${SH.sparse.h.filter((v) => v > 0.05).length} unit fires`} xl="hidden unit 1 … 12" xt={[]} yt={[]}>{bars(B2, SH.sparse.h, u2, C.org)}</Axes>
        <StepCard position={CARD} tone="violet" title="the sparse loss" times={[0.6, 2.4, 3.4, 5.0, 6.0, 7.0]} rows={[
          <>{'one image, hidden units h (12 numbers)'}</>, <>{'plain: Σ|h| = '}{sp(C.blu, f2(SH.dense.l1))}{`, λ·Σ = ${f4(SH.dense.l1 * SH.sparse.lam)}`}</>,
          <>{'sparse: Σ|h| = '}{sp(C.org, f2(SH.sparse.l1))}{`, λ·Σ = ${f4(SH.sparse.pen)}`}</>, <>{'λ = '}{SH.sparse.lam}{' charges every active unit'}</>,
          <>{'rebuild error stays tiny: '}{f4(SH.sparse.se)}</>, <>{'loss = '}{f4(SH.sparse.se)}{' + '}{f4(SH.sparse.pen)}{' = '}{sp(C.org, f4(SH.sparse.total))}</>]} />
      </group>
    );
  }
  if (k === 'activity') {
    const cw = 0.2, rh = 0.068;
    const draw = (m: typeof SPARSE.dense, ox: number, col: string, ttlx: string) => (
      <group>
        {ttl(ox + 1.2, 1.95, ttlx)}
        {m.h.map((row, i) => row.map((v, j) => (
          <R key={`${i}-${j}`} x={ox + j * cw} y={1.65 - (i + 1) * rh} w={cw - 0.01} h={rh - 0.006} color={v > 0.05 ? col : '#f1f5f9'} opacity={v > 0.05 ? Math.min(1, 0.35 + v * 0.65) * T(t, 0.4 + i * 0.07, 0.8 + i * 0.07) : 1} z={0.05} />
        )))}
      </group>
    );
    return (
      <group>
        {KINDS.map((nm, r) => <R key={nm} x={-5.0} y={1.65 - (r * 8 + 8) * rh} w={0.08} h={8 * rh - 0.006} color={kk(r)} z={0.05} />)}
        {draw(SPARSE.dense, -4.8, C.blu, 'plain: 12 units × 40 images')}
        {draw(SPARSE.sparse, -1.9, C.org, 'sparse: same, with the penalty')}
        <StepCard position={CARD} tone="violet" title="who is awake?" times={[0.6, 1.4, 4.2, 5.2, 6.2]} rows={[
          'each row: one image, each column: one unit', <>{'plain: '}{sp(C.blu, f1(SPARSE.dense.active))}{' of 12 units active per image'}</>,
          <>{'sparse: '}{sp(C.org, f2(SPARSE.sparse.active))}{' of 12 per image'}</>, <>{'rebuild error: '}{f4(SPARSE.dense.mse)}{' vs '}{f4(SPARSE.sparse.mse)}</>, 'a few units switch on, the rest stay quiet']} />
      </group>
    );
  }
  const nOn = Math.floor(T(t, 0.4, 5.0) * 12 + 0.99);
  return (
    <group>
      {SPARSE_UNITS.map((u, j) => {
        const cx = -4.9 + (j % 6) * 0.95, cy = 0.55 - Math.floor(j / 6) * 1.55;
        return j < nOn && (
          <group key={j}>
            <Grid x={cx} y={cy} cell={0.15} v={SPARSE.sparse.dec[j]} mode="diff" m={0.8} frame={u.used ? kk(u.kind) : '#e2e8f0'} />
            <Label position={[cx + 0.38, cy - 0.15, 0.1]} size={0.1} color={u.used ? kk(u.kind) : C.slate}>{`unit ${j + 1}`}</Label>
            <Label position={[cx + 0.38, cy - 0.3, 0.1]} size={0.1} color={u.used ? kk(u.kind) : C.slate}>{u.used ? KINDS[u.kind] : 'unused'}</Label>
          </group>
        );
      })}
      {ttl(-1.9, 1.7, 'what each hidden unit writes (its decoder weights)')}
      <StepCard position={CARD} tone="violet" title="units become features" times={[0.6, 2.0, 3.4, 5.0]} rows={[
        'a unit that fires = its picture is added', <>{SPARSE_UNITS.filter((u) => u.used).length}{' of 12 units are used, one per kind'}</>, 'each feature is a whole concept: a bar, a ring …',
        'same idea finds features inside language models']} />
    </group>
  );
}
export function SparseMovie() {
  return (
    <Movie<SpK> order={['hand', 'activity', 'features']} dur={{ hand: 8, activity: 7.4, features: 6.8 }}
      cap={{ hand: '1 · The penalty on one image’s hidden units', activity: '2 · Forty images, twelve units: who is awake', features: '3 · What each unit has learned to draw' }}
      names={{ hand: '1 one image', activity: '2 activity', features: '3 features' }} render={(k) => <SpScene k={k} />} />
  );
}

/* ================= 8. anomaly detection ================= */
type AnK = 'hand' | 'scores' | 'odd';
function AnScene({ k }: { k: AnK }) {
  const t = useSceneTime();
  if (k === 'hand') {
    const a = HAND_IMG, b = N, ea = IMG_ERR[a], eb = IMG_ERR[b];
    const rows = [[a, 'a normal image: a bar down', ea, 0.6], [b, 'an odd glyph the network never saw: a plus', eb, -1.5]] as const;
    const px2 = ALL[b].map((v, i) => (MAIN.recon[b][i] - v) ** 2), top = px2.map((_, i) => i).sort((p, q) => px2[q] - px2[p])[0];
    return (
      <group>
        {rows.map(([i, nm, e, y], r) => {
          const on = t >= 0.4 + r * 3.0;
          return (
            <group key={nm}>
              {ttl(-2.6, y + 1.5, nm as string)}
              <Grid x={-4.9} y={y} cell={0.26} v={ALL[i]} frame={i < N ? kk(KIND[i]) : '#dc2626'} show={on ? 1 : 0} />
              <Grid x={-3.3} y={y} cell={0.26} v={MAIN.recon[i]} frame="#2563eb" show={t >= 1.2 + r * 3.0 ? 1 : 0} />
              <Grid x={-1.7} y={y} cell={0.26} v={ALL[i].map((v, p) => (MAIN.recon[i][p] - v) ** 2)} mode="diff" m={0.6} frame="#fca5a5" show={t >= 2.0 + r * 3.0 ? 1 : 0} />
              {t >= 2.6 + r * 3.0 && <Label position={[-0.2, y + 0.65, 0.1]} size={0.13} color={i < N ? C.grn : C.red} anchorX="left">{`loss ${f4(e as number)}`}</Label>}
            </group>
          );
        })}
        <StepCard position={CARD} tone="rose" title="a score from the loss" times={[0.8, 2.6, 3.8, 5.8, 6.6, 7.6]} rows={[
          <>{'normal image: loss '}{sp(C.grn, f4(ea))}</>, 'rebuilt almost perfectly', <>{`plus: pixel ${top + 1} alone gives (${f2(MAIN.recon[b][top])} − ${f2(ALL[b][top])})² = `}{sp(C.red, f3(px2[top]))}</>,
          <>{'plus: loss '}{sp(C.red, f4(eb))}{`  (${Math.round(eb / ea)}× larger)`}</>, <>{'threshold '}{THR}{': normal passes'}</>, 'plus is flagged as an anomaly']} />
      </group>
    );
  }
  if (k === 'scores') {
    const B: Bx = { x0: -4.9, y0: -1.4, w: 6.0, h: 2.9, xr: [0, 45], yr: [-4, 0] };
    const u = T(t, 0.4, 3.4), lgv = (e: number) => Math.max(-4, Math.log10(e));
    return (
      <group>
        <Axes b={B} title="loss of every image (log scale)" yl="loss" xt={[]} yt={[[-4, '1e-4'], [-3, '0.001'], [-2, '0.01'], [-1, '0.1'], [0, '1']]}>
          {IMG_ERR.map((e, i) => <R key={i} x={bx(B, i) + 0.02} y={B.y0} w={B.w / 45 - 0.04} h={((lgv(e) + 4) / 4) * B.h * u} color={i < N ? kk(KIND[i]) : '#dc2626'} opacity={0.9} z={0.05} />)}
          {t > 3.8 && <Seg a={[B.x0, by(B, Math.log10(THR))]} b={[B.x0 + B.w, by(B, Math.log10(THR))]} color={C.ink} dashed width={2.2} z={0.09} />}
          {t > 3.8 && <Label position={[B.x0 + 0.1, by(B, Math.log10(THR)) + 0.13, 0.2]} size={0.12} color={C.ink} anchorX="left">{`threshold ${THR}`}</Label>}
          {t > 4.4 && <Label position={[bx(B, N - 0.5), by(B, -0.45), 0.2]} size={0.11} color={C.red} anchorX="right">{`odd glyphs, left to right: ${ODD_NAMES.join(', ')}`}</Label>}
        </Axes>
        <Label position={[bx(B, 20), B.y0 - 0.2, 0.1]} size={0.11} color={C.slate}>40 training images (coloured by kind)</Label>
        <Label position={[bx(B, 42.5), B.y0 - 0.2, 0.1]} size={0.11} color={C.red}>5 odd</Label>
        <StepCard position={CARD} tone="rose" title="pick a threshold" times={[0.6, 3.6, 4.6, 5.6]} rows={[
          <>{'40 normal: all below '}{sp(C.grn, f4(ERR_TRAIN_MAX))}</>, <>{'5 odd: from '}{sp(C.red, f3(Math.min(...ERR_ODD)))}{' to '}{sp(C.red, f3(Math.max(...ERR_ODD)))}</>,
          <>{'threshold '}{THR}{' splits them'}</>, <>{'5 of 5 odd flagged, 0 of 40 normal'}</>]} />
      </group>
    );
  }
  const col = (i: number) => -4.1 + i * 1.0;
  return (
    <group>
      {ODD_NAMES.map((nm, i) => (
        <group key={nm}>
          <Label position={[col(i) + 0.42, 1.85, 0.1]} size={0.12} color={C.red}>{nm}</Label>
          <Grid x={col(i)} y={0.75} cell={0.17} v={ALL[N + i]} frame="#dc2626" show={T(t, 0.4 + i * 0.3, 0.7 + i * 0.3) > 0 ? 1 : 0} />
          <Grid x={col(i)} y={-0.35} cell={0.17} v={MAIN.recon[N + i]} frame="#2563eb" show={t > 2.2 + i * 0.3 ? 1 : 0} />
          <Grid x={col(i)} y={-1.45} cell={0.17} v={ALL[N + i].map((v, p) => (MAIN.recon[N + i][p] - v) ** 2)} mode="diff" m={0.6} frame="#fca5a5" show={t > 4.0 + i * 0.3 ? 1 : 0} />
          {t > 4.6 + i * 0.3 && <Label position={[col(i) + 0.42, -1.62, 0.1]} size={0.11} color={C.red}>{f3(ERR_ODD[i])}</Label>}
        </group>
      ))}
      {['input', 'rebuilt', 'error²'].map((s, r) => <Label key={s} position={[-4.95, 1.6 - r * 1.1, 0.1]} size={0.1} color={C.slate} anchorX="left">{s}</Label>)}
      <StepCard position={CARD} tone="rose" title="what the network does with odd glyphs" times={[0.6, 2.4, 4.2, 5.8]} rows={[
        'row 1: glyphs from outside the training set', 'row 2: it redraws them as a glyph it knows', 'row 3: the pixels it got wrong light up', 'a normal glyph would be nearly black here']} />
    </group>
  );
}
export function AnomalyMovie() {
  return (
    <Movie<AnK> order={['hand', 'scores', 'odd']} dur={{ hand: 9, scores: 7.4, odd: 7.4 }}
      cap={{ hand: '1 · The loss of a normal image and of an odd one', scores: '2 · All forty-five scores, one threshold', odd: '3 · What the network does with glyphs it never saw' }}
      names={{ hand: '1 two images', scores: '2 scores', odd: '3 odd glyphs' }} render={(k) => <AnScene k={k} />} />
  );
}
