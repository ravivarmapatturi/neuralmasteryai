import { interviewQuestionRoutes } from './interview-routes.mjs';
// Pagefind indexes static HTML by crawling files on disk. platform-vite is
// a client-side-only SPA -- dist/index.html's <body> is just `<div
// id="root">` until React renders, so running `pagefind --site dist`
// directly indexes zero words (verified: it does, and fails the build).
//
// Fix: boot the real production build (via scripts/static-server.cjs,
// which reproduces GitHub Pages' base-path + no-SPA-fallback behavior),
// visit every real /docs/* route in a headless browser, and snapshot each
// route's fully-rendered HTML. Pagefind indexes the snapshot written to
// .pagefind-prerender/, and --output-path writes the resulting index into
// dist/pagefind.
//
// This same rendering pass ALSO writes each snapshot into
// dist/<route>/index.html -- a real, per-route static HTML file with real
// rendered content, not just the generic SPA shell. This closes a real
// crawlability bug: GitHub Pages has exactly one physical file
// (dist/index.html) for a client-side-only SPA, so every /docs/* URL
// previously 404'd (real HTTP 404 status, generic untitled body) for any
// client that doesn't execute JS -- WebFetch, most crawlers, link-preview
// bots -- even though a real browser renders it fine once React boots.
// Confirmed directly: `curl -I` against the deployed site returned 404 for
// a real content page. Writing a real file at each route's path means
// GitHub Pages serves a genuine 200 with real content there instead; the
// browser-facing behavior is unchanged, since the file still ships the
// same JS bundle and React still boots and takes over the DOM normally.
//
// GitHub Pages 301-redirects a bare directory path ("/docs/foo") to its
// trailing-slash form ("/docs/foo/") once dist/docs/foo/index.html exists
// (confirmed against production) -- src/lib/contentTree.ts's
// getPageByRoute() normalizes that trailing slash away so the client-side
// router still matches correctly after the redirect lands.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join, relative, extname, dirname } from 'node:path';
import { routeFromMdxPath, outputPathForRoute, linkedHiddenPractice, withTrailingSlashLinks } from './lib/prerenderRoutes.mjs';
import { studyRoutes } from './study-routes.mjs';

const ROOT = join(import.meta.dirname, '..');
const CONTENT_ROOT = join(ROOT, 'src', 'content', 'docs');
const DIST_DIR = join(ROOT, 'dist');
const PRERENDER_DIR = join(ROOT, '.pagefind-prerender');
const PORT = 4174;
const BASE = ''; // served from the custom domain's own root now, no subpath prefix

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (extname(entry) === '.mdx') out.push(full);
  }
  return out;
}

// A `placeholder: true` frontmatter flag marks a page as templated
// filler with no real content yet (currently ~1,470 mechanically
// generated practice-problem stubs) -- prerendering and indexing those
// was the dominant cost in this step (each one needs a real headless
// browser render), ballooning CI/deploy time from ~2-3 minutes to ~10
// once the page count went from ~309 to ~1,792. Skipping them here
// means they're reachable through the SPA like any other route, just
// without a static prerendered file or a Pagefind search entry -- which
// is the right tradeoff for content that's not real yet anyway (no
// value indexing near-duplicate template text, and no value having
// search engines crawl it). Remove the frontmatter flag once a given
// problem gets real content and it rejoins prerendering/indexing
// automatically, no code change needed here.
function isPlaceholder(mdxPath) {
  const head = readFileSync(mdxPath, 'utf8').slice(0, 200);
  return /^placeholder:\s*true\s*$/m.test(head);
}

// Practice shows only the curated catalogue (src/data/practiceCatalog.ts);
// hidden problems stay reachable through the SPA but aren't prerendered or
// indexed, and curated ones are written at their descriptive slug.
const PRACTICE_SLUGS = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'practiceSlugs.generated.json'), 'utf8'));
const TRACK_ROUTES = [...readFileSync(join(ROOT, 'src', 'data', 'practiceCatalog.ts'), 'utf8').matchAll(/^    slug: '([a-z0-9-]+)',$/gm)].map(
  (m) => `/practice/track/${m[1]}`,
);

function isHiddenPractice(mdxPath) {
  const rel = relative(CONTENT_ROOT, mdxPath).split('\\').join('/');
  return rel.startsWith('practice-problems/') && !PRACTICE_SLUGS[rel.slice('practice-problems/'.length, -'.mdx'.length)];
}

function routesFromContentTree() {
  return walk(CONTENT_ROOT)
    .filter((f) => !isPlaceholder(f) && !isHiddenPractice(f))
    .map((f) => routeFromMdxPath(f, CONTENT_ROOT, PRACTICE_SLUGS));
}

// Lessons link to some hidden problems, and without a file those URLs
// answer 404 (Search Console reported five). They get a real page in dist/
// but stay out of the search index and the sitemap: hidden means not listed.
function linkedHiddenPracticeRoutes() {
  const practiceDir = join(CONTENT_ROOT, 'practice-problems');
  const files = walk(CONTENT_ROOT).filter((f) => !isPlaceholder(f));
  const hiddenIds = new Set(files.filter(isHiddenPractice).map((f) => relative(practiceDir, f).slice(0, -'.mdx'.length)));
  const published = files.filter((f) => !isHiddenPractice(f)).map((f) => readFileSync(f, 'utf8'));
  return linkedHiddenPractice(published, hiddenIds, (id) => readFileSync(join(practiceDir, `${id}.mdx`), 'utf8')).map((id) => `/practice/${id}`);
}

// App.tsx's non-/docs/* routes -- these aren't in the content tree at all,
// so routesFromContentTree() never sees them, and they were missing this
// same crawlability fix entirely: confirmed live, '/' served a real 200 but
// with the bare <div id="root"> shell (zero real content, since nothing
// had rendered into it yet), and '/progress' served a genuine 404 (no
// physical file exists at dist/progress/index.html for a client-side-only
// route). Keep this in sync with App.tsx's <Route> list by hand -- it's
// short and changes rarely enough that walking the router tree
// programmatically isn't worth the complexity. '/practice' is the real
// problem-LIST page (eagerly rendered, like '/' and '/progress' -- see the
// readySelector split below); the individual /practice/<slug> problem
// pages themselves come from routesFromContentTree()'s remap instead.
// /profile, /leaderboard, /about, /privacy, /terms were missing from
// this list entirely (added after the original fix that covered
// '/', '/learn', '/progress', '/practice') -- each one genuinely 404'd
// on the live site (real HTTP 404 status, confirmed via a real website
// audit 2026-10-07), the identical bug this list exists to prevent.
const GLOSSARY_SLUGS = [...readFileSync(join(ROOT, 'src', 'data', 'glossary.ts'), 'utf8').matchAll(/^  t\('([a-z0-9-]+)'/gm)].map((match) => match[1]);
const PLAYGROUND_ROUTES = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'playgroundCatalog.json'), 'utf8')).tools.map((tool) => `/playground/${tool.slug}`);
// Guided 3D lessons: every finished lesson (an entry with a `load:` import) in src/data/lessonsCatalog.ts.
const LESSON_ROUTES = ['/lessons', ...JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'lessonCategories.generated.json'), 'utf8')).map((c) => `/lessons/topic/${c.id}`), ...readFileSync(join(ROOT, 'src', 'data', 'lessonsCatalog.ts'), 'utf8').split(/(?=slug: ')/).filter((b) => b.includes('load:')).map((b) => `/lessons/${b.match(/^slug: '([a-z0-9-]+)'/)[1]}`), ...JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'lessonsManifest.generated.json'), 'utf8')).map((m) => `/lessons/${m.slug}`)];
// LLM-track 3D lessons (src/data/llmCurriculum.ts): a lesson is live when src/lessons/llm/<slug>.tsx exists.
const LLM_LESSON_ROUTES = readdirSync(join(ROOT, 'src', 'lessons', 'llm')).filter((f) => f.endsWith('.tsx')).map((f) => `/lessons/${f.slice(0, -4)}`);
const INTERVIEW_TOPIC_ROUTES = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'interviewTopics.generated.json'), 'utf8')).map((t) => `/interview/topics/${t.slug}`);
const APP_ROUTES = ['/', '/learn', '/focus', '/progress', '/labs', '/playground', ...PLAYGROUND_ROUTES, ...LESSON_ROUTES, ...LLM_LESSON_ROUTES, '/atlas', '/glossary', ...GLOSSARY_SLUGS.map((slug) => `/glossary/${slug}`), '/interview', '/interview/mock', ...interviewQuestionRoutes, '/interview/questions', '/interview/topics', ...INTERVIEW_TOPIC_ROUTES, '/practice', '/profile', '/leaderboard', '/about', '/changelog', '/privacy', '/terms', ...studyRoutes()];
// The blog list and every post (src/data/blogMeta.generated.json).
const BLOG_ROUTES = ['/blog', '/blog/write', ...JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'blogMeta.generated.json'), 'utf8')).map((p) => `/blog/${p.slug}`)];

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`static-server did not become ready at ${url} within ${timeoutMs}ms`);
}

async function main() {
  if (!existsSync(join(ROOT, 'dist', 'index.html'))) {
    console.error('prerender-for-pagefind: dist/index.html missing -- run `npm run build` first.');
    process.exit(1);
  }

  rmSync(PRERENDER_DIR, { recursive: true, force: true });
  mkdirSync(PRERENDER_DIR, { recursive: true });

  const server = spawn(process.execPath, [join(ROOT, 'scripts', 'static-server.cjs')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'inherit',
  });

  try {
    await waitForServer(`http://localhost:${PORT}${BASE}/`);

    const distOnlyRoutes = new Set(linkedHiddenPracticeRoutes());
    const routes = [...APP_ROUTES, ...BLOG_ROUTES, ...TRACK_ROUTES, ...routesFromContentTree(), ...distOnlyRoutes];
    const emptyDocPages = [];
    console.log(`prerender-for-pagefind: snapshotting ${routes.length} route(s)...`);

    // 208 routes taken one at a time (each waiting for full network-idle)
    // was the single slowest step in CI (~2.5 minutes). Snapshotting is
    // embarrassingly parallel -- every route is independent -- so this
    // fans the work out across a small pool of concurrent pages sharing
    // one browser, and swaps 'networkidle' (waits for zero network
    // activity) for 'domcontentloaded' + the existing waitForSelector,
    // which is what was actually gating readiness anyway.
    // PRERENDER_CONCURRENCY=2 keeps peak RAM ~1.5 GB on 8 GB dev machines; CI keeps 8.
    const CONCURRENCY = Number(process.env.PRERENDER_CONCURRENCY) || 8;
    const browser = await chromium.launch();
    let cursor = 0;
    async function worker() {
      const page = await browser.newPage();
      while (cursor < routes.length) {
        const route = routes[cursor++];
        const isDocRoute = route.startsWith('/docs/');
        // Doc pages: wait for the page's own heading. The bare 'article.prose' used to be
        // in this list, but it exists at once holding only the "Loading…" fallback, so
        // most pages were saved without their content (Google got "Loading…").
        const readySelector = isDocRoute ? 'article.prose h1, article.prose h2' : 'h1, h2, #root';

        let rendered = false;
        let attempts = 0;
        while (!rendered && attempts < 2) {
          attempts++;
          try {
            await page.goto(`http://localhost:${PORT}${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForSelector(readySelector, { timeout: 30000 });
            rendered = true;
          } catch (err) {
            if (attempts >= 2) {
              throw new Error(`Timeout waiting for '${readySelector}' on route: ${route} (${err.message})`);
            }
            await new Promise((r) => setTimeout(r, 500));
          }
        }

        // Non-doc pages match '#root' at once; also give their real heading time to appear
        // (an interview question page was once saved before it rendered).
        if (!isDocRoute) await page.waitForSelector('h1, h2', { timeout: 15000 }).catch(() => {});
        // '#root' matches before a lazy route's chunk arrives, so wait out its Suspense fallback.
        // Blog and other lazy pages show a plain "Loading…" div inside <article> (no role).
        await page.waitForFunction(() => ![...document.querySelectorAll('article > div')].some((el) => el.textContent?.trim() === 'Loading…'), undefined, { timeout: 30000 }).catch(() => {});
        await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some((el) => /^Loading/.test(el.textContent ?? '')), undefined, { timeout: 15000 }).catch(() => {});

        const html = await page.content();
        if (/<div[^>]*>Loading…<\/div>\s*<\/article>/.test(html)) {
          emptyDocPages.push(route);
        }

        if (!distOnlyRoutes.has(route)) {
          const pagefindOutFile = outputPathForRoute(route, PRERENDER_DIR);
          mkdirSync(dirname(pagefindOutFile), { recursive: true });
          writeFileSync(pagefindOutFile, html);
        }

        // Real, crawlable static HTML at the route's own path in dist/ --
        // see the file header for why this exists.
        const distOutFile = outputPathForRoute(route, DIST_DIR);
        mkdirSync(dirname(distOutFile), { recursive: true });
        writeFileSync(distOutFile, withTrailingSlashLinks(html));
      }
      await page.close();
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    await browser.close();
    console.log(`prerender-for-pagefind: wrote ${routes.length} rendered page(s) to ${relative(ROOT, PRERENDER_DIR)}/ and to ${relative(ROOT, DIST_DIR)}/<route>/`);
    // Never ship a Learn page whose static HTML is just the loading placeholder:
    // that is what search engines index first.
    if (emptyDocPages.length) {
      throw new Error(`prerender-for-pagefind: ${emptyDocPages.length} page(s) were saved before their content loaded, e.g. ${emptyDocPages.slice(0, 5).join(', ')}`);
    }
  } finally {
    server.kill();
  }
}

main().catch((e) => {
  console.error('prerender-for-pagefind failed:', e);
  process.exit(1);
});
