/**
 * Vision-tasks story movies, part 3: the U-Net skip connection, keypoints and OKS, tracking and depth across frames, open-vocabulary matching.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: vtaskStoryData.ts.
 */
import { Above, Arr, Axes, BoxO, Cells, COL, CX, Dot, GA, GB, GS, HB, Img, KC, KD, Label, Mv, Node, Outline, Pt, R, Seg, StepCard, Under, bx, by, gx, gy, hl, pxy, sp, tt, useSceneTime, type Bx } from './VtaskKit';
import {
  BASE, CATMASK, CONV, DEC_IOU, ERR, FIXED, FIX_WRONG, FOCAL_PX, GREEDY, HARD, HM_MAX, HM_PRED, IOU_MIN, KAPPA, KP_GT, KP_NAMES, KP_PRED, KP_VIS, LEVELS, MASK, MAX_QUANT, NDET, NEWP, OBJ_AREA, OKS, OPTIMAL,
  OV, OV2, OV_B, PROMPTS, COS, COS2, POOL, REGION, REGION_B, TEMP, TM, TRK, UB, UBLK, UP, UP_WRONG, WIN3, heatOf, depth, depthErr, iouParts, n2, n3, norm, CAT_BOX, BALL_BOX, TASKS,
} from './vtaskStoryData';

const GREY = (v: number) => (v === 1 ? '#94a3b8' : v === 2 ? '#cbd5e1' : '#f8fafc');
const wash = (v: number, c: [number, number, number]) => `#${[248, 250, 252].map((x, i) => Math.round(x + (c[i] - x) * Math.min(1, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;

/* ================= 9. U-Net ================= */
type T9 = 'hand' | 'pipe' | 'u';
function Block2({ x, top, cs, g, color, nums = true }: { x: number; top: number; cs: number; g: number[][]; color: string; nums?: boolean }) {
  return <Cells x={x} top={top} cs={cs} g={g} mode="img" m={1} nums={nums} color={(v) => (v ? color : '#f1f5f9')} numSize={0.16} />;
}
function T9Hand() {
  const t = useSceneTime(), r0 = UB[0] * 2, c0 = UB[1] * 2;
  const cells = [[CATMASK[r0][c0], CATMASK[r0][c0 + 1]], [CATMASK[r0 + 1][c0], CATMASK[r0 + 1][c0 + 1]]];
  const up = [[UP[r0][c0], UP[r0][c0 + 1]], [UP[r0 + 1][c0], UP[r0 + 1][c0 + 1]]];
  const fx = [[FIXED[r0][c0], FIXED[r0][c0 + 1]], [FIXED[r0 + 1][c0], FIXED[r0 + 1][c0 + 1]]];
  return (
    <group>
      <Above g={GA} children="cat mask" /><Img g={GA} m={CATMASK} col={(v) => (v ? KC[1] : '#f8fafc')} />
      <Outline x={gx(GA, c0)} y={GA.top - (r0 + 2) * GA.cs} w={GA.cs * 2} h={GA.cs * 2} color={COL.ink} width={3} z={0.2} />
      <Label position={[-1.1, 1.75, 0.1]} size={0.12} color={COL.slate}>the 2 × 2 block, zoomed</Label>
      <Block2 x={-2.0} top={1.35} cs={0.34} g={cells} color={KC[1]} />
      <Under g={{ x: -2.0, top: 1.35, cs: 0.34 }} n={2} children="exact" />
      {t >= 3.4 && <Block2 x={-1.15} top={1.35} cs={0.34} g={up} color="#fbbf24" />}
      {t >= 3.4 && <Under g={{ x: -1.15, top: 1.35, cs: 0.34 }} n={2} children="pool + up" color={COL.red} />}
      {t >= 5.6 && <Block2 x={-0.3} top={1.35} cs={0.34} g={fx} color={COL.grn} />}
      {t >= 5.6 && <Under g={{ x: -0.3, top: 1.35, cs: 0.34 }} n={2} children="with skip" color={COL.grn} />}
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="one block through pool and back" times={[0.4, 1.3, 2.3, 3.4, 4.4, 5.6, 6.6]} rows={[
        `block rows ${r0}–${r0 + 1}, cols ${c0}–${c0 + 1}`,
        `cells = (${UBLK.cells.join(', ')})`,
        `max-pool → ${UBLK.pooled}: "something is in here"`,
        `upsample → (${up.flat().join(', ')})`,
        <>{'wrong cells: '}{sp(COL.red, `${up.flat().filter((v, i) => v !== cells.flat()[i]).length} of 4`)}</>,
        `skip gives (${cells.flat().join(', ')}); min(up, skip) = (${fx.flat().join(', ')})`,
        <>{'wrong cells: '}{sp(COL.grn, '0 of 4')}</>]} />
    </group>
  );
}
function T9Pipe() {
  const t = useSceneTime(), cs8 = 0.16, cs4 = 0.32, y = 1.2;
  const P = [{ x: -4.9, cs: cs8, m: CATMASK, t: 'mask 8×8', c: KC[1] }, { x: -3.45, cs: cs4, m: POOL, t: 'pool 4×4', c: '#a78bfa' }, { x: -2.0, cs: cs8, m: UP, t: 'upsample', c: '#fbbf24' }, { x: -0.55, cs: cs8, m: FIXED, t: 'with skip', c: COL.grn }];
  return (
    <group>
      {P.map((p, i) => t >= 0.4 + i * 1.3 && (
        <group key={i}>
          <Label position={[p.x + 0.64, y + 0.2, 0.1]} size={0.12} color={COL.ink}>{p.t}</Label>
          <Cells x={p.x} top={y} cs={p.cs} g={p.m} mode="img" m={1} nums={false} color={(v) => (v ? p.c : '#f1f5f9')} />
        </group>
      ))}
      {t >= 3.4 && <Label position={[-2.0, -0.3, 0.1]} size={0.12} color={COL.red}>{`${UP_WRONG} wrong cells, all around the edge`}</Label>}
      {t >= 5.0 && <Label position={[-0.0, -0.3, 0.1]} size={0.12} color={COL.grn}>{`${FIX_WRONG} wrong`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="the whole mask, counted" times={[0.4, 1.7, 3.0, 4.3, 5.6]} rows={[
        'mask 8 × 8 = 64 cells',
        'pool: max of each 2 × 2 → 4 × 4',
        `upsample: ${UP_WRONG} cells now wrong`,
        `skip + min: ${FIX_WRONG} wrong`,
        'toy: real nets learn the merge']} />
    </group>
  );
}
function T9U() {
  const t = useSceneTime(), cx = [-4.5, -3.2, -2.3, -1.4, -0.1], cy = [0.8, 0.1, -0.7, 0.1, 0.8], lv = [0, 1, 2, 1, 0];
  const h = (l: number) => LEVELS[l].s * 0.17, w = (l: number) => 0.12 + LEVELS[l].c / 160;
  return (
    <group>
      {cx.map((x, i) => t >= 0.4 + i * 0.7 && (
        <group key={i}>
          <R x={x - w(lv[i]) / 2} y={cy[i] - h(lv[i]) / 2} w={w(lv[i])} h={h(lv[i])} color={i === 2 ? '#a78bfa' : i < 2 ? COL.blu : COL.grn} opacity={0.75} z={0.06} />
          <Label position={[x, cy[i] + h(lv[i]) / 2 + 0.14, 0.1]} size={0.11} color={COL.ink}>{`${LEVELS[lv[i]].s}×${LEVELS[lv[i]].s}`}</Label>
          <Label position={[x, cy[i] - h(lv[i]) / 2 - 0.13, 0.1]} size={0.1} color={COL.slate}>{`${LEVELS[lv[i]].c} ch`}</Label>
        </group>
      ))}
      {t >= 4.2 && <Arr a={[cx[0] + 0.2, cy[0] + 0.62]} b={[cx[4] - 0.2, cy[4] + 0.62]} color={COL.org} width={3} />}
      {t >= 4.6 && <Arr a={[cx[1] + 0.2, cy[1] + 0.42]} b={[cx[3] - 0.2, cy[3] + 0.42]} color={COL.org} width={3} />}
      {t >= 4.2 && <Label position={[-2.3, 1.75, 0.1]} size={0.12} color={COL.org}>skip: copy the early features across</Label>}
      <Label position={[-4.3, -1.35, 0.1]} size={0.11} color={COL.slate}>down: pool, more channels</Label>
      <Label position={[-0.6, -1.35, 0.1]} size={0.11} color={COL.slate}>up: upsample, fewer</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="what a skip costs" times={[0.4, 1.6, 3.0, 4.6, 6.0]} rows={[
        'decoder conv: 3 × 3, 16 channels out',
        `without skip: 3·3·16·16 = ${CONV.plain}`,
        `with skip: 3·3·(16+16)·16 = ${CONV.skip}`,
        'the concat doubles the input channels',
        'a few more weights, and the edges return']} />
    </group>
  );
}
export function UnetMovie() {
  return <Mv<T9> keys={['hand', 'pipe', 'u']} dur={{ hand: 8.6, pipe: 7, u: 7.5 }}
    cap={{ hand: '1 · One block: pooling blurs, the skip restores', pipe: '2 · The whole mask through the same steps', u: '3 · The U: go down, come up, copy across' }}
    names={{ hand: '1 one block', pipe: '2 whole mask', u: '3 the U' }} render={(k) => (k === 'hand' ? <T9Hand /> : k === 'pipe' ? <T9Pipe /> : <T9U />)} />;
}

/* ================= 10. keypoints ================= */
type T10 = 'hand' | 'oks' | 'heat';
const hmCol = (v: number) => wash(v, [124, 58, 237]);
function T10Hand() {
  const t = useSceneTime(), H = heatOf(HM_PRED);
  return (
    <group>
      <Above g={GA} children="predicted heatmap for the nose" />
      <Img g={GA} m={H} col={(v) => hmCol(v)} />
      {t >= 1.6 && hl(GA, HM_MAX.i, HM_MAX.j, COL.ink)}
      {t >= 3.0 && WIN3.cells.map((c) => <Outline key={`${c.i}${c.j}`} x={gx(GA, c.j)} y={GA.top - (c.i + 1) * GA.cs} w={GA.cs} h={GA.cs} color={COL.blu} width={1.4} z={0.18} />)}
      <Pt g={GA} p={KP_GT[2]} color={COL.red} r={0.06} />
      {t >= 1.6 && <Pt g={GA} p={HARD} color={COL.ink} r={0.05} />}
      {t >= 5.0 && <Pt g={GA} p={WIN3.soft} color={COL.grn} r={0.06} />}
      <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>red truth, black hard, green soft</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="from heatmap to a point" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4]} rows={[
        `peak cell (row ${HM_MAX.i}, col ${HM_MAX.j}) = ${n3(HM_MAX.v)}`,
        <>{'hard argmax → '}{sp(COL.ink, `(${HARD[0]}, ${HARD[1]})`)}</>,
        `truth nose (${KP_GT[2][0]}, ${KP_GT[2][1]}): off ${n3(ERR.hard)}`,
        `3 × 3 weights sum to ${n3(WIN3.s)}`,
        <>{'x = Σ w·x / Σ w = '}{sp(COL.grn, n3(WIN3.soft[0]))}</>,
        <>{'y = Σ w·y / Σ w = '}{sp(COL.grn, n3(WIN3.soft[1]))}</>,
        `soft error ${n3(ERR.soft)}`]} />
    </group>
  );
}
function T10Oks() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="truth (red) and prediction (blue)" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      {KP_GT.map((p, i) => <Pt key={`g${i}`} g={GA} p={p} color={COL.red} r={0.06} />)}
      {KP_PRED.map((p, i) => t >= 0.8 + i * 1.2 && <group key={`p${i}`}><Pt g={GA} p={p} color={COL.blu} r={0.06} /><Seg a={pxy(GA, KP_GT[i][0], KP_GT[i][1])} b={pxy(GA, p[0], p[1])} color={COL.blu} width={2} z={0.18} /></group>)}
      <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>the right ear is not visible: left out</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="object keypoint similarity" times={[0.4, 1.4, 2.4, 3.6, 4.8, 6.0]} rows={[
        `s² = object area = ${OBJ_AREA}`,
        `e = exp(−d² / (2 s² κ²)), κ = ${KAPPA.join(', ')}`,
        `${OKS.rows[0].name}: d² ${n2(OKS.rows[0].d2)}, 2·${OBJ_AREA}·${KAPPA[0] ** 2} = ${n2(OKS.rows[0].den)} → ${n3(OKS.rows[0].e)}`,
        `${OKS.rows[2].name}: d² ${n3(OKS.rows[2].d2)}, ${n2(OKS.rows[2].den)} → ${n3(OKS.rows[2].e)}`,
        `visible: ${OKS.used} of 3`,
        <>{'OKS = ('}{n3(OKS.rows[0].e)}{' + '}{n3(OKS.rows[2].e)}{') / 2 = '}{sp(COL.ink, n3(OKS.oks))}</>]} />
    </group>
  );
}
function T10Heat() {
  const t = useSceneTime();
  return (
    <group>
      {KP_GT.map((p, i) => {
        const g = GS(i);
        return (
          <group key={i}>
            <Above g={g} children={KP_NAMES[i]} size={0.12} />
            <Img g={g} m={heatOf(p)} col={(v) => (t >= 0.6 + i * 1.2 ? hmCol(v) : '#f8fafc')} />
            {t >= 0.6 + i * 1.2 && <Pt g={g} p={p} color={COL.red} r={0.04} />}
          </group>
        );
      })}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="one heatmap per keypoint" times={[0.4, 1.6, 2.8, 4.0, 5.2]} rows={[
        `${KP_GT.length} keypoints × 64 cells = ${KP_GT.length * 64} numbers`,
        `(direct regression: ${TASKS.kpOut} numbers)`,
        `hard argmax can be off by up to ${n2(MAX_QUANT)}`,
        'soft argmax reads between cells',
        'crowds: top-down or bottom-up']} />
    </group>
  );
}
export function PoseMovie() {
  return <Mv<T10> keys={['hand', 'oks', 'heat']} dur={{ hand: 8.4, oks: 7.6, heat: 6.8 }}
    cap={{ hand: '1 · A heatmap becomes a point, between the cells', oks: '2 · Scoring points: error shrinks with object size', heat: '3 · One heatmap per keypoint' }}
    names={{ hand: '1 by hand', oks: '2 OKS', heat: '3 heatmaps' }} render={(k) => (k === 'hand' ? <T10Hand /> : k === 'oks' ? <T10Oks /> : <T10Heat />)} />;
}

/* ================= 11. tracking and depth ================= */
type T11 = 'hand' | 'assign' | 'depth';
const TC = [COL.org, COL.vio], DCC = [COL.blu, COL.teal];
function T11Hand() {
  const pr = TRK.map((a) => NDET.map((b) => iouParts(a.box, b.box)));
  const blank = MASK.map((r) => r.map(() => 0)), rows = [[0, 0], [0, 1], [1, 0], [1, 1]];
  return (
    <group>
      <Above g={GA} children="last frame's tracks" /><Above g={GB} children="this frame's detections" />
      <Img g={GA} m={blank} col={() => '#f8fafc'} /><Img g={GB} m={blank} col={() => '#f8fafc'} />
      {TRK.map((a, i) => <BoxO key={a.name} g={GA} b={a.box} color={TC[i]} dashed width={2.4} />)}
      {NDET.map((a, i) => <BoxO key={a.name} g={GB} b={a.box} color={DCC[i]} width={2.4} />)}
      {TRK.map((a, i) => <Label key={a.name} position={[gx(GA, a.box[0]) + 0.12, gy(GA, a.box[1]) - 0.12 - i * 0.2, 0.2]} size={0.11} color={TC[i]} anchorX="left">{a.name}</Label>)}
      {NDET.map((a, i) => <Label key={a.name} position={[gx(GB, a.box[0]) + 0.12, gy(GB, a.box[1]) - 0.12 - i * 0.2, 0.2]} size={0.11} color={DCC[i]} anchorX="left">{a.name}</Label>)}
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="match tracks to detections by IoU" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4]} rows={[
        `T1 ${TRK[0].box.join(',')}  T2 ${TRK[1].box.join(',')}`,
        `D1 ${NDET[0].box.join(',')}  D2 ${NDET[1].box.join(',')}`,
        ...rows.map(([i, j]) => `T${i + 1}–D${j + 1}: ${pr[i][j].inter} / ${pr[i][j].uni} = ${n3(pr[i][j].iou)}`),
        `accept only IoU ≥ ${IOU_MIN}`]} />
    </group>
  );
}
function T11Assign() {
  const t = useSceneTime(), L = [[-4.2, 1.2], [-4.2, 0.0]] as [number, number][], Rr = [[-1.6, 1.2], [-1.6, 0.0]] as [number, number][];
  const g = GREEDY.all, o = OPTIMAL.o, show = t < 4.4 ? g : o;
  return (
    <group>
      {L.map((p, i) => <group key={i}><Dot p={p} r={0.2} color={TC[i]} z={0.1} /><Label position={[p[0], p[1], 0.2]} size={0.13} color="#fff">{`T${i + 1}`}</Label></group>)}
      {Rr.map((p, i) => <group key={i}><Dot p={p} r={0.2} color={DCC[i]} z={0.1} /><Label position={[p[0], p[1], 0.2]} size={0.13} color="#fff">{`D${i + 1}`}</Label></group>)}
      {[0, 1].flatMap((i) => [0, 1].map((j) => <Seg key={`${i}${j}`} a={[L[i][0] + 0.2, L[i][1]]} b={[Rr[j][0] - 0.2, Rr[j][1]]} color="#cbd5e1" width={1.4} z={0.05} />))}
      {t >= 0.8 && show.map(([i, j]) => <Seg key={`s${i}${j}`} a={[L[i][0] + 0.2, L[i][1]]} b={[Rr[j][0] - 0.2, Rr[j][1]]} color={TM[i][j] >= IOU_MIN ? (t < 4.4 ? COL.org : COL.grn) : COL.red} width={4} z={0.12} />)}
      {[0, 1].flatMap((i) => [0, 1].map((j) => <Label key={`l${i}${j}`} position={[L[i][0] + 0.2 + (Rr[j][0] - L[i][0] - 0.4) * 0.3, L[i][1] + (Rr[j][1] - L[i][1]) * 0.3 + 0.1, 0.15]} size={0.11} color={COL.slate}>{n2(TM[i][j])}</Label>))}
      <Label position={[-2.9, -0.9, 0.1]} size={0.13} color={t < 4.4 ? COL.org : COL.grn}>{t < 4.4 ? 'greedy: best pair first' : 'optimal: best total'}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="greedy against optimal" times={[0.8, 1.9, 3.0, 4.4, 5.5, 6.6]} rows={[
        <>{sp(COL.org, 'greedy')}{`: T2–D1 ${n2(TM[1][0])} first`}</>,
        `then T1–D2 = ${n3(TM[0][1])} < ${IOU_MIN}: rejected`,
        `total ${n2(GREEDY.total)}, T1 lost`,
        <>{sp(COL.grn, 'optimal')}{`: T1–D1 ${n2(TM[0][0])} + T2–D2 ${n2(TM[1][1])}`}</>,
        `total ${n2(OPTIMAL.total)}, both tracks kept`,
        'the Hungarian method finds it exactly']} />
    </group>
  );
}
function T11Depth() {
  const t = useSceneTime(), g = tt(t, 0.6, 3.6);
  const B: Bx = { x0: -4.4, y0: -1.2, w: 4.9, h: 2.6, xr: [0, 10], yr: [0, 1.3] };
  const pts = (bb: number) => Array.from({ length: 41 }, (_, i) => { const Z = (i / 40) * 10 * g; return [Z, depthErr(Z, bb)] as [number, number]; });
  const line = (arr: [number, number][], c: string) => arr.slice(1).map((p, i) => <Seg key={i} a={[bx(B, arr[i][0]), by(B, arr[i][1])]} b={[bx(B, p[0]), by(B, p[1])]} color={c} width={3} z={0.1} />);
  return (
    <group>
      <Axes b={B} title="depth error from one pixel of disparity error" xl="distance Z (m)" yl="error (m)" xt={[0, 5, 10]} yt={[0, 0.5, 1]} ts={0.11}>
        {line(pts(BASE), COL.red)}{line(pts(BASE * 2), COL.grn)}
        {g > 0.95 && <Dot p={[bx(B, 10), by(B, depthErr(10))]} r={0.08} color={COL.red} z={0.15} />}
        {g > 0.95 && <Dot p={[bx(B, 10), by(B, depthErr(10, BASE * 2))]} r={0.08} color={COL.grn} z={0.15} />}
      </Axes>
      <Label position={[-3.4, 0.75, 0.1]} size={0.12} color={COL.red} anchorX="left">red: baseline 0.12 m</Label>
      <Label position={[-3.4, 0.5, 0.1]} size={0.12} color={COL.grn} anchorX="left">green: baseline 0.24 m</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="stereo depth, worked" times={[0.4, 1.4, 2.4, 3.6, 4.8, 6.0]} rows={[
        `Z = f·B / d, f = ${FOCAL_PX} px, B = ${BASE} m`,
        `d = 84 px: Z = ${FOCAL_PX}×${BASE} / 84 = ${n2(depth(84), 1)} m`,
        `d = 8.4 px: Z = ${n2(depth(8.4), 1)} m`,
        `1 px error: ${n2(depthErr(1) * 100, 1)} cm at 1 m`,
        `1 px error: ${n2(depthErr(10))} m at 10 m`,
        `B doubled: ${n2(depthErr(10, BASE * 2))} m at 10 m`]} />
    </group>
  );
}
export function TrackMovie() {
  return <Mv<T11> keys={['hand', 'assign', 'depth']} dur={{ hand: 8.4, assign: 8, depth: 7.5 }}
    cap={{ hand: '1 · Match this frame’s boxes to last frame’s tracks', assign: '2 · The best pair first is not the best set', depth: '3 · Depth from two cameras' }}
    names={{ hand: '1 IoU match', assign: '2 assignment', depth: '3 depth' }} render={(k) => (k === 'hand' ? <T11Hand /> : k === 'assign' ? <T11Assign /> : <T11Depth />)} />;
}

/* ================= 12. open vocabulary ================= */
type T12 = 'hand' | 'add' | 'boxes';
const OB: Bx = { x0: -4.3, y0: -1.3, w: 3.6, h: 2.9, xr: [0, 5], yr: [0, 5] };
const PC = [COL.org, COL.blu, COL.teal, COL.vio];
function vecArr(v: [number, number], c: string, name: string, on = true, w = 3) {
  if (!on) return null;
  return <group key={name}><Arr a={[bx(OB, 0), by(OB, 0)]} b={[bx(OB, v[0]), by(OB, v[1])]} color={c} width={w} /><Label position={[bx(OB, v[0]) + 0.05, by(OB, v[1]) + 0.12, 0.12]} size={0.11} color={c} anchorX="left">{name}</Label></group>;
}
function T12Hand() {
  const t = useSceneTime();
  return (
    <group>
      <Axes b={OB} title="region and prompts in one space (2 numbers each)" xt={[0, 5]} yt={[0, 5]} ts={0.11}>
        {PROMPTS.map((p, i) => vecArr(p.v, PC[i], ['cat', 'ball', 'dog'][i], t >= 1.2 + i * 1.0))}
        {vecArr(REGION, COL.ink, 'region', true, 4)}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="match a region to words" times={[0.4, 1.4, 2.4, 3.6, 4.8, 6.0]} rows={[
        `region r = (${REGION.join(', ')}), |r| = ${n2(norm(REGION))}`,
        `cat: ${n2(COS[0].dot, 1)} / (${n2(norm(REGION))}×${n2(norm(PROMPTS[0].v))}) = ${n3(COS[0].cos)}`,
        `ball: ${n2(COS[1].dot, 1)} / (${n2(norm(REGION))}×${n2(norm(PROMPTS[1].v))}) = ${n3(COS[1].cos)}`,
        `dog: ${n2(COS[2].dot, 2)} / (${n2(norm(REGION))}×${n2(norm(PROMPTS[2].v))}) = ${n3(COS[2].cos)}`,
        `softmax(${TEMP} × cos) →`,
        <>{`cat ${n3(OV.p[0])}  ball ${n3(OV.p[1])}  dog ${n3(OV.p[2])}`}</>]} />
    </group>
  );
}
function T12Add() {
  const t = useSceneTime();
  return (
    <group>
      <Axes b={OB} title="add a word: no retraining" xt={[0, 5]} yt={[0, 5]} ts={0.11}>
        {PROMPTS.map((p, i) => vecArr(p.v, PC[i], ['cat', 'ball', 'dog'][i], true, 2))}
        {vecArr(REGION, COL.ink, 'region', true, 4)}
        {vecArr(NEWP.v, PC[3], 'fox', t >= 1.4, 3.5)}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="a fourth word, same region" times={[0.4, 1.6, 3.0, 4.4, 5.8]} rows={[
        `new text vector fox = (${NEWP.v.join(', ')})`,
        `cos(r, fox) = ${n3(COS2[3].cos)}`,
        `softmax over 4: cat ${n3(OV2.p[0])}, ball ${n3(OV2.p[1])}`,
        `dog ${n3(OV2.p[2])}, fox ${n3(OV2.p[3])}`,
        'probabilities share out; no weights changed']} />
    </group>
  );
}
function T12Boxes() {
  const t = useSceneTime(), pa = OV.p.indexOf(Math.max(...OV.p)), nm = ['cat', 'ball', 'dog'];
  return (
    <group>
      <Above g={GA} children="two boxes, each matched to a word" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <BoxO g={GA} b={CAT_BOX} color={COL.org} /><BoxO g={GA} b={BALL_BOX} color={COL.blu} />
      {t >= 3 && <Label position={[gx(GA, 3.5), gy(GA, 8) - 0.18, 0.1]} size={0.13} color={COL.org}>{`box 1: "${nm[pa]}" ${n2(OV.p[pa])}`}</Label>}
      {t >= 4.6 && <Label position={[gx(GA, 4), gy(GA, 8) - 0.4, 0.1]} size={0.13} color={COL.blu}>{`box 2: "${nm[OV_B.best]}" ${n2(OV_B.p[OV_B.best])}`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="detection with any word list" times={[0.4, 1.6, 3.0, 4.6, 6.0]} rows={[
        'detector finds boxes without names',
        `box 2 region r = (${REGION_B.join(', ')})`,
        `cos: ${OV_B.c.map((c, i) => `${nm[i]} ${n2(c.cos)}`).join(', ')}`,
        `best word: ${nm[OV_B.best]} (${n3(OV_B.p[OV_B.best])})`,
        'change the word list, change the classes']} />
    </group>
  );
}
export function OpenVocabMovie() {
  return <Mv<T12> keys={['hand', 'add', 'boxes']} dur={{ hand: 8, add: 7.4, boxes: 7.4 }}
    cap={{ hand: '1 · Which word points the same way as the region?', add: '2 · A new word is a new vector', boxes: '3 · Naming the boxes a detector found' }}
    names={{ hand: '1 by hand', add: '2 add a word', boxes: '3 on the image' }} render={(k) => (k === 'hand' ? <T12Hand /> : k === 'add' ? <T12Add /> : <T12Boxes />)} />;
}
void [Node, HB, KD, DEC_IOU, KAPPA, KP_VIS, pxy, Under, R];
