import { Link } from 'react-router-dom';
import related from '../data/lessonRelated.generated.json';
import { getPlaygroundToolBySlug } from '../data/playgroundCatalog';

type Item = { href: string; title: string };
const REL = related as Record<string, { read: Item[]; practice: Item[] }>;

export function hasGoDeeper(slug: string, widget?: string) {
  const r = REL[slug];
  return Boolean((r && (r.read.length || r.practice.length)) || widget);
}

/** One place that sends the learner onward: read the Learn page, play with the tool, practise the code. */
export default function GoDeeper({ slug, widget, next }: { slug: string; widget?: string; next?: { href?: string; label: string } }) {
  const r = REL[slug] ?? { read: [], practice: [] };
  const tool = widget ? getPlaygroundToolBySlug(widget) : undefined;
  return (
    <div className="lsn-deeper">
      {r.read.length > 0 && (
        <section className="lsn-deeper__col" data-kind="read">
          <h3>📖 Read the full chapter</h3>
          {r.read.map((x) => (
            <Link key={x.href} to={x.href} className="lsn-deeper__card"><b>{x.title}</b><span>Learn page with diagrams and code</span></Link>
          ))}
        </section>
      )}
      {tool && (
        <section className="lsn-deeper__col" data-kind="play">
          <h3>🎮 Play with it</h3>
          <Link to={`/playground/${tool.slug}`} className="lsn-deeper__card"><b>{tool.title}</b><span>{tool.whatYouTry}</span></Link>
        </section>
      )}
      {r.practice.length > 0 && (
        <section className="lsn-deeper__col" data-kind="practice">
          <h3>💻 Practise in code</h3>
          {r.practice.map((x) => (
            <Link key={x.href} to={x.href} className="lsn-deeper__card"><b>{x.title}</b><span>Write and run the code yourself</span></Link>
          ))}
        </section>
      )}
      {next?.href && (
        <section className="lsn-deeper__col" data-kind="next">
          <h3>➡ Keep going</h3>
          <Link to={next.href} className="lsn-deeper__card"><b>{next.label.replace(/^Next lesson: /, '')}</b><span>Next 3D lesson</span></Link>
        </section>
      )}
    </div>
  );
}
