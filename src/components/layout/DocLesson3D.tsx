/**
 * A Learn page's matching 3D lesson(s), shown full width above the written (2D) notes.
 * Pairs come from scripts/build-doc-lesson-pairs.mjs. Steps deep-link with ?step=N (LessonShell syncs the URL);
 * when a page has several lessons, ?lesson=<slug> picks one.
 */
import { Suspense, useState } from 'react';
import pairs from '../../data/docLessonPairs.generated.json';
import { LEARN_COMPANIONS } from '../../data/learnCompanions';
import { getLazyLesson, getLesson } from '../../data/lessonsCatalog';
import { LessonIcon } from '../../lessons/topics/lessonIcons';

const PAIRS = pairs as Record<string, string[]>;

export default function DocLesson3D({ route }: { route: string }) {
  const r = route.replace(/\/$/, '');
  // A companion written for this page leads; matched lessons follow.
  const own = LEARN_COMPANIONS.filter((c) => c.route === r).map((c) => c.slug);
  const slugs = [...own, ...(PAIRS[r] ?? []).filter((s) => !own.includes(s))].filter((s) => getLesson(s)?.load);
  const fromUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lesson') : null;
  const [slug, setSlug] = useState(() => (fromUrl && slugs.includes(fromUrl) ? fromUrl : slugs[0]));
  const Lesson = slug ? getLazyLesson(slug) : undefined;
  // Automated browsers (search prerender, smoke tests) skip the WebGL lesson: it adds nothing to the
  // search index and its software-rendered canvas can stall the page past the prerender timeout.
  const automated = typeof navigator !== 'undefined' && navigator.webdriver;
  if (!slug || !Lesson || automated) return null;
  const pick = (s: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('lesson', s);
    url.searchParams.delete('step');
    window.history.replaceState(null, '', url);
    setSlug(s);
  };
  return (
    <section className="nm-doc-lesson3d" aria-label="3D lesson">
      <div className="nm-doc-lesson3d-head">
        <span className="nm-doc-lesson3d-tag">3D lesson</span>
        {slugs.length > 1 ? (
          <div className="nm-doc-lesson3d-pick" role="tablist" aria-label="3D lessons for this page">
            {slugs.map((s) => (
              <button key={s} type="button" role="tab" aria-selected={s === slug} onClick={() => pick(s)}>
                <LessonIcon slug={s} />{getLesson(s)?.title ?? s}
              </button>
            ))}
          </div>
        ) : <b>{getLesson(slug)?.title}</b>}
        <span className="nm-doc-lesson3d-hint">play each step, then read the full notes below ↓</span>
      </div>
      <Suspense fallback={<p role="status" style={{ padding: '2rem', textAlign: 'center' }}>Loading 3D lesson…</p>}>
        <Lesson key={slug} />
      </Suspense>
    </section>
  );
}
