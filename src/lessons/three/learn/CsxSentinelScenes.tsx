/** Agent failure sentinels: loop / ping-pong detection on real signatures, the victory guard, and repetition entropy. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { H_THRESHOLD, TEXTS, TRACES, repEntropy, sentinel, victoryValid, type Text, type TraceName } from './CsxSentinelSim';

const SIG_COL = ['#3b82f6', '#f59e0b', '#a855f7', '#16a34a', '#ec4899', '#0891b2'];
function TraceScene({ name }: { name: TraceName }) {
  const t = useSceneTime();
  const tr = TRACES[name];
  const s = sentinel(tr);
  const n = Math.min(tr.length, Math.floor(t * 2) + 1);
  const uniq = [...new Set(s.sigs)];
  const stop = s.turn > 0 ? s.turn : tr.length + 1;
  return (
    <group>
      {['turn', 'tool call', 'signature', 'exit'].map((h, i) => <Label key={h} position={[[-4.2, -1.9, 1.3, 2.7][i], 1.9, 0]} size={0.13} color="#334155">{h}</Label>)}
      {tr.slice(0, n).map((c, i) => {
        const y = 1.45 - i * 0.48, halted = i + 1 > stop;
        const arg = Object.values(c.params).join(', ');
        return (
          <group key={`r${i}`}>
            <Label position={[-4.2, y, 0]} size={0.13} color={halted ? '#cbd5e1' : '#334155'}>{String(i + 1)}</Label>
            <Label position={[-1.9, y, 0]} size={0.12} color={halted ? '#cbd5e1' : '#1e293b'}>{`${c.tool}(${arg})`}</Label>
            <Tile x={1.3} y={y} w={1.6} h={0.34} color={halted ? '#f1f5f9' : SIG_COL[uniq.indexOf(s.sigs[i]) % SIG_COL.length]} text={s.sigs[i]} textColor={halted ? '#94a3b8' : '#ffffff'} size={0.11} />
            <Ball position={[2.7, y, 0]} r={0.11} color={halted ? '#e2e8f0' : c.exit === 0 ? '#16a34a' : '#dc2626'} />
            <Label position={[3.05, y, 0]} size={0.12} color="#475569" anchorX="left">{halted ? 'halted' : String(c.exit)}</Label>
          </group>
        );
      })}
      {s.turn > 0 && n >= s.turn && <Rule a={[-4.5, 1.45 - (s.turn - 1) * 0.48 - 0.24]} b={[4.0, 1.45 - (s.turn - 1) * 0.48 - 0.24]} color="#dc2626" width={3} />}
      {n === tr.length && <Label position={[0, -1.85, 0]} size={0.16} color={s.turn > 0 ? '#dc2626' : '#15803d'}>{s.turn > 0 ? `alert at turn ${s.turn}: ${s.kind}` : 'no alert: repeated test runs are separated by different edits'}</Label>}
      <Label position={[0, -2.3, 0]} size={0.12} color="#475569">signature = hash(tool | JSON with sorted keys), first 12 hex chars</Label>
    </group>
  );
}
export function TraceMovie() {
  const [n, setN] = useState<TraceName>('death spiral');
  return (
    <Movie3D key={n} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'The sentinel hashes each tool call and checks the window after every turn'}
      controls={<Pills label="Trace" options={['death spiral', 'ping-pong', 'healthy'] as TraceName[]} value={n} onChange={setN} />}>
      <TraceScene name={n} />
    </Movie3D>
  );
}

const CLAIMS = [3500, 4500, 5500, 6500];
function VictoryScene({ at }: { at: number }) {
  const t = useSceneTime();
  const tr = TRACES.healthy;
  const v = victoryValid(tr, at);
  const sx = 7.6 / 7000, x0 = -3.8;
  const shown = Math.min(tr.length, Math.floor(t * 4) + 1);
  return (
    <group>
      <Rule a={[x0, 0.2]} b={[x0 + 7000 * sx, 0.2]} color="#94a3b8" />
      {tr.slice(0, shown).map((c, i) => {
        const x = x0 + c.tMs * sx, isTest = c.tool === 'run_pytest', isEdit = c.tool === 'edit_file';
        return (
          <group key={`c${i}`}>
            <Ball position={[x, 0.2, 0]} r={0.16} color={isTest ? (c.exit === 0 ? '#16a34a' : '#dc2626') : isEdit ? '#f59e0b' : '#94a3b8'} />
            <Label position={[x, i % 2 ? -0.25 : 0.65, 0]} size={0.12} color="#334155">{isTest ? `test exit ${c.exit}` : isEdit ? 'edit' : 'read'}</Label>
            <Label position={[x, -0.6, 0]} size={0.11} color="#94a3b8">{`${c.tMs / 1000}s`}</Label>
          </group>
        );
      })}
      <Rule a={[x0 + at * sx, 1.4]} b={[x0 + at * sx, -0.9]} color="#7c3aed" width={3} dashed />
      <Label position={[x0 + at * sx, 1.6, 0]} size={0.13} color="#7c3aed">"all tests pass, done"</Label>
      <Label position={[0, -1.5, 0]} size={0.17} color={v.valid ? '#15803d' : '#dc2626'}>{`claim at ${at / 1000}s → ${v.valid ? 'accepted' : 'rejected'}: ${v.reason}`}</Label>
      <Label position={[0, -1.95, 0]} size={0.12} color="#475569">needs a test-runner span, after the last edit, with exit code 0</Label>
    </group>
  );
}
export function VictoryMovie() {
  const [at, setAt] = useState(3500);
  return (
    <Movie3D key={at} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'The agent claims victory; the guard checks the trace before COMPLETED is allowed'}
      controls={<Pills label="Claim time" options={CLAIMS} value={at} onChange={setAt} fmt={(v) => `claim at ${v / 1000}s`} />}>
      <VictoryScene at={at} />
    </Movie3D>
  );
}

function EntropyScene({ text }: { text: Text }) {
  const t = useSceneTime();
  const e = repEntropy(TEXTS[text]);
  const caught = e.H <= H_THRESHOLD;
  return (
    <group>
      <Bars values={e.top.map((x) => x[1])} labels={e.top.map((_, i) => `#${i + 1}`)} x={-1.6} y={-1.2} width={0.55} gap={0.3} maxH={2.6} scaleMax={10} colors={caught ? '#dc2626' : '#3b82f6'} grow={Math.min(1, t * 1.4)} fmt={(v) => `${v}×`} />
      <Label position={[-1.6, -1.85, 0]} size={0.12} color="#475569">counts of the 6 most frequent 4-grams</Label>
      <group position={[2.5, 1.3, 0]}>
        <Label position={[0, 0, 0]} size={0.14} color="#1e293b">{`${TEXTS[text].length} tokens, ${e.total} 4-grams`}</Label>
        <Label position={[0, -0.38, 0]} size={0.14} color="#1e293b">{`${e.distinct} distinct`}</Label>
        <Label position={[0, -0.85, 0]} size={0.17} color={caught ? '#dc2626' : '#15803d'}>{`H = ${e.H.toFixed(2)} bits`}</Label>
        <Label position={[0, -1.25, 0]} size={0.13} color="#475569">{`threshold ≤ ${H_THRESHOLD} → ${caught ? 'cancel stream' : 'not flagged'}`}</Label>
      </group>
      <Label position={[0, -2.3, 0]} size={0.12} color="#475569">{`"${TEXTS[text].slice(0, 12).join(' ')} …"`}</Label>
    </group>
  );
}
export function EntropyMovie() {
  const [x, setX] = useState<Text>('normal reasoning');
  return (
    <Movie3D key={x} duration={1.2} camera={[0, 0.2, 9.6]} caption={() => 'Repetition entropy over 4-grams of the reasoning stream'}
      controls={<Pills label="Reasoning text" options={['normal reasoning', '10-token loop', '4-token stutter'] as Text[]} value={x} onChange={setX} />}>
      <EntropyScene text={x} />
    </Movie3D>
  );
}
