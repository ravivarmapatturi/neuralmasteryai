import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './layout/Navbar';
import IntroSplash from './home/IntroSplash';
import { HeroLatest, HeroTopic } from './home/HeroLive';
import { Layers3, MessageSquareText, TrendingUp } from 'lucide-react';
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

  return (
    <div className="nb-theme nm-home">
      <IntroSplash />
      <Navbar />
      <LiveStatsTicker pages={pages.length} problems={problems.length} />
      <main ref={root}>
        {/* Hero */}
        <section className="nm-hero2" aria-labelledby="hero-title">
          <div className="nm-landing-shell nm-hero2-grid">
            <div className="nm-hero2-copy">
              <p className="nm-hero2-eyebrow">Neural Mastery</p>
              <h1 id="hero-title" className="nm-hero2-title">
                Learn AI from first principles.<br /><span>Stay ahead of the curve.</span>
              </h1>
              <div className="nm-hero2-proof">
                <HeroTopic />
                <HeroLatest />
              </div>
              <p className="nm-hero2-lede">
                New topics are added as AI moves, and every one ends with interview questions so you can prove you know it.
              </p>
              <div className="nm-hero2-actions">
                <Link className="nm-hero2-btn nm-hero2-btn--primary" to={completed ? '/progress' : '/learn'}>
                  {completed ? 'Continue learning' : 'Start learning'} <Arrow />
                </Link>
                <Link className="nm-hero2-btn" to="/interview">Practise interviews <Arrow /></Link>
              </div>
              <ul className="nm-hero2-stats" aria-label="What is on the site">
                <li><Link to="/learn"><strong>{pages.length}</strong><span>step-by-step topics</span></Link></li>
                <li><Link to="/interview/questions"><strong>{interviewCounts.questions}</strong><span>interview questions</span></Link></li>
                <li><Link to="/labs"><strong>{problems.length}</strong><span>practice problems</span></Link></li>
              </ul>
            </div>
            <div className="nm-hero2-side" aria-label="What Neural Mastery gives you">
              <Link to="/docs/deep-learning/attention-transformers?step=3" className="nm-hero2-card c1">
                <span className="nm-hero2-ico"><Layers3 size={22} /></span>
                <span className="nm-hero2-step">Learn</span>
                <b>Step by step, from first principles</b>
                <span>Clear explanations with 3D visuals: watch self-attention compute Q = X·W<sub>Q</sub>, scores and softmax one number at a time.</span>
              </Link>
              <Link to="/blog" className="nm-hero2-card c2">
                <span className="nm-hero2-ico"><TrendingUp size={22} /></span>
                <span className="nm-hero2-step">Stay ahead</span>
                <b>The latest in AI, explained</b>
                <span>New models, methods and papers broken down from first principles as they appear, so you always know what changed and why.</span>
              </Link>
              <Link to="/interview" className="nm-hero2-card c3">
                <span className="nm-hero2-ico"><MessageSquareText size={22} /></span>
                <span className="nm-hero2-step">Practise</span>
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
