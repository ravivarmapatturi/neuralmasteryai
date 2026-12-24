/**
 * Pure code shared by scripts/gen-api-runs.ts (the baked runs) and apiStoryData.ts for the calling-the-LLM-API lesson.
 * The toy tokenizer (assumed): a word is cut into pieces of 6 characters and every punctuation mark is one token.
 * The retry simulation is a toy server (assumed: a bucket of 40 permits that refills 40 a second; a request that finds a permit is accepted, any other gets a 429 at once) and clients that retry by a policy.
 * Nothing here is a real provider: it only shows what these assumptions imply.
 */
import { rng } from './bandSim.ts';

export type Tok = { t: string; end: number };
/** tokens of a text with the character offset where each one ends (so a cut can be shown as real text) */
export function tokenize(s: string): Tok[] {
  const out: Tok[] = [];
  const re = /[A-Za-z0-9']+|[^\sA-Za-z0-9']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const w = m[0];
    if (/^[A-Za-z0-9']/.test(w)) for (let i = 0; i < w.length; i += 6) out.push({ t: w.slice(i, i + 6), end: m.index + Math.min(i + 6, w.length) });
    else out.push({ t: w, end: m.index + 1 });
  }
  return out;
}
export const countTok = (s: string) => tokenize(s).length;

export type Policy = 'none' | 'fixed' | 'exp' | 'jitter';
export const POLICIES: Policy[] = ['none', 'fixed', 'exp', 'jitter'];
/** assumed: the server's permit bucket holds SRV.cap permits and refills SRV.cap a second; an accepted request takes SRV.latency seconds to answer; clients retry up to RETRY.max times */
export const SRV = { cap: 40, latency: 1.0 };
export const RETRY = { base: 1, cap: 30, max: 5, fixed: 1, clients: 200 };
/** the ceiling of the wait before retry number a + 1 (a counts the failures so far, from 0) */
export const ceilingOf = (p: Policy, a: number) => (p === 'fixed' ? RETRY.fixed : Math.min(RETRY.cap, RETRY.base * 2 ** a));

export type Attempt = { t: number; ok: boolean };
export type SimOut = { done: number[]; latency: number[]; sent: number; rejected: number; perSecond: number[]; trace: Attempt[][] };
/** all clients send once at t = 0 (a burst after an outage); returns what happened. Each client draws its jitter from its own seeded stream. */
export function simulate(policy: Policy, seed: number, n = RETRY.clients): SimOut {
  const rs = Array.from({ length: n }, (_, c) => rng(seed * 100003 + c * 7919 + 11));
  const ev: { t: number; c: number; a: number }[] = Array.from({ length: n }, (_, c) => ({ t: 0, c, a: 0 }));
  let permits = SRV.cap, last = 0;
  const perSecond: number[] = [];
  const trace: Attempt[][] = Array.from({ length: n }, () => []);
  const done: number[] = [], latency: number[] = [];
  let sent = 0, rejected = 0;
  while (ev.length) {
    ev.sort((x, y) => x.t - y.t || x.c - y.c);
    const e = ev.shift()!, w = Math.floor(e.t + 1e-9);
    sent++; perSecond[w] = (perSecond[w] ?? 0) + 1;
    permits = Math.min(SRV.cap, permits + (e.t - last) * SRV.cap); last = e.t;
    if (permits >= 1 - 1e-9) { permits -= 1; trace[e.c].push({ t: e.t, ok: true }); done.push(e.c); latency.push(e.t + SRV.latency); continue; }
    rejected++; trace[e.c].push({ t: e.t, ok: false });
    if (policy !== 'none' && e.a < RETRY.max) {
      const ce = ceilingOf(policy, e.a), wait = policy === 'jitter' ? rs[e.c]() * ce : ce;
      ev.push({ t: Math.round((e.t + wait) * 1000) / 1000, c: e.c, a: e.a + 1 });
    }
  }
  for (let i = 0; i < perSecond.length; i++) perSecond[i] = perSecond[i] ?? 0;
  return { done, latency, sent, rejected, perSecond, trace };
}
