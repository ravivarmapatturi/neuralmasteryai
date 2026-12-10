/** 9-step framework on a toy feed: split choice vs drift, latency budget, A/B z-test, monitoring and retraining. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { ITEMS, abTest, latency, monitor, splitEval, trueCtr, type RankModel, type Split } from './CsxNineStepSim';

const ICOL = ['#2563eb', '#16a34a', '#dc2626', '#a855f7', '#f59e0b', '#64748b'];
const SF: Frame = { ox: -4.0, oy: -0.4, sx: 4.6 / 40, sy: 2.2 / 0.1, xMin: 0, xMax: 40, yMin: 0, yMax: 0.1 };
function SplitScene({ split }: { split: Split }) {
  const t = useSceneTime();
  const e = splitEval(split);
  const draw = seg(t, 0, 1.2);
  return (
    <group>
      <Plot2D f={SF} xTicks={[10, 20, 30, 40]} yTicks={[0.05, 0.1]} xLabel="day" yLabel="true CTR per item" />
      {Array.from({ length: ITEMS }, (_, i) => <Curve key={`c${i}`} f={SF} fn={(d) => trueCtr(i, d)} draw={draw} color={ICOL[i]} width={2} />)}
      {Array.from({ length: 40 }, (_, d) => (
        <Tile key={`d${d}`} x={fp(SF, d + 0.5, 0)[0]} y={-1.35} w={0.1} h={0.25} color={d >= 30 ? '#cbd5e1' : e.train.includes(d) ? '#93c5fd' : '#fca5a5'} />
      ))}
      <Label position={[-4.0, -1.75, 0]} size={0.12} color="#475569" anchorX="left">blue train, red test, grey = future traffic</Label>
      <Bars values={[e.offline, e.online]} labels={['offline test', 'live days 30-39']} x={3.0} y={-1.1} width={0.75} gap={0.5} maxH={2.4} scaleMax={2} colors={['#3b82f6', '#dc2626']} grow={seg(t, 1.2, 2)} fmt={(v) => v.toFixed(2)} />
      <Label position={[3.0, -1.75, 0]} size={0.12} color="#475569">mean abs error, CTR points</Label>
      <Label position={[0, -2.25, 0]} size={0.14} color="#1e293b">{`${split}: offline says ${e.offline.toFixed(2)}, production gives ${e.online.toFixed(2)}`}</Label>
    </group>
  );
}
export function SplitMovie() {
  const [s, setS] = useState<Split>('random split');
  return (
    <Movie3D key={s} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'Item CTRs drift; the model predicts each item\'s mean CTR from its training days'}
      controls={<Pills label="Split" options={['random split', 'time split'] as Split[]} value={s} onChange={setS} />}>
      <SplitScene split={s} />
    </Movie3D>
  );
}

const PCOL = ['#94a3b8', '#a855f7', '#16a34a', '#dc2626', '#f59e0b'];
function LatencyScene({ model, cands }: { model: RankModel; cands: number }) {
  const t = useSceneTime();
  const l = latency(model, cands);
  const sx = 7.6 / 460, x0 = -3.8;
  let x = x0;
  return (
    <group>
      {l.parts.map((p, k) => {
        const w = p.ms * sx * seg(t, k * 0.3, k * 0.3 + 0.3), cx = x + w / 2; x += p.ms * sx;
        return w > 0.01 ? (
          <group key={p.name}>
            <Tile x={cx} y={0.4} w={w} h={0.7} color={PCOL[k]} />
            <Ball position={[-4.0 + k * 1.75, -0.45, 0]} r={0.08} color={PCOL[k]} />
            <Label position={[-3.85 + k * 1.75, -0.45, 0]} size={0.12} color="#334155" anchorX="left">{`${p.name} ${p.ms.toFixed(0)} ms`}</Label>
          </group>
        ) : null;
      })}
      <Rule a={[x0 + 100 * sx, 1.5]} b={[x0 + 100 * sx, -0.15]} color="#dc2626" width={3} dashed />
      <Label position={[x0 + 100 * sx, 1.7, 0]} size={0.13} color="#dc2626">100 ms budget</Label>
      <Label position={[0, -1.4, 0]} size={0.17} color={l.within ? '#15803d' : '#dc2626'}>{`${model}, ${cands} candidates: ${l.total.toFixed(0)} ms → ${l.within ? 'fits' : 'over budget'}`}</Label>
      <Label position={[0, -1.85, 0]} size={0.13} color="#475569">{`ranking = ${cands} × ${model === 'GBDT' ? '0.05' : '0.4'} ms; everything else is fixed overhead`}</Label>
    </group>
  );
}
export function LatencyMovie() {
  const [model, setModel] = useState<RankModel>('GBDT');
  const [cands, setCands] = useState(200);
  return (
    <Movie3D key={model + cands} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'One online request, stage by stage, against a 100 ms budget'}
      controls={<><Pills label="Ranker" options={['GBDT', 'small transformer'] as RankModel[]} value={model} onChange={setModel} /><Pills label="Candidates" options={[200, 1000]} value={cands} onChange={setCands} /></>}>
      <LatencyScene model={model} cands={cands} />
    </Movie3D>
  );
}

function AbScene({ n }: { n: number }) {
  const t = useSceneTime();
  const a = abTest(n);
  const sx = 3.6 / 0.012, cx = -0.4;
  const g = seg(t, 0.2, 1.2);
  return (
    <group>
      <Rule a={[cx - 0.006 * sx, 0.4]} b={[cx + 0.012 * sx, 0.4]} color="#cbd5e1" />
      <Rule a={[cx, 1.1]} b={[cx, -0.3]} color="#64748b" width={2} dashed />
      <Label position={[cx, 1.35, 0]} size={0.13} color="#475569">no effect (0)</Label>
      <Tile x={cx + ((a.ciLow + a.ciHigh) / 2) * sx} y={0.4} w={(a.ciHigh - a.ciLow) * sx * g} h={0.22} color={a.significant ? '#86efac' : '#fca5a5'} />
      <Ball position={[cx + a.lift * sx, 0.4, 0.05]} r={0.13} color="#1e293b" />
      {[-0.005, 0, 0.005, 0.01].map((v) => <Label key={`t${v}`} position={[cx + v * sx, -0.05, 0]} size={0.12} color="#64748b">{`${(v * 100).toFixed(1)} pt`}</Label>)}
      <Label position={[0, -0.9, 0]} size={0.16} color="#1e293b">{`${n.toLocaleString('en-US')} users per arm: lift +0.30 pt, 95% CI [${(a.ciLow * 100).toFixed(2)}, ${(a.ciHigh * 100).toFixed(2)}]`}</Label>
      <Label position={[0, -1.35, 0]} size={0.15} color={a.significant ? '#15803d' : '#dc2626'}>{`z = ${a.z.toFixed(2)}, p = ${a.pValue.toFixed(3)} → ${a.significant ? 'ship candidate' : 'cannot tell yet'}`}</Label>
      <Label position={[0, -1.8, 0]} size={0.13} color="#475569">control CTR 5.0%, treatment 5.3%</Label>
    </group>
  );
}
export function AbMovie() {
  const [n, setN] = useState(5000);
  return (
    <Movie3D key={n} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'The same true lift, judged with more or fewer users'}
      controls={<Pills label="Users per arm" options={[5000, 20000, 100000]} value={n} onChange={setN} fmt={(v) => v.toLocaleString('en-US')} />}>
      <AbScene n={n} />
    </Movie3D>
  );
}

const MF: Frame = { ox: -3.6, oy: -1.4, sx: 7 / 16, sy: 3.0 / 2.5, xMin: 24, xMax: 40, yMin: 0, yMax: 2.5 };
function MonitorScene({ re }: { re: boolean }) {
  const t = useSceneTime();
  const m = monitor(re);
  const n = Math.min(m.out.length, Math.floor(t * 4) + 1);
  return (
    <group>
      <Plot2D f={MF} xTicks={[28, 32, 36, 40]} yTicks={[1, 2]} xLabel="day after launch (deployed day 24)" yLabel="daily error" />
      {m.out.slice(0, n).map((o, k) => (
        <group key={`o${o.day}`}>
          <Ball position={fp(MF, o.day + 0.5, o.err, 0.05)} r={0.09} color={re ? '#16a34a' : '#dc2626'} />
          {k > 0 && <Rule a={[fp(MF, o.day - 0.5, m.out[k - 1].err)[0], fp(MF, o.day - 0.5, m.out[k - 1].err)[1]]} b={[fp(MF, o.day + 0.5, o.err)[0], fp(MF, o.day + 0.5, o.err)[1]]} color={re ? '#16a34a' : '#dc2626'} />}
          {o.retrained && <Label position={fp(MF, o.day + 0.5, 2.25, 0.05)} size={0.12} color="#15803d">retrain</Label>}
        </group>
      ))}
      {n === m.out.length && <Label position={[0.4, 1.95, 0]} size={0.14} color="#1e293b">{`last 5 days: mean error ${m.last5.toFixed(2)}`}</Label>}
    </group>
  );
}
export function MonitorMovie() {
  const [re, setRe] = useState(false);
  return (
    <Movie3D key={String(re)} duration={4.4} camera={[0, 0.2, 9.6]} caption={() => 'After launch the CTRs keep drifting; watch the daily error'}
      controls={<Pills label="Policy" options={['never retrain', 'retrain every 4 days']} value={re ? 'retrain every 4 days' : 'never retrain'} onChange={(v) => setRe(v !== 'never retrain')} />}>
      <MonitorScene re={re} />
    </Movie3D>
  );
}
