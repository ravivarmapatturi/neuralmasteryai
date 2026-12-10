/** Linux & Git tooling: a real pipeline, real Git object ids, merge vs rebase, and bisect. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { bisect, history, pipeline, twoCommits, type Integrate } from './CsxToolSim';

const shortLine = (l: string) => (l.startsWith('step') ? l.split(' ').slice(0, 2).join(' ') : l.split(' ')[0]);
function PipeScene() {
  const t = useSceneTime();
  const st = pipeline();
  return (
    <group>
      {st.map((s, k) => {
        const x = -3.9 + k * 1.56, on = seg(t, k * 0.7, k * 0.7 + 0.6);
        if (on <= 0) return null;
        return (
          <group key={`st${k}`}>
            <Label position={[x, 1.95, 0]} size={0.12} color="#1e293b">{s.cmd}</Label>
            {s.out.map((v, i) => (
              <Tile key={`v${k}-${i}`} x={x} y={1.5 - i * 0.34} w={1.36} h={0.28} color={v.includes('nan') ? '#fecaca' : k === st.length - 1 ? '#bbf7d0' : '#e0e7ff'} text={k <= 1 ? shortLine(v) : v} size={0.11} z={0} />
            ))}
            <Label position={[x, -2.05, 0]} size={0.13} color="#475569">{`${s.out.length} lines`}</Label>
            {k > 0 && <Label position={[x - 0.78, 1.95, 0]} size={0.14} color="#a855f7">|</Label>}
          </group>
        );
      })}
    </group>
  );
}
export function PipeMovie() {
  return (
    <Movie3D duration={4.6} camera={[0, 0.2, 9.6]} caption={() => 'cat train.log | grep loss | awk | grep -v nan | sort -n | head -3, stage by stage'}>
      <PipeScene />
    </Movie3D>
  );
}

function GitScene({ both }: { both: boolean }) {
  const t = useSceneTime();
  const { c1, c2 } = twoCommits();
  const show2 = both ? seg(t, 0.8, 1.6) : 0;
  const col = (x: number, c: typeof c1, on: number, label: string) => on > 0 && (
    <group key={label} scale={on}>
      <Ball position={[x, 1.5, 0]} r={0.28} color="#7c3aed" />
      <Label position={[x, 1.98, 0]} size={0.13} color="#5b21b6">{`${label} ${c.commit} "${c.msg}"`}</Label>
      <Tile x={x} y={0.6} w={1.5} h={0.38} color="#dbeafe" text={`tree ${c.tree}`} size={0.12} />
      <Rule a={[x, 1.22]} b={[x, 0.8]} color="#7c3aed" />
    </group>
  );
  const blobX = { a: -3.3, shared: -0.4, b: 2.6 };
  return (
    <group>
      {col(-2.0, c1, 1, 'commit')}
      {col(1.4, c2, show2, 'commit')}
      {show2 > 0.9 && <Arrow from={[0.95, 1.5, 0]} to={[-1.6, 1.5, 0]} color="#94a3b8" width={2} head={0.16} />}
      {show2 > 0.9 && <Label position={[-0.3, 1.25, 0]} size={0.12} color="#64748b">parent</Label>}
      <Tile x={blobX.a} y={-0.9} w={1.9} h={0.62} color="#fef3c7" text={`blob ${c1.blobs[0].id}`} size={0.12} />
      <Label position={[blobX.a, -1.45, 0]} size={0.12} color="#475569">{`train.py: ${c1.blobs[0].body}`}</Label>
      <Tile x={blobX.shared} y={-0.9} w={1.9} h={0.62} color={show2 > 0.9 ? '#bbf7d0' : '#fef3c7'} text={`blob ${c1.blobs[1].id}`} size={0.12} />
      <Label position={[blobX.shared, -1.45, 0]} size={0.12} color="#475569">{`config.yaml: ${c1.blobs[1].body}`}</Label>
      <Rule a={[-2.0, 0.4]} b={[blobX.a, -0.6]} /><Rule a={[-2.0, 0.4]} b={[blobX.shared, -0.6]} />
      {show2 > 0.9 && (
        <group>
          <Tile x={blobX.b} y={-0.9} w={1.9} h={0.62} color="#fef3c7" text={`blob ${c2.blobs[0].id}`} size={0.12} />
          <Label position={[blobX.b, -1.45, 0]} size={0.12} color="#475569">{`train.py: ${c2.blobs[0].body}`}</Label>
          <Rule a={[1.4, 0.4]} b={[blobX.b, -0.6]} /><Rule a={[1.4, 0.4]} b={[blobX.shared, -0.6]} color="#16a34a" width={3} />
          <Label position={[0, -2.1, 0]} size={0.14} color="#15803d">{`config.yaml unchanged → same blob ${c1.blobs[1].id}, stored once`}</Label>
        </group>
      )}
      {!both && <Label position={[0, -2.1, 0]} size={0.14} color="#475569">blob id = SHA-1 of "blob &lt;size&gt;\0&lt;content&gt;", exactly as git hash-object</Label>}
    </group>
  );
}
export function GitObjectsMovie() {
  const [both, setBoth] = useState(false);
  return (
    <Movie3D key={String(both)} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Commits point at trees, trees point at content-addressed blobs'}
      controls={<Pills label="History" options={['one commit', 'two commits']} value={both ? 'two commits' : 'one commit'} onChange={(v) => setBoth(v === 'two commits')} />}>
      <GitScene both={both} />
    </Movie3D>
  );
}

function HistoryScene({ how }: { how: Integrate }) {
  const t = useSceneTime();
  const h = history(how);
  const k = seg(t, 0.6, 1.6);
  const mainX = [-3.6, -2.1, -0.6];
  return (
    <group>
      <Label position={[-4.4, 1.0, 0]} size={0.13} color="#2563eb" anchorX="left">main</Label>
      {h.main.map((id, i) => (
        <group key={`m${id}`}>
          <Ball position={[mainX[i], 0.6, 0]} r={0.24} color="#2563eb" />
          <Label position={[mainX[i], 0.15, 0]} size={0.12} color="#334155">{id}</Label>
          {i > 0 && <Rule a={[mainX[i - 1] + 0.25, 0.6]} b={[mainX[i] - 0.25, 0.6]} color="#2563eb" />}
        </group>
      ))}
      {h.oldFeature.map((id, i) => (
        <group key={`o${id}`}>
          <Ball position={[-2.1 + i * 1.5, -1.0, 0]} r={0.22} color={how === 'rebase' && k >= 1 ? '#cbd5e1' : '#ea580c'} />
          <Label position={[-2.1 + i * 1.5, -1.45, 0]} size={0.12} color="#334155">{`F${i + 1} ${id}`}</Label>
        </group>
      ))}
      <Rule a={[-3.5, 0.45]} b={[-2.3, -0.9]} color="#ea580c" />
      <Rule a={[-1.85, -1.0]} b={[-0.85, -1.0]} color="#ea580c" />
      {how === 'merge' && k >= 1 && (
        <group>
          <Ball position={[1.2, 0.6, 0]} r={0.27} color="#16a34a" />
          <Label position={[1.2, 0.15, 0]} size={0.12} color="#15803d">{`M ${h.extra[0]}`}</Label>
          <Rule a={[-0.35, 0.6]} b={[0.95, 0.6]} color="#16a34a" /><Rule a={[-0.4, -0.95]} b={[1.0, 0.4]} color="#16a34a" />
          <Label position={[0.6, -2.0, 0]} size={0.14} color="#475569">merge commit with two parents; F1 and F2 keep their ids</Label>
        </group>
      )}
      {how === 'rebase' && k >= 1 && h.feature.map((id, i) => (
        <group key={`r${id}`}>
          <Ball position={[0.9 + i * 1.5, 0.6, 0]} r={0.22} color="#ea580c" />
          <Label position={[0.9 + i * 1.5, 0.15, 0]} size={0.12} color="#9a3412">{`F${i + 1}' ${id}`}</Label>
          <Rule a={[(i === 0 ? -0.6 : 0.9) + 0.25, 0.6]} b={[0.9 + i * 1.5 - 0.25, 0.6]} color="#ea580c" />
        </group>
      ))}
      {how === 'rebase' && k >= 1 && <Label position={[0.6, -2.0, 0]} size={0.14} color="#475569">same changes, new parent → new ids; old F1/F2 must be force-pushed away</Label>}
    </group>
  );
}
export function HistoryMovie() {
  const [how, setHow] = useState<Integrate>('merge');
  return (
    <Movie3D key={how} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Bring a feature branch up to date with main: merge or rebase'}
      controls={<Pills label="Integrate" options={['merge', 'rebase'] as Integrate[]} value={how} onChange={setHow} />}>
      <HistoryScene how={how} />
    </Movie3D>
  );
}

function BisectScene({ bad }: { bad: number }) {
  const t = useSceneTime();
  const b = bisect(bad);
  const n = Math.min(b.probes.length, Math.floor(t * 1.4));
  const last = n > 0 ? b.probes[n - 1] : undefined;
  const lo = !last ? 0 : last.isBad ? last.lo : last.at;
  const hi = !last ? 49 : last.isBad ? last.at : last.hi;
  const x = (i: number) => -4.3 + i * 0.175;
  return (
    <group>
      {Array.from({ length: 50 }, (_, i) => (
        <Tile key={`c${i}`} x={x(i)} y={1.2} w={0.15} h={0.5} color={i <= lo ? '#86efac' : i >= hi ? '#fca5a5' : '#e2e8f0'} />
      ))}
      <Label position={[x(0), 1.7, 0]} size={0.12} color="#15803d">v1.2.0 good</Label>
      <Label position={[x(49), 1.7, 0]} size={0.12} color="#dc2626">HEAD bad</Label>
      {b.probes.slice(0, n).map((p, k) => (
        <group key={`p${k}`}>
          <Ball position={[x(p.at), 0.6 - k * 0.38, 0]} r={0.11} color={p.isBad ? '#dc2626' : '#16a34a'} />
          <Label position={[x(p.at) + 0.2, 0.6 - k * 0.38, 0]} size={0.12} color="#334155" anchorX="left">{`test #${p.at}: ${p.isBad ? 'bad' : 'good'}`}</Label>
        </group>
      ))}
      {n === b.probes.length && <Label position={[0, -2.15, 0]} size={0.16} color="#1e293b">{`first bad commit #${b.found} after ${b.probes.length} tests (log2 50 ≈ 5.6)`}</Label>}
    </group>
  );
}
export function BisectMovie() {
  const [bad, setBad] = useState(37);
  return (
    <Movie3D key={bad} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'git bisect halves the suspect range of 50 commits with each test'}
      controls={<Pills label="Culprit" options={[37, 12]} value={bad} onChange={setBad} fmt={(v) => `culprit #${v}`} />}>
      <BisectScene bad={bad} />
    </Movie3D>
  );
}
