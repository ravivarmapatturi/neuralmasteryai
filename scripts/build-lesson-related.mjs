// Links every 3D lesson to its best-matching Learn pages and practice problems.
// Writes src/data/lessonRelated.generated.json. Run after adding lessons.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const STOP = new Set('the a an and or of to in on for with by is are be as at from into how what why when your you it its this that these those can not no more most one two using use vs via per each than then they their our we us all any about over under step steps lesson lessons picture one-picture works work way ways real new make made'.split(' '));
const words = (t) => (t.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ies)$/, 'y').replace(/s$/, ''));

const pages = Object.entries(JSON.parse(readFileSync(join(ROOT, 'src/data/pageMeta.generated.json'), 'utf8')).pages)
  .filter(([, p]) => !p.placeholder && p.title)
  .map(([href, p]) => ({ href, title: p.title, titleTokens: new Set(words(p.title)), practice: href.startsWith('/docs/practice-problems/'), tokens: [...words(p.title), ...words(p.title), ...words(p.description || '')] }));

const df = new Map();
for (const p of pages) for (const w of new Set(p.tokens)) df.set(w, (df.get(w) || 0) + 1);
const idf = (w) => Math.log(pages.length / (1 + (df.get(w) || 0)));

const lessons = [];
const catalog = readFileSync(join(ROOT, 'src/data/lessonsCatalog.ts'), 'utf8');
for (const b of catalog.split(/(?=slug: ')/).slice(1)) {
  if (!b.includes('load:')) continue;
  const slug = b.match(/^slug: '([a-z0-9-]+)'/)[1];
  const title = (b.match(/title: '([^']+)'/) || [])[1] || '';
  const summary = (b.match(/summary: '([^']+)'/) || [])[1] || '';
  lessons.push({ slug, title, text: `${title} ${title} ${summary}` });
}
for (const f of readdirSync(join(ROOT, 'src/lessons/data')).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(join(ROOT, 'src/lessons/data', f), 'utf8'));
  lessons.push({ slug: d.slug, title: d.title, text: `${d.title} ${d.title} ${d.title} ${d.summary} ${d.moduleTitle} ${d.steps.map((s) => s.title).join(' ')}` });
}

const out = {};
const cands = {};
for (const l of lessons) {
  const q = new Map();
  for (const w of words(l.text)) q.set(w, (q.get(w) || 0) + 1);
  const scored = pages.map((p) => {
    const pt = new Set(p.tokens);
    let s = 0;
    for (const [w, c] of q) if (pt.has(w)) s += idf(w) * Math.min(c, 3);
    return { p, s: s / Math.sqrt(pt.size + 4) };
  }).sort((a, b) => b.s - a.s);
  const lt = words(l.title).filter((w) => idf(w) > 2.2);
  const sharesTitle = (p) => lt.filter((w) => p.titleTokens.has(w)).length >= (lt.length >= 3 ? 2 : 1);
  const pick = (practice, n) => scored.filter((x) => x.p.practice === practice && x.s > 0.9 && sharesTitle(x.p)).slice(0, n).map((x) => ({ href: x.p.href, title: x.p.title }));
  out[l.slug] = { read: pick(false, 3), practice: pick(true, 2) };
  cands[l.slug] = { lesson: l.title, learn: scored.filter((x) => !x.p.practice).slice(0, 14).map((x) => [x.p.href, x.p.title]), practice: scored.filter((x) => x.p.practice).slice(0, 10).map((x) => [x.p.href, x.p.title]) };
}
writeFileSync(join(ROOT, 'src/data/lessonRelated.generated.json'), JSON.stringify(out, null, 1) + '\n');
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(cands, null, 1));
const empty = Object.values(out).filter((v) => !v.read.length).length;
console.log(`related links for ${lessons.length} lessons (${empty} without a Learn match)`);
