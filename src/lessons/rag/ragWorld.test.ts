import { describe, expect, it } from 'vitest';
import { ANSWER, characterSplit, DOC, recursiveSplit, retrieve, SECTIONS_MD, semanticSplit, sentenceSplit, stats, structureSplit, tokenSplit, STRATEGIES, parentChildSplit } from './ragWorld';

const show = (name: string, cs: { start: number; end: number; text: string }[]) => `${name}: ${cs.map((c) => `[${c.text.replace(/\n/g, '⏎')}]`).join(' ')}`;

describe('RAG running example', () => {
  it('finds the answer sentence in the document', () => {
    expect(DOC.slice(ANSWER.start, ANSWER.end)).toBe('A manager approves the request within 2 days.');
    expect(SECTIONS_MD.map((s) => s.heading)).toEqual(['Leave', 'Requests', 'Carryover']);
  });
  it('every chunk is real text from the document and chunks keep reading order', () => {
    for (const s of STRATEGIES) {
      const cs = s.run({ size: s.size?.def ?? 0, overlap: s.overlap?.def ?? 0, threshold: s.threshold?.def ?? 0 });
      expect(cs.length, s.id).toBeGreaterThan(0);
      for (const c of cs) expect(DOC.slice(c.start, c.end), s.id).toBe(c.text);
      for (let i = 1; i < cs.length; i++) expect(cs[i].start, s.id).toBeGreaterThanOrEqual(cs[i - 1].start);
    }
  });
  it('fixed 100-character chunks cut the answer, overlap rescues it', () => {
    const plain = stats(characterSplit(100, 0));
    expect(plain.intact, show('char100', characterSplit(100, 0))).toBe(false);
    const ov = stats(characterSplit(100, 25));
    expect(ov.intact).toBe(true);
    expect(ov.dupPct).toBeGreaterThan(0);
  });
  it('recursive splitting at the default keeps the answer sentence whole', () => {
    expect(stats(recursiveSplit(200, 20)).intact, show('rec', recursiveSplit(200, 20))).toBe(true);
  });
  it('sentence and structure chunkers never cut a sentence', () => {
    expect(stats(sentenceSplit(24, 0)).cut).toBe(false);
    expect(structureSplit(400)).toHaveLength(3);
    expect(stats(structureSplit(400)).cut).toBe(false);
  });
  it('token splitting respects the token budget', () => {
    for (const c of tokenSplit(30, 0)) expect(c.text.split(/\s+/).length).toBeLessThanOrEqual(30);
  });
  it('semantic chunking: a higher threshold makes more chunks', () => {
    expect(semanticSplit(0.9).length).toBeGreaterThanOrEqual(semanticSplit(0.1).length);
  });
  it('retrieval ranks the chunk holding the answer first for a sentence-level split', () => {
    const cs = sentenceSplit(24, 0); const r = retrieve(cs);
    expect(cs[r.top].text).toContain('within 2 days');
  });
  it('parent-child: every child knows its section', () => {
    const { children, parents } = parentChildSplit();
    expect(parents).toHaveLength(3);
    for (const c of children) expect(c.parent).toBeGreaterThanOrEqual(0);
  });
});
