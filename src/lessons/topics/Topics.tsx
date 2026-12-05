/**
 * 3D lessons home: one card per learning category (shared with Learn pages, see scripts/build-lesson-categories.mjs),
 * and a topic page that lists that category's 3D lessons by module.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { LessonIcon } from './lessonIcons';
import { useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Group } from 'three';
import NotFoundPage from '../../components/NotFoundPage';
import Navbar from '../../components/layout/Navbar';
import categoriesJson from '../../data/lessonCategories.generated.json';
import { LESSON_TRACKS, type LessonModule } from '../../data/lessonsCatalog';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { Symbol3D, type SymbolKind } from '../three/symbols';
import '../lessons.css';
import './topics.css';

interface Tool { slug: string; title: string; idea: string }
interface Category { id: string; title: string; symbol: SymbolKind; color: string; tracks: string[]; learnPages: number; learnHref: string; tools: Tool[] }
export const CATEGORIES = categoriesJson as Category[];

/** A category's 3D lesson modules, in track order. */
export function categoryModules(c: Category): LessonModule[] {
  return c.tracks.flatMap((t) => LESSON_TRACKS.find((x) => x.title === t)?.modules ?? []).filter((m) => m.lessons.length);
}

function TopicSymbol({ kind, color }: { kind: SymbolKind; color: string }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.8) * 0.5;
    ref.current.position.y = Math.sin(clock.getElapsedTime() * 1.5) * 0.05;
  });
  return <group ref={ref}><Symbol3D kind={kind} color={color} scale={1.5} glow={0.15} /></group>;
}

function SymbolCanvas({ kind, color }: { kind: SymbolKind; color: string }) {
  return (
    <Canvas camera={{ position: [0, 0.4, 3.6], fov: 40 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} flat>
      <hemisphereLight args={['#ffffff', '#cbd5e1', 1.3]} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} />
      <TopicSymbol kind={kind} color={color} />
    </Canvas>
  );
}

export function TopicPicker() {
  const navigate = useNavigate();
  return (
    <div className="tp-cards">
      {CATEGORIES.map((c) => {
        const count = categoryModules(c).reduce((a, m) => a + m.lessons.length, 0);
        const open = () => navigate(`/lessons/topic/${c.id}`);
        return (
          <div key={c.id} className="tp-card" style={{ ['--c' as string]: c.color }} role="link" tabIndex={0}
            onClick={open}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
            <div className="tp-card-3d"><SymbolCanvas kind={c.symbol} color={c.color} /></div>
            <b>{c.title}</b>
            <span className="tp-card-meta">{count ? `${count} 3D lessons` : '3D lessons coming soon'} · {c.tools.length} playground tools</span>
            <span className="tp-card-go">Open topic ▶</span>
            <Link className="tp-card-read" to={c.learnHref} onClick={(e) => e.stopPropagation()}>Read on Learn →</Link>
          </div>
        );
      })}
    </div>
  );
}

export default function TopicLessonsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const cat = CATEGORIES.find((c) => c.id === id);
  useDocumentTitle(cat ? `${cat.title} — 3D Lessons` : 'Topic not found');
  useDocumentMeta(cat ? `${cat.title} — 3D Lessons` : 'Not found', cat ? `Short animated 3D lessons for ${cat.title}.` : undefined, cat ? [
    { label: 'Home', href: '/' },
    { label: '3D Lessons', href: '/lessons' },
    { label: cat.title, href: `/lessons/topic/${cat.id}` },
  ] : undefined);
  const modules = cat ? categoryModules(cat) : [];
  if (!cat) return <NotFoundPage />;
  const lessonCount = modules.reduce((a, m) => a + m.lessons.length, 0);
  return (
    <div className="lsn-page">
      <Navbar />
      <main className="lsn-shell lsn-index" style={{ ['--c' as string]: cat.color }}>
        <Link to="/lessons" className="tp-back">← All topics</Link>
        <header className="tp-head">
          <div className="tp-head-3d"><SymbolCanvas kind={cat.symbol} color={cat.color} /></div>
          <div>
            <h1>{cat.title}</h1>
            <p>{lessonCount ? `${lessonCount} 3D lessons in ${modules.length} modules` : '3D lessons for this topic are being built'} · {cat.tools.length} playground tools. <Link to={cat.learnHref}>Read the full {cat.title} pages on Learn →</Link></p>
          </div>
        </header>
        {cat.tools.length > 0 && (
          <section className="tp-tools" aria-label="Playground tools">
            <h2>✎ Try it in the Playground</h2>
            <div className="tp-tool-grid">
              {cat.tools.map((t) => (
                <Link key={t.slug} className="tp-tool" to={`/playground/${t.slug}`}>
                  <b>{t.title}</b>
                  <span>{t.idea}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
        {modules.length > 0 && <h2 className="tp-sub">3D lessons</h2>}
        {modules.map((m) => (
          <section key={m.id} className="lsn-module">
            <h3>Module {m.number} · {m.title}</h3>
            <p>{m.summary}</p>
            <ul className="lsn-lessons">
              {m.lessons.map((l) => (
                <li key={l.slug}>
                  <Link className="lsn-lesson" to={`/lessons/${l.slug}`}>
                    <LessonIcon slug={l.slug} />
                    <b>{l.title}</b>
                    <span>{l.summary}</span>
                    <small>{l.minutes} min</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
