/** k-nearest neighbours on the houses: predict a price by averaging the k most similar training houses. */
import { HOUSES, SPLIT, type House } from './housePrices';

const TR = SPLIT.train.map((i) => HOUSES[i]), VA = SPLIT.val.map((i) => HOUSES[i]), TE = SPLIT.test.map((i) => HOUSES[i]);
export { TR as KTRAIN };
const ms = TR.reduce((a, h) => a + h.size, 0) / TR.length, ss = Math.sqrt(TR.reduce((a, h) => a + (h.size - ms) ** 2, 0) / TR.length);
const mb = TR.reduce((a, h) => a + h.beds, 0) / TR.length, sb = Math.sqrt(TR.reduce((a, h) => a + (h.beds - mb) ** 2, 0) / TR.length);
export type Metric = 'size' | 'raw' | 'scaled';
export const dist = (a: House, b: House, m: Metric) =>
  m === 'size' ? Math.abs(a.size - b.size) : m === 'raw' ? Math.hypot(a.size - b.size, a.beds - b.beds) : Math.hypot((a.size - b.size) / ss, (a.beds - b.beds) / sb);
export const neighbours = (q: House, k: number, m: Metric = 'size') => [...TR].sort((a, b) => dist(q, a, m) - dist(q, b, m)).slice(0, k);
export const predict = (q: House, k: number, m: Metric = 'size') => neighbours(q, k, m).reduce((s, h) => s + h.price, 0) / k;
const rmse = (hs: House[], k: number, m: Metric) => Math.sqrt(hs.reduce((s, h) => s + (predict(h, k, m) - h.price) ** 2, 0) / hs.length);
export const KS = [1, 2, 3, 5, 9] as const;
export const BY_K = KS.map((k) => ({ k, val: rmse(VA, k, 'size'), test: rmse(TE, k, 'size') }));
export const SCALE_CMP = (['size', 'raw', 'scaled'] as Metric[]).map((m) => ({ m, val3: rmse(VA, 3, m) }));
/** the running query: a validation house the model never saw */
export const QUERY = VA[1];
export const SCALE = { ss, sb };
