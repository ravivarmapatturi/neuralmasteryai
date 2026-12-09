/** Coordination: majority quorums under a split, saga compensation, and retry amplification through layers. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { SAGA, majority, retryAmplification, sagaRun, sideCanCommit } from './Sd1Sim';

const SPLITS = ['5 nodes: 3 | 2', '5 nodes: 4 | 1', '4 nodes: 2 | 2'] as const;
type Split = (typeof SPLITS)[number];
const parse = (s: Split) => { const n = Number(s[0]); const [l, r] = s.split(': ')[1].split(' | ').map(Number); return { n, l, r }; };
function QuorumScene({ split }: { split: Split }) {
  const t = useSceneTime();
  const { n, l, r } = parse(split);
  const cut = seg(t, 0.3, 0.9);
  const side = (count: number, x0: number, key: string) => Array.from({ length: count }, (_, i) => (
    <Ball key={`${key}${i}`} position={[x0 + (i % 2) * 0.8, 1.0 - Math.floor(i / 2) * 0.8, 0]} r={0.28} color={sideCanCommit(count, n) ? '#16a34a' : '#94a3b8'} />
  ));
  return (
    <group>
      {side(l, -2.9, 'l')}
      {side(r, 2.1, 'r')}
      <mesh position={[0, 0.3, 0]} scale={[1, cut, 1]}><boxGeometry args={[0.07, 2.6, 0.1]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[-2.5, -1.2, 0]} size={0.15} color="#334155">{`${l} of ${n}: ${sideCanCommit(l, n) ? 'can elect a leader and commit' : 'cannot commit'}`}</Label>
      <Label position={[2.5, -1.2, 0]} size={0.15} color="#334155">{`${r} of ${n}: ${sideCanCommit(r, n) ? 'can elect a leader and commit' : 'cannot commit'}`}</Label>
      <Label position={[0, -1.85, 0]} size={0.16} color="#475569">{`majority of ${n} = ${majority(n)}; two majorities always overlap, so at most one side commits`}</Label>
    </group>
  );
}
export function QuorumMovie() {
  const [s, setS] = useState<Split>('5 nodes: 3 | 2');
  return (
    <Movie3D key={s} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'Consensus commits only with a majority: split the cluster and see who can still write'}
      controls={<Pills label="Split" options={[...SPLITS]} value={s} onChange={setS} />}>
      <QuorumScene split={s} />
    </Movie3D>
  );
}

const FAILS = ['no failure', 'charge fails', 'ticket fails'] as const;
type Fail = (typeof FAILS)[number];
function SagaScene({ fail }: { fail: Fail }) {
  const t = useSceneTime();
  const log = sagaRun(fail === 'no failure' ? null : fail === 'charge fails' ? 1 : 2);
  const k = Math.min(log.length, Math.floor(t * 1.6) + 1);
  const col = { do: '#16a34a', fail: '#dc2626', undo: '#f59e0b' } as const;
  return (
    <group>
      {log.slice(0, k).map((e, i) => (
        <group key={`e${i}`}>
          <Ball position={[-3.9 + i * 1.75, 0.5, 0]} r={0.26} color={col[e.kind]} label={String(i + 1)} />
          <Label position={[-3.9 + i * 1.75, -0.1, 0]} size={0.13} color="#334155">{e.step}</Label>
          <Label position={[-3.9 + i * 1.75, -0.42, 0]} size={0.12} color={col[e.kind]}>{e.kind === 'do' ? 'done' : e.kind === 'fail' ? 'failed' : 'compensate'}</Label>
        </group>
      ))}
      <Label position={[0, 1.6, 0]} size={0.15} color="#334155">{`forward steps: ${SAGA.join(' → ')}`}</Label>
      {k >= log.length && <Label position={[0, -1.6, 0]} size={0.15} color="#475569">{fail === 'no failure' ? 'all local transactions committed' : 'completed steps are undone in reverse order by new transactions (a refund, not an erase)'}</Label>}
    </group>
  );
}
export function SagaMovie() {
  const [f, setF] = useState<Fail>('ticket fails');
  return (
    <Movie3D key={f} duration={3.6} camera={[0, 0.2, 9.6]} caption={() => 'A saga is a chain of local transactions, each with a compensating action'}
      controls={<Pills label="Failure" options={[...FAILS]} value={f} onChange={setF} />}>
      <SagaScene fail={f} />
    </Movie3D>
  );
}

function RetryScene({ attempts }: { attempts: number }) {
  const t = useSceneTime();
  const vals = [1, 2, 3, 4].map((d) => retryAmplification(attempts, d));
  return (
    <group>
      <Bars values={vals} labels={['1 layer', '2 layers', '3 layers', '4 layers']} x={0} y={-1.5} width={0.9} gap={0.7} maxH={3.0} scaleMax={81} colors={vals.map((v) => (v > 10 ? '#ef4444' : '#f59e0b'))} grow={Math.min(1, t)} fmt={(v) => `${v}×`} />
      <Label position={[0, -2.15, 0]} size={0.14} color="#475569">{`calls reaching the bottom service per user request when every layer tries ${attempts} times`}</Label>
    </group>
  );
}
export function RetryMovie() {
  const [a, setA] = useState(3);
  return (
    <Movie3D key={a} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'Retries at every layer multiply: attempts^depth'}
      controls={<Pills label="Attempts per layer" options={[2, 3]} value={a} onChange={setA} fmt={(v) => `${v} attempts`} />}>
      <RetryScene attempts={a} />
    </Movie3D>
  );
}
