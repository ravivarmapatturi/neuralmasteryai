// Automated layout audit for every 3D lesson step.
// Usage: node scripts/_audit-lessons.cjs <out.json> [slug,slug,...]
// Needs the dev server on :5184. Flags 3D text that overlaps other text, leaves the canvas,
// or sits under the notes panel / caption pill, at 60% and 100% of each step's timeline.
const { chromium } = require('playwright');
const fs = require('fs');

const catalog = fs.readFileSync('src/data/lessonsCatalog.ts', 'utf8');
const hand = catalog.split(/(?=slug: ')/).filter((b) => b.includes('load:')).map((b) => b.match(/^slug: '([a-z0-9-]+)'/)[1]);
const data = JSON.parse(fs.readFileSync('src/data/lessonsManifest.generated.json', 'utf8')).map((m) => m.slug);
const all = [...hand, ...data];
const only = process.argv[3] ? process.argv[3].split(',') : null;
const slugs = only ? only : all;
const OUT = process.argv[2] || 'audit.json';

const MEASURE = () => {
  const m = window.__m3d;
  if (!m) return { error: 'no scene' };
  const canvas = document.querySelector('.m3d-canvas canvas');
  const cr = canvas.getBoundingClientRect();
  const notes = document.querySelector('.m3d-notes');
  const nr = notes ? notes.getBoundingClientRect() : null;
  const cap = document.querySelector('.m3d-caption');
  const capr = cap ? cap.getBoundingClientRect() : null;
  const V = m.camera.position.constructor;
  const boxes = [];
  m.scene.updateMatrixWorld(true);
  m.scene.traverse((o) => {
    const info = o.textRenderInfo;
    if (!info || !o.text) return;
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
    const op = o.fillOpacity ?? 1;
    const mat = o.material && !Array.isArray(o.material) ? o.material.opacity ?? 1 : 1;
    if (!vis || op < 0.2 || mat < 0.2) return;
    const e = o.matrixWorld.elements;
    const nz = new V(e[8], e[9], e[10]).normalize();
    const pos = new V(e[12], e[13], e[14]);
    const toCam = m.camera.position.clone().sub(pos).normalize();
    if (nz.dot(toCam) < 0.05) return;
    const b = info.blockBounds;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) {
      const v = new V(x, y, 0).applyMatrix4(o.matrixWorld).project(m.camera);
      const px = (v.x + 1) / 2 * cr.width, py = (1 - v.y) / 2 * cr.height;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    if (x1 - x0 < 2 || y1 - y0 < 2) return;
    boxes.push({ t: String(o.text).slice(0, 40), x0, y0, x1, y1 });
  });
  // crisp HTML labels (drei Html): measure their DOM boxes directly
  const host = canvas.closest('.m3d-canvas');
  for (const el of host ? host.querySelectorAll('.m3d-label') : []) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el.parentElement || el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    boxes.push({ t: (el.textContent || '').slice(0, 40), x0: r.left - cr.left, y0: r.top - cr.top, x1: r.right - cr.left, y1: r.bottom - cr.top });
  }
  const issues = [];
  const inter = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const area = (a) => (a.x1 - a.x0) * (a.y1 - a.y0);
  for (const a of boxes) {
    if (a.x0 < -3 || a.y0 < -3 || a.x1 > cr.width + 3 || a.y1 > cr.height + 3) issues.push({ kind: 'off-canvas', text: a.t });
    if (nr && nr.width > 0) {
      const n = { x0: nr.left - cr.left, y0: nr.top - cr.top, x1: nr.right - cr.left, y1: nr.bottom - cr.top };
      if (inter(a, n) > area(a) * 0.3) issues.push({ kind: 'under-notes', text: a.t });
    }
    if (capr) {
      const c = { x0: capr.left - cr.left, y0: capr.top - cr.top, x1: capr.right - cr.left, y1: capr.bottom - cr.top };
      if (inter(a, c) > area(a) * 0.3) issues.push({ kind: 'under-caption', text: a.t });
    }
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ov = inter(a, b);
    if (ov > Math.min(area(a), area(b)) * 0.25) issues.push({ kind: 'text-overlap', text: `${a.t} | ${b.t}` });
  }
  return { n: boxes.length, issues };
};

(async () => {
  const results = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  let b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let page;
  const fresh = async () => { page = await b.newPage({ viewport: { width: 1366, height: 768 } }); page.on('pageerror', (e) => (page.__errs = [...(page.__errs || []), e.message])); };
  await fresh();
  let count = 0;
  for (const slug of slugs) {
    if (results[slug] && !results[slug].error) continue;
    const r = { steps: {} };
    try {
      page.__errs = [];
      await page.goto(`http://localhost:5184/lessons/${slug}?step=1`, { timeout: 90000 });
      await page.waitForSelector('.lsn-steps', { timeout: 90000 });
      const n = await page.$$eval('.lsn-dot', (d) => d.length);
      for (let s = 1; s <= n; s++) {
        await page.goto(`http://localhost:5184/lessons/${slug}?step=${s}`, { timeout: 90000 });
        const hasCanvas = await page.waitForSelector('.m3d canvas', { timeout: 30000 }).then(() => true).catch(() => false);
        if (!hasCanvas) { r.steps[s] = { note: 'no canvas' }; continue; }
        await page.waitForTimeout(1500);
        const found = [];
        for (const f of [0.6, 1]) {
          await page.evaluate((f) => { const el = document.querySelector('.m3d-bar input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(Number(el.max) * f * 0.999)); el.dispatchEvent(new Event('input', { bubbles: true })); }, f);
          await page.waitForTimeout(900);
          const m = await page.evaluate(MEASURE);
          for (const i of m.issues || []) if (!found.some((x) => x.kind === i.kind && x.text === i.text)) found.push(i);
          if (m.error) found.push({ kind: 'error', text: m.error });
        }
        r.steps[s] = found;
      }
      if (page.__errs?.length) r.pageErrors = [...new Set(page.__errs)].slice(0, 3);
    } catch (e) {
      r.error = String(e.message).slice(0, 200);
      try { await b.close(); } catch {}
      b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      await fresh();
    }
    results[slug] = r;
    fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
    count++;
    const bad = Object.values(r.steps).flat().filter((x) => x && x.kind).length;
    console.log(`${count}/${slugs.length} ${slug} issues=${bad}${r.error ? ' ERROR ' + r.error : ''}`);
    if (count % 15 === 0) { await page.close(); await fresh(); }
  }
  await b.close();
})();
