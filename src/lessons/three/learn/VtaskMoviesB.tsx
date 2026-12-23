/**
 * Vision-tasks story movies, part 2: class imbalance and focal loss (one- vs two-stage), mAP from a precision-recall table,
 * the per-pixel loss, Dice. Every scene order: the arithmetic on one concrete example, then the picture, then the general view.
 */
import { Above, Axes, BoxO, COL, CX, Dot, GA, GB, HB, Img, KC, KD, Label, Mv, Node, Arr, Outline, Poly, R, Seg, StepCard, Under, bx, by, gx, gy, hl, sp, tt, useSceneTime, type Bx } from './VtaskKit';
import {
  AP_BALL, AP_CAT, APT, CAT_BOX, BALL_BOX, CAT_D, CAT_GT, CE_BY_CLASS, CE_SUM, DB, DC, DC_BG, FOC, FOC_SUM, GAMMA, K_PROP, MAP50, MAP_COCO, MASK, MEAN_CE, NEG, N_ANCH, N_POS, P_EASY, P_HARD,
  PIXLOSS, PREDM, PROB, SAMPLE, SOFT, TASKS, TWO, TWO_INST, TWO_SEM, WORK_PX, WP, ANCHORS, AP_AT, n2, n3, prTable, CLASSES,
} from './vtaskStoryData';

const pct = (v: number) => `${n2(v * 100, 1)}%`;

/* ================= 5. one-stage vs two-stage, imbalance, focal loss ================= */
type T5 = 'hand' | 'pipes' | 'loss';
function T5Hand() {
  const t = useSceneTime(), pos = ANCHORS.filter((a) => a.best >= 0.5).map((a) => a.id);
  return (
    <group>
      <Label position={[-3.6, 1.8, 0.1]} size={0.14} color={COL.ink}>{`${N_ANCH} anchors, one dot each`}</Label>
      {ANCHORS.map((a, i) => <Dot key={a.id} p={[-4.7 + (i % 12) * 0.34, 1.35 - Math.floor(i / 12) * 0.34]} r={0.1} color={t >= 1.3 && pos.includes(a.id) ? (a.gt === 0 ? KD[1] : KD[2]) : '#cbd5e1'} z={0.1} />)}
      {t >= 1.3 && <Label position={[-3.0, -0.2, 0.1]} size={0.13} color={COL.slate}>{`coloured: ${N_POS} positives, grey: ${NEG} background`}</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="why easy background swamps the loss" times={[0.4, 1.4, 2.6, 3.8, 5.0, 6.2, 7.4]} rows={[
        `${N_ANCH} anchors: ${N_POS} positive, ${NEG} background`,
        `easy bg, p(object) = ${P_EASY}: −ln ${n2(1 - P_EASY)} = ${n3(FOC.easyCE)}`,
        `hard positive, p = ${P_HARD}: −ln ${P_HARD} = ${n3(FOC.hardCE)}`,
        <>{`${NEG} easy × ${n3(FOC.easyCE)} = `}{sp(COL.red, n3(FOC_SUM.negCE))}{` > ${n3(FOC.hardCE)}`}</>,
        `focal: multiply by (1 − p_t)^${GAMMA}`,
        `easy: ${n2(P_EASY ** 2, 4)} × ${n3(FOC.easyCE)} = ${FOC.easyFL.toFixed(6)}`,
        <>{`hard: ${n2((1 - P_HARD) ** 2)} × ${n3(FOC.hardCE)} = `}{sp(COL.grn, n3(FOC.hardFL))}</>]} />
    </group>
  );
}
function T5Pipes() {
  const t = useSceneTime();
  type N = { x: number; w: number; label: string; color?: string; at: number };
  const row = (y: number, name: string, nodes: N[]) => (
    <group>
      <Label position={[-4.85, y + 0.62, 0.1]} size={0.13} color={COL.ink} anchorX="left">{name}</Label>
      {nodes.map((n, i) => t >= n.at && (
        <group key={i}>
          {i > 0 && <Arr a={[nodes[i - 1].x + nodes[i - 1].w / 2, y]} b={[n.x - n.w / 2, y]} />}
          <Node x={n.x} y={y} w={n.w} h={0.5} label={n.label} color={n.color ?? '#64748b'} size={0.12} />
        </group>
      ))}
    </group>
  );
  return (
    <group>
      {row(1.1, 'one-stage', [
        { x: -4.4, w: 0.9, label: 'image', at: 0.4 }, { x: -3.1, w: 1.1, label: 'features', at: 1.2 },
        { x: -1.45, w: 1.6, label: `${N_ANCH} × 7 = ${N_ANCH * 7}`, color: COL.blu, at: 2.0 }, { x: 0.05, w: 0.8, label: 'NMS', color: COL.red, at: 2.8 }])}
      {row(-0.45, 'two-stage', [
        { x: -4.55, w: 0.8, label: 'image', at: 3.6 }, { x: -3.45, w: 1.0, label: 'features', at: 4.2 },
        { x: -1.75, w: 1.2, label: `${N_ANCH} × 5 = ${N_ANCH * 5}`, color: COL.org, at: 4.8 }, { x: -0.55, w: 0.7, label: `top ${K_PROP}`, color: COL.vio, at: 5.4 },
        { x: 0.55, w: 0.9, label: `${K_PROP} × 7 = ${K_PROP * 7}`, color: COL.grn, at: 6.0 }])}
      <Label position={[-2.0, -1.45, 0.1]} size={0.12} color={COL.slate}>{`second stage sees ${K_PROP} proposals, not ${N_ANCH} anchors`}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="two designs, counted" times={[0.4, 2.0, 3.6, 4.8, 6.0, 7.0]} rows={[
        <>{sp(COL.blu, 'one-stage')}{`: ${N_ANCH} anchors × (4+3)`}</>,
        `  = ${N_ANCH * 7} numbers, one pass`,
        <>{sp(COL.org, 'two-stage')}{`: ${N_ANCH} × (1+4) = ${N_ANCH * 5}`}</>,
        `  keep ${K_PROP} proposals`,
        `  ${K_PROP} × (4+3) = ${K_PROP * 7} more numbers`,
        `stage 2 samples ${SAMPLE.pos} positive : ${SAMPLE.neg} background`]} />
    </group>
  );
}
function T5Loss() {
  const t = useSceneTime(), g = tt(t, 0.6, 3.4), rows: [string, number, string][] = [
    [`${NEG} easy, plain`, FOC_SUM.negCE, COL.red], [`1 hard, plain`, FOC.hardCE, COL.org], [`${NEG} easy, focal`, FOC_SUM.negFL, '#94a3b8'], [`1 hard, focal`, FOC.hardFL, COL.grn]];
  return (
    <group>
      <Label position={[-2.1, 1.75, 0.1]} size={0.14} color={COL.ink}>total loss each group contributes</Label>
      {rows.map(([n, v, c], i) => <HB key={n} x={-3.5} y={1.0 - i * 0.62} w={3.9} v={v * g} max={2.3} color={c} label={n} text={g > 0.95 ? n3(v) : ''} h={0.3} />)}
      <StepCard position={[CX, 0.1, 0]} tone="rose" title="before and after the focal factor" times={[0.4, 1.4, 2.8, 4.0, 5.0]} rows={[
        `plain: easy ${n3(FOC_SUM.negCE)} vs hard ${n3(FOC.hardCE)}`,
        `  the easy ones outweigh the hard one`,
        `focal: easy ${n3(FOC_SUM.negFL)} vs hard ${n3(FOC.hardFL)}`,
        `hard share ${pct(FOC.hardCE / (FOC.hardCE + FOC_SUM.negCE))} → ${pct(FOC.hardFL / (FOC.hardFL + FOC_SUM.negFL))}`,
        `γ = ${GAMMA}: a dial for how much to ignore`]} />
    </group>
  );
}
export function StagesMovie() {
  return <Mv<T5> keys={['hand', 'pipes', 'loss']} dur={{ hand: 8.6, pipes: 8.2, loss: 7 }}
    cap={{ hand: '1 · Forty-three easy anchors against one hard one', pipes: '2 · One pass, or propose then refine', loss: '3 · The focal factor re-weights the sum' }}
    names={{ hand: '1 by hand', pipes: '2 two designs', loss: '3 the sum' }} render={(k) => (k === 'hand' ? <T5Hand /> : k === 'pipes' ? <T5Pipes /> : <T5Loss />)} />;
}

/* ================= 6. mAP ================= */
type T6 = 'hand' | 'curve' | 'thr';
const PB: Bx = { x0: -4.5, y0: -1.3, w: 4.6, h: 2.8, xr: [0, 1], yr: [0, 1] };
const T = AP_CAT;
function T6Hand() {
  const t = useSceneTime(), n = Math.min(7, Math.floor((t - 0.4) / 0.8) + 1);
  return (
    <group>
      <Axes b={PB} title="precision (up) against recall (right)" xl="recall" xt={[0, 0.5, 1]} yt={[0, 0.5, 1]} ts={0.11}>
        {T.rows.slice(0, Math.max(0, n)).map((r) => <Dot key={r.rank} p={[bx(PB, r.r), by(PB, r.p)]} r={0.07} color={r.ok ? COL.grn : COL.red} z={0.12} />)}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="rank by score, count as you go" times={[0.4, 1.2, 2.0, 2.8, 3.6, 4.4, 5.2, 6.4, 7.4]} rows={[
        '# score hit  TP/(TP+FP)   recall',
        ...T.rows.map((r) => `${r.rank}  ${n2(r.s)}  ${r.ok ? 'TP' : 'FP'}   ${r.tp}/${r.tp + r.fp} = ${n2(r.p)}    ${r.tp}/${CAT_GT} = ${n2(r.r)}`),
        <>{'AP = '}{sp(COL.ink, n3(T.ap))}{' (next scenes)'}</>].slice(0, 9)} />
    </group>
  );
}
function T6Curve() {
  const t = useSceneTime(), g = tt(t, 0.6, 3.2);
  const pts: [number, number][] = [[0, T.parts[0].pi]]; T.parts.forEach((p) => { pts.push([p.r1 * g, p.pi]); pts.push([p.r1 * g, (T.parts[T.parts.indexOf(p) + 1]?.pi) ?? 0]); });
  return (
    <group>
      <Axes b={PB} title="the envelope, and the area under it" xl="recall" xt={[0, 0.5, 1]} yt={[0, 0.5, 1]} ts={0.11}>
        {T.parts.map((p, i) => <R key={i} x={bx(PB, p.r0)} y={by(PB, 0)} w={(bx(PB, p.r1) - bx(PB, p.r0)) * g} h={by(PB, p.pi) - by(PB, 0)} color={i % 2 ? '#93c5fd' : '#bfdbfe'} opacity={0.85} z={0.04} />)}
        {T.rows.map((r) => <Dot key={r.rank} p={[bx(PB, r.r), by(PB, r.p)]} r={0.06} color={r.ok ? COL.grn : COL.red} z={0.12} />)}
        {T.parts.map((p, i) => g > 0.9 && <Seg key={i} a={[bx(PB, p.r0), by(PB, p.pi)]} b={[bx(PB, p.r1), by(PB, p.pi)]} color={COL.blu} width={3} z={0.1} />)}
      </Axes>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="AP = sum of strip areas" times={[0.4, 1.2, 2.0, 2.8, 3.6, 4.4, 5.2, 6.2]} rows={[
        'precision at recall r = best precision',
        'anywhere to the right of r',
        ...T.parts.map((p) => `${n2(p.r1 - p.r0)} × ${n2(p.pi)} = ${n3(p.area)}`),
        <>{'AP(cat) = '}{sp(COL.ink, n3(T.ap))}</>]} />
    </group>
  );
}
function T6Thr() {
  const t = useSceneTime(), g = tt(t, 0.5, 3.0);
  const B: Bx = { x0: -4.3, y0: -1.2, w: 4.9, h: 2.5, xr: [0, 10], yr: [0, 1] };
  return (
    <group>
      <Axes b={B} title="mean AP as the IoU threshold rises, 0.50 to 0.95" yt={[0, 0.5, 1]} ts={0.11}>
        {APT.map((a, i) => { const m = (a.cat + a.ball) / 2; return <R key={i} x={bx(B, i + 0.15)} y={by(B, 0)} w={bx(B, 0.7) - bx(B, 0)} h={(by(B, m) - by(B, 0)) * g} color={i === 0 ? COL.blu : i === 5 ? COL.vio : '#93c5fd'} z={0.05} />; })}
      </Axes>
      <Label position={[bx(B, 0.5), -1.55, 0.1]} size={0.11} color={COL.slate}>0.50</Label>
      <Label position={[bx(B, 5.5), -1.55, 0.1]} size={0.11} color={COL.slate}>0.75</Label>
      <Label position={[bx(B, 9.5), -1.55, 0.1]} size={0.11} color={COL.slate}>0.95</Label>
      <StepCard position={[CX, 0.1, 0]} tone="blue" title="mAP is a mean of means" times={[0.4, 1.4, 2.4, 3.6, 4.8, 6.0]} rows={[
        `AP(cat) at 0.5 = ${n3(AP_CAT.ap)}`,
        `AP(ball) at 0.5 = ${n3(AP_BALL.ap)}`,
        <>{'mAP@0.5 = '}{sp(COL.blu, n3(MAP50))}</>,
        `at 0.75: cat ${n3(AP_AT(0.75).cat)}, ball ${n3(AP_AT(0.75).ball)}`,
        `at 0.95: cat ${n3(AP_AT(0.95).cat)}, ball ${n3(AP_AT(0.95).ball)}`,
        <>{'mean of 10 thresholds = '}{sp(COL.vio, n3(MAP_COCO))}</>]} />
    </group>
  );
}
export function MapMovie() {
  return <Mv<T6> keys={['hand', 'curve', 'thr']} dur={{ hand: 9, curve: 8, thr: 7.5 }}
    cap={{ hand: '1 · Rank the detections, count hits as you go', curve: '2 · Smooth the zig-zag, add up the strips', thr: '3 · Average over classes and thresholds' }}
    names={{ hand: '1 by hand', curve: '2 the area', thr: '3 mAP' }} render={(k) => (k === 'hand' ? <T6Hand /> : k === 'curve' ? <T6Curve /> : <T6Thr />)} />;
}

/* ================= 7. per-pixel loss, semantic vs instance ================= */
type T7 = 'hand' | 'map' | 'instance';
const heat = (v: number) => { const k = Math.min(1, v / 2); const a = [248, 250, 252], b = [220, 38, 38]; return `#${a.map((x, i) => Math.round(x + (b[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
const [wi, wj] = WORK_PX;
function T7Hand() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="truth" /><Img g={GA} m={MASK} col={(v) => KC[v]} />
      {hl(GA, wi, wj, COL.ink)}
      <Above g={GB} children="probability of each class here" />
      {[0, 1, 2].map((k) => <HB key={k} x={-0.9} y={1.1 - k * 0.55} w={1.8} v={t >= 3.6 ? WP.p[k] : 0} max={1} color={KD[k]} label={['bg', 'cat', 'ball'][k]} text={t >= 3.6 ? n3(WP.p[k]) : ''} h={0.26} />)}
      <Label position={[-0.1, -0.6, 0.1]} size={0.13} color={COL.red}>{t >= 5.0 ? `loss −ln ${n3(WP.p[WP.y])} = ${n3(WP.loss)}` : ''}</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="the loss at one pixel" times={[0.4, 1.4, 2.6, 3.6, 5.0, 6.2]} rows={[
        `pixel (row ${wi}, col ${wj}): truth = cat`,
        `scores z = (${WP.z.map((v) => n2(v)).join(', ')})`,
        `e^z = (${WP.e.map((v) => n2(v)).join(', ')}), sum ${n2(WP.s)}`,
        `p = (${WP.p.map((v) => n3(v)).join(', ')})`,
        <>{'loss = −ln p(cat) = '}{sp(COL.red, n3(WP.loss))}</>,
        `largest p is background: wrong here`]} />
    </group>
  );
}
function T7Map() {
  const t = useSceneTime(), n = Math.floor(tt(t, 0.8, 4.5) * 64);
  const idx = (i: number, j: number) => i * 8 + j;
  return (
    <group>
      <Above g={GA} children="truth" /><Img g={GA} m={MASK} col={(v) => KC[v]} />
      <Above g={GB} children="loss at each pixel" /><Img g={GB} m={PIXLOSS} col={(v, i, j) => (idx(i, j) < n ? heat(v) : '#f1f5f9')} />
      <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>darker red = bigger loss</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="average over all 64 pixels" times={[0.4, 1.4, 2.4, 3.4, 4.6, 5.8]} rows={[
        `sum of 64 losses = ${n2(CE_SUM)}`,
        <>{'mean = '}{sp(COL.ink, `${n2(CE_SUM)} / 64 = ${n3(MEAN_CE)}`)}</>,
        ...CE_BY_CLASS.map((c) => `${CLASSES[c.k].padEnd(10)} ${String(c.n).padStart(2)} px, mean ${n3(c.mean)}`),
        'the ball and the cat’s edge cost most']} />
    </group>
  );
}
const IC = ['#eef2f7', '#fb923c', '#a78bfa'];
function T7Inst() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="semantic: class per pixel" /><Img g={GA} m={TWO_SEM} col={(v) => KC[v]} />
      <Above g={GB} children="instance: object per pixel" /><Img g={GB} m={TWO_INST} col={(v) => (t >= 3.0 ? IC[v] : KC[v ? 1 : 0])} />
      <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>two cats touching</Label>
      <StepCard position={[CX, 0.1, 0]} tone="violet" title="same pixels, two different questions" times={[0.4, 1.4, 2.6, 3.8, 5.0]} rows={[
        `semantic: ${TWO.semPx} cat pixels, 1 label`,
        `blobs of cat pixels: ${TWO.semComps}`,
        <>{'instance: '}{sp(IC[1], `A ${TWO.instA}`)}{' + '}{sp(IC[2], `B ${TWO.instB}`)}</>,
        `separate objects: ${TWO.instComps}`,
        'counting needs instances']} />
    </group>
  );
}
export function PixelLossMovie() {
  return <Mv<T7> keys={['hand', 'map', 'instance']} dur={{ hand: 8, map: 7.5, instance: 6.5 }}
    cap={{ hand: '1 · One pixel: softmax, then −ln of the true class', map: '2 · Every pixel has a loss; the mean is the training signal', instance: '3 · Semantic labels cannot count objects' }}
    names={{ hand: '1 one pixel', map: '2 all pixels', instance: '3 instances' }} render={(k) => (k === 'hand' ? <T7Hand /> : k === 'map' ? <T7Map /> : <T7Inst />)} />;
}

/* ================= 8. Dice ================= */
type T8 = 'hand' | 'overlay' | 'trap';
const OC = (g: number[][], p: number[][], k: number) => (v: number, i: number, j: number) => {
  const a = g[i][j] === k, b = p[i][j] === k;
  void v; return a && b ? '#4ade80' : a ? '#f87171' : b ? '#60a5fa' : '#f8fafc';
};
function T8Hand() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children="truth: cat" /><Img g={GA} m={MASK} col={(v) => (v === 1 ? KC[1] : '#f8fafc')} />
      <Above g={GB} children="prediction: cat" /><Img g={GB} m={PREDM} col={(v) => (v === 1 ? '#60a5fa' : '#f8fafc')} />
      {t >= 3.4 && <Img g={GB} m={PREDM} col={OC(MASK, PREDM, 1)} z={0.05} />}
      <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>green hit, red missed, blue extra</Label>
      <StepCard position={[CX, 0.1, 0]} tone="green" title="Dice and IoU, counted" times={[0.4, 1.4, 2.6, 3.6, 4.8, 6.0, 7.0]} rows={[
        `truth has ${DC.tp + DC.fn} cat pixels`,
        `prediction has ${DC.tp + DC.fp}`,
        <>{sp(COL.grn, `TP ${DC.tp}`)}{'  '}{sp(COL.blu, `FP ${DC.fp}`)}{'  '}{sp(COL.red, `FN ${DC.fn}`)}</>,
        `Dice = 2×${DC.tp} / (2×${DC.tp} + ${DC.fp} + ${DC.fn}) = ${n3(DC.dice)}`,
        `IoU = ${DC.tp} / (${DC.tp} + ${DC.fp} + ${DC.fn}) = ${n3(DC.iou)}`,
        `2×${n3(DC.iou)} / (1 + ${n3(DC.iou)}) = ${n3((2 * DC.iou) / (1 + DC.iou))}`,
        'Dice always sits above IoU']} />
    </group>
  );
}
function T8Overlay() {
  const t = useSceneTime();
  return (
    <group>
      <Above g={GA} children={`cat: Dice ${n3(DC.dice)}`} /><Img g={GA} m={MASK} col={OC(MASK, PREDM, 1)} />
      <Above g={GB} children={`ball: Dice ${n3(DB.dice)}`} />
      <Img g={GB} m={MASK} col={OC(MASK, PREDM, 2)} />
      {t >= 3 && <Label position={[-1.2, -1.45, 0.1]} size={0.12} color={COL.slate}>green hit, red missed, blue extra</Label>}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="the same count for the ball" times={[0.4, 1.4, 2.4, 3.6, 4.8]} rows={[
        `ball: TP ${DB.tp}, FP ${DB.fp}, FN ${DB.fn}`,
        `Dice = 2×${DB.tp} / (2×${DB.tp} + ${DB.fp} + ${DB.fn}) = ${n3(DB.dice)}`,
        `IoU = ${DB.tp} / ${DB.tp + DB.fp + DB.fn} = ${n3(DB.iou)}`,
        `pixel accuracy for the ball mask: ${pct(DB.acc)}`,
        'small objects hide in accuracy']} />
    </group>
  );
}
function T8Trap() {
  const t = useSceneTime(), g = tt(t, 0.6, 3.2);
  const rows: [string, number, string][] = [['model: accuracy', DC.acc, COL.blu], ['model: Dice', DC.dice, COL.grn], ['all-background: accuracy', DC_BG.acc, COL.blu], ['all-background: Dice', DC_BG.dice, COL.grn]];
  return (
    <group>
      <Label position={[-2.0, 1.75, 0.1]} size={0.14} color={COL.ink}>scoring the cat mask</Label>
      {rows.map(([n, v, c], i) => <HB key={n} x={-2.9} y={1.0 - i * 0.62} w={3.3} v={v * g} max={1} color={c} label={n} text={g > 0.95 ? n3(v) : ''} h={0.3} />)}
      <StepCard position={[CX, 0.1, 0]} tone="green" title="why a loss uses Dice, and how" times={[0.4, 1.6, 3.0, 4.4, 5.6, 6.8]} rows={[
        `predict nothing: accuracy ${n2(DC_BG.acc)}, Dice 0`,
        'soft Dice uses probabilities, not 0 / 1',
        `Σ p·g = ${n2(SOFT.pg)}, Σ p = ${n2(SOFT.sp)}, Σ g = ${n2(SOFT.sg)}`,
        `Dice = 2×${n2(SOFT.pg)} / (${n2(SOFT.sp)} + ${n2(SOFT.sg)}) = ${n3(SOFT.dice)}`,
        <>{'loss = 1 − Dice = '}{sp(COL.red, n3(SOFT.loss))}</>,
        'often added to cross-entropy']} />
    </group>
  );
}
export function DiceMovie() {
  return <Mv<T8> keys={['hand', 'overlay', 'trap']} dur={{ hand: 8.4, overlay: 6.5, trap: 8 }}
    cap={{ hand: '1 · Count hits, misses and extras', overlay: '2 · The ball: half found, 97% “accurate”', trap: '3 · Why accuracy misleads and Dice does not' }}
    names={{ hand: '1 by hand', overlay: '2 cat and ball', trap: '3 accuracy trap' }} render={(k) => (k === 'hand' ? <T8Hand /> : k === 'overlay' ? <T8Overlay /> : <T8Trap />)} />;
}
void [BoxO, Outline, Poly, Under, gx, gy, CAT_BOX, BALL_BOX, CAT_D, PROB, TASKS, prTable];
