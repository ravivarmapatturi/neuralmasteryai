import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BlurMovie, EdgeMovie, MorphoMovie, OtsuMovie } from '../three/learn/VisfMovies2';
import { AugMovie, EvalMovie, HogMovie, PipeMovie, RecapMovie } from '../three/learn/VisfMovies3';
import { ColourMovie, HistMovie, ImageMovie, NormMovie } from '../three/learn/VisfMovies1';
import {
  BGR_PX, BLUR_C, CDF, CDF_MIN, CENT, CONF, CUTMIX, EQ_MAP, FLAT, FLIP, GRAY_TERMS, HIST, HOG, HOG_LEN, HSV_BL, HSV_DARK, HSV_OR, IOU, JIT, JIT_CLIPPED, METRICS, MIX, NORM, NORM_BGR, ONE, OTSU, OTSU_BEST, OTSU_MASK, HOG_VOTES, HOG_PICK,
  OPEN_D, OPEN_E, M_OPEN, M_HOLE, CLOSE_D, CLOSE_E, PX, RULE_BRIGHT, RULE_DARK, SCALED, SOB_C, STRETCH, TEST, TEST_PRED, TRAP, DARK_OR, OMASK, DMASK, MEAN, STD, sumM, gray, HYS_KIND, HYS, HOG_NORM, TRAIN_F, HOG_TOTAL,
} from '../three/learn/visfStoryData';

const FLOW = ['Pixels as numbers', 'Normalise', 'Grey and HSV', 'Histograms', 'Blur', 'Edges', 'Threshold', 'Morphology', 'Augmentation', 'Features', 'Classifier', 'Evaluation', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="vision fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const g1 = (v: number) => v.toFixed(1);
const nStrong = HYS_KIND.flat().filter((x) => x === 'strong').length, nWeak = HYS_KIND.flat().filter((x) => x === 'weak').length;
const nNone = HYS_KIND.flat().filter((x) => x === 'none').length;
const hv = HOG_VOTES[HOG_PICK];
const wrong = TEST.filter((b, i) => TEST_PRED[i] !== b.cls).length;

const STEPS: LessonStep[] = [
  {
    title: 'A picture is a grid of numbers',
    body: (
      <>
        <p className="lsn-definition"><b>Computer vision</b> starts from one fact: a digital image is a grid of pixels, and each pixel is a few numbers. Grey images have one number per pixel; colour images have three, the red, green and blue <b>channels</b>, each a whole number from 0 to 255 (one byte).</p>
        <p>{`Take a 4×4 colour picture: an orange square on a blue background. The pixel at row 1, column 2 is (${PX.join(', ')}), so the whole picture is 4 × 4 × 3 = ${FLAT.count} numbers. Split it by colour and you get three 4×4 grids; the square is bright in the red grid (200 against 30 to 40) and dark in the blue one (30 against 170 to 180).`}</p>
        <p>{`The same ${FLAT.count} numbers can be stored in two orders. NumPy, PIL and OpenCV keep height, width, channel, so the green value of our pixel sits at position (1×4 + 2)×3 + 1 = ${FLAT.hwc}. PyTorch keeps channel, height, width, so it sits at 1×16 + 1×4 + 2 = ${FLAT.chw}. OpenCV also stores the colours as blue, green, red. None of these mismatches raises an error, which is why the next step exists.`}</p>
      </>
    ),
    stage: at(0, <ImageMovie />),
    takeaway: 'An image is H × W × 3 bytes; know which layout and colour order your library uses.',
  },
  {
    title: 'Normalise: the exact recipe a model expects',
    body: (
      <>
        <p>{`Networks want small floats, not bytes. First divide by 255, then subtract each channel's training mean and divide by its standard deviation. For the orange pixel with the common ImageNet statistics (mean ${MEAN.join(', ')}, standard deviation ${STD.join(', ')}; these are conventions, not computed here), red becomes ${SCALED[0].toFixed(3)} and then (${SCALED[0].toFixed(3)} − ${MEAN[0]}) / ${STD[0]} = ${NORM[0].toFixed(3)}. Green becomes ${NORM[1].toFixed(3)} and blue ${NORM[2].toFixed(3)}.`}</p>
        <Tex block>{String.raw`x' = \frac{x/255 - \mu_c}{\sigma_c}`}</Tex>
        <p>{`Now the classic bug. If a loader hands over blue, green, red, the pixel arrives as (${BGR_PX.join(', ')}) and the model reads 30 as red. Its red input is ${NORM_BGR[0].toFixed(3)} instead of ${NORM[0].toFixed(3)}: orange has turned blue, and nothing complains. Accuracy simply drops. Copy the exact preprocessing the model was trained with, and check one pixel end to end.`}</p>
      </>
    ),
    stage: at(1, <NormMovie />),
    takeaway: 'Scale to 0 to 1, subtract the mean, divide by the std, in the right channel order.',
  },
  {
    title: 'Grey and HSV: other ways to describe a colour',
    body: (
      <>
        <p>{`Grey is a weighted sum, because the eye is most sensitive to green: 0.299 × 200 + 0.587 × 120 + 0.114 × 30 = ${GRAY_TERMS.join(' + ')} = 133.66, rounded to ${gray(PX)}. HSV rewrites the same colour as hue, saturation and value. With max 200, min 30 and spread 170, the hue is 60 × (120 − 30) / 170 = ${HSV_OR.h}° on a 0 to 360 wheel, saturation 170 / 200 = ${HSV_OR.s}, value ${HSV_OR.v}. The blue background has hue ${HSV_BL.h}°.`}</p>
        <p>{`So "find the orange" becomes a hue window, 15° to 45° with saturation at least 0.5, and it picks exactly the ${sumM(OMASK)} square pixels. The reason to prefer it: halve the light and the orange becomes (${DARK_OR.join(', ')}). A rule "red above 150" finds ${sumM(RULE_BRIGHT)} pixels in normal light and ${sumM(RULE_DARK)} after dimming, but the hue stays ${HSV_DARK.h}° and the hue rule still finds ${sumM(DMASK)}. Only the value dropped, from ${HSV_OR.v} to ${HSV_DARK.v}.`}</p>
      </>
    ),
    stage: at(2, <ColourMovie />),
    takeaway: 'Hue separates colour from brightness, so colour rules survive changes in light.',
  },
  {
    title: 'Histograms and contrast',
    body: (
      <>
        <p>{`A histogram counts how many pixels have each brightness. Our flat 4×4 picture uses only three of eight grey levels: level 2 has ${HIST[2]} pixels, level 3 has ${HIST[3]}, level 4 has ${HIST[4]}. Histogram equalisation spreads them with the running total (cdf): ${CDF[2]}, ${CDF[3]}, ${CDF[4]}. A level's new value is round((cdf − ${CDF_MIN}) / (16 − ${CDF_MIN}) × 7), which gives level 2 → ${EQ_MAP[2]}, level 3 → 3.5, rounded to ${EQ_MAP[3]}, and level 4 → ${EQ_MAP[4]}. The darkest pixels now sit at 0 and the brightest at 7.`}</p>
        <p>{`The simpler fix is the min-max stretch, v' = (v − 90) / (130 − 90) × 255. The values 90, 100, 110 and 130 become ${STRETCH.out.join(', ')}. It is a straight line, so one stray 255 pixel would squash everything else; equalisation does not have that weakness, but it also amplifies noise in flat regions. Either way the pixels keep their order: contrast changes, content does not.`}</p>
      </>
    ),
    stage: at(3, <HistMovie />),
    takeaway: 'Equalise with the running total of the histogram, or stretch the range linearly.',
  },
  {
    title: 'Filtering: blur is a weighted average of a window',
    body: (
      <>
        <p>{`A filter slides a small window over the picture and replaces each pixel by a weighted sum. On a 5×5 grey picture, all 100 except one 255 speck, the 3×3 box blur at the centre is (8 × 100 + 255) / 9 = ${BLUR_C.boxSum} / 9 = ${g1(BLUR_C.box)}. A Gaussian weights the middle more, (12 × 100 + 4 × 255) / 16 = ${BLUR_C.gaussSum} / 16 = ${g1(BLUR_C.gauss)}. The median does not average at all: it sorts the nine values and takes the fifth, which is ${BLUR_C.median}.`}</p>
        <p>Slide the window to all nine positions and the box blur gives 117.2 everywhere, because every window contains the speck. The picture shrinks from 5×5 to 3×3 unless you pad the border. Gaussian blur suits fine, evenly spread noise; the median is the right tool for isolated bright or dark specks. This sliding weighted sum is exactly the operation of a convolutional layer, whose weights are learned: see <a href="/lessons/lc-cnns">convolutional networks</a>.</p>
      </>
    ),
    stage: at(4, <BlurMovie />),
    takeaway: 'Blur = a weighted average over a window; use the median when the noise is isolated specks.',
  },
  {
    title: 'Edges: two weighted differences',
    body: (
      <>
        <p>{`An edge is where brightness changes quickly. Sobel measures the change in two directions with weights 1, 2, 1 along the edge to resist noise. On a diagonal edge going 10, 100, 200, the patch at the centre has rows (10, 10, 100), (10, 100, 200) and (100, 200, 200). Gx = 90 + 2 × 190 + 100 = ${SOB_C.gx} and Gy = ${SOB_C.gy} as well. The strength is √(${SOB_C.gx}² + ${SOB_C.gy}²) = ${SOB_C.mag} and the direction is atan2(${SOB_C.gy}, ${SOB_C.gx}) = ${SOB_C.ang}°.`}</p>
        <Tex block>{String.raw`|G| = \sqrt{G_x^2 + G_y^2}, \qquad \theta = \operatorname{atan2}(G_y, G_x)`}</Tex>
        <p>{`Do that at all nine positions and the strong values run along the diagonal. The Canny detector then thins the edges and applies two thresholds: with ${HYS.lo} and ${HYS.hi}, ${nStrong} pixels are strong, ${nWeak} are weak and survive only because they touch a strong one, and the remaining ${nNone} are below the low threshold and dropped.`}</p>
      </>
    ),
    stage: at(5, <EdgeMovie />),
    takeaway: 'Sobel gives strength and direction; Canny keeps weak edges only if they touch strong ones.',
  },
  {
    title: 'Threshold: Otsu picks the cut for you',
    body: (
      <>
        <p>{`Turning a grey picture into a yes/no mask needs one cut value. Otsu's method tries each cut and scores how well it separates two groups: weight of the dark group times weight of the bright group times the squared difference of their means. For our grey picture (values 81, 91 and 134), cutting at 91 gives ${OTSU[1].n0} dark pixels with mean ${OTSU[1].m0} and ${OTSU[1].n1} bright ones with mean ${OTSU[1].m1}: 0.75 × 0.25 × (${OTSU[1].m0} − ${OTSU[1].m1})² ≈ ${OTSU[1].var}. Cutting at 81 splits eight and eight and scores only ${OTSU[0].var}.`}</p>
        <p>{`The winner is ${OTSU_BEST.t}, and grey > ${OTSU_BEST.t} keeps exactly the ${sumM(OTSU_MASK)} orange pixels. Any cut from 91 to 133 gives the same split here, so the method is not fussy about the exact value. With real photographs and uneven lighting one global cut often fails, and an adaptive threshold per neighbourhood is used instead.`}</p>
      </>
    ),
    stage: at(6, <OtsuMovie />),
    takeaway: 'Otsu chooses the cut that best separates two groups of grey values.',
  },
  {
    title: 'Morphology: cleaning a mask',
    body: (
      <>
        <p>{`A mask often has specks and holes. Erosion keeps a pixel only if all nine pixels in its window are 1 (outside the picture counts as 0). On a mask with a 3×3 object and one stray pixel, the centre of the object has 9 of 9 and stays, a corner of the object has only 4 of 9 and goes, and the stray pixel has 1 of 9 and goes. The ${sumM(M_OPEN)} ones shrink to ${sumM(OPEN_E)}.`}</p>
        <p>{`Dilation is the opposite: a pixel turns on if any neighbour is on. Erode then dilate is an opening: ${sumM(M_OPEN)} → ${sumM(OPEN_E)} → ${sumM(OPEN_D)}, so the object returns and the speck stays gone. Dilate then erode is a closing: a 4×4 object with a hole has ${sumM(M_HOLE)} ones, dilation fills it to ${sumM(CLOSE_D)} and erosion trims back to ${sumM(CLOSE_E)}, the full square with no hole. Pick a window smaller than anything you want to keep.`}</p>
      </>
    ),
    stage: at(7, <MorphoMovie />),
    takeaway: 'Opening removes specks; closing fills holes; the window must be smaller than the real objects.',
  },
  {
    title: 'Augmentation: changing pixels without changing the label',
    body: (
      <>
        <p>{`More training pictures come from edits that keep the answer the same. A left-right flip sends column j to column 3 − j: the pixel at row 1, column 3 (value 91) lands at column 0, so row 1 goes from 81 134 134 91 to ${FLIP[1].join(' ')}. A crop just keeps a sub-grid, here rows 1 to 3 and columns 0 to 2. Colour jitter multiplies values: 200 × 1.3 = 260, which clips to 255, with green ${JIT[1]} and blue ${JIT[2]}; across the picture ${JIT_CLIPPED} values clip, and that information is gone for good.`}</p>
        <p>{`Mixing blends two pictures and their labels in the same ratio: 0.7 × orange + 0.3 × blue is (${MIX.out.join(', ')}) with a label of 0.7 orange and 0.3 blue. CutMix pastes a patch instead: a 4×4 patch on an 8×8 picture covers 16 of 64 pixels, so the labels are ${CUTMIX.lam} and ${1 - CUTMIX.lam}. An edit is valid only if the label survives: a flip is fine for a cat, wrong for the digits 2 and 5 or for text.`}</p>
      </>
    ),
    stage: at(8, <AugMovie />),
    takeaway: 'Augment with edits that keep the label true; mix labels in the same ratio as pixels.',
  },
  {
    title: 'Hand-made features: a histogram of edge directions',
    body: (
      <>
        <p>{`Before networks, people described a picture with features built from the gradients above. The histogram of oriented gradients (HOG) gives every pixel a vote: the bin is its gradient angle (0°, 45°, 90° or 135°, sign ignored) and the weight is its strength. On a 5×5 corner the nine interior pixels vote; one of them has Gx = ${hv.gx} and Gy = ${hv.gy}, so its strength is ${g1(hv.mag)}, its angle ${hv.ang}° and it adds ${g1(hv.mag)} to the ${hv.bin * 45}° bin.`}</p>
        <p>{`The nine votes add up to (${HOG.map(g1).join(', ')}) for the four bins, a total of ${g1(HOG_TOTAL)} that equals the nine strengths added together. Dividing by the length √(${HOG.map((h) => `${g1(h)}²`).join(' + ')}) = ${g1(HOG_LEN)} gives (${HOG_NORM.join(', ')}), so a brighter or darker copy of the same corner gives the same description. Real HOG does this for many 8×8 cells and feeds a linear classifier; the keypoint methods SIFT and ORB (described, not computed here) find corners that survive scale and rotation. They are still handy with no training data or tiny hardware.`}</p>
      </>
    ),
    stage: at(9, <HogMovie />),
    takeaway: 'A gradient-orientation histogram turns pixels into a few numbers about edge directions.',
  },
  {
    title: 'A whole classical pipeline: clean, describe, decide',
    body: (
      <>
        <p>{`Put the pieces together on a toy task: is a 5×5 picture a vertical bar or a horizontal bar? The features are the mean |Gx| (large for vertical edges) and the mean |Gy| over the nine Sobel positions. Training on three bars of each kind (seeded toy noise) gives the centroids (${g1(CENT[0][0])}, ${g1(CENT[0][1])}) for vertical and (${g1(CENT[1][0])}, ${g1(CENT[1][1])}) for horizontal; the vertical one is the mean of ${TRAIN_F.slice(0, 3).map((f) => f[0]).join(', ')}.`}</p>
        <p>{`A new noisy bar has features (${g1(ONE.f[0])}, ${g1(ONE.f[1])}). Its distance to the vertical centroid is ${g1(ONE.dV)} and to the horizontal one ${g1(ONE.dH)}, so it is called vertical. The dashed line in the scene is the set of points equally far from both centroids. On twelve noisier test bars, ${wrong} land on the wrong side. Only the last stage was trained; every earlier stage was designed by hand. A convolutional network learns all of them together, which is the story of <a href="/lessons/lc-cnns">convolutional networks</a> and <a href="/lessons/lc-vision-architectures">vision architectures</a>.`}</p>
      </>
    ),
    stage: at(10, <PipeMovie />),
    takeaway: 'Classical pipeline: hand-designed clean-up and features, then a small trained classifier.',
  },
  {
    title: 'Evaluation: four counts, many metrics',
    body: (
      <>
        <p>{`Score the twelve test bars with vertical as the positive class: ${CONF.tp} true positives, ${CONF.fn} false negatives, ${CONF.fp} false positive and ${CONF.tn} true negatives. Accuracy is (${CONF.tp} + ${CONF.tn}) / 12 = ${METRICS.acc}. Precision, how many calls of "vertical" were right, is ${CONF.tp} / (${CONF.tp} + ${CONF.fp}) = ${METRICS.prec}. Recall, how many true verticals were found, is ${CONF.tp} / (${CONF.tp} + ${CONF.fn}) = ${METRICS.rec}. F1 combines them: 2 × ${METRICS.prec} × ${METRICS.rec} / (${METRICS.prec} + ${METRICS.rec}) = ${METRICS.f1}.`}</p>
        <p>{`Accuracy alone can lie. With 5 positives in 100, a model that always says "no" scores ${TRAP.accAlways} accuracy and recall 0. A real model with ${TRAP.tp} hits, ${TRAP.fn} miss and ${TRAP.fp} false alarms scores accuracy ${TRAP.accGood}, precision ${TRAP.precGood} and recall ${TRAP.recGood}: barely better by accuracy, vastly better in use. For boxes, intersection over union applies: truth (0,0)-(4,4) and prediction (2,1)-(6,5) overlap by ${IOU.iw} × ${IOU.ih} = ${IOU.inter}, the union is 16 + 16 − ${IOU.inter} = ${IOU.union}, and the IoU is ${IOU.iou}. Matching boxes across video frames uses the same overlap, in <a href="/lessons/lc-vision-tasks-and-models">tracking, matching and depth</a>.`}</p>
      </>
    ),
    stage: at(11, <EvalMovie />),
    takeaway: 'Report precision and recall, not accuracy alone; boxes are scored by overlap.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Model accuracy collapsed after switching loaders. Why?</dt><dd>{`Probably channel order or scaling: BGR read as RGB turns the red input ${NORM[0].toFixed(3)} into ${NORM_BGR[0].toFixed(3)} with no error.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why HSV for colour rules?</dt><dd>{`Hue ignores brightness: orange stays at ${HSV_OR.h}° when the light is halved.`}</dd></dl>
        <dl className="lsn-qa"><dt>Box blur, Gaussian or median for salt noise?</dt><dd>{`Median: ${BLUR_C.median} at the speck, against ${g1(BLUR_C.box)} for the box and ${g1(BLUR_C.gauss)} for Gaussian.`}</dd></dl>
        <dl className="lsn-qa"><dt>How is a Sobel edge computed?</dt><dd>{`Two weighted differences Gx and Gy, strength √(Gx² + Gy²), direction atan2(Gy, Gx): ${SOB_C.mag} at ${SOB_C.ang}° in our patch.`}</dd></dl>
        <dl className="lsn-qa"><dt>Opening versus closing?</dt><dd>{`Opening (erode, dilate) removes specks, ${sumM(M_OPEN)} → ${sumM(OPEN_E)} → ${sumM(OPEN_D)}; closing fills holes.`}</dd></dl>
        <dl className="lsn-qa"><dt>Is a horizontal flip always a valid augmentation?</dt><dd>No. It must keep the label true, so not for digits, text or left/right-sensitive tasks.</dd></dl>
        <dl className="lsn-qa"><dt>Why not just use accuracy?</dt><dd>With 5% positives an always-no model gets 0.95 accuracy and zero recall; look at precision, recall and F1.</dd></dl>
      </>
    ),
    stage: at(12, <RecapMovie />),
    takeaway: 'Conventions, normalisation, filters, label-safe augmentation, honest metrics.',
  },
];

export default function LcVisionFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
