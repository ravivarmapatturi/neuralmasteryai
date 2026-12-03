import { useMemo, useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  AnswerSpaceMovie,
  CatalogScaleMovie,
  DropLeftHalfMovie,
  HalvingRaceMovie,
  LoopInvariantMovie,
  PitfallsMovie,
  ShrinkRightHalfMovie,
  SummaryPipelineMovie,
} from './three/BinarySearchScenes';

/* ---------- step 6 extra: interactive shipping capacity answer-space explorer ---------- */
const DEFAULT_ORDERS = [6, 4, 8, 5, 7, 3];

function computeDays(orders: number[], cap: number): number[] {
  const days: number[] = [];
  let load = 0;
  for (const w of orders) {
    if (load + w > cap) {
      days.push(load);
      load = w;
    } else {
      load += w;
    }
  }
  if (load > 0) days.push(load);
  return days;
}

function AnswerSpaceExplorer() {
  const [maxDays, setMaxDays] = useState(3);
  const [capacity, setCapacity] = useState(16);
  const minCap = Math.max(...DEFAULT_ORDERS);
  const maxCap = DEFAULT_ORDERS.reduce((a, b) => a + b, 0);

  const batches = useMemo(() => computeDays(DEFAULT_ORDERS, capacity), [capacity]);
  const needed = batches.length;
  const ok = needed <= maxDays;

  const optimal = useMemo(() => {
    let lo = minCap;
    let hi = maxCap;
    let ans = maxCap;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (computeDays(DEFAULT_ORDERS, mid).length <= maxDays) {
        ans = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    return ans;
  }, [maxDays, minCap, maxCap]);

  return (
    <div className="lsn-calc">
      <div className="lsn-pills" role="group" aria-label="Deadline in days">
        {[2, 3, 4].map((d) => (
          <button key={d} type="button" aria-pressed={maxDays === d} onClick={() => setMaxDays(d)}>
            Max {d} days
          </button>
        ))}
      </div>
      <label className="m3d-range">
        Test van capacity <b>{capacity} kg</b>
        <input
          type="range"
          min={minCap}
          max={maxCap}
          step={1}
          value={capacity}
          onChange={(e) => setCapacity(Number(e.target.value))}
        />
      </label>
      <div className="lsn-chips" aria-label="Feasibility curve across capacities">
        {[10, 12, 14, 16, 18, 20, 22].map((c) => {
          const passes = computeDays(DEFAULT_ORDERS, c).length <= maxDays;
          const isCur = c === capacity;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCapacity(c)}
              className="lsn-chip"
              style={{
                background: passes ? '#dcfce7' : '#fee2e2',
                border: isCur ? '2px solid #2563eb' : '1px solid rgba(0,0,0,0.1)',
                cursor: 'pointer',
                font: 'inherit',
              }}
            >
              <b>{passes ? 'T' : 'F'}</b>
              <small>{c} kg</small>
            </button>
          );
        })}
      </div>
      <p className={ok ? 'lsn-calc__ok' : 'lsn-calc__bad'}>
        Capacity <b>{capacity} kg</b> packs orders [{DEFAULT_ORDERS.join(', ')}] into{' '}
        <b>
          {needed} {needed === 1 ? 'day' : 'days'}
        </b>{' '}
        ({batches.map((b, idx) => `Day ${idx + 1}: ${b}kg`).join(' · ')}).{' '}
        {ok ? `Passes (<= ${maxDays} days)! Try smaller (hi = mid - 1).` : `Fails (> ${maxDays} days). Raise lo = mid + 1.`}
      </p>
      <p className="lsn-note">
        Notice the monotonic [F ... F, T ... T] pattern: binary search pinpoints the first True capacity (<b>{optimal} kg</b>) without checking every integer linearly.
      </p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'A price filter that reads a million rows',
    body: (
      <>
        <p>
          Maya's price-range filter scans Contoso's catalog sorted by price to find <code>$42</code>. Checking rows one
          by one from index 0 reads up to 1,000,000 rows on every request!
        </p>
        <p>
          Because the prices are sorted, every comparison tells you which half can be thrown away completely. Halving
          the search window takes only 10 steps for 1,000 rows, 14 for 10,000, 17 for 100,000, and at most{' '}
          <strong>20 steps</strong> for 1,000,000 rows.
        </p>
      </>
    ),
    stage: <CatalogScaleMovie />,
    takeaway: 'Halving a sorted array slashes 1,000,000 linear checks down to at most 20 steps.',
  },
  {
    title: 'Halve the range with every comparison',
    body: (
      <>
        <p>
          Linear search rules out just 1 element per comparison. Binary search checks the exact midpoint of{' '}
          <code>[lo, hi]</code>.
        </p>
        <p>
          If <code>arr[mid] == target</code>, return <code>mid</code>. If <code>arr[mid] &lt; target</code>, every index{' '}
          <code>0..mid</code> is too small, so discard the entire left half (<code>lo = mid + 1</code>). Otherwise{' '}
          <code>arr[mid] &gt; target</code> discards the entire right half (<code>hi = mid - 1</code>)—cutting{' '}
          <code>n</code> to <code>n/2</code> every round.
        </p>
      </>
    ),
    stage: <HalvingRaceMovie />,
    takeaway: 'Checking the midpoint cuts the candidate interval in half each step, guaranteeing O(log n).',
  },
  {
    title: 'Step 1: compare the middle, drop the left half',
    body: (
      <>
        <p>
          Search sorted catalog prices <code>[8, 14, 19, 25, 31, 42, 55, 68]</code> (indices <code>0..7</code>) for
          target <code>42</code>. Start with <code>lo = 0</code> and <code>hi = 7</code>.
        </p>
        <p>
          Compute <code>mid = (0 + 7) // 2 = 3</code>, holding <code>25</code>. Since <code>25 &lt; 42</code> and the
          array is sorted, indices <code>0..3</code> cannot possibly hold <code>42</code>! Drop the left half cleanly by
          advancing <code>lo = mid + 1 = 4</code>.
        </p>
      </>
    ),
    stage: <DropLeftHalfMovie />,
    takeaway: 'When arr[mid] < target, advance lo = mid + 1 to eliminate indices [lo..mid] at once.',
  },
  {
    title: 'Step 2: the range shrinks to the right half',
    body: (
      <>
        <p>
          Now the active search window narrows to <code>[4..7]</code> (<code>[31, 42, 55, 68]</code>). Compute the new
          midpoint: <code>mid = (4 + 7) // 2 = 5</code>, which holds <code>42</code>!
        </p>
        <p>
          <code>arr[5] == 42</code> matches our target price on just the second comparison! Even if we had searched for{' '}
          <code>31</code>, <code>hi</code> would shrink to <code>mid - 1 = 4</code> and hit <code>31</code> on step 3.
        </p>
      </>
    ),
    stage: <ShrinkRightHalfMovie />,
    takeaway: 'Each iteration shrinks [lo, hi] until arr[mid] hits target or lo crosses past hi.',
  },
  {
    title: 'The loop Maya ships, with its invariant',
    body: (
      <>
        <p>
          Maya avoids off-by-one guesses by stating one invariant before coding:{' '}
          <strong>
            if the target exists, it is guaranteed to lie inside inclusive range <code>[lo, hi]</code>
          </strong>
          .
        </p>
        <p>
          Keep looping <code>while lo &lt;= hi:</code> (<code>[lo, lo]</code> still holds 1 element!), always advance{' '}
          <code>lo = mid + 1</code> or <code>hi = mid - 1</code> so the interval strictly shrinks on every step, and
          return <code>-1</code> if <code>lo &gt; hi</code>.
        </p>
      </>
    ),
    stage: <LoopInvariantMovie />,
    takeaway: 'State your inclusive [lo, hi] invariant upfront and ensure both branches strictly shrink it.',
  },
  {
    title: 'Lower bound and searching the answer space',
    body: (
      <>
        <p>
          Binary search goes way beyond arrays! Anytime a predicate <code>ok(x)</code> flips monotonically from{' '}
          <code>False</code> to <code>True</code> (<code>[F, F, F, T, T, T, T]</code>), binary search finds the{' '}
          <strong>
            first <code>True</code>
          </strong>{' '}
          (lower bound) in <code>O(log Range)</code>!
        </p>
        <p>
          Suppose Maya must pick the smallest delivery-van weight capacity <code>C</code> (<code>[10..22]</code>) to
          ship all orders within 3 days. <code>ok(10..14)</code> fail (<code>False</code>), while{' '}
          <code>ok(16..22)</code> succeed (<code>True</code>). Test <code>mid</code>: if <code>ok(mid)</code> is{' '}
          <code>True</code>, save <code>ans = mid</code> and search smaller (<code>hi = mid - 1</code>)—pinpointing
          minimum <code>16</code> without ever needing a sorted input array!
        </p>
      </>
    ),
    stage: <AnswerSpaceMovie />,
    extra: { label: '✎ Try capacity search', node: <AnswerSpaceExplorer /> },
    takeaway: 'Any monotonic False..True predicate allows binary search over the answer space in O(log R * check).',
  },
  {
    title: 'Off-by-one, endless loops and unsorted data',
    body: (
      <>
        <p>
          Four classic bugs trip up binary search. First, writing <code>lo = mid</code> in a two-element range{' '}
          <code>[4, 5]</code> computes <code>mid = 4</code> forever unless you bias <code>mid</code> up or use{' '}
          <code>lo = mid + 1</code>.
        </p>
        <p>
          Second, mixing <code>while lo &lt; hi</code> with <code>hi = mid - 1</code> can skip the last element—stick to
          ONE template (<code>lo &lt;= hi</code> for exact match; <code>lo &lt; hi</code> with <code>hi = mid</code> and{' '}
          <code>lo = mid + 1</code> for lower bound). Third, running binary search on unsorted data silently returns{' '}
          <code>-1</code>, and fourth, in C++/Java compute <code>lo + (hi - lo) // 2</code> to prevent 32-bit overflow.
        </p>
      </>
    ),
    stage: <PitfallsMovie />,
    takeaway: 'Pick one consistent loop template, use lo + (hi - lo) // 2 in fixed-int languages, and verify monotonicity.',
  },
  {
    title: 'Halve, compare, keep the invariant',
    body: (
      <>
        <p>
          Whenever data is sorted—or an optimization question turns into "what is the smallest capacity / speed /
          threshold where <code>ok(x)</code> becomes True?"—reach for binary search.
        </p>
        <p>
          Keep the candidate interval invariant crystal clear, halve it on every check, and shrink 1,000,000
          possibilities down to 20 clean steps.
        </p>
      </>
    ),
    stage: <SummaryPipelineMovie />,
    takeaway: 'Keep one invariant, halve the range on every comparison, and solve sorted or monotonic checks in O(log n).',
  },
];

export default function BinarySearch({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
