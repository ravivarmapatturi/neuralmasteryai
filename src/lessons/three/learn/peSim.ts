/**
 * Pure simulator for the prompt-engineering lesson, shared by scripts/gen-pe-runs.ts (the baked runs) and peStoryData.ts.
 * This is NOT a language model. It is a seeded toy whose chance of answering a support ticket correctly is a logistic function of the ticket's own difficulty and of
 * features of the prompt. Every weight below is typed in (assumed): the simulation can only show what these assumptions imply, never what a real model does.
 */
import { rng } from './bandSim.ts';

export const LABELS = ['refund', 'shipping', 'login'];
/** the label a wrong answer is most tempted by, for each gold label */
export const LURE = [1, 0, 0];
export const LURE_P = 0.6;
export const GOLD_P = [0.4, 0.35, 0.25];
export const HARD_P = 0.4;
/** assumed weights of the toy */
export const W = { base: 0.9, diff: 0.9, perEx: 0.35, rule: 5, ruleRef: 0.2, maj: 1.5, recMatch: 0.6, recMiss: -0.3, hard: 1.0, cotHard: 0.9, cotEasy: 0.1, cotScale: 20 };
/** attention toy: relevance of the five chunks of a prompt and an assumed position bonus per slot */
export const REL = { rule: 2.0, filler: 0.5, ticket: 2.0 };
export const SLOT_BONUS = [0.8, 0, -0.6, 0, 0.8];
export const PARSE_P = { loose: 0.8, schema: 0.97 };
export const FOLLOW_P = { bare: 0.35, fenced: 0.12 };

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
/** Fisher-Yates shuffle with a seeded generator (in place) */
export function shuffle<T>(a: T[], r: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export type Ticket = { id: number; gold: number; hard: boolean; d: number };
export function makeTickets(n: number, seed: number): Ticket[] {
  const r = rng(seed * 104729 + 17);
  return Array.from({ length: n }, (_, id) => {
    const u = r(), gold = u < GOLD_P[0] ? 0 : u < GOLD_P[0] + GOLD_P[1] ? 1 : 2;
    return { id, gold, hard: r() < HARD_P, d: gauss(r) };
  });
}
/** attention shares of the five chunks when the rule sits in `slot` (1 to 4); the ticket is always last and the three fillers take the other slots in order */
export function attention(slot: number): { names: string[]; score: number[]; weight: number[]; share: number[] } {
  const names: string[] = [];
  let f = 0;
  for (let s = 1; s <= 4; s++) names.push(s === slot ? 'rule' : `note ${++f}`);
  names.push('ticket');
  const score = names.map((nm, i) => (nm === 'rule' ? REL.rule : nm === 'ticket' ? REL.ticket : REL.filler) + SLOT_BONUS[i]);
  const weight = score.map((s) => Math.exp(s)), tot = weight.reduce((a, b) => a + b, 0);
  return { names, score, weight, share: weight.map((w) => w / tot) };
}
export const ruleShare = (slot: number) => attention(slot).share[slot - 1];

export type Prompt = { exLabels: number[]; slot: number; cot: number; schema: boolean; votes: number };
export const labelShare = (p: Prompt, y: number) => (p.exLabels.length ? p.exLabels.filter((l) => l === y).length / p.exLabels.length : 1 / 3);
export type Parts = { base: number; diff: number; ex: number; rule: number; label: number; recency: number; hard: number; cot: number; z: number; p: number };
/** the pieces of the logit for one ticket under one prompt */
export function parts(p: Prompt, t: Ticket): Parts {
  const k = p.exLabels.length;
  const base = W.base, diff = -W.diff * t.d, ex = W.perEx * Math.log(1 + k), rule = W.rule * (ruleShare(p.slot) - W.ruleRef);
  const label = k ? W.maj * (labelShare(p, t.gold) - 1 / 3) : 0;
  const recency = k ? (p.exLabels[k - 1] === t.gold ? W.recMatch : W.recMiss) : 0;
  const hard = t.hard ? -W.hard : 0;
  const cot = Math.log(1 + p.cot / W.cotScale) * (t.hard ? W.cotHard : W.cotEasy);
  const z = base + diff + ex + rule + label + recency + hard + cot;
  return { base, diff, ex, rule, label, recency, hard, cot, z, p: sigmoid(z) };
}
/** one sampled answer: the gold label with chance p, else the lure with chance LURE_P, else the third label */
export function sample(pc: number, t: Ticket, r: () => number): number {
  if (r() < pc) return t.gold;
  const lure = LURE[t.gold], other = [0, 1, 2].find((l) => l !== t.gold && l !== lure)!;
  return r() < LURE_P ? lure : other;
}
/** plurality vote of n samples; ties go to the lower label number */
export function vote(pc: number, t: Ticket, n: number, r: () => number): number {
  const c = [0, 0, 0];
  for (let i = 0; i < n; i++) c[sample(pc, t, r)]++;
  return c.indexOf(Math.max(...c));
}
/** answers of one prompt on a ticket set; `salt` makes the draws of different prompts independent but reproducible */
export function run(p: Prompt, ts: Ticket[], seed: number, salt: number): number[] {
  return ts.map((t) => { const r = rng(seed * 7919 + salt * 131 + t.id * 17 + 3); return vote(parts(p, t).p, t, p.votes, r); });
}
export const correct = (ts: Ticket[], ans: number[]) => ans.map((a, i) => (a === ts[i].gold ? 1 : 0));
export const base0: Prompt = { exLabels: [], slot: 3, cot: 0, schema: false, votes: 1 };
