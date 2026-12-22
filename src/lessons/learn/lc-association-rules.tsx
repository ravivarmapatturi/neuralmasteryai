import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AprioriMovie, AssocStoryMovie, ConfMovie, FpBuildMovie, FpMineMovie, LatticeMovie, LiftMovie, PitfallMovie, RuleMovie, SupportMovie, UsesMovie } from '../three/learn/AssocStory';
import {
  ABBR, FP_ORDER, AP, AP_COUNTED, AP_GENERATED, AP_SCANS, AVG_SIZE, BASKETS, BIG, BIG_CUT, BIG_EXP, BIG_MANT, CONFOUND, FP_MATCHES_APRIORI, FP_MINED, FP_REAL_NODES,
  FP_SCANS, FP_TOKENS, GRID, ITEMS, LATTICE_LEVELS, LATTICE_TOTAL, LIFT_RULES, LOOSE, MIN_CONF, MIN_COUNT, MIN_SUP, N, NI, NOISE,
  REAL_LOOSE, RULE_SET, RULE_SPLITS, RULES, SKIPPED, SMALL, SUP_SETS, TOTAL_TOKENS, abbrOf, cnt, nameOf, ruleText, scoresOf,
} from '../three/learn/assocStoryData';

const f2 = (v: number) => v.toFixed(2), pct = (v: number) => `${Math.round(v * 100)}%`;
const conv = (v: number) => (Number.isFinite(v) ? f2(v) : 'infinite');
const FLOW = ['The baskets', 'The table', 'Support', 'Confidence', 'Lift', 'The lattice', 'Apriori: levels 1-2', 'Apriori: prune', 'Rules + thresholds', 'FP-tree', 'FP-Growth', 'Pitfalls', 'Uses + Q&A'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Association rules flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [lGood, lTrap, lNear, lBelow] = LIFT_RULES.map((r) => r.s);
const [s0, s1, s2, s3] = SUP_SETS;
const L = AP.levels;
const skipped = SKIPPED!;
const bad = skipped.cand.badSubset ?? [];
const topRule = RULES[0];
const ms6 = GRID[3], ms4 = GRID[1], ms3 = GRID[0];
const cf = CONFOUND;
const ordered = RULE_SPLITS.length;
const keptAt = (c: number) => RULE_SPLITS.filter((s) => s.conf >= c - 1e-9).length;
const notBought = N * NI - TOTAL_TOKENS;
const brute = `${BIG_MANT.toFixed(2)} × 10^${BIG_EXP}`;
const withBread = scoresOf([0], [1]);

const STEPS: LessonStep[] = [
  {
    title: 'What association rule mining is',
    body: (
      <>
        <p className="lsn-definition"><b>Association rule mining</b> looks through a list of <b>transactions</b> (sets of items that occurred together) and finds rules of the form "if X, then Y". It is <b>unsupervised</b>: nobody labels anything, the rules come from counting what appears together.</p>
        <p><b>In plain words:</b> read a pile of shopping receipts and write down habits such as "people who buy bread often buy butter". The same idea works for any record that is a set of things: symptoms in a patient file, pages in a browsing session.</p>
        <p>{`Our running data is ${N} grocery baskets over ${NI} items: ${ITEMS.join(', ')}. Each row on the stage is one basket and each coloured token is one item in it. A basket holds ${AVG_SIZE.toFixed(1)} items on average. Some habits are hidden in here, such as a breakfast shopper, a tea-time shopper and a staples shopper. The job is to find them with numbers, not by eye.`}</p>
      </>
    ),
    stage: at(0, <AssocStoryMovie phase={0} />),
    takeaway: 'Association rules are "if X then Y" habits found by counting what appears together in transactions. No labels needed.',
  },
  {
    title: 'The transaction table',
    body: (
      <>
        <p>{`To count, the baskets become a table with one row per basket and one column per item: 1 if the item is in the basket, 0 if not. The tokens slide into their columns. Our table has ${TOTAL_TOKENS} ones and ${notBought} zeros.`}</p>
        <p>Order inside a basket does not matter and neither does quantity: only presence. This is the <b>one-hot</b> transaction matrix every mining library starts from. With thousands of items almost all cells are zero, so real systems store only the ones.</p>
      </>
    ),
    stage: at(1, <AssocStoryMovie phase={1} />),
    takeaway: 'A transaction table is one row per basket, one 0/1 column per item. Only presence counts.',
  },
  {
    title: 'Support: how often does an itemset appear?',
    body: (
      <>
        <p>An <b>itemset</b> is a set of items. Its <b>support</b> is the share of baskets that contain all of them. Pick an itemset on the stage and watch the baskets get checked one by one: only baskets with every item light up.</p>
        <Tex block>{String.raw`\text{supp}(X) = \frac{\#\{\text{baskets containing } X\}}{N}`}</Tex>
        <ul>
          <li>{`${nameOf(s0)}: ${cnt(s0)} of ${N} baskets, support ${f2(cnt(s0) / N)}.`}</li>
          <li>{`${nameOf(s1)}: ${cnt(s1)} of ${N}, support ${f2(cnt(s1) / N)}.`}</li>
          <li>{`${nameOf(s2)}: ${cnt(s2)} of ${N}, support ${f2(cnt(s2) / N)}. A bigger itemset can never be more common than any of its parts.`}</li>
          <li>{`${nameOf(s3)}: ${cnt(s3)} of ${N}, support ${f2(cnt(s3) / N)}.`}</li>
        </ul>
        <p>Support filters out noise: a pair seen in one basket out of twenty is an accident, not a habit.</p>
      </>
    ),
    stage: at(2, <SupportMovie />),
    takeaway: 'Support = baskets containing the whole itemset / all baskets. A bigger itemset is never more frequent than its parts.',
  },
  {
    title: 'Confidence: how often does the rule hold?',
    body: (
      <>
        <p>A rule X → Y is judged by <b>confidence</b>: among baskets that contain X, the share that also contain Y.</p>
        <Tex block>{String.raw`\text{conf}(X\to Y)=\frac{\text{supp}(X\cup Y)}{\text{supp}(X)}=\frac{\#\{X\cup Y\}}{\#\{X\}}`}</Tex>
        <p>{`Take ${ruleText(lTrap)}. ${lTrap.nX} baskets contain ${nameOf(lTrap.x)} and ${lTrap.nXY} of them also contain ${nameOf(lTrap.y)}: confidence ${f2(lTrap.conf)}. That sounds strong. But look at the second row on the stage: ${nameOf(lTrap.y)} is in ${lTrap.nY} of all ${N} baskets (${pct(lTrap.nY / N)}) anyway. The rule only moves the chance from ${pct(lTrap.nY / N)} to ${pct(lTrap.conf)}.`}</p>
        <p>{`Compare ${ruleText(lGood)}: confidence ${f2(lGood.conf)} against a base rate of ${pct(lGood.nY / N)}. That is a real jump. Confidence cannot tell these two apart, because it never looks at how common Y is. Switch rules on the stage to see it.`}</p>
      </>
    ),
    stage: at(3, <ConfMovie />),
    takeaway: 'Confidence = P(Y | X). It looks large whenever Y is popular anyway, so it needs a partner score.',
  },
  {
    title: 'Lift, leverage and conviction',
    body: (
      <>
        <p>Fix confidence by comparing it with how common Y already is.</p>
        <Tex block>{String.raw`\text{lift}=\frac{\text{conf}(X\to Y)}{\text{supp}(Y)}\qquad \text{leverage}=\text{supp}(X\cup Y)-\text{supp}(X)\,\text{supp}(Y)\qquad \text{conviction}=\frac{1-\text{supp}(Y)}{1-\text{conf}}`}</Tex>
        <p>Lift above 1 means X and Y are together more often than if they were independent; exactly 1 means no link; below 1 means they avoid each other. Leverage is the same comparison as a difference in shares (0 = independent). Conviction asks how much more often the rule would fail if X and Y were unrelated; it is infinite when the rule never fails.</p>
        <ul>
          <li>{`${ruleText(lGood)}: lift ${f2(lGood.lift)}, leverage ${lGood.leverage.toFixed(3)}, conviction ${conv(lGood.conviction)}. A genuine habit.`}</li>
          <li>{`${ruleText(lTrap)}: confidence ${f2(lTrap.conf)} but lift only ${f2(lTrap.lift)}, leverage ${lTrap.leverage.toFixed(3)}.`}</li>
          <li>{`${ruleText(lNear)}: lift ${f2(lNear.lift)}, leverage ${lNear.leverage.toFixed(3)}, conviction ${conv(lNear.conviction)}. Close to 1: the items are unrelated.`}</li>
          <li>{`${ruleText(lBelow)}: lift ${f2(lBelow.lift)} (below 1), leverage ${lBelow.leverage.toFixed(3)}. Buyers of one tend to skip the other.`}</li>
        </ul>
        <p>Lift is symmetric: lift(X → Y) equals lift(Y → X). Confidence is not.</p>
      </>
    ),
    stage: at(4, <LiftMovie />),
    takeaway: 'Lift = confidence / support(Y): above 1 positive link, 1 none, below 1 negative. Leverage and conviction add other views.',
  },
  {
    title: 'The search problem: the itemset lattice',
    body: (
      <>
        <p>{`Which itemsets should we test? Every subset of the items is possible. With ${NI} items there are 2^${NI} − 1 = ${LATTICE_TOTAL} non-empty itemsets, arranged by size: ${LATTICE_LEVELS.join(', ')} of each size. That is the `}<b>lattice</b>{`; each dot on the stage is one itemset.`}</p>
        <p>{`${NI} items is trivial. A real shop has 1000 or more items, and 2^1000 − 1 is about ${brute}, a number with ${BIG_EXP + 1} digits. Counting them all, even at a billion per second, would outlast the universe by an absurd margin.`}</p>
        <p>{`But look at the green dots at the end: at a minimum support of ${MIN_COUNT} baskets only ${AP.frequent.length} of the ${LATTICE_TOTAL} are frequent. The art is to find those without ever visiting the rest. That needs one fact.`}</p>
      </>
    ),
    stage: at(5, <LatticeMovie />),
    takeaway: 'There are 2^n − 1 itemsets; brute force is impossible beyond a few dozen items, and very few are frequent.',
  },
  {
    title: 'Apriori, part 1: count singles, join into pairs',
    body: (
      <>
        <p>The <b>Apriori property</b>: if an itemset is infrequent, every bigger itemset containing it is infrequent too (it can only appear in fewer baskets). So we can build upward, level by level, and cut whole branches.</p>
        <p>{`Level 1: count every single item in one pass. With minimum support ${MIN_COUNT} of ${N} baskets (${pct(MIN_SUP)}), ${L[0].kept} of ${L[0].generated} items survive. Level 2: join the survivors into every pair, giving ${L[1].generated} candidate pairs. Nothing can be skipped yet, because all single items passed. One more pass counts them, and ${L[1].kept} pairs reach ${MIN_COUNT} or more.`}</p>
        <p>{`Look at the red cards: pairs such as ${abbrOf(L[1].cands.find((c) => c.status === 'infrequent')!.set)} are rare and are dropped. Only the ${L[1].kept} green pairs may grow into triples. Use the pill to flip between the two levels and watch the table on the right fill in.`}</p>
      </>
    ),
    stage: at(6, <AprioriMovie levels={[1, 2]} />),
    takeaway: 'Apriori: one pass per level. Count candidates, keep those at or above min support, join survivors to form the next level.',
  },
  {
    title: 'Apriori, part 2: prune before you count',
    body: (
      <>
        <p>{`Level 3 joins the ${L[1].kept} frequent pairs into ${L[2].generated} candidate triples. Before spending a pass on counting, every candidate is checked: all of its smaller subsets must be frequent. For example ${abbrOf(skipped.cand.set)} is skipped because its part ${abbrOf(bad)} appeared in only ${cnt(bad)} basket${cnt(bad) === 1 ? '' : 's'}, below ${MIN_COUNT}. It is never counted at all. In total ${L[2].subsetPruned} of ${L[2].generated} candidates are cut this way, so only ${L[2].counted} are scanned, and ${L[2].kept} are kept.`}</p>
        <p>{`Level 4 ${L[3] ? `has ${L[3].generated} candidate (${abbrOf(L[3].cands[0].set)}), counted in ${cnt(L[3].cands[0].set)} baskets, so it is kept` : 'has no candidates'}; level 5 would need two frequent 4-itemsets to join, so the search stops.`}</p>
        <p>{`Totals from the table on the right: ${AP_GENERATED} candidates made, ${AP_COUNTED} actually counted, in ${AP_SCANS} passes over the data, instead of ${LATTICE_TOTAL} itemsets. The result is ${AP.frequent.length} frequent itemsets. Apriori's weakness is those repeated passes and the candidate lists, which can be huge when the support is low.`}</p>
      </>
    ),
    stage: at(7, <AprioriMovie levels={[3, 4]} />),
    takeaway: 'Prune any candidate with an infrequent subset before counting it. That is what makes Apriori feasible.',
  },
  {
    title: 'From frequent itemsets to rules, and the two thresholds',
    body: (
      <>
        <p>{`Every frequent itemset of size 2 or more can be cut into an antecedent X and a consequent Y in several ways, and each cut is a candidate rule. The biggest one, ${nameOf(RULE_SET.set)}, found in ${RULE_SET.count} baskets, gives ${ordered} rules. The bars on the stage are their confidences. Since support is the same for all of them, only the confidence differs. Rules at or above the minimum confidence are kept: ${keptAt(0.5)} of ${ordered} at 0.50, ${keptAt(0.7)} at 0.70, ${keptAt(0.9)} at 0.90.`}</p>
        <p>{`So two thresholds control the result. Raising the minimum support makes the frequent list shorter; raising the minimum confidence thins the rules out. On our baskets, at confidence 0.50 the rule count goes ${GRID.map((g) => `${g.byConf[0]} (support ${g.minCount})`).join(', ')}. Try the pills.`}</p>
        <p>{`At the default setting (support ${MIN_COUNT} of ${N}, confidence ${MIN_CONF}) there are ${RULES.length} rules. The best by lift is ${ruleText(topRule)} with lift ${f2(topRule.lift)} and confidence ${f2(topRule.conf)}. Always sort by lift, not by confidence.`}</p>
      </>
    ),
    stage: at(8, <RuleMovie />),
    takeaway: 'Rules come from splitting frequent itemsets. Min support prunes itemsets, min confidence prunes rules; sort what remains by lift.',
  },
  {
    title: 'FP-Growth, part 1: build the FP-tree',
    body: (
      <>
        <p>{`Apriori reads the data once per level and builds huge candidate lists. `}<b>FP-Growth</b>{` reads the data twice (${FP_SCANS} passes): first to count each item, then to build a compact tree. Items inside each basket are re-sorted by overall popularity (${FP_ORDER.map((i) => ABBR[i]).join(', ')}) and the basket is inserted as a path from the root. If the start of the path already exists, the counts along it just go up by one.`}</p>
        <p>{`Watch baskets arrive one at a time: purple edges mark the path of the current basket, and baskets that start the same way (such as milk, bread, butter) pile onto the same nodes. In the end ${FP_TOKENS} item occurrences from ${N} baskets are stored in only ${FP_REAL_NODES} nodes.`}</p>
      </>
    ),
    stage: at(9, <FpBuildMovie />),
    takeaway: 'FP-tree: two passes, sort each basket by item popularity, insert as a path. Shared starts are stored once.',
  },
  {
    title: 'FP-Growth, part 2: mine the tree',
    body: (
      <>
        <p>{`To mine, take each item from the least common upward. Find all of its nodes, walk up from each to the root, and collect the paths above it with the node's count. That list is the `}<b>conditional pattern base</b>{`. Count items inside it; those at or above ${MIN_COUNT} form a smaller tree, and the same trick repeats on it. Pick an item on the stage to see its base and the itemsets it yields.`}</p>
        <p>{`FP-Growth finds ${FP_MINED.length} frequent itemsets and Apriori found ${AP.frequent.length}: ${FP_MATCHES_APRIORI ? 'exactly the same sets with the same counts' : 'a mismatch'}. The difference is the work: Apriori needed ${AP_SCANS} passes and counted ${AP_COUNTED} candidates; FP-Growth needs ${FP_SCANS} passes and counts no candidates. On big data that gap is the difference between hours and minutes.`}</p>
      </>
    ),
    stage: at(10, <FpMineMovie />),
    takeaway: 'FP-Growth mines from conditional pattern bases: same itemsets as Apriori, two passes, no candidate generation.',
  },
  {
    title: 'Pitfalls: confounding, noise and too many rules',
    body: (
      <>
        <p><b>Hidden factors.</b>{` ${ruleText(cf.all)} has lift ${f2(cf.all.lift)} overall. But split the baskets into ${BIG.length} big shops (${BIG_CUT} or more items) and ${SMALL.length} small ones, and lift is ${f2(cf.big.lift)} in each group. The link came from basket size alone: big shops buy more of everything. This is the same mix-up as Simpson's paradox: a pattern in the total that disappears inside each group.`}</p>
        <p><b>Noise.</b>{` Baskets built at random with the same item popularity, so no real habit at all, still give ${NOISE.rules} rules at support 2 and confidence 0.5, of which ${NOISE.strong} have lift of at least 1.5. The real baskets give ${REAL_LOOSE.rules} and ${REAL_LOOSE.strong}. With small counts, luck looks like a habit.`}</p>
        <p><b>Too many rules.</b>{` At support 2 there are ${LOOSE.rules} rules from just ${NI} items. Real data with thousands of items drowns you. Keep support high enough to mean something, filter by lift, and check any rule you plan to act on with fresh baskets. A rule shows that two things go together, not that one causes the other.`}</p>
      </>
    ),
    stage: at(11, <PitfallMovie />),
    takeaway: 'Rules show co-occurrence, not cause. Beware hidden factors, chance patterns at low support, and rule floods.',
  },
  {
    title: 'Uses beyond shopping, and interview questions',
    body: (
      <>
        <p>Anything made of "sets that occur together" can be mined: products for shelf layout, bundles and "frequently bought together"; symptoms or diagnoses that appear together in patient records; pages or features used in the same session; error messages that fire in the same incident; genes or words that co-occur. It also works as a fast first look at a dataset before building a model.</p>
        <dl className="lsn-qa"><dt>Support, confidence, lift: what is each for?</dt><dd>{`Support says how common the pattern is, confidence says how often the rule holds, and lift says whether it beats chance. In our data ${ruleText(lTrap)} has confidence ${f2(lTrap.conf)} but lift ${f2(lTrap.lift)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why is confidence misleading?</dt><dd>It ignores how common the consequent already is. If nearly every basket has milk, almost anything "predicts" milk.</dd></dl>
        <dl className="lsn-qa"><dt>What is the Apriori property?</dt><dd>Every subset of a frequent itemset is frequent, so any candidate with an infrequent subset can be skipped without counting. It cut candidate triples from {L[2].generated} to {L[2].counted} here.</dd></dl>
        <dl className="lsn-qa"><dt>Apriori or FP-Growth?</dt><dd>They give identical itemsets. FP-Growth needs two passes and no candidate lists, so it wins on big or dense data. Apriori is simpler and fine for small data.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick the thresholds?</dt><dd>Start from the business: support high enough that the rule applies to enough customers to matter, then filter by lift. Lower the support only while the rule list stays readable.</dd></dl>
        <dl className="lsn-qa"><dt>Does a high-lift rule mean X causes Y?</dt><dd>No. It can come from a hidden factor or chance; test it on new data or with an experiment.</dd></dl>
      </>
    ),
    stage: at(12, <UsesMovie />),
    takeaway: 'Use it for anything made of co-occurring sets; judge rules by support, confidence and lift, and never read them as causes.',
  },
];
void withBread; void BASKETS; void ms3; void ms4; void ms6;

export default function LcAssociationRules({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
