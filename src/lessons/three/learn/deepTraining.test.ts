import { describe, expect, it } from 'vitest';
import { acc, RUN, TRAIN, VAL } from './deepTraining';

describe('deep training running example', () => {
  it('trains: loss falls and the network separates the moons', () => {
    const h = RUN.hist;
    expect(h[h.length - 1].train).toBeLessThan(h[0].train);
    expect(acc(RUN.final, TRAIN)).toBeGreaterThan(0.9);
    expect(acc(RUN.final, VAL)).toBeGreaterThan(0.85);
    expect(acc(RUN.initial, TRAIN)).toBeLessThan(0.8);
  });
});
