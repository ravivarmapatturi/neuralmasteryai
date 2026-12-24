/**
 * The card rows of the search-autocomplete story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: sacStoryData.ts. Per step: h = the arithmetic on one concrete example, p = the picture, g = the general view.
 */
import {
  BUD, BUD_REAL, BUD_SUM, BY_DEPTH, BY_LEN, BY_LETTER, CACHE_SHORT, D5, D5_CAR, D5_CAT, D5_G, D5_HALVES, D5_RAW, D5_RUN, D5_TERMS, D8, DEB_WAITS, E12_LIST, E12_SHOWN, EV, EV_ROWS, GAPS, GROUPS, HAND5, HAND5_MRR,
  HIT, HIT_M, HIT_SHORT, INS, KEY_T, LETTERS, LOG, LOG_TOTAL, LOAD_SHARD, M4_KIDS, M4_SUB_C, MEM, MEM_K, MRR, MRR_K, N_NODES, P7, P7_LAMBDAS, P7_ORDER, P7_POOL, P7_TOT, PLACED, PREFIX_LOAD,
  REPLY, REPLY_ARR, REPLY_GEN, REPLY_LAST, REQ_SHORT, REQ_TOT, SAMPLE, SAMPLE_MRR, SAMPLE_SAVED, SAMPLE_TYPED, SAVED, SAVED_SHARE, SF, SF_HIT, SF_MEM, SF_SHORT, SF_BIG_SPARE, SPARE, K, REF_B, T1, T1_AVG, T1_AVG3,
  T1_CUT, T1_DAY, T1_DAY3, T1_PEAK, T1_PEAK3, TY, TY_DIST, TY_FUZZY, TY_LIST, TY_PREFIXES, W3, W3_BAD_HOPS, W3_HOPS, W3_SCAN, blend, ci, cnt, f2, f3, groupMade, nt, pc, pg, pu, shown, top, TOPS,
} from './sacStoryData';

const c2 = (a: string[]) => a.join(', ');
const d = (v: number) => f3(v).replace(/^0\./, '.');

/* ================= 1. traffic ================= */
export const r1h = [
  `${ci(T1.users)} users × ${T1.searches} searches = ${ci(T1.users * T1.searches)} searches a day (assumed)`,
  `each search sends ${T1.prefixes} prefix requests (assumed): ${ci(T1_DAY)} a day`,
  `a day has ${ci(T1.day)} seconds: ${ci(T1_DAY)} / ${ci(T1.day)} = ${ci(T1_AVG)} per second`,
  `peak is ${T1.peakX} times the average (assumed): ${ci(T1_PEAK)} per second`,
  `send only ${T1.coalesced} per search: ${ci(T1_DAY3)} a day = ${ci(T1_AVG3)} per second`,
  `${T1.coalesced} / ${T1.prefixes} of the requests: ${pc(T1_CUT, 1)} fewer, peak ${ci(T1_PEAK3)}`,
];
export const r1p = [
  `nine made-up queries with counts (assumed): ${LOG_TOTAL} searches in all`,
  `${LETTERS} letters in all the query words`,
  `all c-words: ${LOG.filter(([t]) => t[0] === 'c').reduce((s, [, n]) => s + n, 0)} searches; d-words: ${LOG.filter(([t]) => t[0] === 'd').reduce((s, [, n]) => s + n, 0)}`,
  `"cat" is searched ${cnt('cat')} times, "dot" only ${cnt('dot')}`,
  'this log feeds every step: a trie, lists, scores, a test',
];
export const r1g = [
  `typing a query of L letters sends up to L requests`,
  `at ${BY_LEN.map((q) => q.req).join(', ')} requests for lengths 1 to ${BY_LEN.length}`,
  `sum = ${REQ_TOT}: one request per prefix typed`,
  `lengths 1 and 2 alone: ${REQ_SHORT} of ${REQ_TOT} = ${pc(HIT_SHORT, 1)}`,
  'short prefixes are asked most and have the fewest answers',
  'so they are the ones to precompute and cache',
];

/* ================= 2. building the trie ================= */
const cum = (g: number) => INS.slice(0, [1, 2, 5, 6, 9][g]).reduce((s, q) => s + q.made, 0);
export const r2h = [
  `${LOG.length} queries (assumed), ${LETTERS} letters; start with only the root`,
  `cat: c, a, t are new: ${groupMade(0)} new nodes (${cum(0)} so far)`,
  `car: c, a reused, r new: ${groupMade(1)} new (${cum(1)} so far)`,
  `cart, card, care: share c-a-r, one new letter each: +${groupMade(2)} (${cum(2)})`,
  `camera: c, a reused; m, e, r, a new: +${groupMade(3)} (${cum(3)})`,
  `cap, dog, dot: p new, d-o-g new, t new: +${groupMade(4)} (${cum(4)})`,
  `${LETTERS} letters stored in ${N_NODES - 1} nodes (${N_NODES} with the root)`,
];
export const r2p = [
  `the same ${N_NODES - 1} nodes as a tree; the root is on the left`,
  'a box is one letter; a number is the count of a query ending there',
  '"ca" has 4 branches: m, p, r, t',
  '"car" is a query (40) and also has children: t, d, e',
  '8 leaves; the longest path c-a-m-e-r-a is 6 hops',
];
export const r2g = [
  `nodes by depth: ${BY_DEPTH.map((q) => q.nodes).join(', ')} (sum ${N_NODES - 1})`,
  `letters by depth: ${BY_DEPTH.map((q) => q.letters).join(', ')} (sum ${LETTERS})`,
  `depth 1: ${BY_DEPTH[0].letters} letters in ${BY_DEPTH[0].nodes} nodes = ${f2(BY_DEPTH[0].letters / BY_DEPTH[0].nodes, 1)} letters each`,
  `depth 3: ${BY_DEPTH[2].letters} letters in ${BY_DEPTH[2].nodes} nodes = ${f2(BY_DEPTH[2].letters / BY_DEPTH[2].nodes, 1)} letters each`,
  `overall ${LETTERS} / ${N_NODES - 1} = ${f2(LETTERS / (N_NODES - 1), 2)} letters per node`,
  'sharing is greatest near the root, where the requests are',
];

/* ================= 3. the walk ================= */
export const r3h = [
  'type "car": start at the root',
  'hop 1: the root has a child "c": now at c',
  'hop 2: c has a child "a": now at ca',
  `hop 3: ca has a child "r": at car. ${W3_HOPS} letters, ${W3_HOPS} hops`,
  `read the list stored at car: ${c2(TOPS('car', K))}`,
  `a scan instead: compare "car" with all ${LOG.length} queries: ${W3_SCAN} letter checks`,
  `type "cxr": hop 1 to c, but c has no child "x": stop after ${W3_BAD_HOPS} hop`,
];
export const r3p = [
  'the green path is the walk for "car"',
  'the red cross is "cxr": the branch x does not exist',
  'each hop looks at the children of one node only',
  'the list at car is read once the walk ends',
];
export const r3g = [
  `walk cost = letters typed: ${W3_HOPS} hops, whatever the log size`,
  `scan cost = log size: ${ci(W3.scale)} distinct queries (assumed)`,
  `${ci(W3.scale)} / ${W3_HOPS} = ${ci(W3.scale / W3_HOPS)} times more work`,
  `the toy: ${W3_HOPS} hops against ${W3_SCAN} letter checks`,
  'a miss costs even less: it stops at the first missing letter',
];

/* ================= 4. top-k per node ================= */
const pool = M4_KIDS.flatMap((q) => q.list).map((t) => cnt(t)).sort((a, b) => b - a);
export const r4h = [
  `node "ca": its ${M4_KIDS.length} children keep their own top ${K}`,
  `cam: ${c2(TOPS('cam', K))};  cap: ${c2(TOPS('cap', K))};  cat: ${c2(TOPS('cat', K))}`,
  `car: ${c2(TOPS('car', K))} (care ${cnt('care')} is 4th: left out)`,
  `pool of ${pool.length}: ${pool.join(', ')}`,
  `keep the largest ${K}: ${c2(TOPS('ca', K))}`,
  'serving "ca" is now 2 hops and one read',
  `without lists, "c" must visit ${M4_SUB_C} nodes below it to find them`,
];
export const r4p = [
  `c: ${c2(top('c', K))} (the best of ${LOG_TOTAL - 30} searches)`,
  'ca: the same three, all the busy queries start with ca',
  `car: ${c2(top('car', K))} (care ${cnt('care')} just misses)`,
  `cam: ${c2(top('cam', K))} (the only query below)`,
  `d: ${c2(top('d', K))} (only 2 queries exist)`,
  `merging children gives the same list at all ${N_NODES} nodes`,
];
export const r4g = [
  `one list = ${K} references × ${REF_B} bytes (assumed) = ${K * REF_B} bytes`,
  `${N_NODES} nodes × ${K * REF_B} bytes = ${ci(MEM.bytes)} bytes for this toy`,
  `at scale: ${ci(MEM.states)} prefix states × ${MEM.k} × ${REF_B} bytes = ${ci(MEM.big / 1e6)} MB`,
  `k = ${MEM_K.map((q) => q.k).join(', ')}: ${MEM_K.map((q) => `${ci(q.big / 1e6)} MB`).join(', ')}`,
  'strings, scores and replicas come on top: measure the file',
];

/* ================= 5. recency and decay ================= */
const w = (a: number) => nt(0.5 ** (a / D5.half));
export const r5h = [
  `half-life ${D5.half} days (assumed): a count loses half its weight in ${D5.half} days`,
  `weight of age a = 0.5^(a/2): ages 0, 1, 2, 3 → ${[0, 1, 2, 3].map(w).join(', ')}`,
  `cat per day, oldest first: ${D5.cat.join(', ')} (total ${D5_RAW.cat})`,
  `cat: 30×${w(3)} + 10×${w(2)} + 5×${w(1)} + 5×1 = ${f2(D5_CAT)}`,
  `car per day, oldest first: ${D5.car.join(', ')} (total ${D5_RAW.car})`,
  `car: 5×${w(3)} + 10×${w(2)} + 10×${w(1)} + 15×1 = ${f2(D5_CAR)}`,
  `raw: cat ${D5_RAW.cat} > car ${D5_RAW.car}. decayed: car ${f2(D5_CAR)} > cat ${f2(D5_CAT)}`,
];
export const r5p = [
  `raw counts: cat ${D5_RAW.cat}, car ${D5_RAW.car}: cat is first`,
  `decayed scores: cat ${f2(D5_CAT)}, car ${f2(D5_CAR)}: car is first`,
  `cat was loud 3 days ago: ${D5.cat[0]} of its ${D5_RAW.cat} searches`,
  `car is rising: ${D5.car[3]} today against cat's ${D5.cat[3]}`,
];
export const r5g = [
  `one number per query: s = s × ${nt(D5_G)} + today's count`,
  `cat: ${D5_RUN(D5.cat).map((v) => f2(v)).join(' → ')}`,
  `car: ${D5_RUN(D5.car).map((v) => f2(v)).join(' → ')}`,
  `same totals as the weighted sums (${f2(D5_CAT)}, ${f2(D5_CAR)})`,
  `half-life 1 day: cat ${f2(D5_HALVES[0].cat)}, car ${f2(D5_HALVES[0].car)}`,
  `half-life 4 days: cat ${f2(D5_HALVES[2].cat)}, car ${f2(D5_HALVES[2].car)}`,
  'short half-life: rising wins. long half-life: steady wins',
];
export const r5terms = (c: number[]) => D5_TERMS(c);

/* ================= 6. typo tolerance ================= */
export const r6h = [
  `typed "${TY.typed}": the exact walk stops after 1 hop (no "cx")`,
  `fewer than ${K} suggestions, so allow edit distance ${TY.max} (assumed rule)`,
  `distance("${TY.typed}", "${TY.want}"): row 0 and column 0 count 0, 1, 2, 3`,
  'c vs c: 0.  x vs a: substitute, 1.  r vs r: 0',
  `bottom-right cell = ${TY_DIST}: one substitution turns "${TY.typed}" into "${TY.want}"`,
  `compare "cat": ${TY_PREFIXES.find((q) => q.p === 'cat')!.d} (two letters differ): too far`,
  `suggest the list of "${TY.want}": ${c2(TY_LIST)}`,
];
export const r6p = [
  `distance from "${TY.typed}" to every 3-letter node of the trie`,
  `${TY_PREFIXES[0].p}: ${TY_PREFIXES[0].d}: the only one within ${TY.max}`,
  `${TY_PREFIXES.slice(1, 4).map((q) => q.p).join(', ')}: 2 (two letters differ)`,
  `${TY_PREFIXES.slice(4).map((q) => q.p).join(', ')}: 3 (nothing in common but c or d)`,
];
export const r6g = [
  'no need to compare with every node: carry one table row down',
  `drop a branch once its best cell is above ${TY.max}`,
  `for "${TY.typed}": ${TY_FUZZY.visited} of ${N_NODES} nodes visited, ${TY_FUZZY.hit.length} match ("${TY_FUZZY.hit[0]}")`,
  `visited: root, ${TY_FUZZY.seen.slice(1).join(', ')}`,
  'only run when the exact walk gives fewer than 3 answers',
  'correct typing pays nothing extra',
];

/* ================= 7. personalisation ================= */
const hist = Object.entries(P7.hist).map(([t, n]) => `${t} ${n}`).join(', ');
const sh = (t: string) => d(pg(t)), ps = (t: string) => d(pu(t));
export const r7h = [
  `prefix "ca": take the global top ${P7.pool} as candidates (assumed)`,
  `global share = count / ${P7_TOT}: ${P7_POOL.slice(0, 3).map((t) => `${t} ${sh(t)}`).join(', ')}`,
  `this user's ${Object.values(P7.hist).reduce((a, b) => a + b, 0)} searches under "ca" (assumed): ${hist}`,
  `blend = ${f2(1 - P7.lambda, 1)} × global + ${f2(P7.lambda, 1)} × personal (weight assumed)`,
  `cart: ${f2(1 - P7.lambda, 1)}×${sh('cart')} + ${f2(P7.lambda, 1)}×${ps('cart')} = ${d(blend('cart'))}`,
  `cat: ${f2(1 - P7.lambda, 1)}×${sh('cat')} + ${f2(P7.lambda, 1)}×${ps('cat')} = ${d(blend('cat'))}; car: ${d(blend('car'))}`,
  `new order: ${c2(P7_ORDER.slice(0, 3))} (global: ${c2(P7_POOL.slice(0, 3))})`,
];
export const r7p = P7_POOL.map((t) => `${t}: ${sh(t)} global, ${ps(t)} personal → ${d(blend(t))}`);
export const r7g = [
  ...P7_LAMBDAS.map((q) => `weight ${nt(q.l)}: ${c2(q.order)}`),
  'blend after the shared cache: cache the global list only',
];

/* ================= 8. latency, debounce, order ================= */
export const r8h = [
  `typing "camera"; key gaps (ms, assumed): ${GAPS.join(', ')}`,
  `key times: c ${KEY_T[0]}, a ${KEY_T[1]}, m ${KEY_T[2]}, e ${KEY_T[3]}, r ${KEY_T[4]}, a ${KEY_T[5]}`,
  `wait ${D8.wait} ms after a key; send only if no new key came`,
  `c: next key at ${GAPS[0]} < ${D8.wait}: skip. a: ${GAPS[1]}: skip. m: ${GAPS[2]} ≥ ${D8.wait}: send "cam"`,
  `e: ${GAPS[3]} skip. r: ${GAPS[4]} skip. last a: nothing follows: send "camera"`,
  `${D8.req.length} requests instead of 6; wait ${DEB_WAITS.map((q) => `${q.w}: ${q.n}`).join(', ')}`,
  `price: "cam" shows at ${KEY_T[2]} + ${D8.wait} = ${KEY_T[2] + D8.wait} ms, not at once`,
];
export const r8b = [
  `budget, last key to suggestions painted: ${BUD.ui} ms (assumed)`,
  `wait for more keys: ${BUD.debounce} ms`,
  `network there and back: ${BUD.net} ms`,
  `server allowance (p99): ${BUD.server} ms; real work ${BUD.queue} + ${BUD.lookup} + ${BUD.filter} = ${BUD_REAL} ms`,
  `paint: ${BUD.render} ms`,
  `${BUD.debounce} + ${BUD.net} + ${BUD.server} + ${BUD.render} = ${BUD_SUM} ms: the whole budget`,
  `real server work ${BUD_REAL} ms leaves ${BUD.server - BUD_REAL} ms spare for the tail`,
];
export const r8o = [
  `type "cat": send c at ${REPLY.send[0]}, ca at ${REPLY.send[1]}, cat at ${REPLY.send[2]} ms`,
  `server delays (assumed): ${REPLY.delay.join(', ')} ms`,
  `arrive at: c ${REPLY.send[0] + REPLY.delay[0]}, ca ${REPLY.send[1] + REPLY.delay[1]}, cat ${REPLY.send[2] + REPLY.delay[2]} ms`,
  `arrival order: ${REPLY_ARR.map((r) => r.p).join(', ')}`,
  `"show the last arrival" ends on ${REPLY_LAST}: wrong for "cat"`,
  'number requests 1, 2, 3; show a reply only if it is the latest',
  `${REPLY_GEN.log.map((l) => `${l.p} ${l.ok ? 'show' : 'drop'}`).join('; ')}: ends on "${REPLY_GEN.shown}"`,
];

/* ================= 9. sharding and cache ================= */
export const r9s = [
  'a query of L letters sends one request per prefix typed',
  'prefixes of 1-2 letters: a replicated front cache (next scene)',
  'longer ones: n × (L − 2): car 40×1, cart 30×2, card 20×2, care 15×2',
  `the "car" group: 40 + 60 + 40 + 30 = ${GROUPS[0].load} requests`,
  `by first letter: ${BY_LETTER.map((q) => `${q.l} ${q.load}`).join(', ')}: ${pc(BY_LETTER[0].load / LOAD_SHARD, 0)} on one shard`,
  `place groups, biggest first, on the lighter shard: ${PLACED[0].load} | ${PLACED[1].load}`,
  `groups: ${GROUPS.map((q) => `${q.g} ${q.load}`).join(', ')}`,
];
export const r9c = [
  `all requests = sum of count × letters = ${REQ_TOT}`,
  `hottest prefixes: ${PREFIX_LOAD.slice(0, 4).map((q) => `${q.p} ${q.load}`).join(', ')}`,
  `cache the hottest 1: ${PREFIX_LOAD[0].load} / ${REQ_TOT} = ${pc(HIT(1), 1)}`,
  `hottest 2: ${PREFIX_LOAD[0].load + PREFIX_LOAD[1].load} / ${REQ_TOT} = ${pc(HIT(2), 1)}`,
  `hottest 4: ${PREFIX_LOAD.slice(0, 4).reduce((s, q) => s + q.load, 0)} / ${REQ_TOT} = ${pc(HIT(4), 1)}`,
  `hottest 8: ${pc(HIT(8), 1)};  12: ${pc(HIT(12), 1)}`,
  'a perfect static cache (assumed): few entries, most requests',
];
export const r9g = [
  `c and ca alone: ${PREFIX_LOAD[0].load + PREFIX_LOAD[1].load} of ${REQ_TOT} requests = ${pc(HIT(2), 1)}`,
  `the ${CACHE_SHORT} short prefixes c, ca, d, do: ${REQ_SHORT} of ${REQ_TOT} = ${pc(HIT_SHORT, 1)}`,
  'so give every serving box a copy of the 1-2 letter lists',
  `"car" is ${GROUPS[0].load} of ${LOAD_SHARD} shard requests = ${pc(GROUPS[0].load / LOAD_SHARD, 1)}`,
  'one hot group needs a deeper split (cart, card, care) or replicas',
  'hash alone would not balance this: the load is skewed',
];
export const hitRows = HIT_M;

/* ================= 10. offline evaluation ================= */
const lt = HAND5.reduce((s, h) => s + h.q.length, 0), ls = HAND5.reduce((s, h) => s + h.saved, 0);
export const r10h = [
  `score at ${EV.at} typed letters, top ${EV.k} shown (assumed); sample of ${EV.sample}`,
  `first 5 of a seeded shuffle: ${c2(HAND5.map((h) => h.q))}`,
  `reciprocal rank: ${HAND5.map((h) => `${h.q} ${h.rr === 0 ? '0' : h.rr === 1 ? '1' : `1/${Math.round(1 / h.rr)}`}`).join(', ')}`,
  `MRR = (${HAND5.map((h) => nt(h.rr)).join(' + ')}) / 5 = ${f2(HAND5_MRR, 3)}`,
  `keystrokes saved = letters − typed − ${EV.pick} (the pick key, assumed)`,
  `${HAND5.map((h) => `${h.q} ${h.saved}`).join(', ')}`,
  `saved ${HAND5.map((h) => h.saved).join(' + ')} = ${ls} of ${lt} letters`,
];
export const r10p = [
  'now every query of the log, weighted by its count',
  `cat 50×1, car 40×0.5, cart 30×0.333, dog 25×1, dot 5×0.5 = ${f2(EV_ROWS.reduce((s, q) => s + q.n * q.rr, 0), 1)}`,
  'card, care, camera, cap score 0: not in the top 3 at 2 letters',
  `MRR@${EV.k} = ${f2(EV_ROWS.reduce((s, q) => s + q.n * q.rr, 0), 1)} / ${LOG_TOTAL} = ${f2(MRR(), 3)}`,
  `saved: ${EV_ROWS.filter((q) => q.saved).map((q) => `${q.n}×${q.saved}`).join(' + ')} = ${SAVED()}`,
  `letters typed in all: ${REQ_TOT}; saved ${SAVED()} / ${REQ_TOT} = ${pc(SAVED_SHARE(), 1)}`,
  `the ${EV.sample}-search sample: MRR ${f2(SAMPLE_MRR, 3)}, ${SAMPLE_SAVED} of ${SAMPLE_TYPED}: noisy`,
];
export const r10g = [
  `k = ${MRR_K[0].k}: MRR ${f2(MRR_K[0].mrr, 3)}, saved ${pc(MRR_K[0].saved, 1)}`,
  `k = ${MRR_K[1].k}: MRR ${f2(MRR_K[1].mrr, 3)}, saved ${pc(MRR_K[1].saved, 1)}`,
  `k = ${MRR_K[2].k}: MRR ${f2(MRR_K[2].mrr, 3)}, saved ${pc(MRR_K[2].saved, 1)}`,
  `k = ${MRR_K[3].k}: MRR ${f2(MRR_K[3].mrr, 3)}, saved ${pc(MRR_K[3].saved, 1)}`,
  'a longer list helps, with shrinking returns',
  'but more rows to read: the screen sets k, not the metric',
];
export const sampleTxt = c2(SAMPLE.slice(0, 5));

/* ================= 11. safety ================= */
const stored3 = top('ca', K), stored5 = top('ca', K + SPARE);
export const r11h = [
  `block "${SF.block}" (assumed). lists that hold it: ${SF_HIT.join(', ')}`,
  `"ca" stored ${K}: ${c2(stored3)}; remove ${SF.block}: ${c2(stored3.filter((t) => t !== SF.block))} (only 2)`,
  `store ${K} + ${SPARE} spare (assumed): ${c2(stored5)}`,
  `remove ${SF.block}: ${c2(stored5.filter((t) => t !== SF.block))}; show first ${K}: ${c2(shown('ca', K + SPARE))}`,
  'filtered at serve time: effective on the next request',
  `with ${K} stored, ${SF_SHORT(K).length} lists come up short (${SF_SHORT(K).join(', ')}); with ${K + SPARE}: ${SF_SHORT(K + SPARE).length}`,
  `denylist reaches servers in ${SF.denyS} s (assumed); rebuild every ${ci(SF.rebuildS)} s`,
];
export const r11p = [
  `three prefixes whose list holds "${SF.block}"`,
  `c: stored ${c2(top('c', K + SPARE))}`,
  `ca: stored ${c2(top('ca', K + SPARE))}`,
  `car: stored ${c2(top('car', K + SPARE))}`,
  `shown: ${['c', 'ca', 'car'].map((p) => c2(shown(p, K + SPARE))).join(' | ')}`,
  'the blocked word is gone and every list still has 3',
];
export const r11g = [
  `${N_NODES} nodes × ${K} × ${REF_B} = ${SF_MEM.plain} B; with ${SPARE} spare: ${SF_MEM.spare} B`,
  `spare ${SPARE} costs ${SPARE} / ${K} = ${pc(SPARE / K, 0)} more list memory`,
  `at scale: ${ci(5_000_000)} × ${SPARE} × ${REF_B} B = ${ci(SF_BIG_SPARE / 1e6)} MB (assumed sizes)`,
  `the rebuild is ${ci(SF.rebuildS / SF.denyS)} times slower than the denylist`,
  'safety rules also belong in the build, so they stay in force',
];

/* ================= 12. one request ================= */
export const r12 = [
  'keystroke 3: the user has typed "car"',
  `client waits ${D8.wait} ms (assumed); no key came; sends request 3`,
  `3 letters: not a short prefix; "car" lives on shard 1 (${PLACED[0].load} | ${PLACED[1].load})`,
  `walk 3 hops, read the stored list: ${c2(E12_LIST)}`,
  `drop "${SF.block}": ${c2(E12_SHOWN)}; blend history if any`,
  `reply inside ${BUD.ui} ms; client shows it only if 3 is the latest number`,
];
