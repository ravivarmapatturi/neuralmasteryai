/** Context and instruction design: compaction across 12 turns, the map-not-manual skeleton, cache breakpoints. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label } from '../mech';
import { CACHE_CASES, contextAt, RAW_BYTES, SAMPLE, SKEL_BYTES, SKELETON, TURNS, WINDOW_SIZE } from './InstructionDesignSim';

export { CACHE_CASES, COMPACT_12, CUM, NAIVE_12, RAW_BYTES, REDUCTION, SKEL_BYTES } from './InstructionDesignSim';

/* ---------- 1. naive vs compacted, turn by turn ---------- */
function TurnsScene({ compacted }: { compacted: boolean }) {
  const t = useSceneTime();
  const n = Math.floor(seg(t, 0.2, 4.2) * TURNS);
  const H = 3.6 / WINDOW_SIZE, y0 = -1.9;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const v = contextAt(i + 1, compacted), h = v * H;
        return (
          <group key={i} position={[-3.8 + i * 0.62, y0, 0]}>
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.42, h, 0.25]} /><meshStandardMaterial color={v / WINDOW_SIZE > 0.6 ? '#dc2626' : compacted ? '#16a34a' : '#f59e0b'} /></mesh>
            <Label position={[0, -0.25, 0]} size={0.11} color="#64748b">{`${i + 1}`}</Label>
          </group>
        );
      })}
      <mesh position={[-0.4, y0 + 0.6 * WINDOW_SIZE * H, 0.15]}><boxGeometry args={[7.4, 0.02, 0.02]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[3.3, y0 + 0.6 * WINDOW_SIZE * H + 0.18, 0]} size={0.12} color="#b91c1c">60% of a 128K window</Label>
      <Label position={[-1.2, 2.05, 0]} size={0.14} color="#0f172a">{n ? `turn ${n}: ${contextAt(n, compacted).toLocaleString('en-US')} tokens (${((contextAt(n, compacted) / WINDOW_SIZE) * 100).toFixed(0)}% of window)` : 'turn 0'}</Label>
    </group>
  );
}
export function TurnsMovie() {
  const [c, setC] = useState(false);
  return (
    <Movie3D key={String(c)} duration={4.6} camera={[0, 0.2, 9.6]} caption={() => (c ? 'System + tools + 2.4K state file + last 3 turns at 3.2K each' : 'System 3.5K + tools 2.2K + every raw turn at 8.5K')}
      controls={<div className="lsn-pills" role="group" aria-label="History">{[['accumulate', false], ['compact to state', true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={c === v} onClick={() => setC(v as boolean)}>{String(l)}</button>)}</div>}>
      <TurnsScene compacted={c} />
    </Movie3D>
  );
}

/* ---------- 2. map, not manual ---------- */
function MapScene({ map }: { map: boolean }) {
  const t = useSceneTime();
  const text = map ? SKELETON : SAMPLE;
  const lines = text.split('\n');
  const show = Math.floor(seg(t, 0.2, 1.6) * lines.length);
  return (
    <group>
      <Label position={[-4.5, 0.1, 0]} size={map ? 0.12 : 0.11} color="#1f2937" anchorX="left" maxWidth={6.2}>{lines.slice(0, show).slice(0, map ? 99 : 20).join('\n') + (!map && show > 20 ? '\n…' : '')}</Label>
      <Bars values={[RAW_BYTES, SKEL_BYTES]} labels={['file', 'map']} x={3.4} y={-1.9} width={0.6} gap={0.4} maxH={3.0} scaleMax={RAW_BYTES} colors={['#94a3b8', '#16a34a']} grow={seg(t, 0.4, 1.8)} fmt={(v) => `${v} B`} />
    </group>
  );
}
export function MapMovie() {
  const [map, setMap] = useState(true);
  return (
    <Movie3D key={String(map)} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => (map ? 'The map: class names, signatures and docstrings only' : 'The whole file: loops and local variables the agent rarely needs')}
      controls={<div className="lsn-pills" role="group" aria-label="View">{[['whole file', false], ['map', true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={map === v} onClick={() => setMap(v as boolean)}>{String(l)}</button>)}</div>}>
      <MapScene map={map} />
    </Movie3D>
  );
}

/* ---------- 3. cache breakpoints ---------- */
function CacheScene() {
  const t = useSceneTime();
  const g = seg(t, 0.2, 1.4);
  return (
    <group>
      <Bars values={CACHE_CASES.map((c) => c.billed / c.sent)} labels={CACHE_CASES.map((c) => c.name)} x={0} y={-1.8} width={1.0} gap={1.1} maxH={3.3} scaleMax={1} colors={['#f59e0b', '#16a34a', '#dc2626']} grow={g} fmt={(v) => `${(v * 100).toFixed(0)}% billed`} />
      <Label position={[0, 2.05, 0]} size={0.14} color="#334155">15 calls, cache hits at 10%; a breakpoint needs at least 1,024 tokens</Label>
    </group>
  );
}
export function CacheMovie() {
  return (
    <Movie3D duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Too short to cache, cached, and broken by one changing timestamp'}>
      <CacheScene />
    </Movie3D>
  );
}
