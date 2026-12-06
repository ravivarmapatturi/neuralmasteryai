import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './layout/Navbar';
import { BookOpen, Box, MessageSquareText } from 'lucide-react';
import { ALL_LESSONS } from '../data/lessonsCatalog';
import DailyInterviewQuestion from './home/DailyInterviewQuestion';
import HomeInterviewTopics from './home/HomeInterviewTopics';
import { LiveStatsTicker } from './home/LiveStats';
import { getFlatPages, getPracticeProblems } from '../lib/contentTree';
import { SECTION_META, SECTION_ORDER, groupLandingRoute, groupPageRoutes } from '../data/sectionMeta';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { useProgress } from '../contexts/ProgressContext';
import interviewCounts from '../data/interviewCounts.generated.json';
import './home/home.css';

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

/** Adds .is-in to every [data-reveal] child once it scrolls into view (one-shot). */
function useScrollReveal() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const items = Array.from(el.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!('IntersectionObserver' in window)) {
      items.forEach((i) => i.classList.add('is-in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);
  return root;
}

export default function ChooserPage() {
  useDocumentTitle('Neural Mastery: Learn AI from First Principles');
  useDocumentMeta(
    'Neural Mastery: Learn AI from First Principles',
    'AI engineering lessons with visual explanations, live playgrounds, practice problems, interview questions and study plans.',
  );

  const pages = getFlatPages();
  const problems = getPracticeProblems();
  const { countWithin } = useProgress();
  const routes = pages.map((page) => page.route);
  const completed = countWithin(routes);
  const root = useScrollReveal();

  const lessonCount = ALL_LESSONS.filter((l) => l.load).length;
  return (
    <div className="nb-theme nm-home">
      <Navbar />
      <LiveStatsTicker pages={pages.length} problems={problems.length} />
      <main ref={root}>
        {/* Hero */}
        <section className="nm-hero2" aria-labelledby="hero-title">
          <div className="nm-landing-shell nm-hero2-grid">
            <div className="nm-hero2-copy">
              <p className="nm-hero2-eyebrow">AI engineering, from first principles</p>
              <h1 id="hero-title" className="nm-hero2-title">
                See how AI works.<br /><span>Then build it.</span>
              </h1>
              <p className="nm-hero2-lede">
                Every topic starts with a 3D lesson you can play step by step, with real numbers computed on screen,
                followed by the full written notes and interview questions to test yourself.
              </p>
              <div className="nm-hero2-actions">
                <Link className="nm-hero2-btn nm-hero2-btn--primary" to={completed ? '/progress' : '/learn'}>
                  {completed ? 'Continue learning' : 'Start learning'} <Arrow />
                </Link>
                <Link className="nm-hero2-btn" to="/interview">Practise interviews <Arrow /></Link>
              </div>
              <ul className="nm-hero2-stats" aria-label="What is on the site">
                <li><Link to="/learn"><strong>{pages.length}</strong><span>Learn pages</span></Link></li>
                <li><Link to="/lessons"><strong>{lessonCount}</strong><span>3D lessons</span></Link></li>
                <li><Link to="/interview/questions"><strong>{interviewCounts.questions}</strong><span>interview questions</span></Link></li>
                <li><Link to="/labs"><strong>{problems.length}</strong><span>practice problems</span></Link></li>
              </ul>
            </div>
            <div className="nm-hero2-side" aria-label="How a topic is taught">
              <Link to="/docs/deep-learning/attention-transformers?step=3" className="nm-hero2-card c1">
                <span className="nm-hero2-ico"><Box size={22} /></span>
                <span className="nm-hero2-step">1 · Watch it work</span>
                <b>3D lesson</b>
                <span>Self-attention computed one number at a time: Q = X·W<sub>Q</sub>, scores, softmax, output.</span>
              </Link>
              <Link to="/docs/deep-learning/attention-transformers" className="nm-hero2-card c2">
                <span className="nm-hero2-ico"><BookOpen size={22} /></span>
                <span className="nm-hero2-step">2 · Read the notes</span>
                <b>Learn page</b>
                <span>The full derivation, code you can run in the browser, and the trade-offs behind each design.</span>
              </Link>
              <Link to="/interview" className="nm-hero2-card c3">
                <span className="nm-hero2-ico"><MessageSquareText size={22} /></span>
                <span className="nm-hero2-step">3 · Prove it</span>
                <b>Interview practice</b>
                <span>Spoken mock interviews and {interviewCounts.questions} questions across every topic.</span>
              </Link>
            </div>
          </div>
        </section>

        <DailyInterviewQuestion />

        {/* The curriculum */}
        <section className="nm-home-band" aria-labelledby="home-sections">
          <div className="nm-landing-shell">
            <div className="nm-section-heading-row" data-reveal>
              <h2 id="home-sections" className="nb-heading nm-home-h2" style={{ margin: 0 }}>
                Seven sections, in reading order.
              </h2>
              <Link className="nm-text-link" to="/learn" style={{ color: 'var(--nb-cobalt)' }}>Browse all topics <Arrow /></Link>
            </div>
            <ol className="nm-home-chapters">
              {SECTION_ORDER.map((key, index) => {
                const section = SECTION_META[key];
                const pageCount = groupPageRoutes(key, routes).length;
                return (
                  <li key={key} data-reveal style={{ ['--d' as string]: `${index * 60}ms`, ['--c' as string]: section.color }}>
                    <Link to={groupLandingRoute(key)} className="nm-home-chapter">
                      <span className="nm-home-chapter-num">0{index + 1}</span>
                      <span className="nm-home-chapter-body">
                        <strong>{section.label}</strong>
                        <span>{section.description}</span>
                      </span>
                      <span className="nm-home-chapter-count">{pageCount} pages</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Interview prep */}
        <section className="nm-home-band nm-home-band--alt" aria-labelledby="home-interview">
          <div className="nm-landing-shell">
            <div className="nm-section-heading-row" data-reveal>
              <h2 id="home-interview" className="nb-heading nm-home-h2" style={{ margin: 0 }}>
                Practice <span className="nm-home-hl" style={{ ['--hl' as string]: 'var(--nm-hl-4)' }}>interview questions</span>
              </h2>
              <Link className="nm-text-link" to="/interview/mock" style={{ color: 'var(--nb-cobalt)' }}>Try a timed mock interview <Arrow /></Link>
            </div>
            <HomeInterviewTopics />
          </div>
        </section>

        {/* Closing call to action */}
        <section className="nm-home-band nm-home-end" aria-labelledby="home-end">
          <div className="nm-landing-shell" data-reveal>
            <h2 id="home-end" className="nb-heading nm-home-h2">Start your journey today.</h2>
            <div className="nm-hero-actions" style={{ justifyContent: 'center' }}>
              <Link className="nm-button nm-button-primary" to="/learn" style={{ background: 'var(--nb-cobalt)' }}>Start learning <Arrow /></Link>
              <Link className="nm-button nm-button-secondary nm-home-ghost" to="/study-plans">Pick a study plan <Arrow /></Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
