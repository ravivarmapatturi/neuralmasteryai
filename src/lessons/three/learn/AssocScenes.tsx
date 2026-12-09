/** Association rules companion: basket grid with rule metrics, a real Apriori lattice, and an FP-tree built basket by basket. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { CrossMark, Label } from '../parts';
import { Pills, Seg, Title } from './ml2Plot';
import { BASKETS, FP, ITEMS, LEVELS, MINSUP, RULES } from './assocMath';

const ICOL: Record<string, string> = { bread: '#d97706', milk: '#2563eb', butter: '#eab308', beer: '#9333ea', chips: '#dc2626' };

function RuleScene({ k }: { k: number }) {
  const r = RULES[k];
  const hasX = (b: string[]) => r.x.every((i) => b.includes(i));
  const hasXY = (b: string[]) => hasX(b) && r.y.every((i) => b.includes(i));
  return (
    <group>
      {BASKETS.map((b, j) => (
        <group key={`b${j}`} position={[-3.9 + j * 0.62, 0, 0]}>
          <mesh position={[0, 0.25, -0.1]}><boxGeometry args={[0.5, 2.9, 0.04]} /><meshStandardMaterial color={hasXY(b) ? '#bbf7d0' : hasX(b) ? '#fde68a' : '#f1f5f9'} /></mesh>
          {ITEMS.map((it, i) => (b.includes(it) ? <mesh key={`i${i}`} position={[0, 1.4 - i * 0.55, 0]}><sphereGeometry args={[0.14, 14, 12]} /><meshStandardMaterial color={ICOL[it]} /></mesh> : null))}
          <Label position={[0, -1.4, 0]} size={0.12} color="#475569">{`#${j + 1}`}</Label>
        </group>
      ))}
      {ITEMS.map((it, i) => <Label key={`n${i}`} position={[2.55, 1.4 - i * 0.55, 0]} size={0.13} color={ICOL[it]} anchorX="left">{it}</Label>)}
      <Title y={2.15}>{`rule {${r.x.join(', ')}} → {${r.y.join(', ')}}: yellow = has X (${r.nx}), green = has X and Y (${r.nxy})`}</Title>
      <Label position={[-1.0, -1.95, 0]} size={0.14} color="#0f172a">{`support ${r.support.toFixed(2)}   confidence ${r.confidence.toFixed(2)}   lift ${r.lift.toFixed(2)}`}</Label>
      <Label position={[-1.0, -2.35, 0]} size={0.12} color={r.lift > 1 ? '#16a34a' : '#dc2626'}>{r.lift > 1 ? 'lift > 1: Y is more likely when X is in the basket' : 'lift < 1: high confidence only because Y is common anyway'}</Label>
    </group>
  );
}
export function RuleMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Ten baskets, five items: every metric is a count over these columns'}
      controls={<Pills value={k} options={[0, 1, 2, 3]} set={setK} label="Rule" fmt={(v) => `${RULES[v].x.join('+')}→${RULES[v].y.join('+')}`} />}>
      <RuleScene k={k} />
    </Movie3D>
  );
}

function AprioriScene() {
  const t = useSceneTime();
  const shownLv = Math.min(LEVELS.length, 1 + Math.floor(t / 1.6));
  return (
    <group>
      {LEVELS.slice(0, shownLv).map((lv, L) => {
        const y = 1.5 - L * 1.45; const n = lv.sets.length; const w = Math.min(0.9, 8.6 / n);
        return (
          <group key={`L${L}`}>
            <Label position={[-4.5, y + 0.45, 0]} size={0.12} color="#475569" anchorX="left">{`size ${L + 1}`}</Label>
            {lv.sets.map((x, i) => {
              const px = (i - (n - 1) / 2) * w;
              const col = x.pruned === 'apriori' ? '#e2e8f0' : x.pruned ? '#fecaca' : '#bbf7d0';
              return (
                <group key={`s${L}-${i}`} position={[px, y, 0]}>
                  <mesh position={[0, 0, -0.05]}><boxGeometry args={[w * 0.92, 0.62, 0.05]} /><meshStandardMaterial color={col} /></mesh>
                  {x.s.map((it, m) => <mesh key={`d${m}`} position={[(m - (x.s.length - 1) / 2) * 0.16, 0.12, 0]}><sphereGeometry args={[0.065, 12, 10]} /><meshStandardMaterial color={ICOL[it]} /></mesh>)}
                  <Label position={[0, -0.16, 0]} size={0.12} color="#0f172a">{x.pruned === 'apriori' ? 'skip' : `${x.c}`}</Label>
                  {x.pruned === 'apriori' && <CrossMark position={[0, 0, 0.05]} scale={0.5} />}
                </group>
              );
            })}
          </group>
        );
      })}
      <Title y={2.2}>{`min support count ${MINSUP}: green = frequent, red = counted but too rare, grey = never counted`}</Title>
    </group>
  );
}
export function AprioriMovie() {
  return (
    <Movie3D duration={LEVELS.length * 1.6 + 0.6} camera={[0, 0.2, 9.6]} caption={() => 'Apriori, level by level: a set can only be frequent if all its subsets are'}>
      <AprioriScene />
    </Movie3D>
  );
}

/** simple tidy layout for the FP-tree */
const xs = new Map<number, number>();
let leaf = 0;
(function place(id: number) {
  const n = FP.nodes[id];
  if (!n.kids.length) { xs.set(id, leaf++); return; }
  n.kids.forEach(place);
  xs.set(id, n.kids.reduce((s, k) => s + xs.get(k)!, 0) / n.kids.length);
})(0);
const LEAVES = leaf;
const pos = (id: number): [number, number, number] => [-3.6 + (xs.get(id)! / Math.max(1, LEAVES - 1)) * 7.2, 1.7 - FP.nodes[id].depth * 0.85, 0];

function FpScene() {
  const t = useSceneTime();
  const k = Math.min(FP.steps.length - 1, Math.floor(t / 0.7));
  const counts = FP.steps[k];
  return (
    <group>
      {FP.nodes.map((n) => (n.id === 0 || counts[n.id] === 0 ? null : <Seg key={`e${n.id}`} a={pos(n.parent)} b={pos(n.id)} color="#94a3b8" w={1.5} />))}
      {FP.nodes.map((n) => (n.id !== 0 && counts[n.id] === 0 ? null : (
        <group key={`n${n.id}`} position={pos(n.id)}>
          <mesh><sphereGeometry args={[n.id === 0 ? 0.12 : 0.16, 16, 12]} /><meshStandardMaterial color={n.id === 0 ? '#334155' : ICOL[n.item]} /></mesh>
          <Label position={[0.25, 0, 0]} size={0.12} color="#0f172a" anchorX="left">{n.id === 0 ? 'root' : `${n.item}:${counts[n.id]}`}</Label>
        </group>
      )))}
      <Title y={2.2}>{`inserted basket ${k + 1} of ${BASKETS.length}: {${BASKETS[k].join(', ')}}`}</Title>
      <Label position={[0, -2.45, 0]} size={0.12} color="#475569">items sorted by frequency (milk 7, bread 6, butter 6, beer 4, chips 4): shared prefixes share nodes</Label>
    </group>
  );
}
export function FpMovie() {
  return (
    <Movie3D duration={FP.steps.length * 0.7 + 0.6} camera={[0, 0.2, 9.6]} caption={() => 'FP-Growth compresses all baskets into one prefix tree in two passes over the data'}>
      <FpScene />
    </Movie3D>
  );
}
