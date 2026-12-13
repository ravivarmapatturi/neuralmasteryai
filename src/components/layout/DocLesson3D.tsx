/**
 * A Learn page's matching 3D lesson(s), shown full width above the written (2D) notes.
 * Pairs come from scripts/build-doc-lesson-pairs.mjs. Steps deep-link with ?step=N (LessonShell syncs the URL);
 * when a page has several lessons, ?lesson=<slug> picks one.
 */
import { Suspense, useEffect, useRef, useState } from 'react';
import pairs from '../../data/docLessonPairs.generated.json';
import { LEARN_COMPANIONS } from '../../data/learnCompanions';
import { getLazyLesson, getLesson } from '../../data/lessonsCatalog';
import { LessonIcon } from '../../lessons/topics/lessonIcons';
import { LoveButton } from './LoveButton';

const PAIRS = pairs as Record<string, string[]>;

/** The 3D lessons shown for a Learn page: its own companion first, then matched lessons. */
function lessonSlugsFor(route: string) {
  const r = route.replace(/\/$/, '');
  if (Array.isArray(PAIRS[r]) && PAIRS[r].length === 0) return []; // hub page: deliberately no 3D lesson
  const own = LEARN_COMPANIONS.filter((c) => c.route === r).map((c) => c.slug);
  return [...own, ...(PAIRS[r] ?? []).filter((s) => !own.includes(s))].filter((s) => getLesson(s)?.load);
}

/** True when this page opens with a 3D lesson (and so shows its Love button there, not in the notes header). */
export function showsDocLesson(route: string) {
  const automated = typeof navigator !== 'undefined' && navigator.webdriver;
  return !automated && lessonSlugsFor(route).length > 0;
}

export default function DocLesson3D({ route }: { route: string }) {
  const slugs = lessonSlugsFor(route);
  const fromUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lesson') : null;
  const [slug, setSlug] = useState(() => (fromUrl && slugs.includes(fromUrl) ? fromUrl : slugs[0]));
  const Lesson = slug ? getLazyLesson(slug) : undefined;
  const notes = useNotesSummary(route);
  const sectionRef = useRef<HTMLElement>(null);
  const showFloat = useInView(sectionRef);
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
    <section className="nm-doc-lesson3d" aria-label="3D lesson" ref={sectionRef}>
      <nav className="nm-wr-steps" aria-label="How this page works">
        <span className="nm-wr-step on"><i>1</i>Watch the 3D lesson</span>
        <span className="nm-wr-arrow" aria-hidden="true">→</span>
        <button type="button" className="nm-wr-step" onClick={goToNotes}><i>2</i>Read the notes{notes ? ` · ${notes.minutes} min` : ''}</button>
        <span className="nm-wr-arrow" aria-hidden="true">→</span>
        <a className="nm-wr-step" href="/interview"><i>3</i>Practise interview questions</a>
      </nav>
      <div className="nm-doc-lesson3d-head">
        <span className="nm-doc-lesson3d-tag">3D lesson</span>
        {slugs.length > 6 ? (
          <label className="nm-doc-lesson3d-select">
            <span>{slugs.length} lessons:</span>
            <select value={slug} onChange={(e) => pick(e.target.value)} aria-label="3D lessons for this page">
              {slugs.map((s, i) => <option key={s} value={s}>{i + 1}. {getLesson(s)?.title ?? s}</option>)}
            </select>
          </label>
        ) : slugs.length > 1 ? (
          <div className="nm-doc-lesson3d-pick" role="tablist" aria-label="3D lessons for this page">
            {slugs.map((s) => (
              <button key={s} type="button" role="tab" aria-selected={s === slug} onClick={() => pick(s)}>
                <LessonIcon slug={s} />{getLesson(s)?.title ?? s}
              </button>
            ))}
          </div>
        ) : <b>{getLesson(slug)?.title}</b>}
        <span className="nm-doc-lesson3d-love"><LoveButton route={route} /></span>
      </div>
      <Suspense fallback={<p role="status" style={{ padding: '2rem', textAlign: 'center' }}>Loading 3D lesson…</p>}>
        <Lesson key={slug} />
      </Suspense>
      <button type="button" className="nm-wr-cue" onClick={goToNotes} aria-label="Scroll down to the written notes">
        <span className="nm-wr-cue-text">Scroll down to read the written notes</span>
        <span className="nm-wr-cue-arrows" aria-hidden="true"><i /><i /><i /></span>
      </button>
      <div className="nm-wr-handoff">
        <div className="nm-wr-handoff-text">
          <span className="nm-wr-kicker">Next · Step 2</span>
          <b>The written notes for this topic</b>
          <span>
            {notes ? `${notes.sections.length} sections · about ${notes.minutes} min read` : 'Full explanation, code and trade-offs'}
            {' '}· derivations, runnable code and the trade-offs the 3D lesson skips.
          </span>
          {notes && notes.sections.length > 0 && (
            <ol className="nm-wr-toc">{notes.sections.slice(0, 5).map((h) => <li key={h}>{h}</li>)}{notes.sections.length > 5 && <li className="more">+ {notes.sections.length - 5} more</li>}</ol>
          )}
        </div>
        <button type="button" className="nm-wr-go" onClick={goToNotes}>Continue reading ↓</button>
      </div>
      {showFloat && (
        <button type="button" className="nm-wr-float" onClick={goToNotes}>
          <span aria-hidden="true">📖</span> Written notes below{notes ? ` · ${notes.minutes} min` : ''} ↓
        </button>
      )}
    </section>
  );
}

/** Scrolls to the written notes under the 3D lesson. */
function goToNotes() {
  document.querySelector('.nm-doc-row')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Reads the written page (once it has rendered) for its section titles and reading time. */
function useNotesSummary(route: string) {
  const [summary, setSummary] = useState<{ sections: string[]; minutes: number } | null>(null);
  useEffect(() => {
    setSummary(null);
    let tries = 0;
    const read = () => {
      const article = document.querySelector('article.prose');
      const words = article?.textContent?.trim().split(/\s+/).length ?? 0;
      if (article && words > 80) {
        const sections = Array.from(article.querySelectorAll('h2')).map((h) => (h.textContent ?? '').replace(/#$/, '').trim()).filter(Boolean);
        setSummary({ sections, minutes: Math.max(1, Math.round(words / 220)) });
      } else if (tries++ < 40) window.setTimeout(read, 250);
    };
    read();
  }, [route]);
  return summary;
}

/** True while the lesson section is on screen but the notes are not yet. */
function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting && e.intersectionRatio > 0.15), { threshold: [0, 0.15, 0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}
