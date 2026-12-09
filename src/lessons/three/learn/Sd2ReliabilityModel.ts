/** Pure models for the Reliability overview companion: error budget burn, backup interval vs data loss, authn vs authz. */
import { sd2Rng } from './Sd2Util';

export const SLO = 0.999, REQ_PER_DAY = 1_000_000, WINDOW_DAYS = 30;
export const BUDGET = Math.round(REQ_PER_DAY * WINDOW_DAYS * (1 - SLO));
export interface Incident { name: string; failRate: number; hours: number }
export const INCIDENTS: Incident[] = [
  { name: '2% errors for 4 h', failRate: 0.02, hours: 4 },
  { name: '50% errors for 1 h', failRate: 0.5, hours: 1 },
  { name: '0.5% errors for 3 days', failRate: 0.005, hours: 72 },
];
export function burn(i: Incident) {
  const bad = Math.round((REQ_PER_DAY / 24) * i.hours * i.failRate);
  return { bad, share: bad / BUDGET, burnRate: i.failRate / (1 - SLO) };
}

/** Recovery point: a failure at a uniformly random time loses everything since the last completed backup. */
export function rpo(intervalHours: number, trials = 1000, seed = 4) {
  const r = sd2Rng(seed); const horizon = 24 * WINDOW_DAYS; let sum = 0, worst = 0;
  const sample: { at: number; lost: number }[] = [];
  for (let k = 0; k < trials; k++) {
    const at = r() * horizon; const lost = at % intervalHours;
    sum += lost; worst = Math.max(worst, lost);
    if (k < 12) sample.push({ at, lost });
  }
  return { meanHours: sum / trials, worstHours: worst, sample };
}

/** 4 users x 4 documents, user i owns doc i. Which reads are allowed? */
export const USERS = ['ana', 'ben', 'cy', 'dee'];
export function access(authz: boolean) {
  const grid = USERS.map((_, u) => USERS.map((__, d) => (authz ? u === d : true)));
  const allowed = grid.flat().filter(Boolean).length;
  const leaks = grid.flat().filter((ok, k) => ok && Math.floor(k / 4) !== k % 4).length;
  return { grid, allowed, leaks };
}
