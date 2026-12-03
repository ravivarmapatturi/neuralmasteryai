import { useMemo, useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ChainingMovie,
  ChainingVsOpenMovie,
  HashFloodingMovie,
  HashJumpMovie,
  HashRecapMovie,
  LinearProbingMovie,
  LinearSessionScanMovie,
  RehashLoadFactorMovie,
  SessionMapSpeedMovie,
  TwoKeysBucketMovie,
} from './three/HashTablesScenes';

/* ---------- step 4 / step 10 extra: interactive hash bucket & collision sandbox ---------- */
function simpleHash(key: string): number {
  const num = Number(key.replace(/[^0-9]/g, ''));
  if (/^s\d+$/i.test(key.trim()) && Number.isFinite(num)) return num;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h;
}

function HashSandbox() {
  const [keys, setKeys] = useState<string[]>(['s42', 's21', 's18']);
  const [input, setInput] = useState('s26');
  const [mode, setMode] = useState<'chaining' | 'linear'>('chaining');
  const cap = 8;

  const { chains, linear, lastLog } = useMemo(() => {
    const ch: string[][] = Array.from({ length: cap }, () => []);
    const lin: (string | null)[] = Array(cap).fill(null);
    let log = '';
    for (const k of keys) {
      const h = simpleHash(k);
      const b = h % cap;
      ch[b].push(k);
      let slot = b;
      let probes = 0;
      while (lin[slot] !== null && probes < cap) {
        slot = (slot + 1) % cap;
        probes++;
      }
      if (probes < cap) lin[slot] = k;
      log = `"${k}": hash=${h}, ${h} % ${cap} = ${b}${probes > 0 ? ` (probed +${probes} -> slot ${slot})` : ''}`;
    }
    return { chains: ch, linear: lin, lastLog: log };
  }, [keys]);

  const addKey = (raw: string) => {
    const clean = raw.trim();
    if (!clean || keys.includes(clean) || keys.length >= 8) return;
    setKeys((prev) => [...prev, clean]);
    setInput('');
  };

  return (
    <div className="lsn-calc">
      <div className="lsn-row">
        <div className="lsn-pills" role="group" aria-label="Collision strategy">
          <button type="button" aria-pressed={mode === 'chaining'} onClick={() => setMode('chaining')}>
            Separate chaining
          </button>
          <button type="button" aria-pressed={mode === 'linear'} onClick={() => setMode('linear')}>
            Linear probing
          </button>
        </div>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setKeys(['s42', 's21'])}>
          Reset
        </button>
      </div>

      <form
        className="lsn-row"
        onSubmit={(e) => {
          e.preventDefault();
          addKey(input);
        }}
      >
        <label className="lsn-field" style={{ flex: 1 }}>
          <span>Add key (e.g. s26, s35, s50):</span>
          <input value={input} maxLength={12} onChange={(e) => setInput(e.target.value)} />
        </label>
        <button type="submit" className="lsn-btn" disabled={keys.length >= 8 || !input.trim()}>
          Insert
        </button>
      </form>

      <div className="lsn-chips" aria-label="Hash buckets">
        {Array.from({ length: cap }, (_, idx) => {
          const val = mode === 'chaining' ? chains[idx].join(' -> ') : (linear[idx] ?? '—');
          const collided = mode === 'chaining' ? chains[idx].length > 1 : Boolean(linear[idx] && simpleHash(linear[idx]!) % cap !== idx);
          return (
            <span
              key={idx}
              className="lsn-chip"
              style={{
                background: collided ? '#fef3c7' : val && val !== '—' ? '#dcfce7' : '#f1f5f9',
                minWidth: '5.5rem',
              }}
            >
              <small>Bucket {idx}</small>
              <b>{val || '—'}</b>
            </span>
          );
        })}
      </div>

      <p className="lsn-stats">
        Load factor: <b>{keys.length} / {cap} ({(keys.length / cap).toFixed(2)})</b>
        {keys.length / cap >= 0.75 ? ' — passed 0.75, time to double & rehash!' : ''}
      </p>
      {lastLog && <p className="lsn-note">Last insert: {lastLog}</p>}
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Every page view scans two million sessions',
    body: (
      <>
        <p>
          Contoso stores 2,000,000 active session tokens in an unsorted array. Every page load walks down the list
          checking token after token until it hits the shopper's session.
        </p>
        <p>
          On average, every single click inspects 1,000,000 records—taking tens of milliseconds per HTTP request and
          saturating CPU cores across web servers before noon.
        </p>
      </>
    ),
    stage: <LinearSessionScanMovie />,
    takeaway: 'Linear scans over large session tables burn O(n) comparisons on every single lookup.',
  },
  {
    title: 'Compute where the data lives',
    body: (
      <>
        <p>
          Arrays already jump to any slot <code>i</code> in O(1) time—if you know <code>i</code>. A hash function converts
          any arbitrary key like <code>"s42"</code> into a deterministic integer, and modulo table capacity (
          <code>hash(key) % cap</code>) turns it into a valid bucket index.
        </p>
        <p>
          A good hash function is deterministic (same key always gives same number), fast to compute, and spreads
          similar keys uniformly across all buckets.
        </p>
      </>
    ),
    stage: <HashJumpMovie />,
    takeaway: 'Hashing maps any key directly to an array bucket index in O(1) without scanning.',
  },
  {
    title: 'Step 1: hash two session ids into buckets',
    body: (
      <>
        <p>
          Start with an empty 8-bucket array (<code>0..7</code>). Suppose Maya's simple hash extracts numeric IDs:{' '}
          <code>"s42"</code> hashes to <code>42 % 8 = 2</code>, and <code>"s21"</code> hashes to <code>21 % 8 = 5</code>.
        </p>
        <p>
          Session <code>s42</code> drops straight into bucket 2, and <code>s21</code> drops into bucket 5. Looking up
          either user later runs the same modulo arithmetic and jumps straight to index 2 or index 5.
        </p>
      </>
    ),
    stage: <TwoKeysBucketMovie />,
    takeaway: 'Distinct bucket hashes store and retrieve keys in a single array jump.',
  },
  {
    title: 'Step 2: a collision, resolved by chaining',
    body: (
      <>
        <p>
          Because infinitely many session strings map into only 8 buckets, collisions are guaranteed (the pigeonhole
          principle). Next arrives <code>"s18"</code>: <code>18 % 8 = 2</code>, which is already occupied by{' '}
          <code>s42</code>!
        </p>
        <p>
          With separate chaining, each bucket holds a small linked list (or dynamic array). Bucket 2 simply chains{' '}
          <code>s42 -&gt; s18</code> (and later <code>s26</code> if <code>26 % 8 = 2</code>), so lookups walk only that
          tiny bucket list.
        </p>
      </>
    ),
    stage: <ChainingMovie />,
    extra: { label: '✎ Try hash table', node: <HashSandbox /> },
    takeaway: 'Separate chaining stores colliding keys in a short per-bucket chain.',
  },
  {
    title: 'Step 3: the same collision with linear probing',
    body: (
      <>
        <p>
          Open addressing keeps all entries directly inside the flat bucket array with zero pointers or nodes. When{' '}
          <code>s18</code> hits occupied bucket 2, linear probing steps forward one slot at a time{' '}
          <code>(2 + 1) % 8 = 3</code> until it finds an empty slot.
        </p>
        <p>
          Bucket 3 is free, so <code>s18</code> sits right next door! Lookup checks slot 2 (<code>s42 != s18</code>),
          steps to slot 3 (<code>s18 == s18</code>), and stops on empty slots—using tombstones on deletes so probe
          chains never snap early.
        </p>
      </>
    ),
    stage: <LinearProbingMovie />,
    takeaway: 'Linear probing steps forward into nearby empty slots inside one flat cache-friendly array.',
  },
  {
    title: 'Step 4: the load factor crosses 0.75, so grow',
    body: (
      <>
        <p>
          As more sessions fill our 8-bucket table, the load factor <code>alpha = items / buckets</code> rises: 2 items
          give 0.25, 4 give 0.50, and 6 hit 0.75. Once alpha passes ~0.75, collisions spike and probe chains lengthen.
        </p>
        <p>
          To keep lookups O(1), the table allocates 16 buckets (2x size) and rehashes every existing key using{' '}
          <code>% 16</code>. Load immediately drops back to 6 / 16 = 0.375 (38%), amortizing rehash work to O(1) per
          insert.
        </p>
      </>
    ),
    stage: <RehashLoadFactorMovie />,
    takeaway: 'Doubling capacity and rehashing when load factor passes ~0.75 keeps bucket chains near length 1.',
  },
  {
    title: 'The session store becomes a hash map',
    body: (
      <>
        <p>
          Maya swaps Contoso's flat array for a hash map keyed by session token. Instead of scanning 1,000,000 rows per
          page click, every incoming HTTP request hashes the token, checks one bucket, and verifies the user record.
        </p>
        <p>
          Lookup drops from 45 ms down to sub-microsecond in-memory access, even with millions of concurrent shoppers.
        </p>
      </>
    ),
    stage: <SessionMapSpeedMovie />,
    takeaway: 'Hash maps turn O(n) linear scans into O(1) average key-value lookups at scale.',
  },
  {
    title: 'Chaining or open addressing',
    body: (
      <>
        <p>
          Real hash tables choose between two collision engines. Separate chaining tolerates higher load factors (even
          near 1.0) and deletes keys by simple unlinking, at the cost of extra node allocations.
        </p>
        <p>
          Open addressing (linear probing, quadratic probing, or Robin Hood hashing) packs entries flat into CPU cache
          lines (like Python <code>dict</code>), though deletions require tombstones and load must stay below ~0.7.
        </p>
      </>
    ),
    stage: <ChainingVsOpenMovie />,
    takeaway: 'Chaining handles deletes easily; open addressing wins CPU cache speed at lower load factors.',
  },
  {
    title: 'O(n) worst case and hash flooding',
    body: (
      <>
        <p>
          If every key hashes into the exact same bucket—say an attacker crafts 8,000 query parameters all hashing to
          bucket 0—your O(1) hash table degrades into a single O(n) linked list or contiguous probe cluster!
        </p>
        <p>
          That denial-of-service attack is called hash flooding. Modern runtimes defend against it by mixing a random
          per-process seed (like SipHash in Python and Rust) into string hashing so attackers cannot predict colliding
          buckets.
        </p>
      </>
    ),
    stage: <HashFloodingMovie />,
    takeaway: 'Randomizing hash seeds prevents attackers from forcing O(n) worst-case bucket pileups.',
  },
  {
    title: 'Hash, pick a bucket, handle collisions',
    body: (
      <>
        <p>
          A hash table buys O(1) average insert, lookup, and delete by hashing keys into an array, resolving occasional
          collisions cleanly, and doubling capacity before the load factor passes ~0.75.
        </p>
        <p>
          Keep keys immutable so hashes never drift after insertion, and rely on built-in hash maps backed by
          randomized hashing on untrusted network inputs.
        </p>
      </>
    ),
    stage: <HashRecapMovie />,
    takeaway: 'Hash tables stay O(1) on average via uniform hashes, collision handling, and timely rehashing.',
  },
];

export default function HashTables({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
