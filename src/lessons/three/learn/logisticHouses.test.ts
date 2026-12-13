import { describe, expect, it } from 'vitest';
import { ACC1, confusion, ALL, FIT_L, GD_RUNS, LINE, sigmoid } from './logisticHouses';
import { ERR, FIT } from './housePrices';

describe('house examples', () => {
  it('linear regression fits the training houses', () => {
    expect(FIT.w).toBeGreaterThan(0.4); expect(FIT.w).toBeLessThan(0.48);
    expect(ERR.train).toBeLessThan(ERR.test);
  });
  it('a straight line on 0/1 labels leaves [0, 1]', () => {
    expect(LINE.w * -11 + LINE.b).toBeGreaterThan(1);
    expect(LINE.w * 11 + LINE.b).toBeLessThan(0);
  });
  it('logistic regression: overpricing lowers p, loss falls, threshold trades precision for recall', () => {
    expect(FIT_L.w).toBeLessThan(0);
    for (const r of GD_RUNS) expect(r.hist.at(-1)!.loss).toBeLessThan(r.hist[0].loss);
    expect(confusion(ALL, 0.3).recall).toBeGreaterThanOrEqual(confusion(ALL, 0.7).recall);
    expect(sigmoid(0)).toBe(0.5);
    expect(ACC1.train).toBeGreaterThan(0.7);
  });
});
