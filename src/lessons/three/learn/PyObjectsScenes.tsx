/**
 * Python names and objects in 3D: name tags on the left, objects as blocks in "memory" on the right, references as
 * real arrows (kit/arch.tsx). Each scene animates one rule: binding, aliasing + mutation, copying, rebinding an
 * immutable object, and shallow vs deep copies of a nested list.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';

const NAME = '#fde68a', LIST = '#bfdbfe', INT = '#bbf7d0', HOT = '#fb923c', REF = '#2563eb', INK = '#0f172a';

function Tag({ p, name, hot }: { p: Vec3; name: string; hot?: boolean }) {
  return (
    <group position={p}>
      <RoundedBox args={[0.9, 0.5, 0.18]} radius={0.08}><meshStandardMaterial color={hot ? HOT : NAME} /></RoundedBox>
      <Label position={[0, 0, 0.12]} size={0.2} color={INK}>{name}</Label>
    </group>
  );
}
function Obj({ p, kind, value, hot, w = 2.0 }: { p: Vec3; kind: string; value: string; hot?: boolean; w?: number }) {
  return (
    <group position={p}>
      <RoundedBox args={[w, 0.8, 0.3]} radius={0.1}><meshStandardMaterial color={hot ? HOT : kind.startsWith('int') ? INT : LIST} /></RoundedBox>
      <Label position={[0, 0.2, 0.17]} size={0.11} color="#475569">{kind}</Label>
      <Label position={[0, -0.1, 0.17]} size={0.19} color={INK}>{value}</Label>
    </group>
  );
}
const ref = (from: Vec3, to: Vec3, on = true, color = REF) => on && <Arrow from={[from[0] + 0.47, from[1], 0]} to={[to[0], to[1], 0]} color={color} bend={0.25 * Math.sign(to[1] - from[1] || 1)} width={2.4} head={0.12} />;
const Code = ({ lines, k }: { lines: string[]; k: number }) => (
  <group position={[-4.6, 2.05, 0]}>
    {lines.map((l, i) => <Label key={i} position={[i * 0, -i * 0.3, 0]} size={0.15} color={i < k ? INK : '#cbd5e1'} anchorX="left">{`>>> ${l}`}</Label>)}
  </group>
);

/* 1. binding + aliasing + mutation */
function AliasScene() {
  const t = useSceneTime();
  const s1 = seg(t, 0.3, 1.2), s2 = seg(t, 1.6, 2.4), s3 = seg(t, 2.8, 3.6);
  const A: Vec3 = [-3.2, 0.6, 0], B: Vec3 = [-3.2, -0.6, 0], L: Vec3 = [1.6, 0, 0];
  return (
    <group>
      <Code lines={['a = [1, 2, 3]', 'b = a', 'b.append(4)']} k={s3 > 0 ? 3 : s2 > 0 ? 2 : s1 > 0 ? 1 : 0} />
      {s1 > 0 && <Tag p={A} name="a" hot={s1 < 1} />}
      {s1 > 0 && <Obj p={[L[0] + 1.0, L[1], 0]} kind="list (mutable)" value={s3 > 0.5 ? '[1, 2, 3, 4]' : '[1, 2, 3]'} hot={s3 > 0 && s3 < 1} />}
      {ref(A, [L[0], L[1] + 0.15, 0], s1 > 0.5)}
      {s2 > 0 && <Tag p={B} name="b" hot={s2 < 1} />}
      {ref(B, [L[0], L[1] - 0.15, 0], s2 > 0.5)}
      <Label position={[0, -1.85, 0]} size={0.15} color={INK}>{s3 > 0.5 ? 'one list, two names: a sees the 4 too' : s2 > 0.5 ? 'b = a binds a second name to the SAME list: nothing is copied' : 'an assignment binds a name to an object'}</Label>
    </group>
  );
}
/* 2. copy, is vs == */
function CopyScene() {
  const t = useSceneTime();
  const s1 = seg(t, 0.4, 1.4), s2 = seg(t, 1.8, 2.8);
  const A: Vec3 = [-3.2, 0.7, 0], C: Vec3 = [-3.2, -0.7, 0];
  return (
    <group>
      <Code lines={['c = a.copy()', 'a is c, a == c']} k={s2 > 0 ? 2 : s1 > 0 ? 1 : 0} />
      <Tag p={A} name="a" />
      <Obj p={[2.6, 0.7, 0]} kind="list #1" value="[1, 2, 3, 4]" />
      {ref(A, [1.6, 0.7, 0])}
      {s1 > 0 && <Tag p={C} name="c" hot={s1 < 1} />}
      {s1 > 0 && <Obj p={[2.6, -0.7, 0]} kind="list #2 (new)" value="[1, 2, 3, 4]" hot={s1 < 1} />}
      {ref(C, [1.6, -0.7, 0], s1 > 0.5)}
      {s2 > 0 && <Label position={[0, -1.75, 0]} size={0.16} color={INK}>{'a is c → False (two objects)     a == c → True (equal values)'}</Label>}
    </group>
  );
}
/* 3. immutable int: += rebinds */
function RebindScene() {
  const t = useSceneTime();
  const s1 = seg(t, 0.3, 1.2), s2 = seg(t, 1.6, 2.6);
  const X: Vec3 = [-3.2, 0.6, 0], Y: Vec3 = [-3.2, -0.6, 0];
  return (
    <group>
      <Code lines={['x = 5;  y = x', 'x += 1']} k={s2 > 0 ? 2 : s1 > 0 ? 1 : 0} />
      {s1 > 0 && <><Tag p={X} name="x" /><Tag p={Y} name="y" /><Obj p={[2.0, -0.3, 0]} kind="int (immutable)" value="5" w={1.4} /></>}
      {ref(X, [1.3, s2 > 0.5 ? -0.15 : -0.15, 0], s1 > 0.5 && s2 <= 0.5)}
      {ref(Y, [1.3, -0.45, 0], s1 > 0.5)}
      {s2 > 0.3 && <Obj p={[2.0, 1.2, 0]} kind="int (new)" value="6" w={1.4} hot={s2 < 1} />}
      {ref(X, [1.3, 1.2, 0], s2 > 0.5, '#dc2626')}
      <Label position={[0, -1.85, 0]} size={0.15} color={INK}>{s2 > 0.5 ? 'an int cannot change: x += 1 makes a new object 6 and moves only x' : 'x and y name the same int 5'}</Label>
    </group>
  );
}
/* 4. shallow vs deep copy of a nested list */
function NestedScene({ deep }: { deep: boolean }) {
  const t = useSceneTime();
  const s1 = seg(t, 0.3, 1.2), s2 = seg(t, 1.6, 2.6);
  const G: Vec3 = [-3.6, 0.9, 0], G2: Vec3 = [-3.6, -1.0, 0];
  const hit = s2 > 0.5;
  return (
    <group>
      <Code lines={[deep ? 'g2 = copy.deepcopy(grid)' : 'g2 = grid.copy()', 'g2[0][0] = 9']} k={s2 > 0 ? 2 : s1 > 0 ? 1 : 0} />
      <Tag p={G} name="grid" />
      <Obj p={[-1.2, 0.9, 0]} kind="outer list" value="[ •, • ]" w={1.5} />
      {ref(G, [-1.95, 0.9, 0])}
      <Obj p={[2.6, 1.1, 0]} kind="inner A" value={hit && !deep ? '[9, 0]' : '[0, 0]'} w={1.5} hot={hit && !deep} />
      <Obj p={[2.6, 0.05, 0]} kind="inner B" value="[0, 0]" w={1.5} />
      <Arrow from={[-0.45, 1.0, 0]} to={[1.85, 1.1, 0]} color={REF} width={2} head={0.1} />
      <Arrow from={[-0.45, 0.8, 0]} to={[1.85, 0.1, 0]} color={REF} width={2} head={0.1} />
      {s1 > 0 && <><Tag p={G2} name="g2" /><Obj p={[-1.2, -1.0, 0]} kind="outer (copy)" value="[ •, • ]" w={1.5} />{ref(G2, [-1.95, -1.0, 0], s1 > 0.5)}</>}
      {s1 > 0.5 && !deep && <><Arrow from={[-0.45, -0.9, 0]} to={[1.85, 0.95, 0]} color="#7c3aed" width={2} head={0.1} /><Arrow from={[-0.45, -1.1, 0]} to={[1.85, -0.05, 0]} color="#7c3aed" width={2} head={0.1} /></>}
      {s1 > 0.5 && deep && <><Obj p={[2.6, -1.0, 0]} kind="new inner A" value={hit ? '[9, 0]' : '[0, 0]'} w={1.5} hot={hit} /><Obj p={[2.6, -2.0, 0]} kind="new inner B" value="[0, 0]" w={1.5} /><Arrow from={[-0.45, -0.9, 0]} to={[1.85, -1.0, 0]} color="#7c3aed" width={2} head={0.1} /><Arrow from={[-0.45, -1.1, 0]} to={[1.85, -1.95, 0]} color="#7c3aed" width={2} head={0.1} /></>}
      <Label position={[0.3, -2.55, 0]} size={0.14} color={INK}>{deep ? 'deep copy: new inner lists too, grid is untouched' : 'shallow copy: new outer list, SAME inner lists, so grid[0][0] becomes 9'}</Label>
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 10.2]} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const AliasMovie = () => mv(<AliasScene />, 4.2, 'Names are tags on objects');
export const CopyMovie = () => mv(<CopyScene />, 3.4, 'A copy is a new object');
export const RebindMovie = () => mv(<RebindScene />, 3.2, 'Immutable: change means a new object');
export function NestedMovie() {
  const [deep, setDeep] = useState(false);
  return mv(<NestedScene deep={deep} />, 3.2, deep ? 'Deep copy: everything is new' : 'Shallow copy: inner lists shared',
    <div className="lsn-pills" role="group" aria-label="Copy"><button type="button" aria-pressed={!deep} onClick={() => setDeep(false)}>shallow copy</button><button type="button" aria-pressed={deep} onClick={() => setDeep(true)}>deep copy</button></div>, String(deep));
}
