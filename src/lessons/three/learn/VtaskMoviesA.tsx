/**
 * Vision-tasks story movies, part 1: the four tasks on one scene, IoU by hand, anchors and box regression, non-max suppression.
 * Every scene order: the arithmetic on one concrete example, then the picture, then the general view. Numbers: vtaskStoryData.ts.
 */
import { Above, BoxFill, BoxO, COL, CX, GA, GB, GQ, GS, HB, Img, KC, KD, Label, Mv, Pt, Seg, StepCard, Under, gx, gy, pxy, sp, tt, useSceneTime, Dot, type G } from './VtaskKit';
import {
  ANCHORS, ANCH_IOU, AWORK, BALL_BOX, CANDS, CAT_BOX, CLS, CLS_Z, DEC, DECBOX, DEC_BACK, DEC_IOU, DETS, DIFF, ENC, GC, IOU1, KP_GT, MASK, N_ANCH, N_POS, NMS, NMS_SWEEP,
  POS_BALL, POS_CAT, PRED, S_MIN, SHIFT, SL1, TASKS, TH, n2, n3,
} from './vtaskStoryData';

const GREY = (v: number) => (v === 1 ? '#94a3b8' : v === 2 ? '#cbd5e1' : '#f1f5f9');
const CLASSCOL = (v: number) => KC[v];

/* ================= 1. the four tasks ================= */
type T1 = 'hand' | 'four' | 'cost';
function T1Hand() {
  const t = useSceneTime();
  const col = (v: number) => (t >= 6.2 ? CLASSCOL(v) : GREY(v));
  return (
    <group>
      <Above g={GA} children="one 8 × 8 image" />
      <Img g={GA} m={MASK} col={col} />
      {t >= 3.8 && <Label position={[gx(GA, 4), gy(GA, 8) - 0.2, 0.1]} size={0.15} color={KD[1]}>{`classification: cat ${n2(CLS.p[0])}`}</Label>}
      {t >= 5.0 && <BoxO g={GA} b={CAT_BOX} color={KD[1]} />}
      {t >= 5.0 && <BoxO g={GA} b={BALL_BOX} color={KD[2]} />}
      {t >= 7.2 && KP_GT.map((p, i) => <Pt key={i} g={GA} p={p} color={COL.red} />)}
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="four answers about one image" times={[0.4, 1.4, 2.6, 3.8, 5.0, 6.2, 7.2]} rows={[
        `image: 8 × 8 = ${TASKS.px} pixels`,
        `scores z = (${CLS_Z.map((v) => n2(v, 1)).join(', ')})`,
        `e^z = (${CLS.e.map((v) => n2(v)).join(', ')}), sum ${n2(CLS.s)}`,
        <>{'classification: '}{sp(KD[1], `p(cat) = ${n3(CLS.p[0])}`)}</>,
        <>{'detection: 2 boxes × (4 + 3) = '}{sp(COL.ink, String(TASKS.detOut))}</>,
        <>{'segmentation: 64 × 3 = '}{sp(COL.ink, String(TASKS.segOut))}</>,
        <>{'keypoints: 3 × (x, y) = '}{sp(COL.ink, String(TASKS.kpOut))}</>]} />
    </group>
  );
}
function T1Four() {
  const panels = [0, 1, 2, 3].map((k) => GQ(k));
  const names = ['classification', 'detection', 'semantic segmentation', 'keypoints'];
  return (
    <group>
      {panels.map((g, k) => (
        <group key={k}>
          <Above g={g} children={names[k]} size={0.13} />
          <Img g={g} m={MASK} col={k === 2 ? CLASSCOL : GREY} />
        </group>
      ))}
      <Under g={panels[0]} children={`"cat" (${n2(CLS.p[0])})`} color={KD[1]} />
      <BoxO g={panels[1]} b={CAT_BOX} color={KD[1]} width={2.2} /><BoxO g={panels[1]} b={BALL_BOX} color={KD[2]} width={2.2} />
      <Under g={panels[1]} children="2 boxes + 2 labels" />
      <Under g={panels[2]} children={`${TASKS.cat} cat, ${TASKS.ball} ball, ${TASKS.bg} background`} />
      {KP_GT.map((p, i) => <Pt key={i} g={panels[3]} p={p} color={COL.red} r={0.05} />)}
      <Under g={panels[3]} children="3 points on the cat" />
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="what each answer looks like" times={[0.4, 1.6, 2.8, 4.0, 5.4]} rows={[
        <>{sp(KD[1], 'classification')}{': one label'}</>,
        <>{sp(KD[1], 'detection')}{': a box and a label each'}</>,
        <>{sp(KD[1], 'segmentation')}{': a label per pixel'}</>,
        <>{sp(KD[1], 'keypoints')}{': a few named points'}</>,
        'same pixels, four different outputs']} />
    </group>
  );
}
function T1Cost() {
  const t = useSceneTime(), g = tt(t, 0.5, 3.5), rows: [string, number, string][] = [['classification', TASKS.clsOut, '#16a34a'], ['keypoints', TASKS.kpOut, COL.red], ['detection', TASKS.detOut, COL.blu], ['segmentation', TASKS.segOut, COL.vio]];
  return (
    <group>
      <Label position={[-2.0, 1.75, 0.1]} size={0.15} color={COL.ink}>numbers the network must output for this image</Label>
      {rows.map(([n, v, c], i) => <HB key={n} x={-3.6} y={1.0 - i * 0.62} w={3.9} v={v * g} max={TASKS.segOut} color={c} label={n} text={g > 0.95 ? String(v) : ''} h={0.3} />)}
      <StepCard position={[CX, 0.1, 0]} tone="teal" title="the output grows with the task" times={[0.4, 1.4, 2.4, 3.6]} rows={[
        `classification  ${TASKS.clsOut}  (classes)`,
        `keypoints       ${TASKS.kpOut}  (3 × 2)`,
        `detection       ${TASKS.detOut}  (2 × 7)`,
        `segmentation    ${TASKS.segOut}  (64 × 3)`]} />
    </group>
  );
}
export function TasksMovie() {
  return <Mv<T1> keys={['hand', 'four', 'cost']} dur={{ hand: 9, four: 7, cost: 6.5 }}
    cap={{ hand: '1 · One image, four questions, counted', four: '2 · The same pixels, four kinds of answer', cost: '3 · How big each answer is' }}
    names={{ hand: '1 by hand', four: '2 four answers', cost: '3 answer size' }} render={(k) => (k === 'hand' ? <T1Hand /> : k === 'four' ? <T1Four /> : <T1Cost />)} />;
}

/* ================= 2. IoU ================= */
type T2 = 'hand' | 'slide' | 'thresholds';
function T2Hand() {
  const t = useSceneTime(), p = IOU1;
  return (
    <group>
      <Above g={GA} children="ground truth (orange) and prediction (blue)" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <BoxO g={GA} b={CAT_BOX} color={KD[1]} />
      <BoxO g={GA} b={PRED} color={COL.blu} dashed />
      {t >= 3.0 && <BoxFill g={GA} b={p.box} color={COL.grn} opacity={0.4} />}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="IoU by hand" times={[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, 6.4]} rows={[
        `truth  [${CAT_BOX.join(', ')}] → 5 × 4 = ${p.aa}`,
        `pred   [${PRED.join(', ')}] → 5 × 4 = ${p.ab}`,
        `overlap x: ${p.box[0]}..${p.box[2]} = ${p.iw}, y: ${p.box[1]}..${p.box[3]} = ${p.ih}`,
        <>{'intersection = '}{sp(COL.grn, `${p.iw} × ${p.ih} = ${p.inter}`)}</>,
        `union = ${p.aa} + ${p.ab} − ${p.inter} = ${p.uni}`,
        <>{'IoU = '}{sp(COL.ink, `${p.inter} / ${p.uni} = ${n3(p.iou)}`)}</>,
        'below 0.5: not a hit']} />
    </group>
  );
}
function T2Slide() {
  const t = useSceneTime(), f = tt(t, 0.8, 5.4) * (SHIFT.length - 1), k = Math.min(SHIFT.length - 1, Math.round(f)), s = SHIFT[k], dx = f;
  const mv: [number, number, number, number] = [CAT_BOX[0] + dx, CAT_BOX[1], CAT_BOX[2] + dx, CAT_BOX[3]];
  const b = { x0: -1.3, y0: -1.1, w: 2.3, h: 1.6 };
  return (
    <group>
      <Above g={GA} children="slide the prediction to the right" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <BoxO g={GA} b={CAT_BOX} color={KD[1]} />
      <BoxO g={GA} b={mv} color={COL.blu} dashed />
      <Label position={[-3.5, -1.5, 0.1]} size={0.14} color={COL.blu}>{`shift ${k} pixel${k === 1 ? '' : 's'}: IoU ${n3(s.iou)}`}</Label>
      {SHIFT.map((q, i) => <HB key={i} x={-0.5} y={b.y0 + 1.55 - i * 0.27} w={1.2} v={q.iou * (i <= k ? 1 : 0)} max={1} color={i === k ? COL.blu : '#93c5fd'} label={`+${q.dx}`} text={i <= k ? n3(q.iou) : ''} h={0.18} />)}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="IoU as the box slides" times={[0.4, 1.4, 2.6, 3.8, 5.0, 6.2]} rows={SHIFT.map((q) => `shift ${q.dx}: ${q.inter} / ${q.uni} = ${n3(q.iou)}`)} />
    </group>
  );
}
function T2Thr() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="four candidate boxes for the cat" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <BoxO g={GA} b={CAT_BOX} color={KD[1]} width={3} />
      {CANDS.slice(1).map((c, i) => t >= 1.0 + i * 1.2 && <BoxO key={c.name} g={GA} b={c.box} color={[COL.grn, COL.blu, COL.red][i]} dashed width={2} />)}
      <Label position={[-3.5, -1.5, 0.1]} size={0.12} color={COL.slate}>orange: truth. dashed: candidates B, C, D</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="hit or miss, by threshold" times={[0.4, 1.4, 2.4, 3.4, 4.6]} rows={[
        ...CANDS.map((c) => `${c.name} ${n3(c.iou)}: ${c.iou >= 0.5 ? 'hit' : 'miss'} at 0.5, ${c.iou >= 0.75 ? 'hit' : 'miss'} at 0.75`),
        'the threshold is a choice, not a law']} />
    </group>
  );
}
export function IouMovie() {
  return <Mv<T2> keys={['hand', 'slide', 'thresholds']} dur={{ hand: 8, slide: 7.5, thresholds: 7.5 }}
    cap={{ hand: '1 · Overlap over union, counted in cells', slide: '2 · IoU falls as the boxes drift apart', thresholds: '3 · A hit depends on the threshold' }}
    names={{ hand: '1 by hand', slide: '2 slide it', thresholds: '3 thresholds' }} render={(k) => (k === 'hand' ? <T2Hand /> : k === 'slide' ? <T2Slide /> : <T2Thr />)} />;
}

/* ================= 3. anchors and box regression ================= */
type T3 = 'hand' | 'decode' | 'anchors';
const AX = AWORK;
function T3Hand() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="anchor (grey) and truth (orange)" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <BoxO g={GA} b={CAT_BOX} color={KD[1]} />
      <BoxO g={GA} b={AX.box} color={COL.slate} dashed />
      <Pt g={GA} p={[AX.cx, AX.cy]} color={COL.slate} />
      {t >= 2.4 && <Pt g={GA} p={[GC.cx, GC.cy]} color={KD[1]} />}
      {t >= 2.4 && <Seg a={pxy(GA, AX.cx, AX.cy)} b={pxy(GA, GC.cx, GC.cy)} color={COL.red} width={3} z={0.18} />}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="encode the truth against the anchor" times={[0.4, 1.3, 2.2, 3.3, 4.3, 5.3, 6.3]} rows={[
        `anchor  c = (${AX.cx}, ${AX.cy})  w, h = ${AX.w}, ${AX.h}`,
        `truth   c = (${GC.cx}, ${GC.cy})  w, h = ${GC.w}, ${GC.h}`,
        <>{'tx = (3.5 − 3) / 4 = '}{sp(COL.red, n3(ENC.t[0]))}</>,
        <>{'ty = (3 − 3) / 4 = '}{sp(COL.red, n3(ENC.t[1]))}</>,
        <>{'tw = ln(5 / 4) = '}{sp(COL.red, n3(ENC.t[2]))}</>,
        <>{'th = ln(4 / 4) = '}{sp(COL.red, n3(ENC.t[3]))}</>,
        `anchor IoU with truth = ${n2(ANCH_IOU)}`]} />
    </group>
  );
}
function T3Decode() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="decode the network's four numbers" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <BoxO g={GA} b={CAT_BOX} color={KD[1]} />
      <BoxO g={GA} b={AX.box} color={COL.slate} dashed />
      {t >= 4.4 && <BoxO g={GA} b={DECBOX} color={COL.blu} width={3} />}
      {t >= 4.4 && <Label position={[-3.5, -1.5, 0.1]} size={0.13} color={COL.blu}>{`decoded box IoU with truth: ${n3(DEC_IOU)}`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="one prediction, decoded and scored" times={[0.4, 1.3, 2.3, 3.3, 4.4, 5.6, 6.6]} rows={[
        `network says t̂ = (${TH.map((v) => n2(v)).join(', ')})`,
        `cx = 3 + ${n2(TH[0])} × 4 = ${n2(DEC.cx)}`,
        `cy = 3 + ${n2(TH[1])} × 4 = ${n2(DEC.cy)}`,
        `w = 4 × e^${n2(TH[2])} = ${n2(DEC.w)},  h = 4 × e^${n2(TH[3])} = ${n2(DEC.h)}`,
        `differences t̂ − t = (${DIFF.map((v) => n3(v)).join(', ')})`,
        <>{'smooth-L1 sum = '}{sp(COL.ink, n3(SL1.reduce((a, b) => a + b, 0)))}</>,
        `check: 3 + ${n3(ENC.t[0])} × 4 = ${n2(DEC_BACK.cx)}`]} />
    </group>
  );
}
function T3Anch() {
  const t = useSceneTime(), upto = Math.floor(tt(t, 0.6, 4.6) * N_ANCH);
  const g = GA;
  return (
    <group>
      <Above g={g} children={`${N_ANCH} anchors: 16 centres × 3 shapes`} />
      <Img g={g} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      {ANCHORS.filter((a) => a.id < upto && a.best >= 0.5).map((a) => <BoxO key={a.id} g={g} b={a.box} color={a.gt === 0 ? KD[1] : KD[2]} width={2.4} />)}
      {ANCHORS.filter((a) => a.id < upto && a.best < 0.5 && a.id % 3 === 1).map((a) => <Dot key={a.id} p={pxy(g, a.cx, a.cy)} r={0.03} color="#94a3b8" z={0.1} />)}
      <Label position={[-3.5, -1.5, 0.1]} size={0.13} color={COL.slate}>coloured boxes: anchors with IoU ≥ 0.5</Label>
      <StepCard position={[CX, 0.1, 0]} tone="amber" title="which anchors get a target" times={[0.4, 1.4, 2.6, 4.6, 5.6, 6.6]} rows={[
        'centres every 2 pixels: 4 × 4 = 16',
        'shapes 2×2, 4×4, 6×4: 3 each',
        `${N_ANCH} anchors, each scored vs both truths`,
        <>{'IoU ≥ 0.5: '}{sp(COL.grn, `${N_POS} positive`)}{` (${POS_CAT} cat, ${POS_BALL} ball)`}</>,
        <>{'the other '}{sp(COL.red, String(N_ANCH - N_POS))}{' are background'}</>,
        'positives learn the 4 offsets']} />
    </group>
  );
}
export function AnchorMovie() {
  return <Mv<T3> keys={['hand', 'decode', 'anchors']} dur={{ hand: 8, decode: 8.2, anchors: 8 }}
    cap={{ hand: '1 · One anchor, four target numbers', decode: '2 · Turning predicted numbers back into a box', anchors: '3 · Every anchor, and which ones count' }}
    names={{ hand: '1 by hand', decode: '2 decode', anchors: '3 all anchors' }} render={(k) => (k === 'hand' ? <T3Hand /> : k === 'decode' ? <T3Decode /> : <T3Anch />)} />;
}

/* ================= 4. non-max suppression ================= */
type T4 = 'hand' | 'picture' | 'sweep';
const DCOL: Record<string, string> = { a: COL.org, b: COL.blu, c: COL.vio, d: COL.teal, e: COL.red, f: COL.slate };
function T4Hand() {
  const t = useSceneTime(), r0 = NMS.rounds[0], r1 = NMS.rounds[1];
  const alive = (id: string) => !(t >= 3.6 && r0.kills.some((k) => k.d.id === id)) && !(t >= 6.4 && r1.kills.some((k) => k.d.id === id)) && !(t >= 1.4 && NMS.dropped.some((d) => d.id === id));
  return (
    <group>
      <Above g={GA} children="six boxes for two objects" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      {DETS.map((d) => <BoxO key={d.id} g={GA} b={d.box} color={DCOL[d.id]} width={alive(d.id) ? 2.8 : 1} dashed={!alive(d.id)} z={alive(d.id) ? 0.16 : 0.1} />)}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="NMS, threshold 0.5, by hand" times={[0.4, 1.4, 2.6, 3.6, 4.6, 5.6, 6.4, 7.4]} rows={[
        'a .92  d .88  b .81  c .67  e .55  f .12',
        `drop scores < ${S_MIN}: f gone`,
        <>{'keep '}{sp(DCOL.a, 'a')}{'; IoU(a,b) = '}{sp(COL.red, n3(r0.kills[0].iou))}{' → drop b'}</>,
        <>{'IoU(a,c) = '}{sp(COL.red, n3(r0.kills[1].iou))}{' → drop c'}</>,
        `IoU(a,d) = ${n3(r0.keeps[0].iou)}, IoU(a,e) = ${n3(r0.keeps[1].iou)}: stay`,
        <>{'keep '}{sp(DCOL.d, 'd')}{'; IoU(d,e) = '}{sp(COL.red, n3(r1.kills[0].iou))}</>,
        '→ drop e',
        <>{'left: '}{sp(COL.ink, NMS.kept.map((d) => d.id).join(', '))}{', one per object'}</>]} />
    </group>
  );
}
function T4Pic() {
  const t = useSceneTime(), steps = [{ t: 1.0, pick: 'a' }, { t: 3.2, pick: 'd' }];
  return (
    <group>
      <Above g={GA} children="before" /><Above g={GB} children="after" />
      <Img g={GA} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      <Img g={GB} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
      {DETS.filter((d) => d.s >= S_MIN).map((d) => <BoxO key={d.id} g={GA} b={d.box} color={DCOL[d.id]} width={2.2} />)}
      {NMS.kept.filter((_, i) => t >= steps[i].t + 1.2).map((d) => <BoxO key={d.id} g={GB} b={d.box} color={DCOL[d.id]} width={3.2} />)}
      <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>strongest first, then drop everything that overlaps it</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="scores and what survives" times={[0.4, 1.0, 1.6, 2.2, 2.8, 4.0]} rows={DETS.filter((d) => d.s >= S_MIN).sort((a, b) => b.s - a.s).map((d) => `${d.id}  score ${n2(d.s)}  ${NMS.kept.some((k) => k.id === d.id) ? 'kept' : 'suppressed'}`).concat([`${DETS.filter((d) => d.s >= S_MIN).length} boxes in, ${NMS.kept.length} out`])} />
    </group>
  );
}
function T4Sweep() {
  const t = useSceneTime();
  return (
    <group>
      {[0, 1, 2].map((k) => {
        const g: G = GS(k), s = NMS_SWEEP[k + 0], on = t >= 0.6 + k * 1.4;
        return (
          <group key={k}>
            <Above g={g} children={`threshold ${s.t}`} size={0.12} />
            <Img g={g} m={MASK} col={(v) => (v ? GREY(v) : '#f8fafc')} />
            {on && DETS.filter((d) => s.kept.includes(d.id)).map((d) => <BoxO key={d.id} g={g} b={d.box} color={DCOL[d.id]} width={2} />)}
            {on && <Under g={g} children={`${s.kept.length} boxes kept`} size={0.12} />}
          </group>
        );
      })}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="the threshold is a dial" times={[0.4, 1.4, 2.8, 4.2, 5.4]} rows={[
        ...NMS_SWEEP.slice(0, 3).map((s) => `threshold ${s.t}: keeps ${s.kept.join(' ')}`),
        'low: touching objects get merged',
        'high: duplicates survive']} />
    </group>
  );
}
export function NmsMovie() {
  return <Mv<T4> keys={['hand', 'picture', 'sweep']} dur={{ hand: 9.4, picture: 6.5, sweep: 7 }}
    cap={{ hand: '1 · Strongest first, drop its overlaps, repeat', picture: '2 · Six boxes become two', sweep: '3 · What the threshold changes' }}
    names={{ hand: '1 by hand', picture: '2 before and after', sweep: '3 threshold' }} render={(k) => (k === 'hand' ? <T4Hand /> : k === 'picture' ? <T4Pic /> : <T4Sweep />)} />;
}
