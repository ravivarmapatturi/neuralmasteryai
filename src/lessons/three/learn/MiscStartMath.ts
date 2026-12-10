/** Getting-started toys: a forgetting curve under the site's review schedule, and the curriculum's real page counts. */
import { SECTION_META, SECTION_ORDER } from '../../../data/sectionMeta.ts';

/** toy memory model: retention R = exp(−Δt / S); S starts at 2 days and grows 2.5× at each review (review resets Δt) */
export function miscRetention(reviews: number[], days = 60, step = 0.25) {
  const pts: [number, number][] = [];
  let S = 2, last = 0, k = 0;
  for (let t = 0; t <= days + 1e-9; t += step) {
    if (k < reviews.length && t >= reviews[k] - 1e-9) { S *= 2.5; last = reviews[k]; k++; }
    pts.push([t, Math.exp(-(t - last) / S)]);
  }
  const avg = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return { pts, end: pts[pts.length - 1][1], avg };
}
/** the site's intervals are measured from the previous review: 1, 3, 7, 14, 30 days → review days 1, 4, 11, 25, 55 */
export const miscReviewDays = (intervals: number[]) => intervals.reduce<number[]>((a, d) => [...a, (a[a.length - 1] ?? 0) + d], []);

export const MISC_SECTIONS = SECTION_ORDER.map((k) => ({ key: k, label: SECTION_META[k].label, pages: SECTION_META[k].pageCount, color: SECTION_META[k].color, subs: SECTION_META[k].subsections.length }));
/** hours left at 15-25 minutes per page, skipping some sections */
export function miscHours(skip: number[]) {
  const pages = MISC_SECTIONS.reduce((a, s, i) => a + (skip.includes(i) ? 0 : s.pages), 0);
  return { pages, lo: (pages * 15) / 60, hi: (pages * 25) / 60 };
}
