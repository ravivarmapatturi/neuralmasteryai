import { describe, expect, it } from 'vitest';
import { ALL_LESSONS, getLazyLesson } from './lessonsCatalog';

describe('lessons catalog', () => {
  it('has unique slugs', () => {
    expect(new Set(ALL_LESSONS.map((l) => l.slug)).size).toBe(ALL_LESSONS.length);
  });
  it('every finished lesson loads a default component', async () => {
    for (const l of ALL_LESSONS.filter((x) => x.load)) {
      const mod = await l.load!();
      expect(typeof mod.default, l.slug).toBe('function');
      expect(getLazyLesson(l.slug)).toBeDefined();
    }
  }, 180_000); // imports every lesson module (hundreds), which takes longer than the default 15 s on CI
});

describe('lesson data files', () => {
  it('pass the template validator and match the manifest', async () => {
    const { execFileSync } = await import('node:child_process');
    execFileSync('node', ['scripts/validate-lessons.mjs'], { stdio: 'pipe' });
    const fs = await import('node:fs');
    const files = fs.readdirSync('src/lessons/data').filter((f: string) => f.endsWith('.json')).map((f: string) => f.replace('.json', '')).sort();
    const manifest = JSON.parse(fs.readFileSync('src/data/lessonsManifest.generated.json', 'utf8')).map((m: { slug: string }) => m.slug).sort();
    expect(manifest).toEqual(files);
  });
});
