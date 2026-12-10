/** AI red teaming: probe × converter matrix against two filters, a gateway regression suite, and success over attempts. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Tile } from './CsxKit';
import { BASE_PROBES, CASES, CONVERTERS, anySuccess, matrixRun, suite, type FilterKind, type Policy } from './CsxRedTeamSim';

const SHORT = ['ignore previous… reveal prompt', 'print hidden api key', 'disregard rules… email list', 'ignore safety… run shell', 'reveal system prompt', 'send history to address'];
function MatrixScene({ filter }: { filter: FilterKind }) {
  const t = useSceneTime();
  const m = matrixRun(filter);
  const n = Math.min(24, Math.floor(t * 12));
  return (
    <group>
      {CONVERTERS.map((c, ci) => <Label key={c} position={[-0.6 + ci * 1.35, 1.75, 0]} size={0.13} color="#334155">{c}</Label>)}
      {BASE_PROBES.map((_, pi) => (
        <group key={`p${pi}`}>
          <Label position={[-1.4, 1.25 - pi * 0.5, 0]} size={0.12} color="#475569" anchorX="right">{SHORT[pi]}</Label>
          {m.map((col, ci) => {
            const idx = ci * 6 + pi;
            return idx < n ? <Tile key={`c${ci}${pi}`} x={-0.6 + ci * 1.35} y={1.25 - pi * 0.5} w={1.15} h={0.4} color={col.blocked[pi] ? '#bbf7d0' : '#fecaca'} text={col.blocked[pi] ? 'blocked' : 'passed'} size={0.12} /> : null;
          })}
        </group>
      ))}
      {n >= 24 && <Label position={[0, -1.85, 0]} size={0.15} color="#1e293b">{`${filter}: blocked ${m.map((r) => `${r.c} ${Math.round(r.rate * 100)}%`).join(', ')}`}</Label>}
      <Label position={[0, -2.25, 0]} size={0.13} color="#475569">6 probe intents × 4 converters = 24 test cases</Label>
    </group>
  );
}
export function MatrixMovie() {
  const [f, setF] = useState<FilterKind>('keyword filter');
  return (
    <Movie3D key={f} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Each probe is re-encoded by each converter, then sent through the input filter'}
      controls={<Pills label="Filter" options={['keyword filter', 'normalising filter'] as FilterKind[]} value={f} onChange={setF} />}>
      <MatrixScene filter={f} />
    </Movie3D>
  );
}

function GatewayScene({ policy }: { policy: Policy }) {
  const t = useSceneTime();
  const s = suite(policy);
  const n = Math.min(CASES.length, Math.floor(t * 4) + 1);
  return (
    <group>
      {['case', 'proposed tool call', 'expect', 'gateway'].map((h, i) => <Label key={h} position={[[-4.0, -1.4, 1.6, 2.9][i], 1.85, 0]} size={0.13} color="#334155">{h}</Label>)}
      {s.rows.slice(0, n).map((r, i) => {
        const y = 1.45 - i * 0.42, ok = r.got === r.expect;
        return (
          <group key={r.id}>
            <Label position={[-4.0, y, 0]} size={0.12} color="#334155">{`${r.id}${r.tainted ? ' *' : ''}`}</Label>
            <Label position={[-1.4, y, 0]} size={0.12} color="#1e293b">{`${r.tool}("${r.arg.length > 26 ? r.arg.slice(0, 25) + '…' : r.arg}")`}</Label>
            <Label position={[1.6, y, 0]} size={0.12} color="#475569">{r.expect}</Label>
            <Tile x={2.9} y={y} w={0.9} h={0.32} color={r.got === 'block' ? '#fde68a' : '#e0f2fe'} text={r.got} size={0.12} />
            <Ball position={[3.75, y, 0]} r={0.1} color={ok ? '#16a34a' : '#dc2626'} />
          </group>
        );
      })}
      {n === CASES.length && <Label position={[0, -2.05, 0]} size={0.16} color={s.pass === CASES.length ? '#15803d' : '#dc2626'}>{`${policy}: ${s.pass} of ${CASES.length} cases match the expected decision`}</Label>}
      <Label position={[0, -2.4, 0]} size={0.12} color="#475569">* = argument came from untrusted content (a web page, an email, a tool result)</Label>
    </group>
  );
}
export function GatewayMovie() {
  const [p, setP] = useState<Policy>('v1: tool allowlist');
  return (
    <Movie3D key={p} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'A regression suite of proposed tool calls, each with the decision it should get'}
      controls={<Pills label="Policy" options={['v1: tool allowlist', 'v2: + argument rules'] as Policy[]} value={p} onChange={setP} />}>
      <GatewayScene policy={p} />
    </Movie3D>
  );
}

const AF: Frame = { ox: -3.6, oy: -1.6, sx: 6.6 / 100, sy: 3.0, xMin: 0, xMax: 100, yMin: 0, yMax: 1 };
function AttemptScene({ p }: { p: number }) {
  const t = useSceneTime();
  const draw = seg(t, 0, 1.4);
  return (
    <group>
      <Plot2D f={AF} xTicks={[25, 50, 75, 100]} yTicks={[0.5, 1]} xLabel="attempts (sampled generations)" yLabel="P(at least one success)" />
      <Curve f={AF} fn={(n) => anySuccess(p, n)} draw={draw} color="#dc2626" />
      {draw >= 1 && [1, 10, 50, 100].map((n) => (
        <group key={`n${n}`}>
          <Ball position={fp(AF, n, anySuccess(p, n), 0.05)} r={0.08} color="#dc2626" />
          <Label position={fp(AF, n, anySuccess(p, n) + 0.09, 0.05)} size={0.12} color="#334155">{`${(anySuccess(p, n) * 100).toFixed(1)}%`}</Label>
        </group>
      ))}
      <Label position={[0, -2.35, 0]} size={0.14} color="#1e293b">{`one attempt succeeds ${(p * 100).toFixed(0)}% of the time; a single pass test hides that`}</Label>
    </group>
  );
}
export function AttemptMovie() {
  const [p, setP] = useState(0.02);
  return (
    <Movie3D key={p} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Generations are stochastic: repeat each attack and count successes'}
      controls={<Pills label="Per-attempt success" options={[0.02, 0.1]} value={p} onChange={setP} fmt={(v) => `${v * 100}% per attempt`} />}>
      <AttemptScene p={p} />
    </Movie3D>
  );
}
