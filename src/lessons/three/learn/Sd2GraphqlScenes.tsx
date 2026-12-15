/** GraphQL companion: the resolver tree behind one request, its backend calls, and batch result alignment. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Sd2Dot, Sd2Pills, Sd2Tile, Sd2Wire } from './Sd2Kit';
import { ALIGN_KEYS, ALTERNATING, backendCalls, batchResult, BACKEND_ROWS, DISTINCT, type Strategy } from './Sd2GraphqlModel';

const OWNER_COL = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#fb923c', '#22d3ee', '#a3e635', '#f87171', '#94a3b8'];

/* ---------- 1. resolver tree + backend calls ---------- */
function TreeScene({ s, distinct }: { s: Strategy; distinct: boolean }) {
  const t = useSceneTime();
  const ids = distinct ? DISTINCT : ALTERNATING;
  const calls = useMemo(() => backendCalls(ids, s), [ids, s]);
  const root: Vec3 = [-3.3, 1.7, 0];
  const order = (i: number): Vec3 => [-4.1 + i * 0.5, 0.55, 0];
  const db: Vec3 = [2.9, -1.2, 0];
  const per = 4.6 / calls.length;
  const k = Math.floor(seg(t, 0.4, 5.0) * calls.length);
  const inFlight = calls[Math.min(k, calls.length - 1)];
  const phase = (seg(t, 0.4, 5.0) * calls.length) % 1;
  return (
    <group>
      <Sd2Tile p={root} w={1.9} h={0.45} color="#e0e7ff" text="orders(first: 10)" size={0.12} />
      {ids.map((id, i) => (
        <group key={`o${i}`}>
          <Sd2Wire a={[root[0], root[1] - 0.25, 0]} b={order(i)} color="#cbd5e1" width={1.5} />
          <Sd2Tile p={order(i)} w={0.4} h={0.35} color="#f1f5f9" text={`#${i + 1}`} size={0.11} />
          <Sd2Wire a={order(i)} b={[order(i)[0], -0.45, 0]} color="#cbd5e1" width={1.5} />
          <Sd2Dot p={[order(i)[0], -0.55, 0]} r={0.13} color={OWNER_COL[id - 1]} />
          <Label position={[order(i)[0], -0.9, 0]} size={0.11} color="#334155">{`u${id}`}</Label>
        </group>
      ))}
      <Label position={[-1.6, -1.35, 0]} size={0.12} color="#475569">owner resolver runs once per order</Label>
      <Sd2Tile p={db} w={1.8} h={0.8} color="#fef3c7" text="owner service / DB" size={0.13} />
      {k < calls.length && <Sd2Dot p={[db[0] - 2.2 + phase * 1.4, db[1] + 1.6 - phase * 1.3, 0.2]} r={0.1} color="#c2410c" />}
      {k < calls.length && <Label position={[2.9, 0.9, 0]} size={0.13} color="#9a3412">{inFlight.what}</Label>}
      <Label position={[2.9, 1.45, 0]} size={0.16} color="#0f172a">{`backend calls: ${Math.min(k, calls.length)}${k >= calls.length ? ' (done)' : ''}`}</Label>
      <Label position={[2.9, -2.5, 0]} size={0.11} color="#475569">one square = one backend call</Label>
      {calls.slice(0, k).map((c, i) => <mesh key={`c${i}`} position={[1.6 + (i % 11) * per * 0.55, -2.15, 0]}><boxGeometry args={[0.18, 0.18, 0.1]} /><meshStandardMaterial color={c.keys.length > 1 ? '#16a34a' : '#c2410c'} /></mesh>)}
    </group>
  );
}
export function Sd2ResolverMovie() {
  const [s, setS] = useState<Strategy>('naive');
  const [d, setD] = useState(false);
  return (
    <Movie3D key={`${s}-${d}`} duration={5.4} camera={[0, 0, 10.4]} caption={() => 'One request, a resolver tree, real calls'}
      controls={<>
        <Sd2Pills label="Owner loading" options={['naive', 'memo', 'batch'] as Strategy[]} value={s} onChange={setS} names={(o) => (o === 'naive' ? 'one call per order' : o === 'memo' ? 'request-scoped memo' : 'DataLoader batch')} />
        <Sd2Pills label="Owners" options={['two', 'ten']} value={d ? 'ten' : 'two'} onChange={(o) => setD(o === 'ten')} names={(o) => (o === 'two' ? 'owners alternate 1,2' : '10 distinct owners')} />
      </>}>
      <TreeScene s={s} distinct={d} />
    </Movie3D>
  );
}

/* ---------- 2. batch alignment ---------- */
function AlignScene({ byKey }: { byKey: boolean }) {
  const t = useSceneTime();
  const res = batchResult(byKey);
  const show = Math.floor(seg(t, 0.5, 3.0) * res.length);
  const want = batchResult(true);
  return (
    <group>
      <Label position={[-3.0, 1.9, 0]} size={0.14} color="#334155">requested keys (in order)</Label>
      {ALIGN_KEYS.map((k, i) => <Sd2Tile key={`k${i}`} p={[-3.0, 1.3 - i * 0.7, 0]} w={1.2} h={0.5} color="#e0e7ff" text={`owner ${k}`} size={0.13} />)}
      <Label position={[0, 1.9, 0]} size={0.14} color="#334155">backend rows (DB order)</Label>
      {BACKEND_ROWS.map((r, i) => <Sd2Tile key={`b${i}`} p={[0, 1.3 - i * 0.7, 0]} w={1.4} h={0.5} color="#fef3c7" text={`id ${r.id}: ${r.name}`} size={0.13} />)}
      <Label position={[3.0, 1.9, 0]} size={0.14} color="#334155">results returned</Label>
      {res.slice(0, show).map((v, i) => {
        const right = v === want[i];
        return <Sd2Tile key={`r${i}`} p={[3.0, 1.3 - i * 0.7, 0]} w={1.4} h={0.5} color={right ? '#bbf7d0' : '#fecaca'} text={v ?? 'null'} size={0.13} />;
      })}
      {show === res.length && <Label position={[0, -1.9, 0]} size={0.15} color={byKey ? '#15803d' : '#b91c1c'}>{byKey ? 'mapped by key: repeated key 2 and missing key 99 land in the right places' : `zipped in DB order: ${res.filter((v, i) => v !== want[i]).length} of 4 results belong to the wrong order`}</Label>}
    </group>
  );
}
export function Sd2AlignMovie() {
  const [b, setB] = useState(false);
  return (
    <Movie3D key={String(b)} duration={3.4} camera={[0, 0, 10.4]} caption={() => 'One result per key, in key order'}
      controls={<Sd2Pills label="Batch result" options={['zip', 'key']} value={b ? 'key' : 'zip'} onChange={(o) => setB(o === 'key')} names={(o) => (o === 'zip' ? 'zip rows in DB order' : 'map rows by id')} />}>
      <AlignScene byKey={b} />
    </Movie3D>
  );
}
