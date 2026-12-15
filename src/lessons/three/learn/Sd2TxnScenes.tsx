/** Write skew companion: the page's schedule under several concurrency rules, then all 20 interleavings. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Dot, Sd2Pills, Sd2Tile } from './Sd2Kit';
import { execute, interleavings, type Mode, PAGE_SCHEDULE, type Retry, summary } from './Sd2TxnModel';

type Rule = 'snapshot' | 'ssi-whole' | 'ssi-last' | 'lock';
const RULES: Rule[] = ['snapshot', 'ssi-whole', 'ssi-last', 'lock'];
const RULE_NAME: Record<Rule, string> = { snapshot: 'repeatable read', 'ssi-whole': 'serializable + retry txn', 'ssi-last': 'serializable + retry UPDATE only', lock: 'lock a guard row' };
const run = (r: Rule) => {
  const mode: Mode = r === 'snapshot' ? 'snapshot' : r === 'lock' ? 'lock' : 'serializable';
  const retry: Retry = r === 'ssi-last' ? 'last' : 'whole';
  return execute(PAGE_SCHEDULE, mode, retry);
};
export const RULE_RESULT = Object.fromEntries(RULES.map((r) => [r, run(r).onCall])) as Record<Rule, number>;

/* ---------- 1. one schedule ---------- */
const short = (line: string) => line.replace(/^(Alice|Bob) /, '').replace('serialization failure (40001)', 'error 40001').replace(/retries whole txn: (\w+) is (on call|off) -> (\w+)/, 'retries all: $1 $2 → $3').replace('re-sends only the UPDATE: stale decision -> leaves', 're-sends UPDATE only → leaves');
function ScheduleScene({ rule }: { rule: Rule }) {
  const t = useSceneTime();
  const res = useMemo(() => run(rule), [rule]);
  const k = Math.floor(seg(t, 0.2, 5.4) * (res.log.length + 1));
  const done = k > res.log.length - 1;
  return (
    <group>
      <Label position={[-4.4, 1.85, 0]} size={0.14} color="#1d4ed8" anchorX="left">Alice</Label>
      <Label position={[-4.4, 0.45, 0]} size={0.14} color="#b45309" anchorX="left">Bob</Label>
      {res.log.slice(0, k).map((line, i) => {
        const alice = line.startsWith('Alice');
        const bad = line.includes('fails');
        return (
          <group key={`l${i}`} position={[-3.75 + i * 1.27, alice ? 1.25 : -0.15, 0]}>
            <Sd2Tile p={[0, 0, 0]} w={1.2} h={0.9} color={bad ? '#fecaca' : alice ? '#dbeafe' : '#fef3c7'} />
            <Label position={[0, 0, 0.1]} size={0.11} color="#0f172a" maxWidth={1.1}>{short(line)}</Label>
          </group>
        );
      })}
      <group position={[0, -1.45, 0]}>
        {(['A', 'B'] as const).map((w, i) => (
          <group key={w} position={[-1.2 + i * 2.4, 0, 0]}>
            <Sd2Dot p={[-0.55, 0, 0]} r={0.16} color={!done ? '#94a3b8' : res.final[w] ? '#22c55e' : '#ef4444'} />
            <Label position={[-0.3, 0, 0]} size={0.14} color="#334155" anchorX="left">{`${w === 'A' ? 'Alice' : 'Bob'}: ${!done ? '…' : res.final[w] ? 'on call' : 'off'}`}</Label>
          </group>
        ))}
      </group>
      {done && <Label position={[0, -2.1, 0]} size={0.15} color={res.onCall === 0 ? '#b91c1c' : '#15803d'}>{`clinicians on call: ${res.onCall} — invariant (≥ 1) ${res.onCall >= 1 ? 'holds' : 'broken'}`}</Label>}
    </group>
  );
}
export function Sd2ScheduleMovie({ initial = 'snapshot' as Rule }) {
  const [r, setR] = useState<Rule>(initial);
  return (
    <Movie3D key={r} duration={6} camera={[0, 0, 10.4]} caption={() => 'Both read, both go off duty: write skew'}
      controls={<Sd2Pills label="Concurrency rule" options={RULES} value={r} onChange={setR} names={(o) => RULE_NAME[o]} />}>
      <ScheduleScene rule={r} />
    </Movie3D>
  );
}

/* ---------- 2. all interleavings ---------- */
export const SUMMARY = { snapshot: summary('snapshot'), serializable: summary('serializable'), lock: summary('lock') };
function GridScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const s = SUMMARY[mode];
  const show = Math.floor(seg(t, 0.2, 4.2) * s.total);
  const all = useMemo(() => interleavings(), []);
  return (
    <group>
      {all.map((ops, i) => {
        const r = s.runs[i];
        const x = -4.18 + i * 0.44;
        return (
          <group key={`c${i}`}>
            {ops.map((o, j) => <Sd2Tile key={`o${j}`} p={[x, 1.55 - j * 0.38, 0]} w={0.34} h={0.32} color={o.who === 'A' ? '#93c5fd' : '#fcd34d'} text={o.kind[0].toUpperCase()} size={0.11} />)}
            {i < show && <Sd2Dot p={[x, -0.95, 0]} r={0.13} color={r.onCall === 0 ? '#ef4444' : r.aborted.length ? '#f59e0b' : '#22c55e'} />}
          </group>
        );
      })}
      <Label position={[0, -1.45, 0]} size={0.13} color="#475569">blue = Alice, yellow = Bob; R read, W write, C commit (top to bottom = time)</Label>
      <Label position={[0, -1.9, 0]} size={0.15} color="#0f172a">{`${s.zero} of ${s.total} schedules end with nobody on call; ${s.aborts} needed an abort + retry`}</Label>
    </group>
  );
}
export function Sd2InterleaveMovie() {
  const [m, setM] = useState<Mode>('snapshot');
  return (
    <Movie3D key={m} duration={4.6} camera={[0, 0, 10.4]} caption={() => 'Every interleaving of the two, executed'}
      controls={<Sd2Pills label="Isolation" options={['snapshot', 'serializable', 'lock'] as Mode[]} value={m} onChange={setM} names={(o) => (o === 'snapshot' ? 'repeatable read' : o === 'serializable' ? 'serializable' : 'guard lock')} />}>
      <GridScene mode={m} />
    </Movie3D>
  );
}
