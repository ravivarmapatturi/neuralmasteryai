import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { TrafficMovie, BuildMovie, WalkMovie, TopKMovie } from '../three/learn/SacMoviesA';
import { DecayMovie, TypoMovie, PersonalMovie, LatencyMovie } from '../three/learn/SacMoviesB';
import { ShardMovie, EvalMovie, SafetyMovie, RequestMovie } from '../three/learn/SacMoviesC';
import {
  BUD, BUD_REAL, BUD_SUM, BY_LETTER, D5, D5_CAR, D5_CAT, D5_RAW, D8, DEB_WAITS, EV, GROUPS, HAND5_MRR, HIT, HIT_SHORT, K, LETTERS, LOAD_SHARD, LOG_TOTAL, M4_SUB_C, MEM, MRR, N_NODES, P7, P7_ORDER,
  PLACED, REPLY_GEN, REQ_SHORT, REQ_TOT, SAMPLE_MRR, SAVED, SAVED_SHARE, SF, SF_SHORT, SPARE, T1, T1_AVG, T1_AVG3, T1_CUT, T1_PEAK, TY, TY_FUZZY, TY_DIST, W3_HOPS, W3_SCAN, ci, f2, pc, top,
} from '../three/learn/sacStoryData';

const FLOW = ['Traffic', 'The trie', 'Lookup', 'Top-k lists', 'Recency', 'Typos', 'Personal', 'Latency', 'Shards, cache', 'Evaluation', 'Safety', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="search autocomplete flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const c2 = (a: string[]) => a.join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'The traffic, and a tiny query log',
    body: (
      <>
        <p className="lsn-definition"><b>Search autocomplete</b> suggests the most likely finishes of what a person is typing, a few milliseconds after each key. The usual structure behind it is a <b>trie</b>, a tree whose paths spell prefixes, with a short ranked list of completions kept at its nodes.</p>
        <p><b>In plain words:</b> keep a ready-made answer for every beginning of a word, so that typing never waits on a search.</p>
        <p>{`Start with the load, since it explains every later choice. The page assumes ${ci(T1.users)} users, ${T1.searches} searches each, and ${T1.prefixes} prefix requests for every search, one per letter typed. That is ${ci(T1.users * T1.searches * T1.prefixes)} requests a day, and dividing by the ${ci(T1.day)} seconds of a day gives ${ci(T1_AVG)} per second on average and ${ci(T1_PEAK)} at an assumed tenfold peak. If the client sends only ${T1.coalesced} requests per search, the average drops to ${ci(T1_AVG3)}, ${pc(T1_CUT, 1)} fewer.`}</p>
        <p>{`To work every other number by hand, the lesson uses one made-up log of nine queries and their counts, ${LOG_TOTAL} searches in total, ${LETTERS} letters of query text. The third scene shows that the requests are not spread evenly: the one- and two-letter prefixes get ${REQ_SHORT} of the ${REQ_TOT} requests, ${pc(HIT_SHORT, 1)}. The general ranking ideas behind a popularity list are in `}<LL to="lc-ranking-fundamentals">ranking fundamentals</LL>{`, and the system as a whole is drawn in `}<LL to="lc-search-recommendation-system-design">search and recommendation system design</LL>{`.`}</p>
        <Tex block>{String.raw`\frac{10^7 \times 5 \times 8}{86{,}400} \approx 4{,}630\ /\text{s}`}</Tex>
      </>
    ),
    stage: at(0, <TrafficMovie />),
    takeaway: `${ci(T1_AVG)}/s average, ${ci(T1_PEAK)}/s peak; short prefixes ask the most.`,
  },
  {
    title: 'Building the trie by hand',
    body: (
      <>
        <p>{`Insert the queries one at a time. "cat" needs three new nodes, c, a and t. "car" walks the c and the a that already exist and adds only an r. "cart", "card" and "care" each reuse c-a-r and add one letter, "camera" reuses c-a and adds four, and the last three add five more. In the end ${LETTERS} letters of text live in ${N_NODES - 1} nodes, ${N_NODES} counting the root.`}</p>
        <p>{`The picture is the finished tree. Each box is one letter, and an orange number marks a query that ends there, so "car" carries 40 and also has children, since "cart" and "card" are longer queries. The third scene counts by depth: the first level stores 9 letters in 2 nodes, the third stores 9 letters in 6. The tree saves the most exactly where the traffic is heaviest, near the root.`}</p>
      </>
    ),
    stage: at(1, <BuildMovie />),
    takeaway: `${LETTERS} letters share ${N_NODES - 1} nodes; the top of the tree is the most shared.`,
  },
  {
    title: 'Walking a prefix',
    body: (
      <>
        <p>{`Typing "car": from the root go to the child c, then to its child a, then to its child r. Three letters, ${W3_HOPS} hops, and you are standing on the node whose list is the answer. Scanning the whole log for words that start with "car" instead takes ${W3_SCAN} letter comparisons even on this tiny log, one run per query, because each query is compared letter by letter until it differs.`}</p>
        <p>{`The walk cost depends on the letters typed and not on how many queries exist. With ${ci(10_000_000)} distinct queries (an assumption) a scan would need at least that many checks and the walk would still need ${W3_HOPS} hops. A wrong prefix is cheaper still: "cxr" stops after one hop because c has no child x, which is also where typo handling, a few steps later, has to take over.`}</p>
      </>
    ),
    stage: at(2, <WalkMovie />),
    takeaway: `Walk cost = letters typed (${W3_HOPS} hops), not log size.`,
  },
  {
    title: 'Top-k lists stored at every node',
    body: (
      <>
        <p>{`Reaching the node for "ca" is not enough: its subtree holds six completions and the best three must be found. Rather than visiting the nodes below, each node stores its own top ${K}, built from its children. "ca" has four children; they hand up [camera], [cap], [cat] and [car, cart, card]. Pool the six, keep the largest three by count, and the list of "ca" is ${c2(top('ca', K))}. Without stored lists, the node "c" would need a walk through ${M4_SUB_C} nodes before answering.`}</p>
        <p>{`Stored lists trade memory for speed. Each reference takes 8 bytes (assumed), so this toy needs ${N_NODES} × ${K} × 8 = ${ci(MEM.bytes)} bytes. The page's scale, 5 million prefix states with 10 references each, is ${ci(MEM.big / 1e6)} MB for references alone, before strings, scores and replicas. Popularity ranking by counts comes from the idea of a term's frequency, as in `}<LL to="lc-bm25">BM25</LL>{`, but here the score is simply how often people searched it.`}</p>
      </>
    ),
    stage: at(3, <TopKMovie />),
    takeaway: `Merge the children's top ${K}: ${c2(top('ca', K))}; ${ci(MEM.big / 1e6)} MB at scale.`,
  },
  {
    title: 'Recent searches should count more',
    body: (
      <>
        <p>{`Total counts reward old fame. Suppose "cat" had ${D5.cat.join(', ')} searches over the last four days (oldest first) and "car" had ${D5.car.join(', ')}. By raw totals cat leads, ${D5_RAW.cat} to ${D5_RAW.car}. Weight each day by 0.5 raised to age divided by a half-life of ${D5.half} days (assumed): today counts 1, yesterday 0.707, two days ago 0.5, three days ago 0.354. Then cat is worth ${f2(D5_CAT)} and car ${f2(D5_CAR)}, and the order flips because car is the one rising.`}</p>
        <p>{`You do not need to keep four days of history. Keep one number per query and each night multiply it by 0.707 and add the day's count; the result equals the weighted sum exactly. The half-life is the knob: at 1 day car leads by a wide margin, at 4 days cat is back in front. A short half-life lets a trend win quickly; a long one trusts steady popularity.`}</p>
      </>
    ),
    stage: at(4, <DecayMovie />),
    takeaway: `Decay with a ${D5.half}-day half-life: cat ${f2(D5_CAT)}, car ${f2(D5_CAR)}; the order flips.`,
  },
  {
    title: 'One typo, edit distance 1',
    body: (
      <>
        <p>{`The user types "${TY.typed}". The walk fails after the first hop, so there are no suggestions. Allow one edit (the rule is an assumption: fall back only when fewer than ${K} suggestions are found). To measure the distance between "${TY.typed}" and "${TY.want}" fill a small table: the first row and column count 0, 1, 2, 3, matching letters cost nothing and a different letter costs 1. The bottom-right cell is ${TY_DIST}: one substitution. "cat" gets 2, so it is too far, and the answer is the list of "${TY.want}", ${c2(top('car', K))}.`}</p>
        <p>{`Doing this against every node would be slow, so the table row is carried down the trie and a branch is dropped as soon as its best cell exceeds 1. Here that visits ${TY_FUZZY.visited} of ${N_NODES} nodes. This toy trie is too small to show large savings; the pruning matters on big tries, but that is not measured here. Because the fuzzy search only runs when the exact walk gives too few answers, correctly typed prefixes pay nothing.`}</p>
      </>
    ),
    stage: at(5, <TypoMovie />),
    takeaway: `"${TY.typed}" is ${TY_DIST} edit from "${TY.want}"; ${TY_FUZZY.visited} of ${N_NODES} nodes visited.`,
  },
  {
    title: 'Blending in the person',
    body: (
      <>
        <p>{`The shared list for "ca" is ${c2(top('ca', K))}. This user, though, has searched under "ca" ten times: cart 6, camera 3, cat 1 (assumed). Convert counts to shares: globally cat is 50 / 175 = .286, cart .171; personally cart is .6. With a weight of ${P7.lambda} on personal history, the score is 0.7 × global + 0.3 × personal. Cart becomes .700 × .171 + .300 × .6 = .300, cat .230, car .160. The new order is ${c2(P7_ORDER.slice(0, 3))}.`}</p>
        <Tex block>{String.raw`s = (1-\lambda)\,p_{\text{global}} + \lambda\,p_{\text{user}}`}</Tex>
        <p>{`The weight is a product decision. At 0 the list is the shared one; as it grows the user's habits push in, and at 1 the shared popularity is ignored. Keep the cache simple by caching only the shared top candidates and blending after the cache hit, so one cached entry still serves everyone.`}</p>
      </>
    ),
    stage: at(6, <PersonalMovie />),
    takeaway: `Blend with weight ${P7.lambda}: ${c2(P7_ORDER.slice(0, 3))} instead of ${c2(top('ca', K))}.`,
  },
  {
    title: 'Latency per keystroke, debouncing and reply order',
    body: (
      <>
        <p>{`Typing "camera" with gaps of 120, 90, 160, 105 and 110 ms between keys (assumed). If the client sends a request only after ${D8.wait} ms of silence, the 120, 90, 105 and 110 ms gaps are all too short and cancel the wait; only the 160 ms gap and the end of the word send. Two requests instead of six; with waits of ${DEB_WAITS.map((q) => `${q.w}`).join(', ')} ms the counts would be ${DEB_WAITS.map((q) => q.n).join(', ')}. The price is that "cam" shows ${D8.wait} ms after the key rather than at once.`}</p>
        <p>{`Then the budget. Say suggestions must be painted within ${BUD.ui} ms of the last key: ${BUD.debounce} of waiting, ${BUD.net} on the network, ${BUD.server} for the server at the 99th percentile and ${BUD.render} to paint make ${BUD_SUM}. The real server work, ${BUD_REAL} ms (queue, walk, filter), leaves room for slow cases.`}</p>
        <p>{`Last, replies race. For "cat" the requests c, ca and cat are sent at 0, 100 and 200 ms and take 260, 120 and 30 ms, so they arrive as ca, cat, c. Showing the latest arrival would end on the results for "c". Numbering the requests and showing a reply only if it is the newest sent ends on "${REPLY_GEN.shown}".`}</p>
      </>
    ),
    stage: at(7, <LatencyMovie />),
    takeaway: `Debounce: 2 sends not 6; ${BUD_SUM} ms budget; show only the newest request number.`,
  },
  {
    title: 'Sharding by prefix, and a cache for the short ones',
    body: (
      <>
        <p>{`A query of L letters sends one request per prefix typed, so the whole log makes ${REQ_TOT} requests. The one- and two-letter prefixes are few and always hot, so serve them from a copy on every box: ${REQ_SHORT} of the ${REQ_TOT}, ${pc(HIT_SHORT, 1)}. The rest, n × (L − 2) per query, group by their first three letters; "car" alone is 40 + 60 + 40 + 30 = ${GROUPS[0].load} requests.`}</p>
        <p>{`Splitting by first letter puts ${BY_LETTER[0].load} of ${LOAD_SHARD} requests on shard c, ${pc(BY_LETTER[0].load / LOAD_SHARD, 0)}. Placing the groups biggest-first on the lighter shard gives ${PLACED[0].load} against ${PLACED[1].load}. For hit rate, a perfect cache of only the hottest prefix answers ${pc(HIT(1), 1)} of requests, the hottest four ${pc(HIT(4), 1)}, the hottest twelve ${pc(HIT(12), 1)}. One group, "car", is still ${pc(GROUPS[0].load / LOAD_SHARD, 1)} of the shard load, so a hot group needs a deeper split or replicas.`}</p>
      </>
    ),
    stage: at(8, <ShardMovie />),
    takeaway: `Cache 1-2 letter prefixes (${pc(HIT_SHORT, 0)} of requests); place long groups by load, not by letter.`,
  },
  {
    title: 'Offline evaluation: MRR and keystrokes saved',
    body: (
      <>
        <p>{`Before shipping a ranking change, replay old searches. Show the top ${EV.k} after ${EV.at} typed letters (assumed). For each search the reciprocal rank is 1 divided by the position of the wanted query in the list, or 0 if absent. In a seeded sample of five searches the scores are 0, 1, 1/2, 0 and 1/3, so MRR = ${f2(HAND5_MRR, 3)}. Keystrokes saved are the query length minus the letters typed before it shows, minus 1 for the key that picks it (assumed): 0, 1, 1, 0, 2.`}</p>
        <Tex block>{String.raw`\text{MRR} = \frac{1}{N}\sum_{i=1}^{N}\frac{1}{\text{rank}_i}`}</Tex>
        <p>{`Over the whole log, weighted by count, MRR is ${f2(MRR(), 3)} and ${SAVED()} of ${REQ_TOT} keystrokes are saved, ${pc(SAVED_SHARE(), 1)}. A 20-search sample gives ${f2(SAMPLE_MRR, 3)}, a reminder of how noisy small samples are. Longer lists raise the score with shrinking returns, but the screen decides how many rows people actually read. Rank metrics are discussed in `}<LL to="lc-ranking-fundamentals">ranking fundamentals</LL>{`.`}</p>
      </>
    ),
    stage: at(9, <EvalMovie />),
    takeaway: `MRR@${EV.k} ${f2(MRR(), 3)}; ${pc(SAVED_SHARE(), 1)} of keystrokes saved.`,
  },
  {
    title: 'Safety filtering without a rebuild',
    body: (
      <>
        <p>{`Suppose "${SF.block}" must vanish now (an assumed example). Three lists hold it: c, ca and ${SF.block}. If each node stores only ${K} entries, removing it from "ca" leaves cat and cart, two suggestions. Store ${K} plus ${SPARE} spare entries instead: cat, car, cart, card, care. Remove car and show the first three: cat, cart, card. With three stored, ${SF_SHORT(K).length} lists come up short; with five, ${SF_SHORT(K + SPARE).length}.`}</p>
        <p>{`The filter runs when answering, so it takes effect on the next request. A rebuild every ${ci(SF.rebuildS)} s would be ${ci(SF.rebuildS / SF.denyS)} times slower than a denylist pushed in ${SF.denyS} s (assumed). The spares cost ${SPARE} / ${K} = ${pc(SPARE / K, 0)} more list memory, and the blocked term should also be left out of the next build. The wider system context is in `}<LL to="lc-search-recommendation-system-design">search and recommendation system design</LL>{`.`}</p>
      </>
    ),
    stage: at(10, <SafetyMovie />),
    takeaway: `Filter at serve time, keep ${SPARE} spares: ${SF_SHORT(K).length} short lists become ${SF_SHORT(K + SPARE).length}.`,
  },
  {
    title: 'One request, and the interview check',
    body: (
      <>
        <p>{`Follow the third keystroke of "car". The client waits ${D8.wait} ms and sends request number 3. Three letters means it is not a short prefix, so it goes to the shard holding "car". The server walks ${W3_HOPS} hops, reads the stored list (car, cart, card, care), drops the blocked word and returns cart, card, care (blended with the user's history if there is one) inside ${BUD.ui} ms, and the client shows it only if 3 is still the newest request.`}</p>
        <dl className="lsn-qa"><dt>How do you serve completions this fast?</dt><dd>{`A trie with a top-${K} list at each node: a walk of one hop per letter plus one read, in memory.`}</dd></dl>
        <dl className="lsn-qa"><dt>How much memory do the lists cost?</dt><dd>{`Nodes × list length × bytes: 5 million × 10 × 8 B = ${ci(MEM.big / 1e6)} MB for references alone.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do recent trends win?</dt><dd>Decay counts with a half-life, kept as one running number per query.</dd></dl>
        <dl className="lsn-qa"><dt>What about typos?</dt><dd>{`Fall back to edit distance ${TY.max} only when the exact walk gives too few answers, and prune the walk.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you shard?</dt><dd>Cache the 1-2 letter prefixes everywhere, then place the longer groups by measured load, splitting hot groups deeper.</dd></dl>
        <dl className="lsn-qa"><dt>How do you know it is better?</dt><dd>{`Replay a log and compare MRR and keystrokes saved (here ${f2(MRR(), 3)} and ${pc(SAVED_SHARE(), 1)}), then test online.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you remove a bad suggestion now?</dt><dd>A serve-time denylist, with spare entries in every list.</dd></dl>
      </>
    ),
    stage: at(11, <RequestMovie />),
    takeaway: 'Trie lists, decay, fuzzy fallback, blend, debounce, shard, test, filter.',
  },
];

export default function LcSearchAutocomplete({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
