/** Pure models for the GraphQL companion: N+1 resolver calls, batch alignment, query cost. */
export type Strategy = 'naive' | 'memo' | 'batch';
export const ALTERNATING = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
export const DISTINCT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Backend calls for `orders(first: 10) { id owner { name } }`. Each call lists the keys it fetched. */
export function backendCalls(ownerIds: number[], s: Strategy): { what: string; keys: number[] }[] {
  const calls = [{ what: 'list orders', keys: [] as number[] }];
  if (s === 'naive') ownerIds.forEach((id) => calls.push({ what: `owner ${id}`, keys: [id] }));
  if (s === 'memo') { const seen = new Set<number>(); ownerIds.forEach((id) => { if (!seen.has(id)) { seen.add(id); calls.push({ what: `owner ${id}`, keys: [id] }); } }); }
  if (s === 'batch') { const uniq = [...new Set(ownerIds)]; calls.push({ what: `owners [${uniq.join(',')}]`, keys: uniq }); }
  return calls;
}

/** A batch function must return one result per requested key, in key order. */
export const ALIGN_KEYS = [2, 1, 2, 99];
export const BACKEND_ROWS = [{ id: 1, name: 'Ada' }, { id: 2, name: 'Lin' }];
export function batchResult(byKey: boolean): (string | null)[] {
  if (byKey) { const m = new Map(BACKEND_ROWS.map((r) => [r.id, r.name])); return ALIGN_KEYS.map((k) => m.get(k) ?? null); }
  return ALIGN_KEYS.map((_, i) => BACKEND_ROWS[i]?.name ?? null); // zip rows in database order: wrong
}

/** Illustrative cost: one unit per list fetched plus one per object resolved, for orders(first:n){ owner { orders(first:m){ id } } }. */
export const queryCost = (n: number, m: number, nested: boolean) => 1 + n + (nested ? n * (1 + m) : 0);
