/** Networking & distributed systems: request phases, load balancing, majority commit under partition, stragglers. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { JOBS, NODES, balance, partitionWrite, requestPhases, syncStep, type Link, type Mode, type Policy } from './CsxNetSim';

const PH_COL = ['#a855f7', '#3b82f6', '#16a34a', '#f97316', '#64748b'];
function PhaseScene({ link }: { link: Link }) {
  const t = useSceneTime();
  const rows = [requestPhases(link, false), requestPhases(link, true)];
  const scale = 8.4 / rows[0].total;
  return (
    <group>
      {rows.map((r, ri) => {
        let x = -4.2;
        const y = 1.1 - ri * 1.6;
        return (
          <group key={`row${ri}`}>
            <Label position={[-4.2, y + 0.5, 0]} size={0.15} color="#1e293b" anchorX="left">{`${ri === 0 ? 'cold request (new connection)' : 'warm request (kept-alive connection)'}: ${Math.round(r.total)} ms`}</Label>
            {r.phases.map((p, k) => {
              const w = p.ms * scale * seg(t, k * 0.5, k * 0.5 + 0.5);
              const cx = x + w / 2; x += p.ms * scale;
              return w > 0.04 ? <Tile key={`p${ri}-${k}`} x={cx} y={y} w={w} h={0.5} color={PH_COL[k]} text={w > 0.55 ? `${p.name} ${Math.round(p.ms)}` : undefined} textColor="#ffffff" size={0.12} /> : null;
            })}
          </group>
        );
      })}
      <Label position={[0, -1.7, 0]} size={0.14} color="#475569">{`${link}: RTT ${link === 'fibre' ? 20 : 600} ms, ${link === 'fibre' ? 10 : 100} Mbit/s, 50 KB response, 30 ms server time`}</Label>
      <Label position={[0, -2.1, 0]} size={0.14} color="#475569">each handshake costs one round trip; bandwidth only shrinks the last block</Label>
    </group>
  );
}
export function PhaseMovie() {
  const [link, setLink] = useState<Link>('fibre');
  return (
    <Movie3D key={link} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Where one HTTPS request spends its time: lookups, handshakes, then data'}
      controls={<Pills label="Link" options={['fibre', 'satellite'] as Link[]} value={link} onChange={setLink} />}>
      <PhaseScene link={link} />
    </Movie3D>
  );
}

const JOB_COL = (cost: number) => (cost > 50 ? '#dc2626' : '#3b82f6');
function BalanceScene({ policy }: { policy: Policy }) {
  const t = useSceneTime();
  const b = balance(policy);
  const now = t * 55;
  const sx = 7.6 / 220, x0 = -3.6;
  return (
    <group>
      {b.busy.map((lane, i) => (
        <group key={`b${i}`}>
          <Label position={[-4.15, 1.3 - i * 0.8, 0]} size={0.14} color="#334155">{`GPU ${i + 1}`}</Label>
          <Rule a={[x0, 1.3 - i * 0.8]} b={[x0 + 220 * sx, 1.3 - i * 0.8]} color="#e2e8f0" />
          {lane.filter((j) => j.start < now).map((j) => {
            const end = Math.min(j.end, now), w = (end - j.start) * sx;
            return <Tile key={`j${j.id}`} x={x0 + j.start * sx + w / 2} y={1.3 - i * 0.8} w={Math.max(0.02, w - 0.03)} h={0.5} color={JOB_COL(JOBS[j.id].cost)} text={w > 0.45 ? `r${j.id}` : undefined} textColor="#ffffff" size={0.12} />;
          })}
        </group>
      ))}
      <Label position={[x0, -0.85, 0]} size={0.13} color="#64748b" anchorX="left">{`t = ${Math.min(220, Math.round(now))} ms; a request arrives every 10 ms; red = long completion`}</Label>
      <Label position={[0, -1.5, 0]} size={0.17} color="#1e293b">{`${policy}: worst latency ${b.maxLatency} ms, mean ${b.meanLatency.toFixed(1)} ms`}</Label>
      <Label position={[0, -1.95, 0]} size={0.14} color="#475569">{`total time requests spent queued: ${b.totalWait} ms`}</Label>
    </group>
  );
}
export function BalanceMovie() {
  const [p, setP] = useState<Policy>('round-robin');
  return (
    <Movie3D key={p} duration={4.2} camera={[0, 0.2, 9.6]} caption={() => 'Ten requests of mixed cost routed to three backends'}
      controls={<Pills label="Policy" options={['round-robin', 'least-connections'] as Policy[]} value={p} onChange={setP} />}>
      <BalanceScene policy={p} />
    </Movie3D>
  );
}

const NODE_POS: Record<string, [number, number, number]> = { n1: [-3.2, 0.9, 0], n2: [-2.0, 1.4, 0], n3: [-2.4, -0.1, 0], n4: [1.6, 1.0, 0], n5: [2.6, 0.0, 0] };
function QuorumScene({ mode, side }: { mode: Mode; side: 'majority side' | 'minority side' }) {
  const t = useSceneTime();
  const r = partitionWrite(mode, side);
  const k = seg(t, 0.6, 1.8);
  const client = r.group[0];
  return (
    <group>
      <Rule a={[-0.2, 1.9]} b={[-0.2, -0.9]} color="#dc2626" width={3} dashed />
      <Label position={[-0.2, -1.15, 0]} size={0.13} color="#dc2626">network partition</Label>
      {NODES.map((n) => {
        const has = r.stored.includes(n) && k >= 1;
        return (
          <group key={n}>
            <Ball position={NODE_POS[n]} r={0.32} color={has ? '#16a34a' : r.group.includes(n) ? '#3b82f6' : '#94a3b8'} glow={n === client ? 0.8 : 0} label={n} />
            <Label position={[NODE_POS[n][0], NODE_POS[n][1] - 0.5, 0]} size={0.12} color="#475569">{has ? 'x = 2' : 'x = 1'}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.6, 0]} size={0.16} color={r.acked ? '#15803d' : '#dc2626'}>
        {k < 1 ? `write x = 2 sent to ${client}; group size ${r.group.length}, majority needs ${r.majority}` : r.acked ? (r.divergent ? 'acknowledged, but n4/n5 now disagree with n1-n3: conflict to repair later' : `committed on ${r.stored.length} of 5: a majority, safe`) : 'rejected: 2 of 5 cannot form a majority (unavailable, but consistent)'}
      </Label>
      <Label position={[0, -2.05, 0]} size={0.13} color="#475569">{mode === 'CP (majority)' ? 'Raft-style: commit only with a majority, so two sides can never both commit' : 'each side keeps answering; reads may be stale'}</Label>
    </group>
  );
}
export function QuorumMovie() {
  const [mode, setMode] = useState<Mode>('CP (majority)');
  const [side, setSide] = useState<'majority side' | 'minority side'>('minority side');
  return (
    <Movie3D key={mode + side} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Five replicas split by a partition; a client writes to one side'}
      controls={<><Pills label="Choice" options={['CP (majority)', 'AP (accept locally)'] as Mode[]} value={mode} onChange={setMode} /><Pills label="Client on" options={['majority side', 'minority side'] as const} value={side} onChange={setSide} /></>}>
      <QuorumScene mode={mode} side={side} />
    </Movie3D>
  );
}

function StragglerScene({ on }: { on: boolean }) {
  const t = useSceneTime();
  const s = syncStep(on);
  return (
    <group>
      <Bars values={s.ms} labels={s.ms.map((_, i) => `w${i + 1}`)} x={-0.9} y={-1.3} width={0.5} gap={0.28} maxH={2.8} scaleMax={320} colors={s.ms.map((v) => (v === s.step ? '#dc2626' : '#3b82f6'))} grow={Math.min(1, t)} fmt={(v) => `${v}`} />
      <Label position={[3.55, 1.2, 0]} size={0.16} color="#1e293b">{`step = max = ${s.step} ms`}</Label>
      <Label position={[3.55, 0.8, 0]} size={0.14} color="#475569">{`mean worker ${s.mean.toFixed(1)} ms`}</Label>
      <Label position={[3.55, 0.4, 0]} size={0.14} color="#475569">{`GPU time idle: ${(s.idle * 100).toFixed(1)}%`}</Label>
      <Label position={[-0.9, -1.95, 0]} size={0.13} color="#475569">ms per worker for one synchronous step</Label>
    </group>
  );
}
export function StragglerMovie() {
  const [on, setOn] = useState(false);
  return (
    <Movie3D key={String(on)} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'Eight data-parallel workers wait for each other every step'}
      controls={<Pills label="Workers" options={['all healthy', 'one flaky GPU']} value={on ? 'one flaky GPU' : 'all healthy'} onChange={(v) => setOn(v !== 'all healthy')} />}>
      <StragglerScene on={on} />
    </Movie3D>
  );
}
