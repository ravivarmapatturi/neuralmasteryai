import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import PlaygroundWidget, { widgetTitle } from './generic/PlaygroundWidget';
import { LESSON_WIDGETS } from './widgets';
import GoDeeper, { hasGoDeeper } from './GoDeeper';
import { NotesContext } from './notesContext';
import './lessons.css';

export interface LessonStep {
  title: string;
  /** Short narration shown next to the picture. */
  body: ReactNode;
  /** The picture or the thing to play with. */
  stage: ReactNode;
  /** One line to remember. */
  takeaway?: string;
  /** Optional second view of the stage, shown as a tab (keeps the page one screen tall). */
  extra?: { label: string; node: ReactNode };
  /** Set false for stages that are not a 3D movie. */
  inMovie?: boolean;
}

export default function LessonShell({ steps, next }: { steps: LessonStep[]; next?: { href?: string; label: string } }) {
  const [tab, setTab] = useState<string>('watch');
  const [notesOpen, setNotesOpen] = useState(true);
  const read = () => {
    const n = Number(new URLSearchParams(window.location.search).get('step'));
    return Number.isInteger(n) && n >= 1 && n <= steps.length ? n - 1 : 0;
  };
  const [i, setI] = useState(read);

  const go = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(steps.length - 1, n));
      setI(next);
      setTab('watch');
      const url = new URL(window.location.href);
      url.searchParams.set('step', String(next + 1));
      window.history.replaceState(null, '', url);
    },
    [steps.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, i]);

  const { slug = '' } = useParams<{ slug: string }>();
  const widget = LESSON_WIDGETS[slug];
  const step = steps[i];
  const tabs: { id: string; label: string; node: ReactNode }[] = [];
  if (step.extra) tabs.push({ id: 'extra', label: step.extra.label, node: step.extra.node });
  if (widget && widgetTitle(widget)) tabs.push({ id: 'try', label: step.extra ? '🎮 Playground' : '✎ Try it', node: <PlaygroundWidget slug={widget} /> });
  if (hasGoDeeper(slug, widget)) tabs.push({ id: 'deeper', label: '📚 Go deeper', node: <GoDeeper slug={slug} widget={widget} next={next} /> });
  const active = tabs.find((x) => x.id === tab);
  const showExtra = Boolean(active);
  /** Movies carry the notes inside their own frame; other stages keep the text column. */
  const inMovie = !showExtra && step.inMovie !== false;
  return (
    <div className="lsn">
      <ol className="lsn-steps" aria-label="Lesson steps">
        {steps.map((s, n) => (
          <li key={s.title}>
            <button
              type="button"
              className="lsn-dot"
              aria-current={n === i ? 'step' : undefined}
              data-done={n < i || undefined}
              onClick={() => go(n)}
              title={s.title}
            >
              <span>{n + 1}</span>
              <span className="lsn-dot__label">{s.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <section className="lsn-scene" data-layout={inMovie ? 'movie' : 'split'} aria-live="polite" key={i}>
        {!inMovie && (
          <div className="lsn-text">
            <p className="lsn-count">Step {i + 1} of {steps.length}</p>
            <h2>{step.title}</h2>
            <div className="lsn-body">{step.body}</div>
            {step.takeaway && <p className="lsn-takeaway">{step.takeaway}</p>}
          </div>
        )}
        <div className="lsn-stage">
          {tabs.length > 0 && (
            <div className="lsn-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={!active} onClick={() => setTab('watch')}>▶ Watch</button>
              {tabs.map((x) => (
                <button key={x.id} type="button" role="tab" aria-selected={active?.id === x.id} onClick={() => setTab(x.id)}>{x.label}</button>
              ))}
            </div>
          )}
          <NotesContext.Provider value={inMovie ? { count: `Step ${i + 1} of ${steps.length}`, title: step.title, body: step.body, takeaway: step.takeaway, open: notesOpen, setOpen: setNotesOpen } : null}>
            <div className="lsn-stage__body">{active ? active.node : step.stage}</div>
          </NotesContext.Provider>
        </div>
      </section>

      <nav className="lsn-nav" aria-label="Step navigation">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0}>
          ← Back
        </button>
        <span className="lsn-hint">Tip: use the ← → keys</span>
        {i < steps.length - 1 ? (
          <button type="button" className="lsn-next" onClick={() => go(i + 1)}>
            Next →
          </button>
        ) : next?.href ? (
          <Link className="lsn-next lsn-next--link" to={next.href}>{next.label} →</Link>
        ) : (
          <span className="lsn-hint">{next ? `${next.label} (coming next)` : 'End of lesson'}</span>
        )}
      </nav>
    </div>
  );
}
