/** Toy mechanics for the legal-licensing-and-governance companion. */

/* 1. licence gate with inheritance: a derivative carries the most restrictive licence of its ancestors */
export const ALLOWED = new Set(['apache-2.0', 'mit', 'bsd-3-clause']);
const RANK: Record<string, number> = { 'mit': 0, 'bsd-3-clause': 0, 'apache-2.0': 0, 'llama3.1': 1, 'gemma': 1, 'cc-by-nc-4.0': 2 };
export const MODELS = [
  { id: 'Qwen2.5-7B', licence: 'apache-2.0', parents: [] as string[] },
  { id: 'Llama-3.1-8B', licence: 'llama3.1', parents: [] },
  { id: 'research-base', licence: 'cc-by-nc-4.0', parents: [] },
  { id: 'support-ft (Qwen)', licence: 'apache-2.0', parents: ['Qwen2.5-7B'] },
  { id: 'sql-ft (Llama)', licence: 'apache-2.0', parents: ['Llama-3.1-8B'] },
  { id: 'merge (Qwen + research)', licence: 'apache-2.0', parents: ['support-ft (Qwen)', 'research-base'] },
];
export function effectiveLicence(id: string): string {
  const m = MODELS.find((x) => x.id === id)!;
  let worst = m.licence;
  for (const p of m.parents) { const l = effectiveLicence(p); if (RANK[l] > RANK[worst]) worst = l; }
  return worst;
}
export const verdict = (id: string, inherit: boolean) => {
  const l = inherit ? effectiveLicence(id) : MODELS.find((x) => x.id === id)!.licence;
  return { licence: l, ok: ALLOWED.has(l) };
};

/* 2. deletion: retraining cost with S shards (SISA): a deletion retrains only the shard that held the record */
export const RECORDS = 1_000_000;
export function deletionCost(shards: number, requests = 30) {
  // requests land in random shards; batched monthly, each touched shard retrains once
  let s = 12345; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const touched = new Set<number>();
  for (let i = 0; i < requests; i++) touched.add(Math.floor(rnd() * shards));
  return { touched: touched.size, retrained: (touched.size * RECORDS) / shards, perRequest: RECORDS / shards };
}

/* 3. hash-chained audit log (toy FNV-1a hash; real systems use SHA-256) */
export const fnv = (str: string) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };
export const EVENTS = [
  { actor: 'ci-pipeline', action: 'register credit-risk v12' },
  { actor: 'j.okafor', action: 'approve credit-risk v12' },
  { actor: 'ci-pipeline', action: 'deploy credit-risk v12' },
  { actor: 'monitor', action: 'drift alert credit-risk v12' },
];
export function buildChain(events = EVENTS) {
  const out: { prev: string; actor: string; action: string; hash: string }[] = [];
  for (const e of events) { const prev = out.length ? out[out.length - 1].hash : '00000000'; out.push({ prev, ...e, hash: fnv(`${prev}|${e.actor}|${e.action}`) }); }
  return out;
}
/** returns the index of the first entry whose stored hash no longer matches, or -1 */
export function verifyChain(log: ReturnType<typeof buildChain>) {
  let prev = '00000000';
  for (let i = 0; i < log.length; i++) {
    if (log[i].prev !== prev || fnv(`${log[i].prev}|${log[i].actor}|${log[i].action}`) !== log[i].hash) return i;
    prev = log[i].hash;
  }
  return -1;
}
/** rewrite who approved; optionally also recompute that entry's own hash to hide the edit */
export function tampered(rehash: boolean) {
  const log = buildChain();
  const e = { ...log[1], actor: 'someone.else' };
  if (rehash) e.hash = fnv(`${e.prev}|${e.actor}|${e.action}`);
  log[1] = e;
  return log;
}
