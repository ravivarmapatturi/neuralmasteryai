import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AprioriMovie, FpMovie, RuleMovie } from '../three/learn/AssocScenes';
import { ALL_SUBSETS, COUNTED, FP, MINSUP, RULES } from '../three/learn/assocMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const [bb, bc, mb, bmb] = RULES;

const FLOW = ['Three scores', 'Confidence misleads', 'The search problem', 'Apriori', 'FP-Growth', 'Fake rules', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Association rules flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Support, confidence and lift',
    body: (
      <>
        <p className="lsn-definition"><b>Association rule mining</b> finds rules such as {'{'}bread, butter{'}'} → {'{'}milk{'}'} in transaction data, scored by <b>support</b> (how often items appear together), <b>confidence</b> (how often the rule holds) and <b>lift</b>; <b>Apriori</b> and <b>FP-Growth</b> are the standard algorithms.</p>
        <p><b>In plain words:</b> look through shopping baskets for items that are bought together more often than chance would explain, like "people who buy bread usually buy butter too". Shops use it for shelf layout and bundles; sites use it for "frequently bought together".</p>
        <p>Our running example is ten baskets over five items (each column on the stage is one basket). A rule X → Y says "baskets with X tend to contain Y". Three numbers judge it:</p>
        <Tex block>{String.raw`\text{supp}(X \cup Y) = \frac{\#\{X \cup Y\}}{N}, \quad \text{conf} = \frac{\text{supp}(X \cup Y)}{\text{supp}(X)}, \quad \text{lift} = \frac{\text{conf}}{\text{supp}(Y)}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Support</b>How common the whole pattern is. Filters out rare flukes.</li>
          <li style={def('#ea580c')}><b>Confidence</b>Estimate of P(Y | X).</li>
          <li style={def('#16a34a')}><b>Lift</b>Confidence divided by how common Y is anyway. 1 means independence.</li>
        </ul>
        <p>{`bread → butter: ${bb.nxy} of the ${bb.nx} bread baskets have butter, confidence ${f2(bb.confidence)}, lift ${f2(bb.lift)}.`}</p>
      </>
    ),
    stage: at(0, <RuleMovie />),
    takeaway: 'Support = how often, confidence = P(Y|X), lift = vs independence.',
  },
  {
    title: 'Confidence alone misleads',
    body: (
      <>
        <p>{`milk → bread has confidence ${f2(mb.confidence)}, which sounds useful, but 60% of all baskets contain bread. Lift is ${f2(mb.lift)}: milk buyers are slightly less likely than average to buy bread. beer → chips has lower support (${f2(bc.support)}) but lift ${f2(bc.lift)}, the strongest association here.`}</p>
        <p>Always report lift (or leverage, conviction) next to confidence.</p>
      </>
    ),
    stage: at(1, <RuleMovie />),
    takeaway: 'A rule with lift ≤ 1 is not an association, whatever its confidence.',
  },
  {
    title: 'The search problem, and downward closure',
    body: (
      <>
        <p>{`With d items there are 2^d − 1 itemsets: ${ALL_SUBSETS} for our 5 items, about 10^30 for 100. The key fact is downward closure (the Apriori property):`}</p>
        <Tex block>{String.raw`A \subseteq B \;\Rightarrow\; \text{supp}(A) \ge \text{supp}(B)`}</Tex>
        <p>Every subset of a frequent itemset is frequent, so if any subset is infrequent, the superset can be skipped without counting.</p>
      </>
    ),
    stage: at(2, <AprioriMovie />),
    takeaway: 'Supersets of infrequent sets are infrequent: prune them unseen.',
  },
  {
    title: 'Apriori',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Count single items; keep those with support count ≥ min support.</li>
          <li>Join frequent k-sets that share k − 1 items into (k+1)-candidates.</li>
          <li>Drop any candidate with an infrequent subset, then count the rest in one pass over the data.</li>
          <li>Repeat until no candidates remain; generate rules from each frequent set.</li>
        </ol>
        <p>{`With min support ${MINSUP} of 10 baskets, Apriori counts ${COUNTED} itemsets instead of all ${ALL_SUBSETS}. {milk, butter, chips} is skipped without counting because {butter, chips} appears once. The only frequent triple, {bread, milk, butter}, gives the rule bread, milk → butter with confidence ${f2(bmb.confidence)}, lift ${f2(bmb.lift)}.`}</p>
      </>
    ),
    stage: at(3, <AprioriMovie />),
    takeaway: 'Level-wise: join, prune by subsets, count; one data pass per level.',
  },
  {
    title: 'FP-Growth',
    body: (
      <>
        <p>Apriori's weakness is many passes and huge candidate sets. FP-Growth makes two passes: one to count items, one to insert every basket (items sorted by frequency) into a prefix tree, so shared prefixes share nodes.</p>
        <p>{`Our 10 baskets become a tree of ${FP.nodes.length - 1} item nodes. Frequent itemsets are then mined recursively from each item's conditional pattern base (the paths that lead to it) with no candidate generation at all. It is usually much faster than Apriori on dense data.`}</p>
      </>
    ),
    stage: at(4, <FpMovie />),
    takeaway: 'FP-Growth: compress into a prefix tree, mine it recursively, no candidates.',
  },
  {
    title: 'Rules that are not real',
    body: (
      <>
        <p>Mining thousands of rules guarantees some strong-looking ones by chance (multiple comparisons). Many rules are redundant (a longer rule with the same confidence as a shorter one) or obvious. Filter by lift and a minimum count, test significance (e.g. Fisher's exact test with correction), and check on held-out transactions. And rules are correlations: placing butter next to bread may not change what anyone buys.</p>
      </>
    ),
    stage: at(5, <RuleMovie />),
    takeaway: 'Filter by lift and significance, validate on new data; rules are not causes.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Define support, confidence and lift.</dt><dd>supp = fraction of baskets with X∪Y; conf = supp(X∪Y)/supp(X); lift = conf/supp(Y), 1 meaning independence.</dd></dl>
        <dl className="lsn-qa"><dt>Why is confidence misleading?</dt><dd>{`It ignores how common Y is: milk → bread has confidence ${f2(mb.confidence)} but lift ${f2(mb.lift)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the Apriori property?</dt><dd>Support is anti-monotone: every subset of a frequent itemset is frequent, so candidates with an infrequent subset are pruned.</dd></dl>
        <dl className="lsn-qa"><dt>Why is FP-Growth faster?</dt><dd>It scans the data twice, compresses it into a prefix tree and mines conditional trees recursively without generating candidates.</dd></dl>
        <dl className="lsn-qa"><dt>How do you avoid spurious rules?</dt><dd>Require lift &gt; 1 and a minimum count, correct for multiple testing, remove redundant rules, and validate on held-out data.</dd></dl>
      </>
    ),
    stage: at(6, <AprioriMovie />),
    takeaway: 'Metrics, lift trap, downward closure, Apriori, FP-Growth.',
  },
];

export default function LcAssociationRules({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
