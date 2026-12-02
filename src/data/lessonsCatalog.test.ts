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
  });
});
