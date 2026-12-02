import LessonShell, { type LessonStep } from '../LessonShell';
import Movie3D from '../three/Movie3D';
import { SCENE_DURATION, SceneView } from './Templates';
import type { LessonData } from './types';

function captionFor(captions: string[] | undefined, fallback: string) {
  const list = captions && captions.length ? captions : [fallback];
  return (t: number) => list[Math.min(list.length - 1, Math.floor((t / SCENE_DURATION) * list.length))];
}

export default function GenericLesson({ lesson, next }: { lesson: LessonData; next?: { href?: string; label: string } }) {
  const steps: LessonStep[] = lesson.steps.map((s) => ({
    title: s.title,
    takeaway: s.takeaway,
    body: (
      <>
        {s.body.split(/\n\s*\n/).map((p, k) => (
          <p key={k}>{p}</p>
        ))}
      </>
    ),
    stage: (
      <Movie3D duration={SCENE_DURATION} camera={[0, 0.6, 10.5]} caption={captionFor(s.captions, s.title)}>
        <SceneView scene={s.scene} />
      </Movie3D>
    ),
  }));
  return <LessonShell steps={steps} next={next} />;
}
