import { Suspense } from 'react';
import { Link } from 'react-router-dom';
import ErrorBoundary from '../../components/ErrorBoundary';
import { getLazyPlaygroundComponent, getPlaygroundToolBySlug } from '../../data/playgroundCatalog';
import { AutoplayDefaultContext } from '../../viz/primitives/autoplayDefault';

/** Embeds an existing playground tool inside a lesson step ("Try it" tab). */
export default function PlaygroundWidget({ slug }: { slug: string }) {
  const tool = getPlaygroundToolBySlug(slug);
  const Tool = getLazyPlaygroundComponent(slug);
  if (!tool || !Tool) return null;
  return (
    <div className="lsn-widget">
      <p className="lsn-widget__head">
        <b>{tool.title}</b> · {tool.whatYouTry}{' '}
        <Link to={`/playground/${slug}`}>Open full screen →</Link>
      </p>
      <ErrorBoundary level="route">
        <Suspense fallback={<p role="status">Loading the playground…</p>}>
          <AutoplayDefaultContext.Provider value={false}>
            <Tool />
          </AutoplayDefaultContext.Provider>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

export function widgetTitle(slug: string) {
  return getPlaygroundToolBySlug(slug)?.title;
}
