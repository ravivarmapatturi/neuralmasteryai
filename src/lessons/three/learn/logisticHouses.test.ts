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

import { BEST_ROOT, ROOT, TREES } from './treeHouses';
describe('decision tree on the listings', () => {
  it('root split lowers Gini; deeper trees fit train better and test worse', () => {
    expect(BEST_ROOT.g).toBeLessThan(ROOT.gini);
    expect(TREES[2].train).toBe(1);
    expect(TREES[2].test).toBeLessThan(TREES[0].test);
  });
});

import { BY_SIZE, OOB, SINGLE } from './forestHouses';
describe('random forest on 200 listings', () => {
  it('the forest beats one deep tree on new houses, and OOB is close to validation', () => {
    const f25 = BY_SIZE.find((b) => b.n === 25)!;
    expect(SINGLE.train).toBeGreaterThan(0.95);
    expect(f25.val).toBeGreaterThan(SINGLE.val);
    expect(f25.test).toBeGreaterThan(SINGLE.test);
    expect(Math.abs(OOB.acc - f25.val)).toBeLessThan(0.1);
  });
});
