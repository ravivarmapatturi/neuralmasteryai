/** "Today's learn topic": the same paired Learn page (3D lesson on top) for everyone on a given day. */
import { Link } from 'react-router-dom';
import pairs from '../../data/docLessonPairs.generated.json';
import { getFlatPages } from '../../lib/contentTree';

export default function DailyLearnTopic() {
  const routes = new Set(Object.keys(pairs));
  const pages = getFlatPages().filter((p) => routes.has(p.route));
  if (!pages.length) return null;
  const day = Math.floor(Date.now() / 86_400_000);
  const page = pages[day % pages.length];
  return (
    <section className="nm-daily-strip nm-daily-strip--learn">
      <div className="nm-landing-shell">
        <Link className="nm-daily-link" to={page.route}>
          <span className="nb-hand nm-daily-label">Today's learn topic</span>
          <span className="nm-daily-window">
            <span className="nb-hand nm-daily-text">{page.title}</span>
          </span>
          <span className="nm-daily-go" aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
