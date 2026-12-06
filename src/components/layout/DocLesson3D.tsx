/**
 * A Learn page's matching 3D lesson, shown above the written (2D) notebook content.
 * Steps are deep-linkable with ?step=N (LessonShell syncs the URL).
 */
import { Suspense } from 'react';
import { getLazyLesson, getLesson } from '../../data/lessonsCatalog';

/** Learn route -> 3D lesson slug. Pilot: one page first; extend as pages are paired. */
export const DOC_LESSON_3D: Record<string, string> = {
  '/docs/deep-learning/attention-transformers': 'llm-self-attention',
};

export default function DocLesson3D({ route }: { route: string }) {
  const slug = DOC_LESSON_3D[route.replace(/\/$/, '')];
  const Lesson = slug ? getLazyLesson(slug) : undefined;
  if (!slug || !Lesson) return null;
  const meta = getLesson(slug);
  return (
    <section className="nm-doc-lesson3d" aria-label="3D lesson">
      <div className="nm-doc-lesson3d-head">
        <span className="nm-doc-lesson3d-tag">3D lesson</span>
        <b>{meta?.title ?? 'Interactive lesson'}</b>
        <span className="nm-doc-lesson3d-hint">play each step, then read the full notes below ↓</span>
      </div>
      <Suspense fallback={<p role="status" style={{ padding: '2rem', textAlign: 'center' }}>Loading 3D lesson…</p>}>
        <Lesson />
      </Suspense>
    </section>
  );
}
