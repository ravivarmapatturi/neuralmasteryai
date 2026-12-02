// Collects metadata from src/lessons/data/*.json into src/data/lessonsManifest.generated.json
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(import.meta.dirname, '..', 'src', 'lessons', 'data');
const out = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  if (`${d.slug}.json` !== f) throw new Error(`${f}: slug must match file name`);
  const { slug, title, summary, minutes, track, trackOrder, moduleNumber, moduleTitle, moduleSummary = '', lessonOrder } = d;
  out.push({ slug, title, summary, minutes, track, trackOrder, moduleNumber, moduleTitle, moduleSummary, lessonOrder, steps: d.steps.length });
}
out.sort((a, b) => a.trackOrder - b.trackOrder || a.moduleNumber.localeCompare(b.moduleNumber, undefined, { numeric: true }) || a.lessonOrder - b.lessonOrder);
writeFileSync(join(import.meta.dirname, '..', 'src', 'data', 'lessonsManifest.generated.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`lessons manifest: ${out.length} data lessons`);
