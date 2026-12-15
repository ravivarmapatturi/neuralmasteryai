import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AssignMovie, DepthMovie, TrackMovie } from '../three/learn/CsxVisionTaskScenes';
import { TRAP, associate, depth, depthErr, greedy, optimal } from '../three/learn/CsxVisionTaskSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = associate('normal motion'), fast = associate('car_7 moves fast');
const g = greedy(TRAP), o = optimal(TRAP);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Beyond core three', 'Tracking', 'Assignment', 'Depth', 'Optical flow', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="vision tasks and models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Beyond the core three',
    body: (
      <>
        <p className="lsn-definition">Beyond classification, core vision tasks include <b>object tracking</b> (following objects across video frames), <b>feature matching</b> (finding the same points in two images), and <b>depth estimation</b> (predicting distance per pixel), each with its own model families.</p>
        <p><b>In plain words:</b> beyond naming objects, vision systems follow things across video frames, guess how far away they are and see how they move.</p>
        <p>Classification labels a whole image, detection boxes several objects, segmentation labels every pixel. Many products need more: where a person's joints are, what text says, which box is the same car across frames, how far each pixel is, and how pixels move.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Pose</b>17 COCO keypoints from per-joint heatmaps. Top-down (detect people, then pose each) or bottom-up (all keypoints, then group). Scored by OKS, which scales error by person size and joint.</li>
          <li style={def('#a855f7')}><b>OCR</b>Text detection, then recognition: CNN + recurrent layer trained with CTC, which needs no per-character positions.</li>
        </ul>
      </>
    ),
    stage: at(0, <TrackMovie />),
    takeaway: 'Each task has its own output shape and its own metric.',
  },
  {
    title: 'Tracking by detection: matching by IoU',
    body: (
      <>
        <p>{`Run a detector every frame, then associate detections with existing tracks. SORT scores each pair by IoU and picks the best one-to-one assignment. With the page's boxes, car_7 matches det 1 at ${f3(n.matches[0].iou)} and car_9 matches det 0 at ${f3(n.matches[1].iou)}; det ${n.newTracks.join(', ')} starts a new track.`}</p>
        <Tex block>{String.raw`\text{IoU}(A, B) = \frac{|A \cap B|}{|A \cup B|}`}</Tex>
        <p>{`If car_7 moves fast, its new box overlaps the old one at only ${f3(fast.matches[0].iou)}, below the 0.3 threshold. The match is rejected and the same car gets a new ID: an ID switch. SORT adds a Kalman filter to predict where the box should be; DeepSORT adds appearance features.`}</p>
      </>
    ),
    stage: at(1, <TrackMovie />),
    takeaway: 'Fast motion breaks IoU matching unless you predict the next box.',
  },
  {
    title: 'Greedy vs optimal assignment',
    body: (
      <>
        <p>{`Greedy matching takes the highest IoU pair first. Track A overlaps detection 1 at 0.60 and detection 2 at 0.50; track B overlaps only detection 1, at 0.55. Greedy takes A–1, leaving B unmatched: total ${g.total.toFixed(2)}. The Hungarian algorithm finds A–2 and B–1: total ${o.total.toFixed(2)}, both tracks kept.`}</p>
        <p>Even a tracker that finds every car can score badly if IDs switch. Report IDF1 or HOTA with MOTA, since MOTA is dominated by detection quality.</p>
      </>
    ),
    stage: at(2, <AssignMovie />),
    takeaway: 'Solve the assignment globally; measure identity, not just detection.',
  },
  {
    title: 'Depth: stereo geometry and monocular priors',
    body: (
      <>
        <p>{`Two cameras a baseline B apart see a point shifted by disparity d pixels, and similar triangles give its depth. With f = 700 px and B = 0.12 m, 84 px means ${depth(84, 0.12).toFixed(1)} m and 8.4 px means ${depth(8.4, 0.12).toFixed(1)} m. One pixel of disparity error costs ${(depthErr(1, 0.12) * 100).toFixed(1)} cm at 1 m but ${depthErr(10, 0.12).toFixed(2)} m at 10 m; doubling the baseline halves it to ${depthErr(10, 0.24).toFixed(2)} m.`}</p>
        <Tex block>{String.raw`Z = \frac{fB}{d}, \qquad \delta Z \approx \frac{Z^2}{fB}\,\delta d`}</Tex>
        <p>Monocular depth is ill-posed from geometry alone, so models such as MiDaS learn priors from images with measured depth and often give relative, not metric, depth.</p>
      </>
    ),
    stage: at(3, <DepthMovie />),
    takeaway: 'Stereo error grows with distance squared; widen the baseline for range.',
  },
  {
    title: 'Optical flow',
    body: (
      <>
        <p>Optical flow gives every pixel a motion vector between two frames. Classical methods (Lucas-Kanade, Horn-Schunck) assume brightness constancy and solve for the motion that best explains the change; learned models such as RAFT iteratively refine a dense flow field. Flow feeds tracking, video stabilisation and action recognition.</p>
        <Tex block>{String.raw`I(x, y, t) = I(x + dx,\, y + dy,\, t + dt)`}</Tex>
      </>
    ),
    stage: at(4, <TrackMovie />),
    takeaway: 'Flow is per-pixel motion under a brightness-constancy assumption.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What causes an ID switch in SORT?</dt><dd>{`A detection whose IoU with its own track falls below the threshold (${f3(fast.matches[0].iou)} here) after fast motion or occlusion.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why Hungarian instead of greedy?</dt><dd>{`Greedy can strand a track: ${g.total.toFixed(2)} vs ${o.total.toFixed(2)} total IoU on the trap case.`}</dd></dl>
        <dl className="lsn-qa"><dt>Stereo depth error at 10 m with f = 700, B = 0.12?</dt><dd>{`About ${depthErr(10, 0.12).toFixed(2)} m per pixel of disparity error.`}</dd></dl>
        <dl className="lsn-qa"><dt>Top-down or bottom-up pose for a crowd?</dt><dd>Bottom-up: cost stays roughly constant with the number of people.</dd></dl>
        <dl className="lsn-qa"><dt>Why does OCR use CTC loss?</dt><dd>It aligns a character sequence to image columns without labelled character positions.</dd></dl>
      </>
    ),
    stage: at(5, <DepthMovie />),
    takeaway: 'Match globally, predict motion, respect geometry.',
  },
];

export default function LcVisionTasksAndModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
