/**
 * Vision-fundamentals story, part 3: augmentation, gradient-orientation features, a classical classifier, evaluation and a
 * recap. Order in each movie: the arithmetic on one example, then the picture, then the general view. Numbers: visfStoryData.ts.
 */
import { Axes, C, CAM, CARD, CycleMovie, Cell, Dot, HBar, Label, Outline, PixGrid, R, Seg, StepCard, bx, by, greyCol, rgbHex, rows, sp, useSceneTime, type Bx } from './VisfKit';
import {
  BLUR_C, EQ_MAP, HSV_OR, M_OPEN, NORM, OPEN_D, OPEN_E, OTSU_BEST, SOB_C, sumM, CENT, CONF, CROP, CUTMIX, FLIP, GRAY, HOG, HOG_LEN, HOG_NORM, HOG_PICK, HOG_TOTAL, HOG_VOTES, IOU, JIT, JIT_CLIPPED, JIT_PIC, METRICS, MIX, ONE, PX, RGB, C5, TEST, TEST_F, TEST_PRED, TRAIN, TRAIN_F, TRAP,
} from './visfStoryData';

const g1 = (v: number) => v.toFixed(1);

/* ================= 9. augmentation ================= */
type AuK = 'hand' | 'jitter' | 'mix';
function AuHand() {
  const t = useSceneTime(), cw = 0.45;
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={GRAY} cw={cw} fill={(v) => greyCol(v)} title="original" size={0.12} hi={[{ r: 1, c: 3, h: 1, w: 1 }]} />
      {t > 1.6 && <PixGrid x={-3.2} y={1.5} m={FLIP} cw={cw} fill={(v) => greyCol(v)} title="flipped left-right" size={0.12} hi={[{ r: 1, c: 0, h: 1, w: 1 }]} />}
      {t > 4.6 && <PixGrid x={-0.9} y={1.5} m={CROP.m} cw={cw} fill={(v) => greyCol(v)} title="crop 3×3" size={0.12} />}
      {t > 4.6 && <Outline x={-5.4} y={1.5 - 4 * cw} w={3 * cw} h={3 * cw} color="#7c3aed" width={3} z={0.14} />}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="move pixels, change nothing else" times={[0.4, 1.6, 3.0, 4.6, 5.8]} rows={rows(
        'flip: column j goes to column 3 − j', <>pixel (1,3) = 91 → pixel (1,0) = {sp(C.vio, String(FLIP[1][0]))}</>, <>row 1: {GRAY[1].join(' ')} → {FLIP[1].join(' ')}</>, <>crop rows 1 to 3, columns 0 to 2: 3×3</>, 'the orange square is still there: label kept')} />
    </group>
  );
}
function AuJitter() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.3} y={1.4} m={RGB.map((r) => r.map(() => 0))} cw={0.55} fill={(_, i, j) => rgbHex(RGB[i][j])} text={() => ''} title="original" />
      {t > 3.4 && <PixGrid x={-2.5} y={1.4} m={RGB.map((r) => r.map(() => 0))} cw={0.55} fill={(_, i, j) => rgbHex(JIT_PIC[i][j])} text={() => ''} title="brightness × 1.3" />}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="brightness × 1.3, one pixel" times={[0.4, 1.4, 2.4, 3.4, 4.8]} rows={rows(
        <>R: 200 × 1.3 = 260 → {sp(C.red, 'clip to 255')}</>, <>G: 120 × 1.3 = {JIT[1]}</>, <>B: 30 × 1.3 = {JIT[2]}</>, <>whole picture: {JIT_CLIPPED} values clipped at 255</>, 'clipping loses information')} />
    </group>
  );
}
function AuMix() {
  const t = useSceneTime(), a = [200, 120, 30], b = [30, 90, 170];
  return (
    <group>
      <Cell x={-5.2} y={0.4} w={1.0} h={1.0} fill={rgbHex(a)} /><Label position={[-4.7, 1.65, 0.1]} size={0.13} color={C.ink}>0.7 × orange</Label>
      <Cell x={-3.7} y={0.4} w={1.0} h={1.0} fill={rgbHex(b)} /><Label position={[-3.2, 1.65, 0.1]} size={0.13} color={C.ink}>0.3 × blue</Label>
      {t > 3.2 && <Cell x={-2.2} y={0.4} w={1.0} h={1.0} fill={rgbHex(MIX.out)} />}{t > 3.2 && <Label position={[-1.7, 1.65, 0.1]} size={0.13} color={C.ink}>mixed pixel</Label>}
      {t > 5.4 && Array.from({ length: 64 }, (_, k) => { const i = Math.floor(k / 8), j = k % 8, inP = i >= 2 && i < 6 && j >= 2 && j < 6; return <Cell key={k} x={-5.2 + j * 0.3} y={-0.4 - (i + 1) * 0.3 + 0.0} w={0.3} h={0.3} fill={inP ? '#2563eb' : '#fb923c'} />; })}
      {t > 5.4 && <Label position={[-1.3, -1.7, 0.1]} size={0.12} color={C.slate} anchorX="left">CutMix: 4×4 patch of 8×8</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="mixup and CutMix" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.6]} rows={rows(
        <>R: 0.7×200 + 0.3×30 = {sp(C.vio, String(MIX.out[0]))}</>, <>G: 0.7×120 + 0.3×90 = {sp(C.vio, String(MIX.out[1]))}</>, <>B: 0.7×30 + 0.3×170 = {sp(C.vio, String(MIX.out[2]))}</>, 'label: 0.7 orange, 0.3 blue',
        <>CutMix: patch 16 of 64 pixels</>, <>labels {CUTMIX.lam} and {1 - CUTMIX.lam}</>)} />
    </group>
  );
}
export function AugMovie() {
  return (
    <CycleMovie<AuK> keys={['hand', 'jitter', 'mix']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : k === 'jitter' ? 7.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 flip and crop' : k === 'jitter' ? '2 colour jitter' : '3 mixing two pictures')}
      cap={(k) => (k === 'hand' ? '1 · The exact pixels that move' : k === 'jitter' ? '2 · Multiply, then clip to 255' : '3 · Blend pixels and blend labels in the same ratio')}
      render={(k) => (k === 'hand' ? <AuHand /> : k === 'jitter' ? <AuJitter /> : <AuMix />)} />
  );
}

/* ================= 10. gradient-orientation features ================= */
type HgK = 'hand' | 'hist' | 'norm';
const BIN_N = ['0° (vertical edge)', '45°', '90° (horizontal edge)', '135°'];
function HgHand() {
  const t = useSceneTime(), v = HOG_VOTES[HOG_PICK], r = 1 + Math.floor(HOG_PICK / 3), c = 1 + (HOG_PICK % 3);
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={C5} cw={0.55} fill={(x) => greyCol(x)} title="a corner: 10, 100, 200" size={0.14} hi={[{ r: r - 1, c: c - 1, h: 3, w: 3 }]} />
      {t > 5.4 && <Label position={[-5.4, -1.65, 0.1]} size={0.14} color={C.ink} anchorX="left">{`this pixel adds ${g1(v.mag)} to the ${BIN_N[v.bin]} bin`}</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="one pixel votes" times={[0.4, 1.6, 2.8, 4.0, 5.4]} rows={rows(
        <>Sobel here: Gx = {v.gx}, Gy = {v.gy}</>, <>strength √({v.gx}² + {v.gy}²) = {sp(C.org, g1(v.mag))}</>, <>angle atan2({v.gy}, {v.gx}) = {sp(C.org, `${v.ang}°`)}</>, 'bins: 0°, 45°, 90°, 135° (sign ignored)', <>nearest bin: {sp(C.vio, `${v.bin * 45}°`)}, weight {g1(v.mag)}</>)} />
    </group>
  );
}
function HgHist() {
  const t = useSceneTime(), n = Math.min(9, Math.floor(Math.max(0, t - 0.4) / 0.55) + 1), tot = [0, 1, 2, 3].map((b) => HOG_VOTES.slice(0, n).filter((x) => x.bin === b).reduce((s, x) => s + x.mag, 0));
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={C5} cw={0.4} fill={(x) => greyCol(x)} title="the nine pixels vote in turn" size={0.1} hi={[{ r: Math.floor((n - 1) / 3), c: (n - 1) % 3, h: 3, w: 3 }]} />
      {[0, 1, 2, 3].map((b) => <HBar key={b} x={-2.3} y={1.3 - b * 0.45} w={2.4} h={0.3} v={tot[b]} max={2200} color={C.vio} label={`${b * 45}°`} text={g1(tot[b])} />)}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="add up the votes" times={[0.4, 3.0, 6.0]} rows={rows('each pixel adds its strength to a bin', <>at the end: ({HOG.map(g1).join(', ')})</>, <>total {g1(HOG_TOTAL)} = the nine strengths</>)} />
    </group>
  );
}
function HgNorm() {
  const t = useSceneTime();
  return (
    <group>
      {HOG.map((h, b) => <HBar key={b} x={-4.4} y={1.4 - b * 0.5} w={2.0} h={0.32} v={h} max={2200} color="#94a3b8" label={`${b * 45}°`} text={g1(h)} />)}
      {t > 2.8 && HOG_NORM.map((h, b) => <HBar key={b} x={-1.2} y={1.4 - b * 0.5} w={1.2} h={0.32} v={h} max={1} color={C.vio} text={h.toFixed(3)} />)}
      {t > 2.8 && <Label position={[-0.6, 1.95, 0.1]} size={0.13} color={C.vio}>divided by length</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="make it comparable" times={[0.4, 2.4, 4.0, 5.4]} rows={rows('length = square each, add, take the root', <>= {sp(C.vio, g1(HOG_LEN))}</>, <>each bin ÷ {g1(HOG_LEN)} → ({HOG_NORM.join(', ')})</>, '25 pixels became 4 numbers; real HOG uses many cells')} />
    </group>
  );
}
export function HogMovie() {
  return (
    <CycleMovie<HgK> keys={['hand', 'hist', 'norm']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : k === 'hist' ? 7.5 : 7.0)}
      name={(k) => (k === 'hand' ? '1 one pixel votes' : k === 'hist' ? '2 the histogram' : '3 normalise it')}
      cap={(k) => (k === 'hand' ? '1 · Gradient direction picks a bin, strength is the vote' : k === 'hist' ? '2 · Nine votes become four numbers' : '3 · Divide by the length so brightness does not matter')}
      render={(k) => (k === 'hand' ? <HgHand /> : k === 'hist' ? <HgHist /> : <HgNorm />)} />
  );
}

/* ================= 11. classifier ================= */
type PlK = 'hand' | 'plot' | 'flow';
function PlHand() {
  const t = useSceneTime(), f = ONE.f, c0 = CENT[0], c1 = CENT[1];
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={ONE.img} cw={0.55} fill={(v) => greyCol(v)} title="a new noisy bar image (seeded toy)" size={0.12} />
      {t > 2.0 && <Label position={[-1.6, 1.0, 0.1]} size={0.15} color={C.ink} anchorX="left">{`features (${g1(f[0])}, ${g1(f[1])})`}</Label>}
      {t > 5.0 && <Label position={[-1.6, 0.5, 0.1]} size={0.15} color={ONE.dV < ONE.dH ? C.grn : C.red} anchorX="left">{`nearer to the ${ONE.dV < ONE.dH ? 'vertical' : 'horizontal'} class`}</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="nearest centroid" times={[0.4, 2.0, 3.2, 4.2, 5.0]} rows={rows(
        <>feature 1: mean |Gx| = {sp(C.blu, g1(f[0]))}</>, <>feature 2: mean |Gy| = {sp(C.blu, g1(f[1]))}</>, <>vertical centroid ({g1(c0[0])}, {g1(c0[1])})</>, <>d = √(({g1(f[0])}−{g1(c0[0])})² + ({g1(f[1])}−{g1(c0[1])})²) = {sp(C.grn, g1(ONE.dV))}</>, <>horizontal centroid ({g1(c1[0])}, {g1(c1[1])}): d = {g1(ONE.dH)}</>)} />
    </group>
  );
}
const B6: Bx = { x0: -5.3, y0: -1.7, w: 5.6, h: 3.4, xr: [0, 600], yr: [0, 700] };
function PlPlot() {
  const t = useSceneTime(), c0 = CENT[0], c1 = CENT[1], mx = (c0[0] + c1[0]) / 2, my = (c0[1] + c1[1]) / 2, dx = c1[0] - c0[0], dy = c1[1] - c0[1];
  const yAt = (x: number) => my - ((x - mx) * dx) / dy;
  return (
    <group>
      <Axes b={B6} title="two features per image" xl="mean |Gx| (vertical edges)" yl="mean |Gy|" xt={[0, 200, 400, 600]} yt={[0, 200, 400, 600]} ts={0.12}>
        {TRAIN.map((b, i) => <Dot key={i} p={[bx(B6, TRAIN_F[i][0]), by(B6, TRAIN_F[i][1])]} r={0.09} color={b.cls === 'V' ? C.blu : C.org} />)}
        {t > 1.6 && CENT.map((c, k) => <Dot key={k} p={[bx(B6, c[0]), by(B6, c[1])]} r={0.17} color={k ? '#9a3412' : '#1e3a8a'} z={0.12} />)}
        {t > 3.2 && <Seg a={[bx(B6, 0), by(B6, Math.max(0, Math.min(700, yAt(0))))]} b={[bx(B6, 600), by(B6, Math.max(0, Math.min(700, yAt(600))))]} color={C.slate} width={2} dashed />}
        {t > 4.8 && TEST.map((b, i) => <Dot key={i} p={[bx(B6, TEST_F[i][0]), by(B6, TEST_F[i][1])]} r={0.07} color={b.cls === 'V' ? '#60a5fa' : '#fb923c'} z={0.14} />)}
        {t > 4.8 && TEST.map((b, i) => (TEST_PRED[i] !== b.cls ? <Dot key={`x${i}`} p={[bx(B6, TEST_F[i][0]), by(B6, TEST_F[i][1])]} r={0.16} color="#fca5a5" z={0.13} /> : null))}
      </Axes>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="train, then test" times={[0.4, 1.8, 3.2, 4.8, 6.0]} rows={rows(<>6 training images (3 + 3)</>, <>centroid = mean: ({TRAIN_F.slice(0, 3).map((f) => f[0]).join(' + ')})/3 = {sp(C.blu, g1(CENT[0][0]))}</>, 'dashed line: equal distance to both', <>12 test images, red rings = {TEST.filter((b, i) => TEST_PRED[i] !== b.cls).length} wrong</>, 'blue = vertical bar, orange = horizontal')} />
    </group>
  );
}
const STAGES = [['pixels', '5×5 numbers'], ['clean', 'scale, blur'], ['features', 'Sobel means'], ['classifier', 'centroids'], ['label', 'V or H']];
function PlFlow() {
  const t = useSceneTime();
  return (
    <group>
      {STAGES.map(([a, b], k) => t > 0.4 + k * 0.9 && (
        <group key={a}>
          <R x={-5.3 + k * 1.45} y={0.5} w={1.3} h={0.95} color={k === 2 || k === 3 ? '#ccfbf1' : '#f1f5f9'} />
          <Outline x={-5.3 + k * 1.45} y={0.5} w={1.3} h={0.95} color="#94a3b8" width={1.5} z={0.08} />
          <Label position={[-4.65 + k * 1.45, 1.1, 0.1]} size={0.15} color={C.ink}>{a}</Label><Label position={[-4.65 + k * 1.45, 0.78, 0.1]} size={0.1} color={C.slate}>{b}</Label>
          {k < 4 && <Seg a={[-4.0 + k * 1.45, 0.97]} b={[-3.95 + k * 1.45 + 0.1, 0.97]} color="#64748b" width={2} />}
        </group>
      ))}
      {t > 5.4 && <Label position={[-2.4, -0.5, 0.1]} size={0.14} color={C.vio}>a CNN learns the clean-up, features and classifier together</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="the classical pipeline" times={[0.4, 1.8, 3.6, 5.4]} rows={rows('each stage is designed by hand', 'only the last one is trained', 'works with few images, tiny hardware', 'for the learned version: CNN lesson')} />
    </group>
  );
}
export function PipeMovie() {
  return (
    <CycleMovie<PlK> keys={['hand', 'plot', 'flow']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : k === 'plot' ? 8.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 classify one image' : k === 'plot' ? '2 the feature plane' : '3 the whole pipeline')}
      cap={(k) => (k === 'hand' ? '1 · Two features, two distances, pick the nearer' : k === 'plot' ? '2 · Each image is a point; the line splits the plane' : '3 · Clean, describe, decide')}
      render={(k) => (k === 'hand' ? <PlHand /> : k === 'plot' ? <PlPlot /> : <PlFlow />)} />
  );
}

/* ================= 12. evaluation ================= */
type EvK = 'hand' | 'trap' | 'iou';
function EvHand() {
  const t = useSceneTime(), m = METRICS, c = CONF;
  const cell = (x: number, y: number, v: number, lab: string, col: string, show: boolean) => show && <Cell x={x} y={y} w={1.3} h={0.9} fill={col} text={`${lab} ${v}`} size={0.17} />;
  return (
    <group>
      <Label position={[-3.6, 2.0, 0.1]} size={0.13} color={C.slate}>says V</Label><Label position={[-2.3, 2.0, 0.1]} size={0.13} color={C.slate}>says H</Label>
      <Label position={[-5.3, 1.1, 0.1]} size={0.13} color={C.slate} anchorX="right">truth V</Label><Label position={[-5.3, 0.2, 0.1]} size={0.13} color={C.slate} anchorX="right">truth H</Label>
      {cell(-4.25, 0.65, c.tp, 'TP', '#bbf7d0', t > 0.8)}{cell(-2.95, 0.65, c.fn, 'FN', '#fecaca', t > 1.8)}{cell(-4.25, -0.25, c.fp, 'FP', '#fecaca', t > 2.8)}{cell(-2.95, -0.25, c.tn, 'TN', '#bbf7d0', t > 3.8)}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="12 test images, V = positive" times={[0.8, 3.8, 4.8, 5.8, 6.8]} rows={rows(
        <>TP {c.tp}, FN {c.fn}, FP {c.fp}, TN {c.tn}</>, <>accuracy ({c.tp} + {c.tn})/12 = {sp(C.blu, String(m.acc))}</>, <>precision {c.tp}/({c.tp} + {c.fp}) = {sp(C.grn, String(m.prec))}</>, <>recall {c.tp}/({c.tp} + {c.fn}) = {sp(C.org, String(m.rec))}</>, <>F1 = 2×{m.prec}×{m.rec}/({m.prec} + {m.rec}) = {sp(C.vio, String(m.f1))}</>)} />
    </group>
  );
}
function EvTrap() {
  const t = useSceneTime(), z = TRAP;
  const row = (y: number, lab: string, a: number, p: number, r: number) => (
    <group>
      <Label position={[-5.3, y + 0.6, 0.1]} size={0.14} color={C.ink} anchorX="left">{lab}</Label>
      <HBar x={-4.0} y={y + 0.2} w={2.6} h={0.2} v={a} max={1} color={C.blu} label="accuracy" text={a.toFixed(3)} />
      <HBar x={-4.0} y={y - 0.08} w={2.6} h={0.2} v={p} max={1} color={C.grn} label="precision" text={p.toFixed(3)} />
      <HBar x={-4.0} y={y - 0.36} w={2.6} h={0.2} v={r} max={1} color={C.org} label="recall" text={r.toFixed(3)} />
    </group>
  );
  return (
    <group>
      {t > 0.4 && row(1.2, 'always say "no": 95 negatives, 5 positives', z.accAlways, 0, z.recAlways)}
      {t > 3.6 && row(-0.5, `a real model: TP ${z.tp}, FN ${z.fn}, FP ${z.fp}, TN 92`, z.accGood, z.precGood, z.recGood)}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="accuracy can lie" times={[0.4, 1.8, 3.6, 5.2]} rows={rows(<>always "no": 95/100 = {sp(C.red, '0.95')}</>, <>but recall = 0/5 = {sp(C.red, '0')}</>, <>real model: ({z.tp} + 92)/100 = {z.accGood}</>, <>recall {z.tp}/5 = {z.recGood}, precision {z.tp}/7 = {z.precGood}</>)} />
    </group>
  );
}
function EvIou() {
  const t = useSceneTime(), u = 0.55, ox = -5.0, oy = -1.6, A = IOU.A, B = IOU.B;
  const box = (b: number[], col: string) => <Outline x={ox + b[0] * u} y={oy + b[1] * u} w={(b[2] - b[0]) * u} h={(b[3] - b[1]) * u} color={col} width={4} z={0.12} />;
  return (
    <group>
      {box(A, C.blu)}{t > 1.0 && box(B, C.org)}
      {t > 2.4 && <R x={ox + 2 * u} y={oy + 1 * u} w={IOU.iw * u} h={IOU.ih * u} color="#a78bfa" opacity={0.6} z={0.05} />}
      <Label position={[ox + 0.5, oy - 0.2, 0.1]} size={0.13} color={C.blu}>truth box</Label><Label position={[ox + 4.9 * u, oy + 4.4 * u, 0.1]} size={0.13} color={C.org}>predicted box</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="intersection over union" times={[0.4, 1.4, 2.8, 4.2, 5.4]} rows={rows('truth (0,0) to (4,4), predicted (2,1) to (6,5)', <>overlap {IOU.iw} × {IOU.ih} = {sp(C.vio, String(IOU.inter))}</>, <>union 16 + 16 − {IOU.inter} = {IOU.union}</>, <>IoU = {IOU.inter}/{IOU.union} = {sp(C.vio, String(IOU.iou))}</>, 'detectors count a hit above 0.5, say')} />
    </group>
  );
}
export function EvalMovie() {
  return (
    <CycleMovie<EvK> keys={['hand', 'trap', 'iou']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : k === 'trap' ? 7.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 the confusion table' : k === 'trap' ? '2 when accuracy lies' : '3 overlap for boxes')}
      cap={(k) => (k === 'hand' ? '1 · Four counts give every metric' : k === 'trap' ? '2 · A 95% accurate model that finds nothing' : '3 · Intersection over union scores a box')}
      render={(k) => (k === 'hand' ? <EvHand /> : k === 'trap' ? <EvTrap /> : <EvIou />)} />
  );
}

/* ================= 13. recap ================= */
const LADDER: [string, string, string][] = [
  ['pixel (1,2) as numbers', `(${PX.join(', ')})`, '#334155'], ['normalised red', NORM[0].toFixed(3), '#dc2626'], ['hue of the orange', `${HSV_OR.h}°`, '#ea580c'], ['equalised level 3', String(EQ_MAP[3]), '#2563eb'],
  ['box blur of the speck', g1(BLUR_C.box), '#2563eb'], ['Sobel strength, centre', `${SOB_C.mag} at ${SOB_C.ang}°`, '#dc2626'], ['Otsu threshold', String(OTSU_BEST.t), '#16a34a'], ['opening: 10 → 1 → 9', `${sumM(M_OPEN)} → ${sumM(OPEN_E)} → ${sumM(OPEN_D)}`, '#0d9488'],
  ['brightness × 1.3, red', `${JIT[0]} (clipped)`, '#d97706'], ['classifier F1 on 12 images', String(METRICS.f1), '#7c3aed'],
];
export function RecapMovie() {
  return (
    <CycleMovie<'map'> keys={['map']} label="Scene" camera={CAM} dur={() => 10}
      name={() => 'one number per step'} cap={() => 'Every step of this lesson left one number you can recompute'}
      render={() => <RecapScene />} />
  );
}
function RecapScene() {
  const t = useSceneTime();
  return (
    <group>
      {LADDER.map(([a, b, col], i) => t > 0.3 + i * 0.7 && (
        <group key={a}>
          <Label position={[-5.4, 1.85 - i * 0.4, 0.1]} size={0.15} color={C.ink} anchorX="left">{a}</Label>
          <Label position={[-1.4, 1.85 - i * 0.4, 0.1]} size={0.16} color={col} anchorX="left">{b}</Label>
          <Seg a={[-5.4, 1.67 - i * 0.4]} b={[1.3, 1.67 - i * 0.4]} color="#e2e8f0" width={1} />
        </group>
      ))}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="remember" times={[1.0, 3.5, 6.0]} rows={rows('convert, scale, normalise once', 'filters are weighted sums', 'augment only what keeps the label')} />
    </group>
  );
}
