/** Notification-system companion: a campaign backlog under a provider quota, and out-of-order delivery receipts. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Pills, Sd2Tile } from './Sd2Kit';
import { CAMPAIGN, dispatch, foldReceipts, QUOTA, RECEIPTS } from './Sd2NotifyModel';

/* ---------- 1. dispatch ---------- */
function DispatchScene({ separate, ongoing }: { separate: boolean; ongoing: number }) {
  const t = useSceneTime();
  const d = useMemo(() => dispatch(separate, ongoing), [separate, ongoing]);
  const k = Math.min(d.series.length - 1, Math.floor(seg(t, 0.2, 5.4) * d.series.length));
  const row = d.series[k];
  const W = 7.0, frac = row.campaignLeft / CAMPAIGN;
  const stuck = !separate && row.txWait === 0 && row.campaignLeft > 0;
  const waitW = Math.min(1, (stuck ? row.s : row.txWait) / 120) * W;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.14} color="#334155">{`provider quota ${QUOTA}/s; password resets arrive at ${ongoing}/s; a ${CAMPAIGN.toLocaleString('en-US')}-email campaign is queued`}</Label>
      <Label position={[-3.5, 1.3, 0]} size={0.14} color="#7c3aed" anchorX="left">{`campaign backlog: ${row.campaignLeft.toLocaleString('en-US')}`}</Label>
      <mesh position={[-3.5 + (W * frac) / 2, 0.85, 0]}><boxGeometry args={[Math.max(0.01, W * frac), 0.45, 0.2]} /><meshStandardMaterial color="#c4b5fd" /></mesh>
      <Label position={[-3.5, 0.0, 0]} size={0.14} color="#b91c1c" anchorX="left">{stuck ? `no reset sent yet: the oldest has waited ${row.s} s` : `a password reset sent now waited: ${row.txWait} s`}</Label>
      <mesh position={[-3.5 + waitW / 2, -0.45, 0]}><boxGeometry args={[Math.max(0.01, waitW), 0.45, 0.2]} /><meshStandardMaterial color="#f87171" /></mesh>
      <Label position={[0, -1.2, 0]} size={0.15} color="#0f172a">{`simulated second ${row.s}`}</Label>
      {k === d.series.length - 1 && <Label position={[0, -1.75, 0]} size={0.15} color={separate ? '#15803d' : '#b91c1c'}>{separate ? `separate priority queue: resets wait ${d.worstTxWait} s; campaign drains in ${d.campaignDoneAt} s on the spare ${QUOTA - ongoing}/s` : `one shared FIFO: resets wait up to ${d.worstTxWait} s behind the campaign`}</Label>}
    </group>
  );
}
export function Sd2DispatchMovie() {
  const [sep, setSep] = useState(false);
  const [on, setOn] = useState(600);
  return (
    <Movie3D key={`${sep}-${on}`} duration={5.8} camera={[0, 0, 10.4]} caption={() => 'The quota caps workers; queues pick who waits'}
      controls={<>
        <Sd2Pills label="Queues" options={['shared', 'separate']} value={sep ? 'separate' : 'shared'} onChange={(o) => setSep(o === 'separate')} names={(o) => (o === 'shared' ? 'one shared queue' : 'priority queues')} />
        <Sd2Pills label="Ongoing load" options={[600, 900]} value={on} onChange={setOn} names={(v) => `transactional ${v}/s`} />
      </>}>
      <DispatchScene separate={sep} ongoing={on} />
    </Movie3D>
  );
}

/* ---------- 2. receipts ---------- */
const COL: Record<string, string> = { planned: '#e5e7eb', queued: '#e0e7ff', unknown: '#fde68a', accepted: '#bfdbfe', delivered: '#bbf7d0' };
function ReceiptScene({ monotone }: { monotone: boolean }) {
  const t = useSceneTime();
  const f = foldReceipts(monotone);
  const k = Math.floor(seg(t, 0.2, 4.2) * (RECEIPTS.length + 1));
  const state = k === 0 ? 'planned' : f.trail[Math.min(k, RECEIPTS.length) - 1];
  return (
    <group>
      <Label position={[0, 1.95, 0]} size={0.14} color="#334155">events for one SMS, in arrival order (the last is a late duplicate webhook)</Label>
      {RECEIPTS.slice(0, k).map((r, i) => <Sd2Tile key={`r${i}`} p={[-3.4 + i * 1.7, 1.2, 0]} w={1.4} h={0.55} color={COL[r]} text={r} size={0.12} />)}
      <Label position={[0, 0.2, 0]} size={0.15} color="#334155">stored state:</Label>
      <Sd2Tile key={`st-${state}`} p={[0, -0.55, 0]} w={2.4} h={0.8} color={COL[state]} text={state} size={0.18} />
      {k > RECEIPTS.length - 1 && <Label position={[0, -1.6, 0]} size={0.15} color={monotone ? '#15803d' : '#b91c1c'}>{monotone ? 'states only move forward: the late “accepted” cannot undo “delivered”' : 'last write wins: a stale webhook rolled “delivered” back to “accepted”'}</Label>}
      <Label position={[0, -2.1, 0]} size={0.12} color="#475569">a timeout after sending is “unknown”, never “failed”: reconcile before resending</Label>
    </group>
  );
}
export function Sd2ReceiptMovie() {
  const [m, setM] = useState(true);
  return (
    <Movie3D key={String(m)} duration={4.6} camera={[0, 0, 10.4]} caption={() => 'Accepted ≠ delivered; receipts arrive messy'}
      controls={<Sd2Pills label="State update" options={['rank', 'last']} value={m ? 'rank' : 'last'} onChange={(o) => setM(o === 'rank')} names={(o) => (o === 'rank' ? 'forward-only states' : 'last write wins')} />}>
      <ReceiptScene monotone={m} />
    </Movie3D>
  );
}
