/** Pure models for the search-autocomplete companion: estimates, a top-k trie with serve-time suppression, out-of-order replies. */
export const estimates = (users = 10_000_000, searches = 5, prefixes = 8) => {
  const req = users * searches * prefixes;
  return { perDay: req, avg: req / 86400, peak: (req / 86400) * 10, refMB: (5_000_000 * 10 * 8) / 1e6 };
};

export const TERMS: Record<string, number> = { cat: 100, car: 90, camera: 80, card: 60, cart: 50, care: 40, dog: 70, door: 30 };
export const K = 3;
export interface TrieNode { prefix: string; top: string[]; children: TrieNode[] }
/** Build a trie; every node stores its K+2 best completions (spares let serving drop blocked terms without a rebuild). */
export function buildTrie(terms = TERMS): TrieNode {
  const root: TrieNode = { prefix: '', top: [], children: [] };
  const rank = (a: string, b: string) => terms[b] - terms[a] || a.localeCompare(b);
  for (const term of Object.keys(terms)) {
    let node = root;
    for (let i = 1; i <= term.length; i++) {
      const p = term.slice(0, i);
      let child = node.children.find((c) => c.prefix === p);
      if (!child) { child = { prefix: p, top: [], children: [] }; node.children.push(child); }
      node = child;
    }
  }
  const fill = (n: TrieNode) => { n.top = Object.keys(terms).filter((t) => t.startsWith(n.prefix)).sort(rank).slice(0, K + 2); n.children.forEach(fill); };
  fill(root);
  return root;
}
export function find(root: TrieNode, prefix: string): TrieNode | null {
  let n: TrieNode | undefined = root;
  for (let i = 1; i <= prefix.length && n; i++) n = n.children.find((c) => c.prefix === prefix.slice(0, i));
  return n ?? null;
}
export function suggest(root: TrieNode, prefix: string, blocked: Set<string>) {
  return (find(root, prefix)?.top ?? []).filter((t) => !blocked.has(t)).slice(0, K);
}
export function countNodes(n: TrieNode): number { return 1 + n.children.reduce((a, c) => a + countNodes(c), 0); }

/** The user types c, ca, cat at 0/100/200 ms; replies take these server times (ms). */
export const TYPED = ['c', 'ca', 'cat'];
export const LAT = [260, 330, 110];
export function replies(checkGeneration: boolean) {
  const arr = TYPED.map((p, g) => ({ gen: g + 1, prefix: p, sentAt: g * 100, arrivesAt: g * 100 + LAT[g] })).sort((a, b) => a.arrivesAt - b.arrivesAt);
  const latestSent = TYPED.length; // all three requests were sent by 200 ms, before any reply arrives
  let shown: string | null = null; const log: { at: number; prefix: string; action: 'show' | 'discard' }[] = [];
  for (const r of arr) {
    const ok = checkGeneration ? r.gen === latestSent : true;
    if (ok) { shown = r.prefix; log.push({ at: r.arrivesAt, prefix: r.prefix, action: 'show' }); } else log.push({ at: r.arrivesAt, prefix: r.prefix, action: 'discard' });
  }
  return { log, finalShown: shown };
}
