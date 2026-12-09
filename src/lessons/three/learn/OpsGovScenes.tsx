/** Scenes for lc-legal-licensing-and-governance: licence gate with inheritance, SISA deletion cost, hash-chained audit log. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Graph, type GNode } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { MODELS, buildChain, deletionCost, tampered, verdict, verifyChain } from './OpsGovSim';

/* ---------- 1. licence gate ---------- */
const POS: Record<string, [number, number, number]> = {
  'Qwen2.5-7B': [-3.2, 1.3, 0], 'Llama-3.1-8B': [0, 1.3, 0], 'research-base': [3.2, 1.3, 0],
  'support-ft (Qwen)': [-3.2, -0.6, 0], 'sql-ft (Llama)': [0, -0.6, 0], 'merge (Qwen + research)': [3.2, -0.6, 0],
};
function LicScene({ inherit }: { inherit: boolean }) {
  const t = useSceneTime();
  const k = Math.floor(seg(t, 0.3, 3.5) * MODELS.length + 0.001);
  const shown = MODELS.slice(0, k);
  const nodes: GNode[] = MODELS.map((m, i) => ({ id: m.id, pos: POS[m.id], label: String(i + 1), color: i < k ? (verdict(m.id, inherit).ok ? '#16a34a' : '#dc2626') : '#94a3b8' }));
  return (
    <group>
      <Graph nodes={nodes} edges={MODELS.flatMap((m) => m.parents.map((p) => ({ a: p, b: m.id, directed: true })))} nodeR={0.28} />
      {MODELS.map((m) => {
        const v = verdict(m.id, inherit);
        const on = shown.includes(m);
        return (
          <group key={m.id}>
            <Label position={[POS[m.id][0], POS[m.id][1] + 0.48, 0]} size={0.13} color="#334155">{m.id}</Label>
            {on && <Label position={[POS[m.id][0], POS[m.id][1] - 0.5, 0]} size={0.12} color={v.ok ? '#15803d' : '#dc2626'}>{`${v.licence} → ${v.ok ? 'approved' : 'legal review'}`}</Label>}
          </group>
        );
      })}
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">{inherit ? 'derivatives inherit the most restrictive licence of every ancestor' : 'checking only the tag the uploader wrote on each repo'}</Label>
    </group>
  );
}
export function LicenceMovie() {
  const [i, setI] = useState(true);
  return (
    <Movie3D key={String(i)} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'A CI gate checks every model against an allow-list: Apache-2.0, MIT, BSD-3'}
      controls={<Pills label="Check" options={[false, true]} value={i} onChange={setI} fmt={(v) => (v ? 'with lineage' : 'tag only')} />}>
      <LicScene inherit={i} />
    </Movie3D>
  );
}

/* ---------- 2. deletion cost with shards ---------- */
const SH = [1, 4, 16, 64];
function DelScene({ batched }: { batched: boolean }) {
  const t = useSceneTime();
  const vals = SH.map((s) => (batched ? deletionCost(s).retrained : deletionCost(s).perRequest) / 1000);
  return (
    <group>
      <Bars values={vals} labels={SH.map((s) => `${s} shard${s > 1 ? 's' : ''}`)} x={0} y={-1.8} width={1.0} gap={0.9} maxH={3.3} scaleMax={1000}
        colors="#7c3aed" grow={seg(t, 0.2, 1.6)} fmt={(v) => `${v.toFixed(v < 100 ? 1 : 0)}k records`} />
      <Label position={[0, 2.0, 0]} size={0.14} color="#475569">{batched ? '30 erasure requests batched into one monthly retrain: every touched shard retrains' : 'one erasure request, handled immediately: only its shard retrains'}</Label>
    </group>
  );
}
export function DeletionMovie() {
  const [b, setB] = useState(false);
  return (
    <Movie3D key={String(b)} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'SISA: train one model per data shard, so erasing a record retrains one shard (1,000,000 records)'}
      controls={<Pills label="Requests" options={[false, true]} value={b} onChange={setB} fmt={(v) => (v ? '30 per month' : 'one request')} />}>
      <DelScene batched={b} />
    </Movie3D>
  );
}

/* ---------- 3. hash-chained audit log ---------- */
type Mode = 'intact' | 'edit' | 'edit + rehash';
function ChainScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const log = mode === 'intact' ? buildChain() : tampered(mode === 'edit + rehash');
  const bad = verifyChain(log);
  const k = Math.floor(seg(t, 0.3, 3.5) * log.length + 0.001);
  return (
    <group>
      {log.map((e, i) => {
        const y = 1.4 - i * 0.85;
        const checked = i < k;
        const broken = bad >= 0 && i >= bad;
        return (
          <group key={`e${i}`}>
            <mesh position={[0, y, -0.05]}><boxGeometry args={[8.4, 0.68, 0.05]} /><meshStandardMaterial color={checked ? (broken ? '#fee2e2' : '#dcfce7') : '#f1f5f9'} /></mesh>
            <Label position={[-4.0, y + 0.12, 0]} size={0.13} color="#334155" anchorX="left">{`${i}. ${e.actor}: ${e.action}`}</Label>
            <Label position={[-4.0, y - 0.17, 0]} size={0.12} color="#64748b" anchorX="left">{`prev ${e.prev}   hash ${e.hash}`}</Label>
            {checked && <Label position={[4.0, y, 0]} size={0.14} color={broken ? '#dc2626' : '#15803d'} anchorX="right">{broken ? (i === bad ? 'mismatch' : 'unverifiable') : 'ok'}</Label>}
          </group>
        );
      })}
      <Label position={[0, -2.15, 0]} size={0.14} color={bad >= 0 ? '#dc2626' : '#15803d'}>{bad >= 0 ? `verify(): tampered at entry ${bad}` : 'verify(): intact'}</Label>
    </group>
  );
}
export function ChainMovie() {
  const [m, setM] = useState<Mode>('edit');
  return (
    <Movie3D key={m} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Each entry stores the previous entry’s hash (toy 32-bit hash; production uses SHA-256)'}
      controls={<Pills label="History" options={['intact', 'edit', 'edit + rehash'] as const} value={m} onChange={setM} />}>
      <ChainScene mode={m} />
    </Movie3D>
  );
}
