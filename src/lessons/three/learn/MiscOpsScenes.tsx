/**
 * Serving and MLOps, computed: (1) 8 requests through 4 slots, static vs continuous batching, as a Gantt chart;
 * (2) a semantic cache: cosine similarity of incoming queries to cached ones over toy 3-d embeddings, threshold selectable.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { MISC_CACHE, MISC_REQS, miscBatch, miscCacheLookup } from './MiscOpsMath';

const RC = ['#2563eb', '#16a34a', '#ea580c', '#a855f7', '#db2777', '#0891b2', '#ca8a04', '#64748b'];
type Mode = 'static' | 'continuous';
function GanttScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const r = miscBatch(mode), now = seg(t, 0.2, 4.5) * 18;
  const X = (s: number) => -3.6 + s * 0.42, Y = (slot: number) => 1.2 - slot * 0.75;
  return (
    <group>
      {[0, 1, 2, 3].map((s) => <Label key={`sl${s}`} position={[-3.9, Y(s), 0]} size={0.12} color="#475569" anchorX="right">{`slot ${s + 1}`}</Label>)}
      {r.out.map((o) => {
        const vis = Math.max(0, Math.min(o.end, now) - o.start);
        return vis > 0 ? (
          <group key={`g${o.req}`}>
            <mesh position={[X(o.start) + (vis * 0.42) / 2, Y(o.slot), 0]}><boxGeometry args={[vis * 0.42 - 0.03, 0.55, 0.25]} /><meshStandardMaterial color={RC[o.req]} /></mesh>
            {vis > 1.5 && <Label position={[X(o.start) + 0.32, Y(o.slot), 0.2]} size={0.12} color="#ffffff">{`R${o.req + 1}`}</Label>}
          </group>
        ) : null;
      })}
      {mode === 'static' && [0, 4].map((i) => {
        const end = Math.max(...MISC_REQS.slice(i, i + 4)) + (i === 0 ? 0 : Math.max(...MISC_REQS.slice(0, 4)));
        return <Line key={`bd${i}`} points={[[X(end), 1.6, 0], [X(end), -1.4, 0]]} color="#dc2626" lineWidth={1.6} dashed dashSize={0.1} gapSize={0.08} />;
      })}
      <Line points={[[X(Math.min(now, r.total)), 1.65, 0.1], [X(Math.min(now, r.total)), -1.5, 0.1]]} color="#0f172a" lineWidth={1.2} />
      <Label position={[X(9), -1.85, 0]} size={0.12} color="#475569">decode steps →</Label>
      <Label position={[0, 2.0, 0]} size={0.13} color="#0f172a">{`lengths: ${MISC_REQS.join(', ')} steps, 4 slots`}</Label>
      {now >= r.total && <Label position={[0, -2.25, 0]} size={0.14} color="#0f172a">{`done at step ${r.total}, mean latency ${r.meanLatency.toFixed(1)}, slot utilisation ${(r.util * 100).toFixed(0)}%`}</Label>}
    </group>
  );
}
export function MiscBatchMovie() {
  const [m, setM] = useState<Mode>('static');
  return (
    <Movie3D key={m} duration={5} camera={[0, 0.2, 9.6]} caption={() => (m === 'static' ? 'Static: the batch waits for its longest request' : 'Continuous: a freed slot takes the next request at once')}
      controls={<Pills label="Batching" opts={['static', 'continuous'] as Mode[]} value={m} set={setM} />}>
      <GanttScene mode={m} />
    </Movie3D>
  );
}

const THR = [0.9, 0.993, 0.999];
function CacheScene({ thr }: { thr: number }) {
  const t = useSceneTime();
  const res = miscCacheLookup(thr);
  const P = (v: number[]): [number, number, number] => [-3.4 + v[0] * 2.6, -1.4 + v[1] * 2.6, v[2] * 1.6];
  return (
    <group>
      <Line points={[[-3.4, -1.4, 0], [-0.6, -1.4, 0]]} color="#94a3b8" lineWidth={1.2} />
      <Line points={[[-3.4, -1.4, 0], [-3.4, 1.4, 0]]} color="#94a3b8" lineWidth={1.2} />
      <Label position={[-1.6, -1.7, 0]} size={0.11} color="#64748b">refund axis</Label>
      <Label position={[-3.55, 1.5, 0]} size={0.11} color="#64748b">shipping axis</Label>
      {MISC_CACHE.map((c, i) => (
        <group key={`cc${i}`}>
          <mesh position={P(c.v)}><boxGeometry args={[0.22, 0.22, 0.22]} /><meshStandardMaterial color="#0f766e" /></mesh>
        </group>
      ))}
      {res.map((r, i) => {
        const s = seg(t, 0.3 + i * 0.8, 1.0 + i * 0.8);
        return s > 0 ? (
          <group key={`ci${i}`}>
            <mesh position={P(r.v)}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color={r.correct ? '#16a34a' : '#dc2626'} /></mesh>
            {r.hit && <Line points={[P(r.v), P(MISC_CACHE[r.best].v)]} color={r.correct ? '#16a34a' : '#dc2626'} lineWidth={2.2} />}
            <Label position={[0.0, 1.3 - i * 0.85, 0]} size={0.13} color="#0f172a" anchorX="left">{`"${r.q}"`}</Label>
            <Label position={[0.0, 1.0 - i * 0.85, 0]} size={0.12} color={r.correct ? '#16a34a' : '#dc2626'} anchorX="left">
              {`best cos ${r.sims[r.best].toFixed(3)} → ${r.hit ? `HIT "${MISC_CACHE[r.best].q}"` : 'miss, call the LLM'}${r.correct ? '' : '  ✗'}`}
            </Label>
          </group>
        ) : null;
      })}
      <Label position={[0, -2.2, 0]} size={0.13} color="#334155">{`threshold ${thr}; cached (teal cubes): "${MISC_CACHE[0].q}", "${MISC_CACHE[1].q}"`}</Label>
    </group>
  );
}
export function MiscCacheMovie() {
  const [thr, setThr] = useState<number>(0.9);
  return (
    <Movie3D key={thr} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Similar wording, opposite intent: no threshold separates the negation'}
      controls={<Pills label="Threshold" opts={THR} value={thr} set={setThr} name={(v) => String(v)} />}>
      <CacheScene thr={thr} />
    </Movie3D>
  );
}
