/**
 * Getting started, computed: (1) a toy forgetting curve with and without the site's real review ladder
 * (REVIEW_INTERVALS_DAYS from ProgressContext); (2) the seven curriculum sections from sectionMeta as a 3-D staircase of
 * real page counts, with the hours left when you skip sections you already know.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { REVIEW_INTERVALS_DAYS } from '../../../contexts/ProgressContext';
import { at, Frame, Pills, Poly, type Box } from './ml1Plot';
import { MISC_SECTIONS, miscHours, miscRetention, miscReviewDays } from './MiscStartMath';

const RB: Box = { x0: -4.2, y0: -1.7, w: 5.6, h: 3.4, xr: [0, 60], yr: [0, 1] };
function RetentionScene({ on }: { on: boolean }) {
  const t = useSceneTime();
  const days = miscReviewDays(REVIEW_INTERVALS_DAYS), r = miscRetention(on ? days : []);
  const n = Math.max(2, Math.floor(seg(t, 0.2, 4.2) * r.pts.length));
  return (
    <group>
      <Frame b={RB} title="how much of a page you still recall (toy model)" xl="days since you marked it understood" />
      <Poly b={RB} xy={r.pts.slice(0, n)} color={on ? '#16a34a' : '#dc2626'} width={2.6} />
      {on && days.map((d) => (
        <group key={`rv${d}`}>
          <Line points={[at(RB, d, 0), at(RB, d, 1)]} color="#94a3b8" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
          <Label position={[at(RB, d, 0)[0], 1.95, 0]} size={0.11} color="#475569">{`d${d}`}</Label>
        </group>
      ))}
      <Label position={[3.1, 1.2, 0]} size={0.13} color="#0f172a">{on ? `reviews every ${REVIEW_INTERVALS_DAYS.join(', ')} days` : 'mark understood, never review'}</Label>
      <Label position={[3.1, 0.7, 0]} size={0.13} color="#334155">{`recall on day 60: ${on ? (r.end * 100).toFixed(1) + '%' : '≈ 0%'}`}</Label>
      <Label position={[3.1, 0.3, 0]} size={0.13} color="#334155">{`average over 60 days: ${(r.avg * 100).toFixed(1)}%`}</Label>
      <Label position={[3.1, -0.3, 0]} size={0.11} color="#64748b">R = e^(−Δt/S), S ×2.5 per review</Label>
    </group>
  );
}
export function MiscRetentionMovie() {
  const [on, setOn] = useState(true);
  return (
    <Movie3D key={String(on)} duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Each review comes later than the last, just before you would forget'}
      controls={<Pills label="Reviews" opts={['on', 'off']} value={on ? 'on' : 'off'} set={(v) => setOn(v === 'on')} name={(v) => (v === 'on' ? 'use Due for review' : 'never review')} />}>
      <RetentionScene on={on} />
    </Movie3D>
  );
}

const PRESETS: { name: string; skip: number[] }[] = [
  { name: 'start at the top', skip: [] },
  { name: 'know the math', skip: [0] },
  { name: 'LLM / agents focus', skip: [0, 1] },
];
function StairScene({ p, from }: { p: number; from: boolean }) {
  const t = useSceneTime();
  const skip = PRESETS[p].skip, h = miscHours(skip);
  return (
    <group>
      {MISC_SECTIONS.map((s, i) => {
        const g = seg(t, 0.2 + i * 0.3, 0.7 + i * 0.3), height = (s.pages / 93) * 2.6 * g + 0.02;
        const x = -3.9 + i * 1.3, sk = skip.includes(i);
        return (
          <group key={`st${i}`}>
            <mesh position={[x, -1.4 + height / 2, i * -0.15]}><boxGeometry args={[0.9, height, 0.6]} /><meshStandardMaterial color={sk ? '#e2e8f0' : s.color} transparent opacity={sk ? 0.5 : 1} /></mesh>
            {g > 0.9 && <Label position={[x, -1.25 + height, 0.4]} size={0.13} color="#0f172a">{String(s.pages)}</Label>}
            <Label position={[x, -1.65, 0.4]} size={0.12} color="#0f172a">{`${i + 1}`}</Label>
            <Label position={[x, -1.95 - (i % 2) * 0.28, 0.4]} size={0.11} color="#475569">{s.label}</Label>
          </group>
        );
      })}
      {from && <Label position={[0, 1.95, 0]} size={0.14} color="#0f172a">{`${h.pages} pages to read: about ${Math.round(h.lo)} to ${Math.round(h.hi)} hours at 15-25 min a page`}</Label>}
    </group>
  );
}
export function MiscStairMovie({ start = 0, showHours = true }: { start?: number; showHours?: boolean }) {
  const [p, setP] = useState<number>(start);
  return (
    <Movie3D key={p} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Seven sections in reading order; bar height = pages in the section'}
      controls={<Pills label="Your start" opts={[0, 1, 2] as number[]} value={p} set={setP} name={(v) => PRESETS[v].name} />}>
      <StairScene p={p} from={showHours} />
    </Movie3D>
  );
}
