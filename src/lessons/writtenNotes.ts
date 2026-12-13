/** The Learn pages (written notes) that show a given 3D lesson: its own companion page first, then pages it is paired with. */
import pairs from '../data/docLessonPairs.generated.json';
import meta from '../data/pageMeta.generated.json';
import { LEARN_COMPANIONS } from '../data/learnCompanions';

const PAIRS = pairs as Record<string, string[]>;
const PAGES = (meta as { pages: Record<string, { title: string; placeholder?: boolean }> }).pages;

export function writtenNotesFor(slug: string): { route: string; title: string }[] {
  const own = LEARN_COMPANIONS.filter((c) => c.slug === slug).map((c) => c.route);
  // pages where this lesson leads come before pages that only list it further down
  const paired = Object.entries(PAIRS).filter(([, list]) => list.includes(slug)).sort((a, b) => a[1].indexOf(slug) - b[1].indexOf(slug)).map(([r]) => r);
  const hub = (r: string) => /\/(overview|roadmap)$/.test(r);
  // topic pages first; section overview pages only as a fallback
  const routes = [...new Set([...own, ...paired])].filter((r) => PAGES[r] && !PAGES[r].placeholder).sort((a, b) => Number(hub(a)) - Number(hub(b)));
  return routes.slice(0, 3).map((route) => ({ route, title: PAGES[route].title }));
}
