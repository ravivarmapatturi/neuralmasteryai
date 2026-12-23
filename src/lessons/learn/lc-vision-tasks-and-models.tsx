import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AnchorMovie, IouMovie, NmsMovie, TasksMovie } from '../three/learn/VtaskMoviesA';
import { DiceMovie, MapMovie, PixelLossMovie, StagesMovie } from '../three/learn/VtaskMoviesB';
import { OpenVocabMovie, PoseMovie, TrackMovie, UnetMovie } from '../three/learn/VtaskMoviesC';
import {
  AP_AT, AP_BALL, AP_CAT, ANCH_IOU, BASE, CAT_BOX, CAT_GT, CE_BY_CLASS, CLS, CLS_Z, CONV, DB, DC, DC_BG, DEC, DEC_IOU, DIFF, ENC, ERR, FIX_WRONG, FOC, FOC_SUM, GC, GREEDY, HARD, IOU1, MAP50, MAP_COCO, MEAN_CE, NEG,
  NMS, NMS_SWEEP, N_ANCH, N_POS, OKS, OPTIMAL, OV, OV2, OV_B, POS_BALL, POS_CAT, PRED, SHIFT, SL1, SOFT, TASKS, TM, TWO, UP_WRONG, WIN3, WP, WORK_PX, K_PROP, SAMPLE, GAMMA, P_EASY, P_HARD,
  depth, depthErr, n2, n3, norm, BALL_GT, TH, REGION, PROMPTS, COS, TEMP, NEWP, REGION_B, UB, UBLK, HM_MAX, KP_GT, MAX_QUANT, OBJ_AREA, KAPPA, TRK, NDET, IOU_MIN, S_MIN, FOCAL_PX, iouParts,
} from '../three/learn/vtaskStoryData';

const FLOW = ['Four tasks', 'IoU', 'Anchors', 'NMS', 'One or two', 'mAP', 'Pixel loss', 'Dice', 'U-Net', 'Keypoints', 'Tracking', 'Words', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Vision tasks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const pct = (v: number) => `${n2(v * 100, 1)}%`;
const T = AP_CAT;
const P11 = iouParts(TRK[0].box, NDET[0].box);

const STEPS: LessonStep[] = [
  {
    title: 'Four tasks on one tiny image',
    body: (
      <>
        <p className="lsn-definition"><b>Classification</b> names the image, <b>detection</b> draws a box and a name around each object, <b>segmentation</b> gives every pixel a class, and <b>keypoints</b> mark a few named points on an object. They differ in the shape of the answer, and everything else in this lesson follows from that shape.</p>
        <p>{`Take the smallest image that has two objects: 8 × 8 = ${TASKS.px} pixels, a cat of ${TASKS.cat} pixels and a ball of ${TASKS.ball}, the other ${TASKS.bg} background. For classification the network outputs one score per class; with scores z = (${CLS_Z.map((v) => n2(v, 1)).join(', ')}) for cat, ball, other, the softmax is e^z = (${CLS.e.map((v) => n2(v)).join(', ')}), their sum is ${n2(CLS.s)}, and p(cat) = ${n2(CLS.e[0])} / ${n2(CLS.s)} = ${n3(CLS.p[0])}. One label for the whole picture, and no hint of where the cat is.`}</p>
        <p>{`Detection answers “where” with a box. Each object needs its four box numbers plus a score for each of three classes (background, cat, ball), 4 + 3 = 7, so two objects are ${TASKS.detOut} numbers. Segmentation labels every pixel among the three classes: ${TASKS.px} × 3 = ${TASKS.segOut} numbers. Keypoints give three named points on the cat, each an (x, y) pair: ${TASKS.kpOut} numbers. The cost of collecting labels grows the same way, a word for classification and a painted mask for segmentation, which is why a team picks the cheapest task that still answers its question.`}</p>
        <p>The pieces behind these heads, convolutions, pooling and the networks built from them, are in <a href="/lessons/lc-cnns">convolutional networks</a> and <a href="/lessons/lc-vision-architectures">vision architectures</a>; the filters and masks that precede them are in <a href="/lessons/lc-vision-fundamentals">kernels, masks and preprocessing</a>. This lesson is about the heads and the numbers that score them.</p>
      </>
    ),
    stage: at(0, <TasksMovie />),
    takeaway: 'The same pixels support four different outputs; the output shape decides the loss and the metric.',
  },
  {
    title: 'IoU: overlap over union, counted in cells',
    body: (
      <>
        <p className="lsn-definition"><b>Intersection over union</b> (IoU) scores how well two boxes agree: the area they share divided by the area they cover together. It is 1 for identical boxes and 0 for boxes that do not touch.</p>
        <p>{`Our cat’s true box is [${CAT_BOX.join(', ')}] in pixel-edge coordinates, 5 wide and 4 tall, area ${IOU1.aa}. A prediction is [${PRED.join(', ')}]: also 5 × 4, area ${IOU1.ab}, but one pixel right and one down. The overlap runs from x = ${IOU1.box[0]} to ${IOU1.box[2]}, ${IOU1.iw} wide, and from y = ${IOU1.box[1]} to ${IOU1.box[3]}, ${IOU1.ih} tall, so the intersection is ${IOU1.iw} × ${IOU1.ih} = ${IOU1.inter}. The union counts the shared part once: ${IOU1.aa} + ${IOU1.ab} − ${IOU1.inter} = ${IOU1.uni}. IoU = ${IOU1.inter} / ${IOU1.uni} = ${n3(IOU1.iou)}.`}</p>
        <Tex block>{String.raw`\mathrm{IoU}(A,B) = \frac{|A \cap B|}{|A \cup B|} = \frac{|A \cap B|}{|A| + |B| - |A \cap B|}`}</Tex>
        <p>{`Nudging a box by one pixel already costs a lot. Sliding the prediction right by 0, 1, 2, 3, 4, 5 pixels gives IoU ${SHIFT.map((s) => n3(s.iou)).join(', ')}: one pixel of 5 loses a third, and at five pixels the boxes just touch. Whether this counts as a hit is the evaluator’s choice. The prediction above (${n3(IOU1.iou)}) misses at the common threshold of 0.5, as do boxes shifted two pixels or more; a one-pixel shift keeps ${n3(SHIFT[1].iou)}, a hit at 0.5 and a miss at 0.75.`}</p>
      </>
    ),
    stage: at(1, <IouMovie />),
    takeaway: 'IoU is shared area over combined area; a one-pixel slip on a small box already costs a third.',
  },
  {
    title: 'Anchors and box regression',
    body: (
      <>
        <p>{`A detector does not guess a box from nothing. It starts from anchors, fixed boxes laid over the image, and predicts four small corrections for each. On our 8 × 8 image put an anchor centre every 2 pixels (4 × 4 = 16 centres) with three shapes, 2 × 2, 4 × 4 and 6 × 4: ${N_ANCH} anchors. Score each against both true boxes. Those with IoU of at least 0.5 are positives: ${N_POS} of them (${POS_CAT} for the cat, ${POS_BALL} for the ball); the other ${N_ANCH - N_POS} are background.`}</p>
        <p>{`Now one positive worked in full. The anchor is centred at (3, 3), 4 wide and 4 tall, so it is the box [1, 1, 5, 5]; its IoU with the cat is ${n2(ANCH_IOU)}. The cat is centred at (${GC.cx}, ${GC.cy}), ${GC.w} wide and ${GC.h} tall. The network is trained to output four numbers measured against the anchor: tx = (${GC.cx} − 3) / 4 = ${n3(ENC.t[0])}, ty = (${GC.cy} − 3) / 4 = ${n3(ENC.t[1])}, tw = ln(${GC.w} / 4) = ${n3(ENC.t[2])}, th = ln(${GC.h} / 4) = ${n3(ENC.t[3])}. Dividing by the anchor’s size makes the numbers mean the same thing for a big box and a small one, and the log turns “a quarter wider” into a small, symmetric number.`}</p>
        <Tex block>{String.raw`t_x = \frac{x - x_a}{w_a},\quad t_y = \frac{y - y_a}{h_a},\quad t_w = \ln\frac{w}{w_a},\quad t_h = \ln\frac{h}{h_a}`}</Tex>
        <p>{`Suppose the network instead says (${TH.map((v) => n2(v)).join(', ')}). Its differences from the targets are (${DIFF.map((v) => n3(v)).join(', ')}); the smooth-L1 loss, ½d² when |d| < 1, gives ${SL1.map((v) => n3(v)).join(', ')}, total ${n3(SL1.reduce((a, b) => a + b, 0))}. Decoding the prediction gives a centre of (${n2(DEC.cx)}, ${n2(DEC.cy)}) and a size of ${n2(DEC.w)} × ${n2(DEC.h)}, whose IoU with the cat is ${n3(DEC_IOU)}: worse than the anchor’s ${n2(ANCH_IOU)}, so training has more to do. Decoding the true offsets recovers the cat exactly (3 + ${n3(ENC.t[0])} × 4 = ${GC.cx}).`}</p>
      </>
    ),
    stage: at(2, <AnchorMovie />),
    takeaway: 'Boxes are predicted as four offsets from an anchor, measured in the anchor’s own size.',
  },
  {
    title: 'Non-max suppression, step by step',
    body: (
      <>
        <p className="lsn-definition"><b>Non-max suppression</b> (NMS) turns many overlapping candidate boxes into one box per object: keep the highest-scoring box, throw away every remaining box that overlaps it too much, and repeat on what is left.</p>
        <p>{`A detector fires on many anchors near each object, so the cat produces several boxes. Our six candidates are a (score .92), d (.88), b (.81), c (.67), e (.55) and f (.12). First discard scores below ${n2(S_MIN, 1)}: f goes. The best remaining is a. Its IoU with b is ${n3(NMS.rounds[0].kills[0].iou)} and with c ${n3(NMS.rounds[0].kills[1].iou)}, both over the 0.5 threshold, so b and c are suppressed; d and e do not touch a (IoU 0), so they stay. The next best is d; its IoU with e is ${n3(NMS.rounds[1].kills[0].iou)}, so e is suppressed. What is left is a and d: one box per object.`}</p>
        <p>{`The threshold is a real choice. At 0.3 or 0.5 the result is ${NMS_SWEEP[0].kept.join(' and ')}. Raise it to 0.7 and nothing overlaps enough to be removed (the largest overlap was ${n3(NMS.rounds[0].kills[0].iou)}), so ${NMS_SWEEP[2].kept.length} boxes survive and the cat is reported three times. Set it too low and two cats standing side by side lose one of them. Variants soften this: soft-NMS lowers a neighbour’s score instead of deleting it, and some detectors avoid NMS altogether by matching each object to exactly one prediction during training.`}</p>
      </>
    ),
    stage: at(3, <NmsMovie />),
    takeaway: 'Keep the strongest box, drop its overlaps, repeat; the threshold trades duplicates against merged neighbours.',
  },
  {
    title: 'One-stage or two-stage: the imbalance problem',
    body: (
      <>
        <p>{`Look again at the anchors: ${N_POS} are positive and ${NEG} are background. A one-stage detector predicts class and box offsets for all ${N_ANCH} anchors in one pass, ${N_ANCH} × (4 + 3) = ${N_ANCH * 7} numbers. A two-stage detector first scores each anchor only as object or not and adjusts its box (${N_ANCH} × (1 + 4) = ${N_ANCH * 5} numbers), keeps the best ${K_PROP} proposals, and a second head classifies and refines just those (${K_PROP} × (4 + 3) = ${K_PROP * 7} numbers). It also trains that second head on a chosen mix, say ${SAMPLE.pos} positive to ${SAMPLE.neg} background.`}</p>
        <p>{`The one-stage design has a problem the mix solves for the other. Take an easy background anchor where the network says p(object) = ${P_EASY}: its cross-entropy loss is −ln ${n2(1 - P_EASY)} = ${n3(FOC.easyCE)}. A hard positive at p = ${P_HARD} has −ln ${P_HARD} = ${n3(FOC.hardCE)}. Each easy loss is small, but there are ${NEG} of them: ${NEG} × ${n3(FOC.easyCE)} = ${n3(FOC_SUM.negCE)}, more than the one positive that still needs learning (${n3(FOC.hardCE)}). The focal loss multiplies each term by (1 − p_t)^γ, where p_t is the probability given to the right answer; with γ = ${GAMMA} the easy term becomes ${n2(P_EASY ** 2, 4)} × ${n3(FOC.easyCE)} = ${FOC.easyFL.toFixed(6)}, so all ${NEG} together add ${n3(FOC_SUM.negFL)}, while the hard positive keeps ${n2((1 - P_HARD) ** 2)} × ${n3(FOC.hardCE)} = ${n3(FOC.hardFL)}. The hard example’s share of the total goes from ${pct(FOC.hardCE / (FOC.hardCE + FOC_SUM.negCE))} to ${pct(FOC.hardFL / (FOC.hardFL + FOC_SUM.negFL))}.`}</p>
        <Tex block>{String.raw`\mathrm{FL}(p_t) = -(1 - p_t)^{\gamma}\,\ln p_t`}</Tex>
        <p>As a rule of thumb, which is a general tendency and not a measured number from this toy, two-stage detectors have tended to be a little more accurate on small and crowded objects and one-stage detectors faster and simpler to deploy; the gap has narrowed as one-stage training tricks like this one matured.</p>
      </>
    ),
    stage: at(4, <StagesMovie />),
    takeaway: 'Most anchors are easy background; focal loss, or sampling in two stages, keeps them from drowning the few that matter.',
  },
  {
    title: 'Mean average precision, from a table',
    body: (
      <>
        <p className="lsn-definition"><b>Average precision</b> (AP) summarises a detector on one class: rank its detections by confidence, trace precision against recall as you go down the list, and take the area under that curve. <b>mAP</b> averages AP over classes, and the COCO form also averages over IoU thresholds.</p>
        <p>{`Seven cat detections, in score order, over a test set with ${CAT_GT} real cats. A detection is a hit (TP) if its IoU with a cat is at least 0.5, otherwise a miss (FP). Going down the list: ${T.rows.map((r) => `${r.rank}: ${r.ok ? 'TP' : 'FP'}, precision ${r.tp}/${r.tp + r.fp} = ${n2(r.p)}, recall ${r.tp}/${CAT_GT} = ${n2(r.r)}`).join('; ')}. Precision is hits so far over detections so far, recall is hits so far over all real cats.`}</p>
        <p>{`The curve zig-zags, so each recall level uses the best precision at that recall or higher. The recall steps then give strips: ${T.parts.map((p) => `${n2(p.r1 - p.r0)} × ${n2(p.pi)} = ${n3(p.area)}`).join(', ')}. Added up, AP(cat) = ${n3(T.ap)}. The same recipe on three ball detections against ${BALL_GT} real balls gives AP(ball) = ${n3(AP_BALL.ap)}, so mAP at 0.5 is (${n3(T.ap)} + ${n3(AP_BALL.ap)}) / 2 = ${n3(MAP50)}.`}</p>
        <p>{`Strict thresholds punish loose boxes: the same detections score ${n3(AP_AT(0.75).cat)} for the cat at 0.75 and ${n3(AP_AT(0.95).cat)} at 0.95. The COCO-style number averages the ten thresholds 0.50, 0.55, … 0.95 over both classes and gets ${n3(MAP_COCO)}. Quote the threshold with the number; “mAP” alone is ambiguous. (Here every hit is assumed to match a different object; real evaluators also count a second box on the same object as a miss.)`}</p>
      </>
    ),
    stage: at(5, <MapMovie />),
    takeaway: 'AP is the area under a precision-recall staircase; mAP averages it over classes, and COCO also over IoU thresholds.',
  },
  {
    title: 'Segmentation: a loss at every pixel',
    body: (
      <>
        <p className="lsn-definition"><b>Semantic segmentation</b> gives every pixel a class and trains with the same cross-entropy as classification, once per pixel, averaged. <b>Instance segmentation</b> goes further and gives each separate object its own label.</p>
        <p>{`One pixel first: row ${WORK_PX[0]}, column ${WORK_PX[1]}, which is the left edge of the cat. Here the network is a stand-in: its scores are the true mask blurred over 3 × 3 neighbours (and the cat’s channel shifted one pixel right, as a localisation error), so the numbers are exact but not from a trained model. At this pixel its three scores are z = (${WP.z.map((v) => n2(v)).join(', ')}); e^z = (${WP.e.map((v) => n2(v)).join(', ')}), sum ${n2(WP.s)}, so p = (${WP.p.map((v) => n3(v)).join(', ')}) for background, cat, ball. The truth is cat, so the loss is −ln ${n3(WP.p[1])} = ${n3(WP.loss)}, and the network’s favourite is background: wrong.`}</p>
        <p>{`Do that at all 64 pixels and average: the losses sum to ${n2(MEAN_CE * 64)}, so the mean is ${n3(MEAN_CE)}. By class, the ${CE_BY_CLASS[0].n} background pixels average ${n3(CE_BY_CLASS[0].mean)}, the ${CE_BY_CLASS[1].n} cat pixels ${n3(CE_BY_CLASS[1].mean)} and the ${CE_BY_CLASS[2].n} ball pixels ${n3(CE_BY_CLASS[2].mean)}: the rare, small classes cost the most per pixel, the first sign of the imbalance the next step measures.`}</p>
        <p>{`Semantic labels cannot count. Two cats touching form ${TWO.semPx} cat pixels and ${TWO.semComps} connected blob, no matter how many animals there are. An instance mask gives each its own id, ${TWO.instA} pixels and ${TWO.instB} pixels, and counts ${TWO.instComps}. Panoptic segmentation combines the two: instance ids for countable things, one class label for stuff like sky.`}</p>
      </>
    ),
    stage: at(6, <PixelLossMovie />),
    takeaway: 'Per-pixel cross-entropy is classification repeated 64 times; instances are needed to count.',
  },
  {
    title: 'Dice: a score that cares about small things',
    body: (
      <>
        <p className="lsn-definition">The <b>Dice coefficient</b> scores a predicted mask against the true one as twice the overlap divided by the two sizes added: 2·TP / (2·TP + FP + FN). It is the segmentation cousin of IoU.</p>
        <p>{`Keep our stand-in prediction and count the cat. The truth has ${DC.tp + DC.fn} cat pixels, the prediction ${DC.tp + DC.fp}. ${DC.tp} are in both (TP), ${DC.fp} is predicted but not real (FP) and ${DC.fn} real ones were missed (FN). Dice = 2 × ${DC.tp} / (2 × ${DC.tp} + ${DC.fp} + ${DC.fn}) = ${DC.tp * 2} / ${2 * DC.tp + DC.fp + DC.fn} = ${n3(DC.dice)}. IoU for the same masks is ${DC.tp} / (${DC.tp} + ${DC.fp} + ${DC.fn}) = ${n3(DC.iou)}, and the two are linked by Dice = 2·IoU / (1 + IoU): 2 × ${n3(DC.iou)} / ${n3(1 + DC.iou)} = ${n3(DC.dice)}.`}</p>
        <Tex block>{String.raw`\mathrm{Dice} = \frac{2\,TP}{2\,TP + FP + FN} = \frac{2\,|P \cap G|}{|P| + |G|}`}</Tex>
        <p>{`Why not just count correct pixels? For the ball the model finds ${DB.tp} of ${DB.tp + DB.fn} pixels: Dice ${n3(DB.dice)}, yet pixel accuracy on the ball mask is ${pct(DB.acc)}, because ${TASKS.px - TASKS.ball} of the ${TASKS.px} pixels are not ball. A model that predicts nothing at all scores ${pct(DC_BG.acc)} on the cat mask and a Dice of 0. As a training loss, use the probabilities instead of 0 and 1: soft Dice = 2 Σ p·g / (Σ p + Σ g) = 2 × ${n2(SOFT.pg)} / (${n2(SOFT.sp)} + ${n2(SOFT.sg)}) = ${n3(SOFT.dice)}, so the loss 1 − Dice is ${n3(SOFT.loss)}. It is usually added to cross-entropy, which supplies smooth gradients while Dice supplies the balance.`}</p>
      </>
    ),
    stage: at(7, <DiceMovie />),
    takeaway: 'Dice counts only the object, so a tiny object cannot hide behind a sea of easy background.',
  },
  {
    title: 'U-Net: skip connections bring the edges back',
    body: (
      <>
        <p>{`To label every pixel a network needs both “what is this” (which comes from looking at a wide area, so from shrinking the image) and “exactly where” (which the shrinking destroys). A U-Net goes down, comes back up, and copies the early, sharp features straight across to the matching level. Take one 2 × 2 block of our cat mask, rows ${UB[0] * 2}–${UB[0] * 2 + 1} and columns ${UB[1] * 2}–${UB[1] * 2 + 1}, with cells (${UBLK.cells.join(', ')}) in reading order: only one cell is cat. Max-pooling reduces the block to its largest value, ${UBLK.pooled}, which says “something is in here”. Upsampling copies that ${UBLK.pooled} into all four cells, so ${UBLK.cells.filter((v) => v !== UBLK.pooled).length} of the four are now wrong.`}</p>
        <p>{`The skip connection hands the decoder the original, unpooled cells (${UBLK.cells.join(', ')}) next to the blurry upsampled ones (${UBLK.cells.map(() => UBLK.pooled).join(', ')}). In this toy the merge is “keep a 1 only if both agree”, and the block comes out exact. Over the whole mask, pooling and upsampling alone leave ${UP_WRONG} wrong cells, all along the edge; with the skip merge there are ${FIX_WRONG}. A real decoder learns its merge from data, so it is not this exact, but the information it needs is now available.`}</p>
        <p>{`The cost is small. A decoder layer with a 3 × 3 kernel and 16 channels in and out has 3·3·16·16 = ${CONV.plain} weights. Concatenating a 16-channel skip doubles the input channels, 3·3·32·16 = ${CONV.skip}: twice that one layer’s weights, in return for the sharp boundaries. The encoder halves the size and doubles the channels at each level (8 × 8 × 16, 4 × 4 × 32, 2 × 2 × 64 in the figure). The same “carry the early features forward” idea is the residual connection of <a href="/lessons/lc-vision-architectures">vision architectures</a>, used there to help gradients instead of edges.`}</p>
      </>
    ),
    stage: at(8, <UnetMovie />),
    takeaway: 'Pooling forgets where; the skip connection hands the early, exact features to the decoder.',
  },
  {
    title: 'Keypoints and pose: heatmaps and OKS',
    body: (
      <>
        <p>{`Pose and landmark models usually do not output coordinates directly. They output one heatmap per keypoint, a grid that is high near where the point is, and read the point off the heatmap. Take the nose. The network’s heatmap peaks at row ${HM_MAX.i}, column ${HM_MAX.j} with value ${n3(HM_MAX.v)}, and the hard argmax says the nose is at the middle of that cell, (${HARD[0]}, ${HARD[1]}). The true nose is at (${KP_GT[2][0]}, ${KP_GT[2][1]}), so the hard reading is off by ${n3(ERR.hard)}, and no hard argmax can do better than the cell size allows (at worst ${n2(MAX_QUANT)} pixels).`}</p>
        <p>{`A soft argmax reads between the cells: take the 3 × 3 window around the peak, use the heat values as weights (they sum to ${n3(WIN3.s)}), and average the cell centres. That gives x = ${n3(WIN3.soft[0])} and y = ${n3(WIN3.soft[1])}, off by ${n3(ERR.soft)}, less than half the hard error.`}</p>
        <p>{`Scoring needs to forgive a large animal for the same pixel error that would ruin a small one. Object keypoint similarity does this: for each labelled keypoint, e = exp(−d² / (2 s² κ²)), where d is the distance, s² the object’s area (${OBJ_AREA} here) and κ a per-keypoint tolerance (${KAPPA[0]} for ears, ${KAPPA[2]} for the nose). Left ear: d² = ${n2(OKS.rows[0].d2)}, 2 · ${OBJ_AREA} · ${KAPPA[0]}² = ${n2(OKS.rows[0].den)}, e = ${n3(OKS.rows[0].e)}. Nose: d² = ${n3(OKS.rows[2].d2)}, e = ${n3(OKS.rows[2].e)}. The right ear is not visible, so it is left out; OKS is the mean over visible points, (${n3(OKS.rows[0].e)} + ${n3(OKS.rows[2].e)}) / 2 = ${n3(OKS.oks)}. For several people, top-down methods detect each person and pose them one by one, bottom-up methods find all keypoints once and group them, whose cost grows more slowly with crowd size.`}</p>
      </>
    ),
    stage: at(9, <PoseMovie />),
    takeaway: 'A heatmap read between its cells beats a hard argmax; OKS scales the allowed error by object size.',
  },
  {
    title: 'Across frames: tracking by IoU, and depth',
    body: (
      <>
        <p>{`Video adds a question: which box in this frame is the same object as a box in the last one? Tracking by detection runs the detector every frame and matches new boxes to old tracks by IoU. Two tracks T1 [${TRK[0].box.join(', ')}] and T2 [${TRK[1].box.join(', ')}], and two new detections D1 [${NDET[0].box.join(', ')}] and D2 [${NDET[1].box.join(', ')}]. T1 with D1: overlap ${P11.inter}, union ${P11.aa} + ${P11.ab} − ${P11.inter} = ${P11.uni}, IoU ${n3(TM[0][0])}. T1 with D2: ${n3(TM[0][1])}. T2 with D1: ${n3(TM[1][0])}. T2 with D2: ${n3(TM[1][1])}. Matches below ${n2(IOU_MIN, 1)} are refused.`}</p>
        <p>{`Greedy matching takes the best pair first: T2–D1 at ${n2(TM[1][0])}. That leaves T1 only D2 at ${n3(TM[0][1])}, below the cut-off, so T1 is lost: total ${n2(GREEDY.total)}. Choosing the pairs together does better: T1–D1 (${n2(TM[0][0])}) and T2–D2 (${n2(TM[1][1])}) sum to ${n2(OPTIMAL.total)}, and both tracks live. The Hungarian algorithm finds the best total exactly. Real trackers add a motion model to predict where each box will be before matching, and appearance features to keep identities through occlusion.`}</p>
        <p>{`Depth from two cameras follows from similar triangles: Z = f·B / d, with focal length f = ${FOCAL_PX} pixels and baseline B = ${BASE} m. A disparity of 84 pixels is ${n2(depth(84), 1)} m and 8.4 pixels is ${n2(depth(8.4), 1)} m. The error from one pixel of disparity is Z² / (f·B): ${n2(depthErr(1) * 100, 1)} cm at 1 m but ${n2(depthErr(10))} m at 10 m, and doubling the baseline to ${n2(BASE * 2)} m halves it to ${n2(depthErr(10, BASE * 2))} m. From a single camera, depth is learned from examples and is usually only relative. Optical flow, a motion vector per pixel under the assumption that brightness does not change as things move, feeds both tracking and video models.`}</p>
      </>
    ),
    stage: at(10, <TrackMovie />),
    takeaway: 'Match boxes across frames by IoU, choosing pairs together; stereo depth error grows with the square of distance.',
  },
  {
    title: 'Foundation and open-vocabulary models',
    body: (
      <>
        <p>{`A classifier’s last layer has one row per class it was trained on, so a new class means new training. An open-vocabulary model replaces that fixed layer with a comparison: an image encoder turns a region into a vector, a text encoder turns any phrase into a vector in the same space, and the best match wins. Real vectors have hundreds of numbers; use two so we can draw them. The region is r = (${REGION.join(', ')}), with length √(${REGION[0]}² + ${REGION[1]}²) = ${n2(norm(REGION))}.`}</p>
        <p>{`Three prompts: “${PROMPTS[0].name}” (${PROMPTS[0].v.join(', ')}), “${PROMPTS[1].name}” (${PROMPTS[1].v.join(', ')}), “${PROMPTS[2].name}” (${PROMPTS[2].v.join(', ')}). The cosine, the dot product over the two lengths, is cat ${n3(COS[0].cos)}, ball ${n3(COS[1].cos)} and dog ${n3(COS[2].cos)}; for the cat, ${REGION[0]}·${PROMPTS[0].v[0]} + ${REGION[1]}·${PROMPTS[0].v[1]} = ${n2(COS[0].dot, 1)} and ${n2(COS[0].dot, 1)} / (${n2(norm(REGION))} × ${n2(norm(PROMPTS[0].v))}) = ${n3(COS[0].cos)}. Cat and dog are nearly parallel to the region, so the model barely separates them. Scaling the cosines by ${TEMP} and applying a softmax gives cat ${n3(OV.p[0])}, ball ${n3(OV.p[1])}, dog ${n3(OV.p[2])}: right, but not confident.`}</p>
        <p>{`Adding a word needs no training. Put “${NEWP.name}” at (${NEWP.v.join(', ')}) in the list and the same region splits its probability four ways: cat ${n3(OV2.p[0])}, ball ${n3(OV2.p[1])}, dog ${n3(OV2.p[2])}, fox ${n3(OV2.p[3])}. Detectors use this to name boxes found without labels: a second box with region (${REGION_B.join(', ')}) matches “${PROMPTS[OV_B.best].name.replace('a photo of a ', '')}” at ${n3(OV_B.p[OV_B.best])}. Related foundation models are trained once on huge, mixed data and then prompted, for example with a click or a box to cut out a mask, or with a text phrase; they are strong starting points, but they still make mistakes on rare or fine-grained classes, so the metrics from this lesson are how you check them on your own data.`}</p>
      </>
    ),
    stage: at(11, <OpenVocabMovie />),
    takeaway: 'Match region vectors to word vectors; a new class is a new word, not new training.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Compute IoU for two boxes.</dt><dd>{`Intersection over union: boxes [${CAT_BOX.join(', ')}] and [${PRED.join(', ')}] share ${IOU1.iw} × ${IOU1.ih} = ${IOU1.inter}, cover ${IOU1.uni} together, so IoU = ${n3(IOU1.iou)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why predict log-scaled offsets from anchors?</dt><dd>{`Offsets are divided by the anchor size so one scale fits all boxes, and log makes a width ratio symmetric. For the cat, tw = ln(5/4) = ${n3(ENC.t[2])}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Walk through NMS.</dt><dd>{`Sort by score, keep the top, remove boxes with IoU above the threshold with it, repeat. Six boxes became ${NMS.kept.length} at 0.5; at 0.7 ${NMS_SWEEP[2].kept.length} survived.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does a one-stage detector need focal loss?</dt><dd>{`${NEG} easy background anchors against ${N_POS} positives: plain cross-entropy sums to ${n3(FOC_SUM.negCE)} on the easy ones against ${n3(FOC.hardCE)} for the hard one; focal loss reduces the easy sum to ${n3(FOC_SUM.negFL)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How is AP computed?</dt><dd>{`Rank detections, take precision and recall at each, make precision non-increasing, and add the strips. Cat: ${n3(T.ap)}; with the ball, mAP@0.5 is ${n3(MAP50)}; averaged over ten IoU thresholds, ${n3(MAP_COCO)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>When is Dice better than pixel accuracy?</dt><dd>{`When the object is small: the ball mask has pixel accuracy ${pct(DB.acc)} but Dice ${n3(DB.dice)}; predicting nothing scores ${pct(DC_BG.acc)} accuracy and Dice 0.`}</dd></dl>
        <dl className="lsn-qa"><dt>What do U-Net skip connections do?</dt><dd>{`They pass early, high-resolution features to the decoder, which max-pool and upsample lose: ${UP_WRONG} wrong cells without the merge, ${FIX_WRONG} with it in the toy. The cost is doubled input channels on that layer (${CONV.plain} to ${CONV.skip} weights in the example).`}</dd></dl>
        <dl className="lsn-qa"><dt>Hard or soft argmax for keypoints?</dt><dd>{`Soft: it interpolates between cells. Here ${n3(ERR.soft)} error against ${n3(ERR.hard)} for the hard reading.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why Hungarian instead of greedy tracking?</dt><dd>{`Greedy locked T2–D1 and lost T1 (total ${n2(GREEDY.total)}); the best set sums to ${n2(OPTIMAL.total)} and keeps both.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does an open-vocabulary detector add a class?</dt><dd>{`Embed the new phrase and compare. Adding “fox” changed the cat probability from ${n3(OV.p[0])} to ${n3(OV2.p[0])} with no retraining.`}</dd></dl>
      </>
    ),
    stage: at(12, <TasksMovie />),
    takeaway: 'Know the output shape of each task and the number that scores it; check every claim by hand on a small case.',
  },
];

void [AP_CAT, CAT_GT, DEC, DEC_IOU, DIFF, GC, SL1, SHIFT, SOFT, TASKS, OPTIMAL, POS_CAT, POS_BALL, CLS, CLS_Z, CE_BY_CLASS, WP, WORK_PX, MEAN_CE, TWO, ANCH_IOU, K_PROP, SAMPLE, AP_BALL, OKS, N_ANCH, FIX_WRONG];
export default function LcVisionTasksAndModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
