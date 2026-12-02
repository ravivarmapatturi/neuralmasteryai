// Validates src/lessons/data/*.json against the scene templates. Exit 1 on any problem.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(import.meta.dirname, '..', 'src', 'lessons', 'data');
const TYPES = ['flow', 'network', 'stack', 'compare', 'bars', 'timeline', 'layers', 'array', 'tree', 'cards', 'grid'];
const errs = [];
const need = (c, m) => { if (!c) errs.push(m); };
const short = (s, n, where) => need(typeof s === 'string' && s.length > 0 && s.length <= n, `${where}: text "${s}" must be 1-${n} chars`);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  let d;
  try { d = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch (e) { errs.push(`${f}: invalid JSON ${e.message}`); continue; }
  const w = (m) => `${f}: ${m}`;
  for (const k of ['slug', 'title', 'summary', 'track', 'moduleNumber', 'moduleTitle']) need(typeof d[k] === 'string' && d[k], w(`missing ${k}`));
  for (const k of ['minutes', 'trackOrder', 'lessonOrder']) need(typeof d[k] === 'number', w(`missing number ${k}`));
  need(`${d.slug}.json` === f, w('slug must equal file name'));
  need(Array.isArray(d.steps) && d.steps.length >= 5 && d.steps.length <= 10, w('5-10 steps required'));
  (d.steps || []).forEach((st, i) => {
    const at = w(`step ${i + 1}`);
    short(st.title, 60, at);
    need(typeof st.body === 'string' && st.body.length >= 120 && st.body.length <= 900, `${at}: body must be 120-900 chars`);
    if (st.captions) st.captions.forEach((c) => short(c, 90, at + ' caption'));
    const s = st.scene || {};
    need(TYPES.includes(s.type), `${at}: scene.type must be one of ${TYPES.join(', ')}`);
    const L = (x, n = 26) => short(x, n, `${at} ${s.type}`);
    switch (s.type) {
      case 'flow': need(s.nodes?.length >= 2 && s.nodes.length <= 6, `${at}: flow 2-6 nodes`); s.nodes?.forEach((n) => { L(n.label, 20); if (n.sub) L(n.sub, 22); }); break;
      case 'network': {
        need(s.nodes?.length >= 2 && s.nodes.length <= 8, `${at}: network 2-8 nodes`);
        const ids = new Set(s.nodes?.map((n) => n.id));
        s.nodes?.forEach((n) => { L(n.label, 18); need(Math.abs(n.x) <= 3.8 && Math.abs(n.y) <= 1.9, `${at}: node ${n.id} x within ±3.8, y within ±1.9`); });
        s.nodes?.forEach((a, i2) => s.nodes.slice(i2 + 1).forEach((b) => need(Math.abs(a.x - b.x) >= 1.8 || Math.abs(a.y - b.y) >= 1.0, `${at}: nodes ${a.id} and ${b.id} overlap (keep 1.8 apart in x or 1.0 in y)`)));
        s.edges?.forEach(([a, b]) => need(ids.has(a) && ids.has(b), `${at}: edge ${a}-${b} unknown id`));
        s.path?.forEach((p) => need(ids.has(p), `${at}: path id ${p} unknown`));
        break;
      }
      case 'stack': L(s.title, 40); need(s.items?.length >= 1 && s.items.length <= 10, `${at}: stack 1-10 items`); s.items?.forEach((x) => L(x.label, 16)); break;
      case 'compare': for (const side of [s.left, s.right]) { L(side?.title, 24); need(side?.items?.length >= 1 && side.items.length <= 5, `${at}: compare 1-5 items per side`); side?.items?.forEach((x) => L(x, 34)); } break;
      case 'bars': need(s.bars?.length >= 2 && s.bars.length <= 8, `${at}: bars 2-8`); s.bars?.forEach((b) => { L(b.label, 14); need(typeof b.value === 'number' && b.value >= 0, `${at}: bar value >= 0`); }); break;
      case 'timeline': need(s.events?.length >= 2 && s.events.length <= 7, `${at}: timeline 2-7 events`); s.events?.forEach((e) => L(e.label, 22)); break;
      case 'layers': need(s.layers?.length >= 2 && s.layers.length <= 6, `${at}: layers 2-6`); s.layers?.forEach((l) => { L(l.label, 30); if (l.sub) L(l.sub, 34); }); break;
      case 'array': need(s.values?.length >= 2 && s.values.length <= 12, `${at}: array 2-12 values`); s.values?.forEach((v) => need(String(v).length <= 4, `${at}: array value "${v}" max 4 chars`)); s.pointers?.forEach((p) => p.path.forEach((i2) => need(i2 >= 0 && i2 < s.values.length, `${at}: pointer index out of range`))); s.swaps?.forEach((p) => p.forEach((i2) => need(i2 >= 0 && i2 < s.values.length, `${at}: swap index out of range`))); break;
      case 'tree': { need(s.nodes?.length >= 2 && s.nodes.length <= 15, `${at}: tree 2-15 nodes`); const ids = new Set(s.nodes?.map((n) => n.id)); need(s.nodes?.filter((n) => !n.parent).length === 1, `${at}: tree needs exactly one root`); s.nodes?.forEach((n) => { need(String(n.label).length <= 4, `${at}: tree label max 4 chars`); if (n.parent) need(ids.has(n.parent), `${at}: parent ${n.parent} unknown`); }); break; }
      case 'cards': need(s.cards?.length >= 1 && s.cards.length <= 6, `${at}: cards 1-6`); s.cards?.forEach((c) => { L(c.title, 26); if (c.text) L(c.text, 60); }); break;
      case 'grid': need(s.rows >= 1 && s.rows <= 8 && s.cols >= 1 && s.cols <= 8, `${at}: grid max 8x8`); s.cells?.forEach((c) => need(String(c.label).length <= 4 && c.r < s.rows && c.c < s.cols, `${at}: grid cell bad`)); break;
    }
  });
}
if (errs.length) { console.error(errs.join('\n')); console.error(`\n${errs.length} problem(s)`); process.exit(1); }
console.log('lesson data OK');
