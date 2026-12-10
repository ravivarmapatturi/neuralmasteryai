/** OS & concurrency: a real GIL scheduler, a lost-update race, and an LRU cache walk. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball } from '../mech';
import { Label } from '../parts';
import { Pills, Tile } from './CsxKit';
import { cacheWalk, race, schedule, type Executor, type Slot, type Walk, type Workload } from './CsxOsSim';

const SLOT_COL: Record<Slot, string> = { cpu: '#3b82f6', io: '#f59e0b', ready: '#e2e8f0', start: '#a855f7', done: '#f8fafc' };
const SLOT_TXT: Record<Slot, string> = { cpu: 'run', io: 'wait', ready: '', start: 'boot', done: '' };

function ScheduleScene({ w, ex }: { w: Workload; ex: Executor }) {
  const t = useSceneTime();
  const s = schedule(w, ex);
  const cell = 0.45, x0 = -3.5;
  const shown = Math.min(s.makespan, Math.floor(t * 4));
  return (
    <group>
      {s.lanes.map((lane, i) => (
        <group key={`lane${i}`}>
          <Label position={[-4.1, 1.5 - i * 0.62, 0]} size={0.14} color="#334155">{ex === '4 threads' ? `T${i + 1}` : `P${i + 1}`}</Label>
          {lane.slice(0, shown).map((sl, k) => (
            <Tile key={`s${i}-${k}`} x={x0 + k * cell} y={1.5 - i * 0.62} w={cell * 0.9} h={0.48} color={SLOT_COL[sl]} text={SLOT_TXT[sl] || undefined} size={0.11} textColor={sl === 'cpu' || sl === 'start' ? '#ffffff' : '#0f172a'} />
          ))}
        </group>
      ))}
      <Label position={[-0.2, -1.05, 0]} size={0.14} color="#475569">{`slot ${shown}/${s.makespan}: blue runs, amber waits on I/O, grey waits for the ${ex === '4 threads' ? 'GIL' : 'core'}`}</Label>
      <Label position={[0, -1.55, 0]} size={0.17} color="#1e293b">{`${w}, ${ex}: ${s.makespan} slots vs ${s.serial} run one after another  →  ${s.speedup.toFixed(2)}x`}</Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">{ex === '4 threads' ? 'one GIL: only one thread runs bytecode per slot; it is released while waiting' : 'each process has its own interpreter and GIL, after 1 boot slot'}</Label>
    </group>
  );
}
export function ScheduleMovie() {
  const [w, setW] = useState<Workload>('CPU-bound');
  const [ex, setEx] = useState<Executor>('4 threads');
  return (
    <Movie3D key={w + ex} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Four workers scheduled slot by slot under the GIL or as separate processes'}
      controls={<><Pills label="Workload" options={['CPU-bound', 'I/O-bound'] as Workload[]} value={w} onChange={setW} /><Pills label="Executor" options={['4 threads', '4 processes'] as Executor[]} value={ex} onChange={setEx} /></>}>
      <ScheduleScene w={w} ex={ex} />
    </Movie3D>
  );
}

function RaceScene({ locked }: { locked: boolean }) {
  const t = useSceneTime();
  const r = race(locked);
  const n = Math.min(r.trace.length, Math.floor(t * 3.2));
  const cur = n > 0 ? r.trace[n - 1] : undefined;
  const counter = cur ? cur.counter : 0;
  const x = (k: number) => -4.2 + k * 0.48;
  return (
    <group>
      <Label position={[-4.4, 1.55, 0]} size={0.14} color="#2563eb" anchorX="left">thread A</Label>
      <Label position={[-4.4, 0.25, 0]} size={0.14} color="#ea580c" anchorX="left">thread B</Label>
      {r.trace.slice(0, n).map((e, k) => (
        <group key={`op${k}`}>
          <Ball position={[x(k), e.id === 'A' ? 1.1 : -0.2, 0]} r={0.17} color={e.op === 'store' ? (e.id === 'A' ? '#1d4ed8' : '#c2410c') : e.id === 'A' ? '#93c5fd' : '#fdba74'} glow={k === n - 1 ? 1 : 0} />
          <Label position={[x(k), e.id === 'A' ? 0.72 : -0.58, 0]} size={0.11} color="#475569">{e.op}</Label>
          {e.op === 'store' && <Label position={[x(k), e.id === 'A' ? 1.42 : 0.12, 0]} size={0.11} color="#0f172a">{`=${e.counter}`}</Label>}
        </group>
      ))}
      <Tile x={0} y={-1.35} w={2.6} h={0.55} color="#fef3c7" text={`shared counter = ${counter}`} size={0.17} />
      <Label position={[0, -2.0, 0]} size={0.15} color={n === r.trace.length && r.final !== r.expected ? '#dc2626' : '#15803d'}>
        {n === r.trace.length ? `final ${r.final}, expected ${r.expected}: ${r.final === r.expected ? 'no updates lost' : `${r.expected - r.final} increments lost`}` : 'each += is load, add, store'}
      </Label>
      <Label position={[0, -2.4, 0]} size={0.13} color="#475569">{locked ? 'lock held across load-add-store: the other thread waits' : 'OS switches threads every 2 micro-ops'}</Label>
    </group>
  );
}
export function RaceMovie() {
  const [locked, setLocked] = useState(false);
  return (
    <Movie3D key={String(locked)} duration={6.2} camera={[0, 0.2, 9.6]} caption={() => 'Two threads share one counter; each adds 1 three times'}
      controls={<Pills label="Protection" options={['no lock', 'with lock']} value={locked ? 'with lock' : 'no lock'} onChange={(v) => setLocked(v === 'with lock')} />}>
      <RaceScene locked={locked} />
    </Movie3D>
  );
}

function CacheScene({ walk }: { walk: Walk }) {
  const t = useSceneTime();
  const c = cacheWalk(walk);
  const n = Math.min(64, Math.floor(t * 14));
  const cell = 0.42, x0 = -3.9, y0 = 1.6;
  const state = new Map<string, boolean>();
  c.order.slice(0, n).forEach(([r, col], k) => state.set(`${r}-${col}`, c.hits[k]));
  const h = c.hits.slice(0, n).filter(Boolean).length;
  return (
    <group>
      {Array.from({ length: 64 }, (_, k) => {
        const r = Math.floor(k / 8), col = k % 8, st = state.get(`${r}-${col}`);
        return <Tile key={`m${k}`} x={x0 + col * cell + (col >= 4 ? 0.08 : 0)} y={y0 - r * cell} w={cell * 0.9} h={cell * 0.9} color={st === undefined ? '#f1f5f9' : st ? '#86efac' : '#fca5a5'} />;
      })}
      <Label position={[-2.4, -1.95, 0]} size={0.13} color="#475569">8x8 floats, row-major; a gap marks each 4-float cache line</Label>
      <group position={[0.6, 1.4, 0]}>
        <Label position={[0, 0, 0]} size={0.16} color="#1e293b" anchorX="left">{`walk ${walk}`}</Label>
        <Label position={[0, -0.45, 0]} size={0.15} color="#15803d" anchorX="left">{`hits so far: ${h}`}</Label>
        <Label position={[0, -0.85, 0]} size={0.15} color="#dc2626" anchorX="left">{`misses so far: ${n - h}`}</Label>
        <Label position={[0, -1.45, 0]} size={0.14} color="#475569" anchorX="left">{`cache: 4 lines, LRU; hit ${1} ns, miss ${100} ns`}</Label>
        {n === 64 && <Label position={[0, -1.95, 0]} size={0.16} color="#1e293b" anchorX="left">{`total ≈ ${c.ns.toLocaleString('en-US')} ns (${c.h} hits, ${c.m} misses)`}</Label>}
      </group>
    </group>
  );
}
export function CacheMovie() {
  const [walk, setWalk] = useState<Walk>('row by row');
  return (
    <Movie3D key={walk} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'The same 64 reads, in memory order or striding across rows'}
      controls={<Pills label="Access order" options={['row by row', 'column by column'] as Walk[]} value={walk} onChange={setWalk} />}>
      <CacheScene walk={walk} />
    </Movie3D>
  );
}
