/**
 * Hero motion: the headline appears word by word, and the Learn and Interview cards each cycle
 * through topics ("Tokenization, step by step"; "RAG interview questions") with a timer bar.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Layers3, MessageSquareText } from 'lucide-react';
import { HERO_INTERVIEW_TOPICS, HERO_TOPICS } from '../../data/whatsNew';

const STEP_MS = 2600;

/** Each word fades and rises in, one after another. */
export function Words({ text, start = 0, gap = 110 }: { text: string; start?: number; gap?: number }) {
  return (
    <>
      {text.split(' ').map((w, i, all) => (
        <span key={i} className="nm-word" style={{ animationDelay: `${start + i * gap}ms` }}>
          {w}{i < all.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  );
}

function useCycle(n: number, offset = 0) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let iv = 0;
    const t = window.setTimeout(() => { setI((x) => (x + 1) % n); iv = window.setInterval(() => setI((x) => (x + 1) % n), STEP_MS); }, STEP_MS + offset);
    return () => { window.clearTimeout(t); window.clearInterval(iv); };
  }, [n, offset]);
  return i;
}

function RotatingCard({ cls, icon, label, items, suffix, text, offset }: {
  cls: string; icon: ReactNode; label: string; items: { title: string; href: string }[]; suffix: string; text: string; offset?: number;
}) {
  const i = useCycle(items.length, offset);
  const t = items[i];
  const cap = t.title.charAt(0).toUpperCase() + t.title.slice(1);
  return (
    <Link to={t.href} className={`nm-hero2-card ${cls} nm-hero2-rotcard`}>
      <span className="nm-hero2-ico">{icon}</span>
      <span className="nm-hero2-step">{label}</span>
      <b className="nm-hero2-learn-title"><span key={t.title} className="nm-hero2-swap">{cap}</span>{suffix}</b>
      <span className="nm-hero2-text">{text}</span>
      <span className="nm-hero2-dots" aria-hidden="true">{items.map((x, k) => <i key={x.title} className={k === i ? 'on' : ''} />)}</span>
    </Link>
  );
}

export function HeroLearnCard() {
  return <RotatingCard cls="c1" icon={<Layers3 size={22} />} label="Learn" items={HERO_TOPICS} suffix=", step by step"
    text="Clear explanations with 3D visuals that compute every number in front of you." />;
}

export function HeroInterviewCard({ total }: { total: number }) {
  return <RotatingCard cls="c3" icon={<MessageSquareText size={22} />} label="Interview" items={HERO_INTERVIEW_TOPICS} suffix=" interview questions"
    text={`Spoken mock interviews and ${total} questions, with model answers to check yourself.`} offset={1300} />;
}
