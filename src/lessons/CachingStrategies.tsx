import LessonShell, { type LessonStep } from './LessonShell';
import {
  CacheHitMovie,
  CacheMissMovie,
  EvictionTtlMovie,
  FillCacheMovie,
  FiveLayersMovie,
  HitRatioMovie,
  HotKeysPowerLawMovie,
  ProductionCacheMovie,
  RamVsDiskMovie,
  ReadWriteStrategiesMovie,
} from './three/CachingStrategiesScenes';

const STEPS: LessonStep[] = [
  {
    title: 'The same 200 products, read a million times',
    body: (
      <>
        <p>
          Contoso stocks 50,000 products, yet traffic follows a steep power law: the top 200 trending sneakers draw
          10,000 requests per second while the remaining 49,800 receive only 1,000 combined.
        </p>
        <p>
          Sending 10,000 identical SELECT queries per second to PostgreSQL forces disk-backed workers to recompute the
          exact same row a million times an hour until the database melts.
        </p>
      </>
    ),
    stage: <HotKeysPowerLawMovie />,
    takeaway: 'A tiny slice of hot keys drives most database load, making memory caching wildly effective.',
  },
  {
    title: 'Keep a copy close, and skip the slow trip',
    body: (
      <>
        <p>
          A cache keeps a fast temporary copy of frequent answers in RAM (such as Redis or Memcached) right beside your
          app servers. RAM avoids disk seeks, B-tree traversal, and SQL query planning.
        </p>
        <p>
          A typical PostgreSQL lookup takes 15 to 25 ms and saturates around a few thousand QPS per box. A Redis memory
          lookup finishes in under 1 ms and serves 100,000+ QPS from one node.
        </p>
      </>
    ),
    stage: <RamVsDiskMovie />,
    takeaway: 'In-memory caches turn 20 ms database queries into sub-millisecond lookups.',
  },
  {
    title: 'Step 1: the first request is a cache miss',
    body: (
      <>
        <p>
          Watch what happens the first time someone loads <code>sku:9042</code> under cache-aside caching. Shopper A hits
          the app server, which checks Redis for key <code>product:9042</code> first.
        </p>
        <p>
          Because the key is not in Redis yet, Redis returns nil. That is a cache miss, meaning the app must fall back
          to the slower source of truth.
        </p>
      </>
    ),
    stage: <CacheMissMovie />,
    takeaway: 'Every cacheable read starts by probing the cache first; an empty key produces a cache miss.',
  },
  {
    title: 'Step 2: read the database, then fill the cache',
    body: (
      <>
        <p>
          After the miss, the app server queries PostgreSQL (taking 18 ms) to fetch the Runner M9 title, price ($89),
          and stock status. Before replying to Shopper A, the app writes that JSON into Redis with a 300-second
          expiration (<code>SET product:9042 EX 300</code>).
        </p>
        <p>Shopper A pays the slow 19 ms trip once, warming the cache for everyone behind them.</p>
      </>
    ),
    stage: <FillCacheMovie />,
    takeaway: 'On a miss, fetch from the database once and populate the cache with a bounded TTL.',
  },
  {
    title: 'Step 3: the next shoppers get a cache hit',
    body: (
      <>
        <p>
          One millisecond later, Shoppers B, C, and ten thousand more fans request <code>sku:9042</code>. The app server
          checks Redis, finds <code>product:9042</code> sitting warm in memory, and replies directly in 0.8 ms.
        </p>
        <p>
          PostgreSQL sees zero extra queries until the 300-second TTL expires or an admin updates the price in the
          catalog table.
        </p>
      </>
    ),
    stage: <CacheHitMovie />,
    takeaway: 'A warm cache hit serves thousands of followers straight from RAM without touching the database.',
  },
  {
    title: 'Hit ratio: why 99% beats 90% by a mile',
    body: (
      <>
        <p>
          New engineers often celebrate a 90% cache hit ratio without checking the miss rate. Out of 10,000 requests per
          second, a 90% hit ratio still leaves a 10% miss rate, sending 1,000 heavy SQL queries per second to your
          database.
        </p>
        <p>
          Lifting the hit ratio from 90% to 99% cuts the miss rate from 10% down to 1%, dropping database load tenfold
          from 1,000 QPS down to just 100 QPS!
        </p>
      </>
    ),
    stage: <HitRatioMovie />,
    takeaway: 'Judge a cache by its miss rate: moving from 90% to 99% hits cuts database load by 10x.',
  },
  {
    title: 'Where caches live: five layers deep',
    body: (
      <>
        <p>
          Caching is not just a Redis box. Requests traverse five distinct cache layers from top to bottom: the
          shopper's browser cache (0 ms), the nearby CDN edge POP (18 ms), your reverse proxy or gateway, a distributed
          Redis cluster, and finally the database's own RAM buffer pool.
        </p>
        <p>Each layer prevents unnecessary trips to the slower tier below it.</p>
      </>
    ),
    stage: <FiveLayersMovie />,
    takeaway: 'Stop requests as high up the five-layer cache stack as privacy and freshness allow.',
  },
  {
    title: 'Five ways to read and write through a cache',
    body: (
      <>
        <p>
          Cache-aside (lazy loading) is the workhorse: app code checks cache and fills on miss. Read-through delegates
          that miss load to the cache library itself.
        </p>
        <p>
          For writes: write-through updates cache and DB synchronously (safe, slower write); write-back updates cache
          fast and flushes to DB later (fast writes, risks data loss on crash); write-around writes only to DB so bulk
          jobs never evict hot items.
        </p>
      </>
    ),
    stage: <ReadWriteStrategiesMovie />,
    takeaway: 'Use cache-aside for most reads, write-through for strict sync, and write-around for bulk imports.',
  },
  {
    title: 'TTL, eviction, and which cache server to run',
    body: (
      <>
        <p>
          Memory is finite, so every cached item needs a TTL (Time To Live) and an eviction policy when RAM fills. LRU
          (Least Recently Used) drops the item untouched longest; LFU (Least Frequently Used) keeps steady winners over
          one-time scans.
        </p>
        <p>
          Between servers: Memcached offers dead-simple multi-threaded key-value RAM, while Redis adds sorted sets,
          hashes, persistence, and replication.
        </p>
      </>
    ),
    stage: <EvictionTtlMovie />,
    takeaway: 'Set bounded TTLs with LRU or LFU eviction, and default to Redis unless you need bare Memcached speed.',
  },
  {
    title: 'Check the cache first, fill it on a miss',
    body: (
      <>
        <p>
          Contoso places Redis cache-aside in front of PostgreSQL for its top catalog items and user carts. With a 99%
          hit ratio, 9,900 requests per second finish in under 1 ms while PostgreSQL handles just 100 misses calmly.
        </p>
        <p>
          If Redis ever drops, app servers degrade gracefully by reading straight from PostgreSQL rather than crashing
          outright.
        </p>
      </>
    ),
    stage: <ProductionCacheMovie />,
    takeaway: 'Cache-aside with Redis absorbs 99% of hot catalog reads while keeping the database as source of truth.',
  },
];

export default function CachingStrategies({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
