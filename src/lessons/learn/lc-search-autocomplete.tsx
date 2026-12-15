import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2ReplyMovie, Sd2TrieMovie } from '../three/learn/Sd2AutoScenes';
import { buildTrie, countNodes, estimates, LAT, replies, suggest } from '../three/learn/Sd2AutoModel';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const E = estimates(), E3 = estimates(10_000_000, 5, 3);
const T = buildTrie();
const ca = suggest(T, 'ca', new Set()), caBlocked = suggest(T, 'ca', new Set(['car']));
const naive = replies(false), gen = replies(true);
const fmt = (v: number) => Math.round(v).toLocaleString('en-US');

const FLOW = ['Requirements', 'Trie top-k', 'Versioned index', 'Newest reply', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="search autocomplete flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Requirements and estimates',
    body: (
      <>
        <p className="lsn-definition"><b>Search autocomplete</b> suggests completions as a user types, typically from a <b>trie</b> or prefix index of popular queries, ranked by frequency or personalization, and served from memory within tens of milliseconds per keystroke.</p>
        <p><b>In plain words:</b> suggest the most popular finishes for what someone is typing, fast enough to keep up with each key.</p>
        <p>{`10 million daily users × 5 searches × 8 prefix requests per search = ${fmt(E.perDay)} requests/day, about ${fmt(E.avg)}/s on average and ${fmt(E.peak)}/s at a tenfold peak. Coalescing keystrokes on the client to 3 requests per search drops the average to ${fmt(E3.avg)}/s.`}</p>
        <Tex block>{String.raw`\frac{10^7 \times 5 \times 8}{86{,}400} \approx 4{,}630\ /\text{s}`}</Tex>
        <p>Goal: up to ten suggestions per normalized prefix with p99 under 50 ms, popularity that refreshes, and immediate removal of blocked terms.</p>
      </>
    ),
    stage: at(0, <Sd2TrieMovie />),
    takeaway: '4,630/s average, 46,296/s peak; debounce cuts it.',
  },
  {
    title: 'A trie with top-k at each prefix',
    body: (
      <>
        <p>{`A trie is a tree whose paths spell prefixes. This one holds 8 terms in ${countNodes(T)} nodes. Each node stores its best completions, so serving “ca” is one walk plus one read: ${ca.join(', ')}.`}</p>
        <p>{`Materializing ten candidates per prefix makes reads cheap but costs memory: 5 million prefix states × 10 references × 8 bytes = ${E.refMB} MB for references alone, before strings, scores and replicas.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Normalize</b>Case, accents and locale at both ingestion and serving; keep display text separately.</li>
          <li style={def('#15803d')}><b>Privacy</b>Apply minimum-support rules: rare raw queries can contain personal data.</li>
        </ul>
      </>
    ),
    stage: at(1, <Sd2TrieMovie />),
    takeaway: 'Precompute top-k per prefix; pay in memory for one-lookup reads.',
  },
  {
    title: 'Versioned indexes and fast suppression',
    body: (
      <>
        <p>{`Build each index version offline, load it beside the old one, validate counts and denylist checks, then atomically switch the serving pointer; keep the old version for in-flight requests and rollback. Popularity can refresh hourly, but a blocked term must disappear within a minute, so suppression is applied at serve time. Blocking “car” turns “ca” into ${caBlocked.join(', ')}: the spare candidates stored at each node fill the gap without a rebuild.`}</p>
        <p>Cache hot prefixes near users: one-letter prefixes are extremely hot, and key hashing alone will not balance them.</p>
      </>
    ),
    stage: at(2, <Sd2TrieMovie />),
    takeaway: 'Rebuild for popularity; filter at serve time for safety.',
  },
  {
    title: 'Client ordering: show only the newest generation',
    body: (
      <>
        <p>{`Typing “cat” sends requests for c, ca and cat 100 ms apart. Server times here are ${LAT.join(', ')} ms, so replies arrive as c, cat, ca. Showing every reply leaves the box displaying results for “${naive.finalShown}” while the user typed “cat”. Tagging each request with an increasing generation and discarding older ones shows “${gen.finalShown}”.`}</p>
        <p>Cancelling old fetches saves work but does not guarantee ordering. A timeout should show no suggestions, never block submitting the search, and never fall back to raw unfiltered query logs.</p>
      </>
    ),
    stage: at(3, <Sd2ReplyMovie />),
    takeaway: 'Attach a generation to each request; render only the latest.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you serve autocomplete under 50 ms?</dt><dd>Precomputed top-k per prefix in an in-memory trie or FST, sharded by locale and prefix, with hot prefixes cached near users.</dd></dl>
        <dl className="lsn-qa"><dt>How much memory do the candidate lists take?</dt><dd>5 M prefixes × 10 refs × 8 B = 400 MB for references alone, plus strings, scores and replicas.</dd></dl>
        <dl className="lsn-qa"><dt>How do you remove an offensive suggestion immediately?</dt><dd>A denylist applied at serve time, separate from the slow rebuild, with spare candidates per node to fill the gap.</dd></dl>
        <dl className="lsn-qa"><dt>Replies arrive out of order; what does the client show?</dt><dd>Only the reply whose generation matches the latest request; older ones are discarded.</dd></dl>
        <dl className="lsn-qa"><dt>How do you ship a new index safely?</dt><dd>Build an immutable version, load and validate it in parallel, atomically switch the pointer, keep the old version for rollback.</dd></dl>
      </>
    ),
    stage: at(4, <Sd2ReplyMovie />),
    takeaway: 'Top-k trie, versioned swaps, serve-time denylist, generation-checked client.',
  },
];

export default function LcSearchAutocomplete({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
