/**
 * Vision-fundamentals story, part 1: an image as numbers, normalisation, colour spaces, histograms. Order in each movie:
 * the arithmetic on one pixel or one tiny grid, then the picture, then the general view. Numbers: visfStoryData.ts.
 */
import { C, CAM, CARD, CycleMovie, Cell, Label, Outline, PixGrid, R, Seg, StepCard, VecRow, greyCol, maskCol, rgbHex, rows, sp, useSceneTime, seqCol } from './VisfKit';
import {
  BGR_PX, CDF, CDF_MIN, CH, DARK_OR, DMASK, EQ, EQ_MAP, FLAT, GRAY, GRAY_TERMS, HIST, HIST_EQ, HSV_BL, HSV_DARK, HSV_OR, LV, MEAN, NORM, NORM_BGR, OMASK, PX, RGB, RULE_BRIGHT, RULE_DARK, SCALED, STD, STRETCH, gray, sumM,
} from './visfStoryData';

const CHN = ['R', 'G', 'B'], CHC = ['#dc2626', '#16a34a', '#2563eb'];

/* ================= 1. an image is a grid of numbers ================= */
type ImK = 'hand' | 'chan' | 'layout';
function ImHand() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.2} y={1.5} m={RGB.map((r) => r.map(() => 0))} cw={0.7} fill={(_, i, j) => rgbHex(RGB[i][j])} text={() => ''} title="a 4×4 picture: 16 pixels" cols={['0', '1', '2', '3']} rows={['0', '1', '2', '3']} hi={t > 0.8 ? [{ r: 1, c: 2, h: 1, w: 1 }] : []} />
      {t > 1.8 && PX.map((v, c) => <Cell key={c} x={-1.7 + c * 0.7} y={0.7} w={0.7} h={0.55} fill={`${CHC[c]}22`} text={String(v)} size={0.18} edge={CHC[c]} />)}
      {t > 1.8 && PX.map((_, c) => <Label key={c} position={[-1.35 + c * 0.7, 1.4, 0.1]} size={0.14} color={CHC[c]}>{CHN[c]}</Label>)}
      {t > 1.8 && <Label position={[-0.6, 0.35, 0.1]} size={0.13} color={C.slate}>pixel at row 1, column 2</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="read one pixel" times={[0.5, 1.8, 3.2, 4.6, 6.0]} rows={rows(
        <>row 1, column 2: {sp(C.vio, 'the orange square')}</>, <>R = {PX[0]}, G = {PX[1]}, B = {PX[2]}</>, <>each number is one byte: 0 to 255</>, <>3 numbers × 16 pixels = {sp(C.org, String(FLAT.count))}</>, 'the picture is just those 48 numbers')} />
    </group>
  );
}
function ImChan() {
  const t = useSceneTime(), n = Math.min(3, Math.floor(t / 1.6) + (t > 0.3 ? 1 : 0));
  return (
    <group>
      {[0, 1, 2].map((c) => n > c && (
        <PixGrid key={c} x={-5.4 + c * 2.05} y={1.5} m={CH(c)} cw={0.46} fill={(v) => seqCol(v / 255, CHC[c])} title={`${CHN[c]} channel`} hi={[{ r: 1, c: 2, h: 1, w: 1 }]} hiColor="#0f172a" size={0.12} />
      ))}
      {t > 5.2 && <Label position={[-2.4, -0.7, 0.1]} size={0.15} color={C.ink}>stack the three 4×4 grids and you get the colour picture</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="three planes" times={[0.4, 2.0, 3.6, 5.2]} rows={rows(
        <>R plane: the square is {sp(CHC[0], '200')}, the rest 30 to 40</>, <>G plane: square {sp(CHC[1], '120')}, rest 90 to 100</>, <>B plane: square {sp(CHC[2], '30')}, rest 170 to 180</>, <>shape (4, 4, 3): height, width, channels</>)} />
    </group>
  );
}
function ImLayout() {
  const t = useSceneTime(), N = 48, w = 0.2;
  const strip = (y: number, col: (i: number) => string, hi: number, lab: string) => (
    <group>
      <Label position={[-5.5, y + 0.1, 0.1]} size={0.14} color={C.ink} anchorX="left">{lab}</Label>
      {Array.from({ length: N }, (_, i) => <R key={i} x={-5.4 + (i % 24) * w} y={y - 0.35 - Math.floor(i / 24) * 0.3} w={w - 0.02} h={0.26} color={col(i)} />)}
      <Outline x={-5.4 + (hi % 24) * w - 0.01} y={y - 0.37 - Math.floor(hi / 24) * 0.3} w={w} h={0.3} color="#0f172a" width={3} z={0.14} />
    </group>
  );
  return (
    <group>
      {t > 0.3 && strip(1.6, (i) => CHC[i % 3], FLAT.hwc, 'height × width × channel (NumPy, PIL, OpenCV)')}
      {t > 2.4 && strip(0.3, (i) => CHC[Math.floor(i / 16)], FLAT.chw, 'channel × height × width (PyTorch)')}
      {t > 4.6 && <Label position={[-2.4, -1.1, 0.1]} size={0.14} color={C.slate}>black box = the green value of the orange pixel; same number, two positions</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="where is that G value?" times={[0.4, 2.4, 4.6, 5.8]} rows={rows(
        <>H×W×C: (1×4 + 2)×3 + 1 = {sp(C.org, String(FLAT.hwc))}</>, <>C×H×W: 1×16 + 1×4 + 2 = {sp(C.org, String(FLAT.chw))}</>, 'same pixel, two addresses', 'OpenCV also orders colours B, G, R')} />
    </group>
  );
}
export function ImageMovie() {
  return (
    <CycleMovie<ImK> keys={['hand', 'chan', 'layout']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.0 : k === 'chan' ? 8.0 : 8.0)}
      name={(k) => (k === 'hand' ? '1 one pixel by hand' : k === 'chan' ? '2 the three channels' : '3 two memory layouts')}
      cap={(k) => (k === 'hand' ? '1 · A pixel is three bytes' : k === 'chan' ? '2 · A colour picture is three grids' : '3 · Libraries disagree on the order')}
      render={(k) => (k === 'hand' ? <ImHand /> : k === 'chan' ? <ImChan /> : <ImLayout />)} />
  );
}

/* ================= 2. normalisation ================= */
type NmK = 'hand' | 'bgr';
function NmHand() {
  const t = useSceneTime(), s = (c: number) => (t > 0.5 + c * 1.6 ? 1 : 0);
  return (
    <group>
      <Label position={[-4.0, 1.9, 0.1]} size={0.14} color={C.slate}>raw</Label><Label position={[-2.6, 1.9, 0.1]} size={0.14} color={C.slate}>÷ 255</Label><Label position={[-1.2, 1.9, 0.1]} size={0.14} color={C.slate}>normalised</Label>
      {[0, 1, 2].map((c) => s(c) > 0 && (
        <group key={c}>
          <Label position={[-5.0, 1.3 - c * 0.8, 0.1]} size={0.2} color={CHC[c]}>{CHN[c]}</Label>
          <Cell x={-4.45} y={1.05 - c * 0.8} w={0.9} h={0.5} fill={`${CHC[c]}22`} text={String(PX[c])} size={0.18} edge={CHC[c]} />
          <Cell x={-3.05} y={1.05 - c * 0.8} w={0.9} h={0.5} fill="#f8fafc" text={SCALED[c].toFixed(3)} size={0.16} />
          <Cell x={-1.65} y={1.05 - c * 0.8} w={0.9} h={0.5} fill={NORM[c] >= 0 ? '#dbeafe' : '#fee2e2'} text={NORM[c].toFixed(3)} size={0.16} />
        </group>
      ))}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="orange pixel, per channel" times={[0.5, 2.1, 3.7, 5.3, 6.5]} rows={rows(
        <>R: 200/255 = {SCALED[0].toFixed(3)}</>, <>   ({SCALED[0].toFixed(3)} − {MEAN[0]})/{STD[0]} = {sp(CHC[0], NORM[0].toFixed(3))}</>,
        <>G: 120/255 = {SCALED[1].toFixed(3)} → {sp(CHC[1], NORM[1].toFixed(3))}</>, <>B: 30/255 = {SCALED[2].toFixed(3)} → {sp(CHC[2], NORM[2].toFixed(3))}</>, 'mean, std: the usual ImageNet values')} />
    </group>
  );
}
function NmBgr() {
  const t = useSceneTime();
  return (
    <group>
      <Cell x={-5.2} y={0.9} w={0.9} h={0.9} fill={rgbHex(PX)} />
      <Label position={[-4.75, 1.1 + 0.9, 0.1]} size={0.13} color={C.ink}>true colour</Label>
      <VecRow x={-3.9} y={1.3} v={NORM} cw={0.85} ch={0.45} m={1.6} fmt={(v) => v.toFixed(3)} label="RGB order" size={0.14} labelRight />
      {t > 1.8 && <Cell x={-5.2} y={-0.6} w={0.9} h={0.9} fill={rgbHex(BGR_PX)} />}
      {t > 1.8 && <Label position={[-4.75, 0.5, 0.1]} size={0.13} color={C.red}>what the model sees</Label>}
      {t > 1.8 && <VecRow x={-3.9} y={-0.3} v={NORM_BGR} cw={0.85} ch={0.45} m={1.8} fmt={(v) => v.toFixed(3)} label="BGR read as RGB" size={0.14} labelRight lc={C.red} />}
      {t > 4.4 && <Label position={[-2.4, -1.3, 0.1]} size={0.14} color={C.slate}>no error is raised; the orange simply becomes blue</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="the silent bug" times={[0.5, 1.8, 3.2, 4.4]} rows={rows(
        <>file order B, G, R: ({BGR_PX.join(', ')})</>, <>read as R, G, B: R slot = {sp(C.red, String(BGR_PX[0]))}</>, <>R becomes {sp(C.red, NORM_BGR[0].toFixed(3))}, was {NORM[0].toFixed(3)}</>, `the background (30, 90, 170) turns orange`)} />
    </group>
  );
}
export function NormMovie() {
  return (
    <CycleMovie<NmK> keys={['hand', 'bgr']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : 7.0)}
      name={(k) => (k === 'hand' ? '1 one pixel by hand' : '2 the BGR mix-up')}
      cap={(k) => (k === 'hand' ? '1 · Divide by 255, subtract the mean, divide by the std' : '2 · Wrong channel order gives wrong numbers, no error')}
      render={(k) => (k === 'hand' ? <NmHand /> : <NmBgr />)} />
  );
}

/* ================= 3. grey and HSV ================= */
type ClK = 'hand' | 'mask' | 'light';
function ClHand() {
  const t = useSceneTime(), g = gray(PX), o = HSV_OR;
  return (
    <group>
      <Cell x={-5.2} y={0.6} w={1.2} h={1.2} fill={rgbHex(PX)} /><Label position={[-4.6, 2.0, 0.1]} size={0.14} color={C.ink}>(200, 120, 30)</Label>
      {t > 3.4 && <Cell x={-3.3} y={0.6} w={1.2} h={1.2} fill={rgbHex([g, g, g])} />}{t > 3.4 && <Label position={[-2.7, 2.0, 0.1]} size={0.14} color={C.ink}>{`grey ${g}`}</Label>}
      {t > 5.8 && <Label position={[-4.0, -0.3, 0.1]} size={0.15} color={C.ink}>hue 31.8° on a 0 to 360 wheel</Label>}
      {t > 5.8 && <Seg a={[-5.2, -0.9]} b={[-1.2, -0.9]} color="#cbd5e1" width={6} />}
      {t > 5.8 && [0, 60, 120, 180, 240, 300, 360].map((h) => <Label key={h} position={[-5.2 + (h / 360) * 4, -1.25, 0.1]} size={0.11} color={C.slate}>{String(h)}</Label>)}
      {t > 5.8 && <Seg a={[-5.2 + (o.h / 360) * 4, -0.6]} b={[-5.2 + (o.h / 360) * 4, -1.1]} color={C.org} width={4} z={0.12} />}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="grey and HSV" times={[0.4, 1.2, 2.0, 3.0, 4.3, 5.8, 7.0]} rows={rows(
        <>0.299×200 = {GRAY_TERMS[0]}</>, <>0.587×120 = {GRAY_TERMS[1]}</>, <>0.114×30 = {GRAY_TERMS[2]}</>, <>sum 133.66, grey = {sp(C.org, String(g))}</>,
        <>max {o.mx}, min {o.mn}, spread {o.d}</>, <>H = 60×(120−30)/{o.d} = {sp(C.org, `${o.h}°`)}</>, <>S = {o.d}/{o.mx} = {o.s}, V = {o.v}</>)} />
    </group>
  );
}
function ClMask() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.3} y={1.4} m={GRAY} cw={0.55} fill={(v) => greyCol(v)} title="grey values" size={0.12} />
      {t > 1.4 && <PixGrid x={-2.6} y={1.4} m={OMASK} cw={0.55} fill={maskCol} title="orange mask" text={(v) => String(v)} size={0.14} />}
      {t > 3.4 && <Label position={[-2.4, -1.1, 0.1]} size={0.14} color={C.ink}>{`rule: 15° ≤ hue ≤ 45° and saturation ≥ 0.5 → ${sumM(OMASK)} ones`}</Label>}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="find the orange" times={[0.4, 1.8, 3.4, 4.8]} rows={rows(
        <>orange pixel: H {sp(C.grn, `${HSV_OR.h}°`)}, S {HSV_OR.s} → yes</>, <>blue pixel: H {sp(C.red, `${HSV_BL.h}°`)} → no</>, <>{sumM(OMASK)} of 16 pixels pass</>, 'grey alone cannot tell them apart well')} />
    </group>
  );
}
function ClLight() {
  const t = useSceneTime(), cell = 0.42, mk = (m: number[][], x: number, y: number, title: string) => <PixGrid x={x} y={y} m={m} cw={cell} fill={maskCol} title={title} size={0.13} />;
  return (
    <group>
      <Label position={[-4.4, 2.0, 0.1]} size={0.14} color={C.slate}>normal light</Label><Label position={[-1.9, 2.0, 0.1]} size={0.14} color={C.slate}>half the light</Label>
      {mk(RULE_BRIGHT, -5.2, 1.7, '')}{t > 1.6 && mk(RULE_DARK, -2.7, 1.7, '')}
      <Label position={[-5.35, 0.85, 0.1]} size={0.11} color={C.red} anchorX="right">R &gt; 150</Label>
      {t > 3.2 && mk(OMASK, -5.2, -0.35, '')}{t > 3.2 && mk(DMASK, -2.7, -0.35, '')}
      <Label position={[-5.35, -1.2, 0.1]} size={0.11} color={C.grn} anchorX="right">hue rule</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="rose" title="darken by half" times={[0.4, 1.6, 3.2, 4.6]} rows={rows(
        <>orange → ({DARK_OR.join(', ')})</>, <>R &gt; 150 rule: {sumM(RULE_BRIGHT)} → {sp(C.red, String(sumM(RULE_DARK)))} pixels</>, <>H stays {sp(C.grn, `${HSV_DARK.h}°`)}, V {HSV_OR.v} → {HSV_DARK.v}</>, <>hue rule: {sumM(OMASK)} → {sp(C.grn, String(sumM(DMASK)))} pixels</>)} />
    </group>
  );
}
export function ColourMovie() {
  return (
    <CycleMovie<ClK> keys={['hand', 'mask', 'light']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 9.0 : k === 'mask' ? 7.0 : 7.0)}
      name={(k) => (k === 'hand' ? '1 grey and HSV by hand' : k === 'mask' ? '2 a hue mask' : '3 survives dim light')}
      cap={(k) => (k === 'hand' ? '1 · One orange pixel, two other descriptions' : k === 'mask' ? '2 · Threshold the hue to find the orange' : '3 · Hue ignores brightness, a raw channel does not')}
      render={(k) => (k === 'hand' ? <ClHand /> : k === 'mask' ? <ClMask /> : <ClLight />)} />
  );
}

/* ================= 4. histograms and contrast ================= */
type HsK = 'hand' | 'bars' | 'stretch';
const LEV = [2, 3, 4];
function HsHand() {
  const t = useSceneTime();
  return (
    <group>
      <PixGrid x={-5.3} y={1.5} m={LV} cw={0.55} fill={(v) => greyCol(v, 7)} title="4×4 grey levels (0 to 7)" size={0.15} />
      {t > 1.2 && ['level', 'count', 'cdf', 'new'].map((h, j) => <Label key={h} position={[-2.0 + j * 0.62, 1.75, 0.1]} size={0.13} color={C.slate}>{h}</Label>)}
      {LEV.map((v, k) => t > 1.2 + k * 1.2 && [v, HIST[v], CDF[v], EQ_MAP[v]].map((x, j) => <Cell key={`${v}-${j}`} x={-2.3 + j * 0.62} y={1.2 - k * 0.45} w={0.6} h={0.42} fill={j === 3 ? '#dbeafe' : '#f8fafc'} text={String(x)} size={0.15} />))}
      {t > 6.0 && <PixGrid x={-2.3} y={-0.4} m={EQ} cw={0.38} fill={(v) => greyCol(v, 7)} title="after" size={0.12} />}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="equalise by hand" times={[0.4, 1.2, 2.4, 3.6, 4.8, 6.0]} rows={rows(
        <>count each level: 2→{HIST[2]}, 3→{HIST[3]}, 4→{HIST[4]}</>, <>running total (cdf): {CDF[2]}, {CDF[3]}, {CDF[4]}</>, <>new = round((cdf − {CDF_MIN})/(16 − {CDF_MIN}) × 7)</>,
        <>level 2: 0/8×7 = {sp(C.blu, '0')}</>, <>level 3: 4/8×7 = 3.5 → {sp(C.blu, '4')}</>, <>level 4: 8/8×7 = {sp(C.blu, '7')}</>)} />
    </group>
  );
}
function HsBars() {
  const t = useSceneTime(), w = 0.3, h = 1.9 / 8;
  const chart = (x: number, d: number[], col: string, title: string) => (
    <group>
      <Label position={[x + 1.2, 1.7, 0.1]} size={0.14} color={C.ink}>{title}</Label>
      <Seg a={[x - 0.05, -0.55]} b={[x + 8 * w + 0.05, -0.55]} color="#94a3b8" width={2} />
      {d.map((c, v) => <group key={v}>
        <R x={x + v * w + 0.02} y={-0.55} w={w - 0.05} h={c * h} color={col} />
        <Label position={[x + v * w + w / 2, -0.78, 0.1]} size={0.11} color={C.slate}>{String(v)}</Label>
        {c > 0 && <Label position={[x + v * w + w / 2, -0.5 + c * h + 0.15, 0.1]} size={0.12} color={C.ink}>{String(c)}</Label>}
      </group>)}
    </group>
  );
  return (
    <group>
      {chart(-5.3, HIST, '#94a3b8', 'before')}
      {t > 2.4 && chart(-2.5, HIST_EQ, C.blu, 'after')}
      <Label position={[-2.4, -1.35, 0.1]} size={0.13} color={C.slate}>grey level 0 to 7 across, pixel count as height: only 3 of 8 levels used before</Label>
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="same pixels, wider range" times={[0.4, 2.4, 4.2]} rows={rows(<>before: levels 2, 3, 4 only</>, <>after: levels {sp(C.blu, '0, 4, 7')}</>, <>still {HIST_EQ.reduce((a, b) => a + b, 0)} pixels, order kept</>)} />
    </group>
  );
}
function HsStretch() {
  const t = useSceneTime(), sx = (v: number) => -5.3 + (v / 255) * 6;
  return (
    <group>
      <Label position={[-5.3, 2.15, 0.1]} size={0.14} color={C.ink} anchorX="left">input (squeezed into 90 to 130)</Label>
      <Seg a={[sx(0), 1.4]} b={[sx(255), 1.4]} color="#cbd5e1" width={4} />
      <Label position={[-5.3, -0.2, 0.1]} size={0.14} color={C.ink} anchorX="left">output (stretched to 0 to 255)</Label>
      <Seg a={[sx(0), -0.6]} b={[sx(255), -0.6]} color="#cbd5e1" width={4} />
      {STRETCH.vals.map((v, k) => (t > 0.6 + k * 1.1 ? (
        <group key={v}>
          <Seg a={[sx(v), 1.4]} b={[sx(STRETCH.out[k]), -0.6]} color={C.blu} width={2} dashed />
          <Label position={[sx(v), 1.62 + (k % 2) * 0.24, 0.1]} size={0.12} color={C.blu}>{String(v)}</Label>
          <Label position={[sx(STRETCH.out[k]), -0.9, 0.1]} size={0.12} color={C.blu}>{String(STRETCH.out[k])}</Label>
        </group>) : null))}
      <StepCard position={[CARD, 0.5, 0]} tone="teal" title="min-max stretch" times={[0.4, 1.4, 2.6, 3.8, 5.2]} rows={rows(
        <>v′ = (v − 90)/(130 − 90) × 255</>, <>100: 10/40×255 = {sp(C.blu, '63.75')}</>, <>110: 20/40×255 = {sp(C.blu, '127.5')}</>, <>130: 40/40×255 = {sp(C.blu, '255')}</>, 'one stray 255 pixel would ruin it')} />
    </group>
  );
}
export function HistMovie() {
  return (
    <CycleMovie<HsK> keys={['hand', 'bars', 'stretch']} label="Scene" camera={CAM} dur={(k) => (k === 'hand' ? 8.5 : k === 'bars' ? 7.0 : 7.5)}
      name={(k) => (k === 'hand' ? '1 equalise by hand' : k === 'bars' ? '2 before and after' : '3 the simple stretch')}
      cap={(k) => (k === 'hand' ? '1 · Counts, running total, new level' : k === 'bars' ? '2 · The histogram spreads out' : '3 · Min-max stretch: a straight line to 0 and 255')}
      render={(k) => (k === 'hand' ? <HsHand /> : k === 'bars' ? <HsBars /> : <HsStretch />)} />
  );
}
