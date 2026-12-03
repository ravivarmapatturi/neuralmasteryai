import LessonShell, { type LessonStep } from '../LessonShell';
import Movie3D from '../three/Movie3D';
import { SCENE_DURATION, SceneView } from './Templates';
import type { LessonData } from './types';

/** Renders `code` spans in narration; plain text otherwise. */
function rich(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, k) => (part.startsWith('`') && part.endsWith('`') && part.length > 2 ? <code key={k}>{part.slice(1, -1)}</code> : part));
}
const plain = (text: string) => text.replace(/`/g, '');

function captionFor(captions: string[] | undefined, fallback: string) {
  const list = captions && captions.length ? captions : [fallback];
  return (t: number) => list[Math.min(list.length - 1, Math.floor((t / SCENE_DURATION) * list.length))];
}

export default function GenericLesson({ lesson, next }: { lesson: LessonData; next?: { href?: string; label: string } }) {
  const steps: LessonStep[] = lesson.steps.map((s) => ({
    title: plain(s.title),
    takeaway: s.takeaway ? plain(s.takeaway) : undefined,
    body: (
      <>
        {s.body.split(/\n\s*\n/).map((p, k) => (
          <p key={k}>{rich(p)}</p>
        ))}
      </>
    ),
    stage: (
      <Movie3D duration={SCENE_DURATION} camera={[0, 0.6, 10.5]} caption={captionFor(s.captions?.map(plain), plain(s.title))}>
        <SceneView scene={s.scene} />
      </Movie3D>
    ),
  }));
  return <LessonShell steps={steps} next={next} />;
}
