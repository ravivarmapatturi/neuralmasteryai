import { Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary';
import NotFoundPage from '../components/NotFoundPage';
import Navbar from '../components/layout/Navbar';
import { ALL_LESSONS, getLazyLesson, getLesson } from '../data/lessonsCatalog';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import '../lessons/lessons.css';
import { writtenNotesFor } from '../lessons/writtenNotes';
import { lazy } from 'react';
const TopicPicker = lazy(() => import('../lessons/topics/Topics').then((m) => ({ default: m.TopicPicker })));

export function LessonsIndexPage() {
  useDocumentTitle("3D Lessons");
  useDocumentMeta('Guided AI lessons', 'Short step-by-step lessons with pictures you can play with.', [
    { label: 'Home', href: '/' },
    { label: 'Lessons', href: '/lessons' },
  ]);
  return (
    <div className="lsn-page">
      <Navbar />
      <main className="lsn-shell lsn-index">
        <h1>3D Lessons</h1>
        <p>Pick a topic to see its 3D lessons. Every step is an animation you can play, pause and turn.</p>
        <div><Suspense fallback={<p role="status">Loading topics…</p>}><TopicPicker /></Suspense></div>
      </main>
    </div>
  );
}

export default function LessonPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const lesson = getLesson(slug);
  const Lesson = getLazyLesson(slug);
  useDocumentTitle(lesson ? `${lesson.title} — Lesson` : 'Lesson not found');
  useDocumentMeta(
    lesson ? lesson.title : 'Not found',
    lesson?.summary,
    lesson
      ? [
          { label: 'Home', href: '/' },
          { label: 'Lessons', href: '/lessons' },
          { label: lesson.title, href: `/lessons/${lesson.slug}` },
        ]
      : undefined,
  );
  if (!lesson || !Lesson) return <NotFoundPage />;

  const siblings = lesson.module.lessons;
  const idx = siblings.findIndex((l) => l.slug === slug);
  const next = siblings[idx + 1];
  const nextLive = next && ALL_LESSONS.find((l) => l.slug === next.slug)?.load;
  const notes = writtenNotesFor(lesson.slug);

  return (
    <div className="lsn-page">
      <Navbar />
      <main className="lsn-shell lsn-shell--fit">
        <nav className="lsn-crumbs" aria-label="Breadcrumb">
          <Link to="/lessons">Lessons</Link>
          <span>/</span>
          <span>Module {lesson.module.number} · {lesson.module.title}</span>
        </nav>
        <header className="lsn-head lsn-head--notes">
          <h1>{lesson.title}</h1>
          {notes[0] && (
            <Link className="lsn-notes-link" to={notes[0].route}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
              Read the written notes
            </Link>
          )}
        </header>
        <ErrorBoundary level="route">
          <Suspense fallback={<p role="status">Loading lesson…</p>}>
            <Lesson next={next ? { href: nextLive ? `/lessons/${next.slug}` : undefined, label: `Next lesson: ${next.title}` } : undefined} />
          </Suspense>
        </ErrorBoundary>
        {notes.length > 0 && (
          <section className="lsn-notes-card" aria-label="Written notes for this lesson">
            <span className="lsn-notes-kicker">Written notes</span>
            <p>The full explanation, code and trade-offs for this lesson are on {notes.length === 1 ? 'this Learn page' : 'these Learn pages'}:</p>
            <ul>{notes.map((n) => <li key={n.route}><Link to={n.route}>{n.title} →</Link></li>)}</ul>
          </section>
        )}
      </main>
    </div>
  );
}
