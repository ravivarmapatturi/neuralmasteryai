/** Data ownership companion: replica lag, hash shards with a hot key, and a stale cache refill race. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Bar, Sd2Dot, Sd2Pills, Sd2Tile, Sd2Wire } from './Sd2Kit';
import { cacheRace, HORIZON, replicaReads, shardStats, staleShare, WRITE_EVERY, WRITES } from './Sd2DataModel';
import { sd2Pct } from './Sd2Util';

const tx = (t: number) => -4.0 + (t / HORIZON) * 8.0;

/* ---------- 1. replica lag ---------- */
function ReplicaScene({ lag }: { lag: number }) {
  const t = useSceneTime();
  const now = seg(t, 0.2, 6.2) * HORIZON;
  const probes = useMemo(() => replicaReads(lag), [lag]);
  const seen = probes.filter((p) => p.t <= now);
  const stale = seen.filter((p) => p.stale).length;
  return (
    <group>
      <Label position={[-4.3, 1.4, 0]} size={0.14} color="#1d4ed8" anchorX="left">primary (writes commit here)</Label>
      <Label position={[-4.3, 0.35, 0]} size={0.14} color="#7c3aed" anchorX="left">{`replica (replays ${lag} ms later)`}</Label>
      <Sd2Wire a={[-4.1, 1.0, 0]} b={[4.1, 1.0, 0]} />
      <Sd2Wire a={[-4.1, -0.05, 0]} b={[4.1, -0.05, 0]} />
      {Array.from({ length: WRITES }, (_, i) => {
        const tw = (i + 1) * WRITE_EVERY;
        return (
          <group key={`v${i}`}>
            {now >= tw && <Sd2Tile p={[tx(tw), 1.0, 0]} w={0.5} h={0.34} color="#bfdbfe" text={`v${i + 1}`} />}
            {now >= tw + lag && <Sd2Tile p={[tx(tw + lag), -0.05, 0]} w={0.5} h={0.34} color="#ddd6fe" text={`v${i + 1}`} />}
          </group>
        );
      })}
      <Label position={[-4.3, -0.75, 0]} size={0.13} color="#334155" anchorX="left">a read hits the replica every 25 ms:</Label>
      {seen.map((p) => <Sd2Dot key={`r${p.t}`} p={[tx(p.t), -1.15, 0]} r={0.06} color={p.stale ? '#ef4444' : '#22c55e'} />)}
      <Label position={[0, -1.7, 0]} size={0.15} color="#0f172a">{`stale reads so far: ${stale} of ${seen.length}`}</Label>
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">{`whole run: ${sd2Pct(staleShare(lag))} of replica reads return an older version than the primary`}</Label>
    </group>
  );
}
export function Sd2ReplicaMovie() {
  const [lag, setLag] = useState(150);
  return (
    <Movie3D key={lag} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Replication copies state; the replica answers with whatever it has replayed so far'}
      controls={<Sd2Pills label="Replica lag" options={[0, 50, 150, 400]} value={lag} onChange={setLag} names={(v) => `lag ${v} ms`} />}>
      <ReplicaScene lag={lag} />
    </Movie3D>
  );
}

/* ---------- 2. shards: equal keys, unequal load ---------- */
export const SHARD = shardStats();
function ShardScene({ view }: { view: 'keys' | 'load' }) {
  const t = useSceneTime();
  const g = seg(t, 0.1, 1.4);
  const total = SHARD.shards.reduce((a, s) => a + (view === 'keys' ? s.keys : s.load), 0);
  return (
    <group>
      {SHARD.shards.map((s, i) => {
        const v = view === 'keys' ? s.keys : s.load;
        return <Sd2Bar key={`s${s.shard}`} x={-3 + i * 2} base={-1.5} h={(v / total) * 8 * g} w={1.0} color={s.hotKey && view === 'load' ? '#f97316' : '#60a5fa'}
          top={view === 'keys' ? `${s.keys} keys` : `${sd2Pct(v / total)}`} bottom={`shard ${s.shard}`} sub={s.hotKey ? 'holds key #0' : undefined} />;
      })}
      <Label position={[0, 1.95, 0]} size={0.15} color="#334155">{view === 'keys' ? '1,000 keys hashed onto 4 shards: almost exactly 250 each' : `100,000 Zipf requests: the hottest key alone is ${sd2Pct(SHARD.topKeyShare)} of traffic`}</Label>
    </group>
  );
}
export function Sd2ShardMovie() {
  const [v, setV] = useState<'keys' | 'load'>('keys');
  return (
    <Movie3D key={v} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Sharding divides ownership; it balances keys, not necessarily traffic'}
      controls={<Sd2Pills label="Measure" options={['keys', 'load'] as ('keys' | 'load')[]} value={v} onChange={setV} names={(o) => (o === 'keys' ? 'count keys' : 'count requests')} />}>
      <ShardScene view={v} />
    </Movie3D>
  );
}

/* ---------- 3. stale cache refill ---------- */
function CacheScene({ fenced }: { fenced: boolean }) {
  const t = useSceneTime();
  const ev = useMemo(() => cacheRace(fenced), [fenced]);
  const k = Math.min(ev.length - 1, Math.floor(seg(t, 0.2, 5.2) * ev.length));
  const cur = ev[k];
  return (
    <group>
      <Label position={[-4.3, 1.7, 0]} size={0.14} color="#0f766e" anchorX="left">slow reader</Label>
      <Label position={[-4.3, 0.65, 0]} size={0.14} color="#b45309" anchorX="left">writer</Label>
      {ev.slice(0, k + 1).map((e, i) => (
        <Sd2Tile key={`e${i}`} p={[-3.4 + i * 1.75, e.who === 'reader' ? 1.3 : 0.25, 0]} w={1.6} h={0.5} size={0.11}
          color={e.rejected ? '#bbf7d0' : e.who === 'reader' ? '#99f6e4' : '#fde68a'} text={e.text} />
      ))}
      <Sd2Tile p={[-1.3, -1.2, 0]} w={1.8} h={0.7} color="#e2e8f0" text={`database: v${cur.db}`} size={0.15} />
      <Sd2Tile p={[1.3, -1.2, 0]} w={1.8} h={0.7} color={cur.cache !== null && cur.cache < cur.db ? '#fecaca' : '#e2e8f0'} text={`cache: ${cur.cache === null ? 'empty' : `v${cur.cache}`}`} size={0.15} />
      {k === ev.length - 1 && <Label position={[0, -2.1, 0]} size={0.14} color={fenced ? '#15803d' : '#b91c1c'}>{fenced ? 'the old refill is refused: the next read misses and loads v2' : 'cache now serves v1 until its TTL expires, although the DB holds v2'}</Label>}
    </group>
  );
}
export function Sd2CacheMovie() {
  const [f, setF] = useState(false);
  return (
    <Movie3D key={String(f)} duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Delete-on-write is not enough: a read that started earlier can refill the old value'}
      controls={<Sd2Pills label="Cache write rule" options={['plain', 'fenced']} value={f ? 'fenced' : 'plain'} onChange={(o) => setF(o === 'fenced')} names={(o) => (o === 'plain' ? 'plain set' : 'versioned set')} />}>
      <CacheScene fenced={f} />
    </Movie3D>
  );
}
