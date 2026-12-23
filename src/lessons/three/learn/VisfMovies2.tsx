/**
 * Vision-fundamentals story, part 2: blur, Sobel edges with hysteresis, Otsu thresholding and morphology. Order in each
 * movie: the arithmetic on one window, then the picture, then the general view. Numbers: visfStoryData.ts.
 */
import { C, CAM, CARD, CycleMovie, Label, PixGrid, StepCard, greyCol, maskCol, rows, sp, useSceneTime, seqCol } from './VisfKit';
import {
  BLUR_C, BOX_OUT, CLOSE_D, CLOSE_E, E5, ERODE_HAND, GAUSS, GAUSS_OUT, GRAY, HYS, HYS_KIND, MED_OUT, M_HOLE, M_OPEN, OPEN_D, OPEN_E, OTSU, OTSU_BEST, OTSU_MASK, SOB_C, SOB_MAG, SPIKE, SX, SY, around, sumM,
} from './visfStoryData';

const g1 = (v: number) => v.toFixed(1);
const win = (r: number, c: number) => [{ r: r - 1, c: c - 1, h: 3, w: 3 }];

/* ================= 5. blur ================= */
type BlK = 'hand' | 'slide' | 'median';
function BlHand() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={SPIKE} cw={0.55} fill={(v) => greyCol(v)} title="5×5 grey, one bright speck" size={0.14} hi={win(2, 2)} />
      {t > 2.0 && <PixGrid x={-1.9} y={1.2} m={GAUSS} cw={0.5} fill={(v) => seqCol(v / 4, '#2563eb')} title="Gaussian weights ÷ 16" size={0.15} />}
      {t > 2.0 && <Label position={[-0.4, -0.7, 0.1]} size={0.12} color={C.slate}>box blur: all nine weights are 1, ÷ 9</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="one output pixel" times={[0.4, 1.6, 3.0, 4.4, 5.6, 6.8]} rows={rows(
        <>window: eight 100s and one 255</>, <>box: 8×100 + 255 = {BLUR_C.boxSum}</>, <>÷ 9 = {sp(C.blu, g1(BLUR_C.box))}</>,
        <>Gaussian: 12×100 + 4×255 = {BLUR_C.gaussSum}</>, <>÷ 16 = {sp(C.org, g1(BLUR_C.gauss))}</>, 'centre counts more, speck stays more')} />
    </group>
  );
}
function BlSlide() {
  const t = useSceneTime(), k = Math.min(8, Math.floor(Math.max(0, t - 0.4) / 0.7)), r = 1 + Math.floor(k / 3), c = 1 + (k % 3);
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={SPIKE} cw={0.55} fill={(v) => greyCol(v)} title="input" size={0.14} hi={win(r, c)} />
      <PixGrid x={-1.9} y={1.5} m={BOX_OUT} cw={0.7} fill={(v) => seqCol((v - 100) / 155, '#2563eb')} title="box blur output" size={0.15} text={(v) => g1(v)} show={(i, j) => i * 3 + j <= k} />
      <Label position={[-2.4, -1.65, 0.1]} size={0.14} color={C.slate}>every window contains the speck, so every output is 117.2</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="slide the window" times={[0.4, 2.0, 4.0]} rows={rows('5 − 3 + 1 = 3 positions per side', 'output is 3×3 without padding', 'the speck is smeared over 9 pixels')} />
    </group>
  );
}
function BlMed() {
  const t = useSceneTime(), m = (x: number, d: number[][], title: string, col: string, show: boolean) => show && <PixGrid x={x} y={1.3} m={d} cw={0.6} fill={(v) => seqCol((v - 100) / 155, col)} title={title} size={0.14} text={(v) => g1(v)} />;
  return (
    <group>
      {m(-5.4, BOX_OUT, 'box', '#2563eb', t > 0.4)}{m(-3.1, GAUSS_OUT, 'Gaussian', '#2563eb', t > 1.8)}{m(-0.8, MED_OUT, 'median', '#16a34a', t > 3.2)}
      <Label position={[-2.4, -0.8, 0.1]} size={0.14} color={C.ink}>the median ignores the speck completely</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="same window, three rules" times={[0.4, 1.8, 3.2, 4.6]} rows={rows(<>box centre: {g1(BLUR_C.box)}</>, <>Gaussian centre: {g1(BLUR_C.gauss)}</>, <>median: sort the 9, take the 5th = {sp(C.grn, String(BLUR_C.median))}</>, 'median for specks, Gaussian for fine noise')} />
    </group>
  );
}
export function BlurMovie() {
  return (
    <CycleMovie<BlK> keys={['hand', 'slide', 'median']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : k === 'slide' ? 7.5 : 6.5)}
      name={(k) => (k === 'hand' ? '1 one window by hand' : k === 'slide' ? '2 slide it over' : '3 box, Gaussian, median')}
      cap={(k) => (k === 'hand' ? '1 · A weighted average of nine pixels' : k === 'slide' ? '2 · The same recipe at every position' : '3 · Different recipes for the same window')}
      render={(k) => (k === 'hand' ? <BlHand /> : k === 'slide' ? <BlSlide /> : <BlMed />)} />
  );
}

/* ================= 6. edges ================= */
type EdK = 'hand' | 'map' | 'hyst';
function EdHand() {
  const t = useSceneTime(), s = SOB_C;
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={E5} cw={0.55} fill={(v) => greyCol(v)} title="a diagonal edge, 10 | 100 | 200" size={0.14} hi={win(2, 2)} />
      {t > 1.4 && <PixGrid x={-2.1} y={1.5} m={SX} cw={0.42} fill={(v) => (v > 0 ? '#bfdbfe' : v < 0 ? '#fecaca' : '#f8fafc')} title="Gx kernel" size={0.14} />}
      {t > 1.4 && <PixGrid x={-0.6} y={1.5} m={SY} cw={0.42} fill={(v) => (v > 0 ? '#bfdbfe' : v < 0 ? '#fecaca' : '#f8fafc')} title="Gy kernel" size={0.14} />}
      {t > 5.4 && <Label position={[-1.0, -0.4, 0.1]} size={0.16} color={C.ink}>{`strength ${s.mag}, direction ${s.ang}°`}</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="Sobel at the centre" times={[0.4, 1.8, 3.2, 4.4, 5.4, 6.4]} rows={rows(
        <>patch rows: (10,10,100) (10,100,200) (100,200,200)</>, <>Gx: 90 + 2×190 + 100 = {sp(C.blu, String(s.gx))}</>, <>Gy: 90 + 2×190 + 100 = {sp(C.blu, String(s.gy))}</>,
        <>|G| = √({s.gx}² + {s.gy}²) = {sp(C.org, String(s.mag))}</>, <>angle = atan2({s.gy}, {s.gx}) = {sp(C.org, `${s.ang}°`)}</>, 'a gradient points across the edge')} />
    </group>
  );
}
function EdMap() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={E5} cw={0.55} fill={(v) => greyCol(v)} title="input 5×5" size={0.14} />
      {t > 1.2 && <PixGrid x={-2.0} y={1.5} m={SOB_MAG} cw={0.75} fill={(v) => seqCol(v / 810, '#dc2626')} title="edge strength, 3×3" size={0.14} text={(v) => g1(v)} />}
      {t > 3.6 && <Label position={[-1.0, -1.1, 0.1]} size={0.14} color={C.ink}>the strong band runs along the diagonal</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="all nine positions" times={[0.4, 1.8, 3.4]} rows={rows(<>centre {sp(C.red, g1(SOB_MAG[1][1]))}, corners {g1(SOB_MAG[0][0])} and {g1(SOB_MAG[2][2])}</>, 'flat corners give a small value', 'a perfectly flat patch would give 0')} />
    </group>
  );
}
const KCOL = { strong: '#16a34a', weak: '#f59e0b', dropped: '#94a3b8', none: '#e2e8f0' };
function EdHyst() {
  const t = useSceneTime();
  const nS = HYS_KIND.flat().filter((x) => x === 'strong').length, nW = HYS_KIND.flat().filter((x) => x === 'weak').length, nN = HYS_KIND.flat().filter((x) => x === 'none').length;
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={SOB_MAG} cw={0.75} fill={(v) => seqCol(v / 810, '#dc2626')} title="edge strength" size={0.14} text={(v) => g1(v)} />
      {t > 1.6 && <PixGrid x={-2.4} y={1.5} m={SOB_MAG} cw={0.75} fill={(_, i, j) => KCOL[HYS_KIND[i][j]]} title="after two thresholds" size={0.12} text={(_, i, j) => HYS_KIND[i][j]} />}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title={`low ${HYS.lo}, high ${HYS.hi}`} times={[0.4, 1.8, 3.4, 5.0]} rows={rows(<>≥ {HYS.hi}: {sp(C.grn, 'strong')}, {nS} pixels</>, <>{HYS.lo} to {HYS.hi}: {sp(C.amb, 'weak')}, {nW} pixels</>, <>below {HYS.lo}: dropped, {nN} pixels</>, 'weak survives only if it touches a strong one')} />
    </group>
  );
}
export function EdgeMovie() {
  return (
    <CycleMovie<EdK> keys={['hand', 'map', 'hyst']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'map' ? 6.5 : 7.5)}
      name={(k) => (k === 'hand' ? '1 Sobel by hand' : k === 'map' ? '2 the strength map' : '3 two thresholds')}
      cap={(k) => (k === 'hand' ? '1 · Two weighted differences, then a length and an angle' : k === 'map' ? '2 · Do it at every position' : '3 · Canny keeps weak edges that touch strong ones')}
      render={(k) => (k === 'hand' ? <EdHand /> : k === 'map' ? <EdMap /> : <EdHyst />)} />
  );
}

/* ================= 7. Otsu threshold ================= */
type OtK = 'hand' | 'mask';
function OtHand() {
  const t = useSceneTime(), o = OTSU[1], o0 = OTSU[0];
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={GRAY} cw={0.6} fill={(v) => greyCol(v)} title="grey picture (from step 3)" size={0.14} />
      <Label position={[-1.6, 1.4, 0.1]} size={0.14} color={C.ink} anchorX="left">grey values present: 81, 91, 134</Label>
      {t > 4.8 && <Label position={[-1.6, 0.9, 0.1]} size={0.14} color={C.grn} anchorX="left">{`t = 91 wins: ${o.var} vs ${o0.var}`}</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="try threshold 91" times={[0.4, 1.6, 2.8, 4.0, 5.0, 6.2]} rows={rows(
        <>dark (≤ 91): {o.n0} pixels, mean {o.m0}</>, <>bright (&gt; 91): {o.n1} pixels, mean {o.m1}</>, <>weights {o.w0} and {o.w1}</>, <>between = {o.w0}×{o.w1}×({o.m0}−{o.m1})²</>,
        <>≈ {sp(C.grn, String(o.var))} (exact means)</>, <>t = 81 splits 8 / 8: only {o0.var}</>)} />
    </group>
  );
}
function OtMask() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.4} y={1.5} m={GRAY} cw={0.6} fill={(v) => greyCol(v)} title="grey" size={0.14} />
      {t > 1.4 && <PixGrid x={-2.5} y={1.5} m={OTSU_MASK} cw={0.6} fill={maskCol} title={`mask: grey > ${OTSU_BEST.t}`} size={0.15} />}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="a threshold, chosen" times={[0.4, 1.6, 3.2]} rows={rows(<>grey &gt; {OTSU_BEST.t} → 1, else 0</>, <>{sumM(OTSU_MASK)} ones: the orange square</>, 'any t from 91 to 133 gives this split')} />
    </group>
  );
}
export function OtsuMovie() {
  return (
    <CycleMovie<OtK> keys={['hand', 'mask']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : 6.0)}
      name={(k) => (k === 'hand' ? '1 score a threshold' : '2 the mask it gives')}
      cap={(k) => (k === 'hand' ? '1 · Otsu: the split that separates the two groups best' : '2 · Everything above the threshold becomes 1')}
      render={(k) => (k === 'hand' ? <OtHand /> : <OtMask />)} />
  );
}

/* ================= 8. morphology ================= */
type MoK = 'hand' | 'open' | 'close';
function MoHand() {
  const t = useSceneTime(), [r, c] = ERODE_HAND.cell, count = (a: number, b: number) => around(M_OPEN, a, b).filter((x) => x === 1).length;
  return (
    <group>
      <PixGrid x={-5.4} y={1.6} m={M_OPEN} cw={0.62} fill={maskCol} title="mask: a 3×3 object and one speck" size={0.14} hi={t < 3.0 ? win(r, c) : t < 4.4 ? win(1, 1) : win(4, 5)} />
      {t > 6.4 && <PixGrid x={-1.3} y={1.6} m={OPEN_E} cw={0.4} fill={maskCol} title="eroded" size={0.12} />}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="erode: all nine must be 1" times={[0.4, 1.8, 3.2, 4.6, 6.0]} rows={rows(
        <>pixel (2,2): {count(2, 2)} of 9 are 1 → {sp(C.grn, '1')}</>, <>pixel (1,1): {count(1, 1)} of 9 are 1 → {sp(C.red, '0')}</>, <>speck (4,5): {count(4, 5)} of 9 are 1 → {sp(C.red, '0')}</>, `outside the picture counts as 0`, <>the 3×3 object shrinks to {sumM(OPEN_E)} pixel</>)} />
    </group>
  );
}
function MoOpen() {
  const t = useSceneTime(), cw = 0.34;
  return (
    <group>
      <PixGrid x={-5.4} y={1.4} m={M_OPEN} cw={cw} fill={maskCol} title={`start: ${sumM(M_OPEN)} ones`} size={0.1} />
      {t > 1.4 && <PixGrid x={-3.1} y={1.4} m={OPEN_E} cw={cw} fill={maskCol} title={`erode: ${sumM(OPEN_E)}`} size={0.1} />}
      {t > 3.2 && <PixGrid x={-0.8} y={1.4} m={OPEN_D} cw={cw} fill={maskCol} title={`dilate: ${sumM(OPEN_D)}`} size={0.1} />}
      <Label position={[-2.4, -1.1, 0.1]} size={0.14} color={C.ink}>erode then dilate = opening: speck gone, object back</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="opening" times={[0.4, 1.6, 3.2, 4.6]} rows={rows(<>start: {sumM(M_OPEN)} ones (9 + speck)</>, <>erode: {sumM(OPEN_E)}</>, <>dilate (any 1 nearby): {sp(C.grn, String(sumM(OPEN_D)))}</>, 'noise smaller than the 3×3 window is lost')} />
    </group>
  );
}
function MoClose() {
  const t = useSceneTime(), cw = 0.34;
  return (
    <group>
      <PixGrid x={-5.4} y={1.4} m={M_HOLE} cw={cw} fill={maskCol} title={`hole: ${sumM(M_HOLE)} ones`} size={0.1} />
      {t > 1.4 && <PixGrid x={-3.1} y={1.4} m={CLOSE_D} cw={cw} fill={maskCol} title={`dilate: ${sumM(CLOSE_D)}`} size={0.1} />}
      {t > 3.2 && <PixGrid x={-0.8} y={1.4} m={CLOSE_E} cw={cw} fill={maskCol} title={`erode: ${sumM(CLOSE_E)}`} size={0.1} />}
      <Label position={[-2.4, -1.1, 0.1]} size={0.14} color={C.ink}>dilate then erode = closing: hole filled, outline kept</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="closing" times={[0.4, 1.6, 3.2, 4.6]} rows={rows(<>a 4×4 object with a hole at (2,3)</>, <>dilate: {sumM(CLOSE_D)}, the hole is full</>, <>erode: {sp(C.grn, String(sumM(CLOSE_E)))} = the whole 4×4</>, 'the picture border erodes away as usual')} />
    </group>
  );
}
export function MorphoMovie() {
  return (
    <CycleMovie<MoK> keys={['hand', 'open', 'close']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 erode by hand' : k === 'open' ? '2 opening' : '3 closing')}
      cap={(k) => (k === 'hand' ? '1 · A pixel survives only if its whole window is on' : k === 'open' ? '2 · Erode, then dilate' : '3 · Dilate, then erode')}
      render={(k) => (k === 'hand' ? <MoHand /> : k === 'open' ? <MoOpen /> : <MoClose />)} />
  );
}
