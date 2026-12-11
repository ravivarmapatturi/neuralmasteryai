import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './layout/Navbar';
import IntroSplash from './home/IntroSplash';
import { HeroInterviewCard, HeroLearnCard, Words } from './home/HeroLive';
import DailyInterviewQuestion from './home/DailyInterviewQuestion';
import DailyLearnTopic from './home/DailyLearnTopic';
import HomeInterviewTopics from './home/HomeInterviewTopics';
import { LiveStatsTicker } from './home/LiveStats';
import { useAskedCounts } from '../lib/askedStars';
import { getFlatPages } from '../lib/contentTree';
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
    'AI engineering lessons with visual explanations, live playgrounds and interview practice.',
  );

  const pages = getFlatPages();
  // questions with at least one "asked in an interview" star
  const starredQuestions = [...useAskedCounts().values()].filter((v) => v > 0).length;
  const { countWithin } = useProgress();
  const routes = pages.map((page) => page.route);
  const completed = countWithin(routes);
  const root = useScrollReveal();

  return (
    <div className="nb-theme nm-home">
      <IntroSplash />
      <Navbar />
      <LiveStatsTicker pages={pages.length} />
      <main ref={root}>
        {/* Hero */}
        <section className="nm-hero2" aria-labelledby="hero-title">
          <div className="nm-landing-shell nm-hero2-grid">
            <div className="nm-hero2-copy">
              <p className="nm-hero2-eyebrow">Neural Mastery</p>
              <h1 id="hero-title" className="nm-hero2-title" aria-label="Learn AI from first principles. Stay ahead of the curve.">
                <Words text="Learn AI from first principles." start={250} /><br />
                <span className="nm-hero2-l2"><Words text="Stay ahead of the curve." start={1250} /></span>
              </h1>
              <p className="nm-hero2-lede">
                New AI techniques, models, algorithms and interview questions, added every week.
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
                <li><Link to="/interview?topic=most-asked"><strong>{starredQuestions}</strong><span>starred by people who faced them</span></Link></li>
              </ul>
            </div>
            <div className="nm-hero2-side" aria-label="What Neural Mastery gives you">
              <HeroLearnCard />
              <HeroInterviewCard total={interviewCounts.questions} />
            </div>
          </div>
        </section>

        <DailyLearnTopic />
        <DailyInterviewQuestion />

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
              <Link className="nm-button nm-button-secondary nm-home-ghost" to="/interview">Practice Interview <Arrow /></Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
