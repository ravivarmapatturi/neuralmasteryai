/** Scenes for lc-cloud-computing: IAM evaluation, serverless vs always-on cost, spot training with checkpoints. */
import { useMemo, useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame, type Vec3 } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { POLICIES, REQUESTS, breakEvenPerDay, evaluate, instanceMonthly, lambdaMonthly, spotRun } from './OpsCloudSim';

/* ---------- 1. IAM ---------- */
function IamScene({ p }: { p: 'least' | 'broad' }) {
  const t = useSceneTime();
  const k = Math.floor(seg(t, 0.3, 3.8) * REQUESTS.length + 0.001);
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color="#334155">{p === 'least' ? 'Allow s3:GetObject, s3:ListBucket on my-ml-bucket/datasets/fraud/*' : 'Allow s3:* on *'}</Label>
      {REQUESTS.map((q, i) => {
        const y = 1.2 - i * 0.75;
        const res = evaluate(POLICIES[p], q.action, q.resource);
        const on = i < k;
        const want = i < 2;
        return (
          <group key={q.short}>
            <Label position={[-4.3, y, 0]} size={0.14} color="#334155" anchorX="left">{`${q.action}  (${q.short})`}</Label>
            {on && <Ball position={[1.4, y, 0]} r={0.15} color={res === 'allow' ? (want ? '#16a34a' : '#dc2626') : '#64748b'} />}
            {on && <Label position={[1.75, y, 0]} size={0.14} color={res === 'allow' && !want ? '#dc2626' : '#334155'} anchorX="left">{res === 'allow' && !want ? 'allow  ← not needed by training' : res}</Label>}
          </group>
        );
      })}
      <Label position={[0, -2.3, 0]} size={0.13} color="#475569">default is deny; an Allow must match both action and resource; an explicit Deny always wins</Label>
    </group>
  );
}
export function IamMovie() {
  const [p, setP] = useState<'least' | 'broad'>('least');
  return (
    <Movie3D key={p} duration={4.2} camera={[0, 0.2, 9.6]} caption={() => 'A training job’s role is evaluated against every S3 call it makes'}
      controls={<Pills label="Policy" options={['least', 'broad'] as const} value={p} onChange={setP} fmt={(v) => (v === 'least' ? 'least privilege' : 's3:* on *')} />}>
      <IamScene p={p} />
    </Movie3D>
  );
}

/* ---------- 2. cost crossover (x = log10 requests per day) ---------- */
const CF: Frame = { ox: -3.6, oy: -1.7, sx: 7 / 4, sy: 3.3 / 300, xMin: 3, xMax: 7, yMax: 300 };
function CostScene() {
  const t = useSceneTime();
  const draw = seg(t, 0.2, 2.5);
  const be = Math.log10(breakEvenPerDay());
  return (
    <group>
      <Plot2D f={CF} xTicks={[4, 5, 6, 7]} yTicks={[100, 200, 300]} xLabel="log10(requests per day)" yLabel="$ per month" />
      <Curve f={CF} fn={(x) => lambdaMonthly(10 ** x)} draw={draw} color="#7c3aed" />
      <Curve f={CF} fn={() => instanceMonthly()} draw={draw} color="#0891b2" />
      <Label position={fp(CF, 3.1, instanceMonthly() + 18)} size={0.13} color="#0e7490" anchorX="left">{`always-on instance $${instanceMonthly().toFixed(0)}`}</Label>
      <Label position={fp(CF, 6.3, 270)} size={0.13} color="#6d28d9">Lambda (1 GB, 200 ms)</Label>
      {draw > 0.95 && <Ball position={fp(CF, be, instanceMonthly())} r={0.11} color="#f59e0b" />}
      {draw > 0.95 && <Label position={fp(CF, be, instanceMonthly() - 40)} size={0.13} color="#b45309">{`break-even ≈ ${(breakEvenPerDay() / 1e6).toFixed(2)} M requests/day`}</Label>}
    </group>
  );
}
export function CostMovie() {
  return (
    <Movie3D duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Serverless bills per call; an instance bills per hour whether busy or idle (illustrative prices)'}>
      <CostScene />
    </Movie3D>
  );
}

/* ---------- 3. spot training ---------- */
const TF: Frame = { ox: -3.8, oy: -1.7, sx: 7.4 / 55, sy: 3.3 / 10, xMax: 55, yMax: 10 };
function SpotScene({ ck }: { ck: number }) {
  const t = useSceneTime();
  const run = useMemo(() => spotRun(ck, 1), [ck]);
  const now = seg(t, 0.2, 4.8) * run.wall;
  const pts: Vec3[] = [];
  for (const e of run.events) { if (e.wall > now) break; pts.push(fp(TF, e.wall, e.done, 0.03)); }
  return (
    <group>
      <Plot2D f={TF} xTicks={[10, 20, 30, 40, 50]} yTicks={[2, 4, 6, 8, 10]} xLabel="wall-clock hours on spot" yLabel="hours of training kept" />
      {pts.length > 1 && <Line points={pts} color="#2563eb" lineWidth={3} />}
      <Label position={[1.8, 1.9, 0]} size={0.15} color="#334155">{`${run.interrupts} interruptions, ${run.lost.toFixed(1)} h of work lost`}</Label>
      <Label position={[1.8, 1.55, 0]} size={0.14} color={run.cost > 10 ? '#dc2626' : '#15803d'}>{`finished at ${run.wall.toFixed(1)} h: $${run.cost.toFixed(2)} vs $10.00 on demand`}</Label>
    </group>
  );
}
export function SpotMovie() {
  const [c, setC] = useState(30);
  return (
    <Movie3D key={c} duration={5.2} camera={[0, 0.2, 9.6]} caption={() => 'A 10-hour job on spot capacity (70% cheaper, reclaimed every ~4 h on average)'}
      controls={<Pills label="Checkpoint" options={[30, 120, 600]} value={c} onChange={setC} fmt={(v) => (v === 600 ? 'no checkpoints' : `checkpoint every ${v} min`)} />}>
      <SpotScene ck={c} />
    </Movie3D>
  );
}
