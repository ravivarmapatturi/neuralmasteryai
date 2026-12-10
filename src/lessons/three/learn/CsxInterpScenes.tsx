/** Classical interpretability: permutation importance, Shapley orderings to a waterfall, and LIME stability. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Field, Plot2D, Scatter, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { FEATS, LIME_AT, ORDERINGS, ROWS, SH_FEATS, blackBox, limeSpread, marginals, permutation, predict, shapley, trueGrad, v, type Feat } from './CsxInterpSim';

const PF: Frame = { ox: -4.0, oy: -1.5, sx: 4.4 / 90, sy: 3.0 / 50, xMin: 15, xMax: 105, yMin: 18, yMax: 68 };
function PermScene({ feat }: { feat: Feat | 'none' }) {
  const t = useSceneTime();
  const p = feat === 'none' ? undefined : permutation(feat);
  const rows = p && seg(t, 0.6, 1.2) >= 1 ? p.shuffled : ROWS;
  const pts = rows.map((r) => [r.income, r.age] as [number, number]);
  const wrong = rows.map((r) => predict(r) !== r.y);
  return (
    <group>
      <Plot2D f={PF} xTicks={[40, 70, 100]} yTicks={[30, 50]} xLabel="income (k)" yLabel="age" />
      <Rule a={[fp(PF, 58, 18)[0], fp(PF, 58, 18)[1]]} b={[fp(PF, 58, 68)[0], fp(PF, 58, 68)[1]]} color="#7c3aed" dashed />
      <Scatter f={PF} pts={pts} colors={rows.map((r) => (r.y ? '#16a34a' : '#dc2626'))} size={0.08} />
      {pts.map((q, i) => wrong[i] && <Ball key={`w${i}`} position={fp(PF, q[0], q[1], 0.1)} r={0.05} color="#0f172a" />)}
      <Label position={[-1.8, -2.3, 0]} size={0.12} color="#475569">green approved, red declined; black dot = model wrong</Label>
      {p ? (
        <group>
          <Bars values={p.accs.map((a) => a * 100)} labels={['shuffle 1', 'shuffle 2', 'shuffle 3']} x={2.8} y={-1.3} width={0.6} gap={0.3} maxH={2.6} scaleMax={100} colors="#60a5fa" grow={seg(t, 0.8, 1.6)} fmt={(v) => `${v.toFixed(1)}%`} />
          <Label position={[2.8, 1.85, 0]} size={0.14} color="#1e293b">{`shuffle ${feat}: baseline ${(p.base * 100).toFixed(1)}%`}</Label>
          <Label position={[2.8, -1.95, 0]} size={0.14} color="#7c3aed">{`importance = mean drop = ${(p.importance * 100).toFixed(1)} pts`}</Label>
        </group>
      ) : <Label position={[2.8, 0.3, 0]} size={0.14} color="#1e293b">{`model accuracy ${(permutation('income').base * 100).toFixed(1)}% on 40 rows`}</Label>}
    </group>
  );
}
export function PermMovie() {
  const [f, setF] = useState<Feat | 'none'>('none');
  return (
    <Movie3D key={f} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'Shuffle one column, re-score the same model, average the accuracy drop'}
      controls={<Pills label="Shuffle" options={['none', ...FEATS] as (Feat | 'none')[]} value={f} onChange={setF} fmt={(v) => (v === 'none' ? 'original' : `shuffle ${v}`)} />}>
      <PermScene feat={f} />
    </Movie3D>
  );
}

const FCOL: Record<string, string> = { income: '#2563eb', credit: '#16a34a', debt: '#dc2626' };
function ShapScene({ which }: { which: number }) {
  const t = useSceneTime();
  const sh = shapley();
  const contrib = which < 6 ? marginals(ORDERINGS[which]) : sh.phi;
  const order = which < 6 ? ORDERINGS[which] : [...SH_FEATS];
  const sy = 3.4 / 0.5, y0 = -1.6, base = v([]);
  const yv = (val: number) => y0 + (val - 0.4) * sy;
  let run = base;
  return (
    <group>
      <Tile x={-3.0} y={(y0 + yv(base)) / 2} w={0.9} h={yv(base) - y0} color="#cbd5e1" />
      <Label position={[-3.0, y0 - 0.25, 0]} size={0.13} color="#475569">baseline</Label>
      <Label position={[-3.0, yv(base) + 0.2, 0]} size={0.13} color="#334155">{base.toFixed(3)}</Label>
      {order.map((f, k) => {
        const c = contrib[f] * seg(t, 0.3 + k * 0.4, 0.7 + k * 0.4), from = run; run += contrib[f];
        const x = -1.5 + k * 1.5;
        return (
          <group key={f}>
            {Math.abs(c) > 0.001 && <Tile x={x} y={(yv(from) + yv(from + c)) / 2} w={0.9} h={Math.abs(yv(from + c) - yv(from))} color={FCOL[f]} />}
            <Label position={[x, y0 - 0.25, 0]} size={0.13} color={FCOL[f]}>{f}</Label>
            <Label position={[x, Math.max(yv(from), yv(from + contrib[f])) + 0.2, 0]} size={0.13} color="#334155">{`${contrib[f] >= 0 ? '+' : ''}${contrib[f].toFixed(3)}`}</Label>
          </group>
        );
      })}
      <Tile x={3.0} y={(y0 + yv(sh.pred)) / 2} w={0.9} h={yv(sh.pred) - y0} color="#a855f7" />
      <Label position={[3.0, y0 - 0.25, 0]} size={0.13} color="#7c3aed">prediction</Label>
      <Label position={[3.0, yv(sh.pred) + 0.2, 0]} size={0.13} color="#334155">{sh.pred.toFixed(3)}</Label>
      <Label position={[0, -2.3, 0]} size={0.14} color="#1e293b">{which < 6 ? `ordering ${order.join(' → ')}: income adds ${contrib.income.toFixed(3)}` : 'average over all 6 orderings = Shapley values; they sum to prediction − baseline'}</Label>
    </group>
  );
}
export function ShapMovie() {
  const [w, setW] = useState(6);
  return (
    <Movie3D key={w} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Features join one at a time; each gets the change in v(S) it causes'}
      controls={<Pills label="Ordering" options={[0, 2, 6]} value={w} onChange={setW} fmt={(o) => (o === 6 ? 'average (SHAP)' : ORDERINGS[o].join('→'))} />}>
      <ShapScene which={w} />
    </Movie3D>
  );
}

const LF: Frame = { ox: -4.2, oy: -2.1, sx: 4.0 / 2.4, sy: 4.0 / 2.4, xMin: -0.3, xMax: 2.1, yMin: -0.5, yMax: 1.9 };
const RUN_C = ['#2563eb', '#16a34a', '#f59e0b', '#a855f7', '#0891b2'];
function LimeScene({ n }: { n: number }) {
  const t = useSceneTime();
  const s = limeSpread(n);
  const g = trueGrad();
  const at = fp(LF, LIME_AT[0], LIME_AT[1], 0.1);
  const k = Math.min(5, Math.floor(t * 3) + 1);
  const pts = s.fits[0].pts.filter((p) => p.x > -0.3 && p.x < 2.1 && p.y > -0.5 && p.y < 1.9).slice(0, 120).map((p) => [p.x, p.y] as [number, number]);
  const scale = 0.9;
  return (
    <group>
      <Field f={LF} fn={(x, y) => blackBox(x, y)} lo="#fecaca" hi="#bbf7d0" res={40} opacity={0.6} />
      <Scatter f={LF} pts={pts} colors="#475569" size={0.04} />
      <Ball position={at} r={0.12} color="#0f172a" />
      <Arrow from={at} to={[at[0] + g.gx * scale * 0.5, at[1] + g.gy * scale * 0.5, 0.1]} color="#0f172a" width={2} head={0.14} />
      {s.fits.slice(0, k).map((f, i) => <Arrow key={`f${i}`} from={at} to={[at[0] + f.bx * scale, at[1] + f.by * scale, 0.12]} color={RUN_C[i]} width={3} head={0.14} />)}
      <Label position={[2.5, 1.6, 0]} size={0.14} color="#1e293b">{`${n} perturbations per run, 5 runs`}</Label>
      <Label position={[2.5, 1.2, 0]} size={0.13} color="#475569">{`income slope b_x: ${s.min.toFixed(2)} to ${s.max.toFixed(2)}`}</Label>
      <Label position={[2.5, 0.85, 0]} size={0.13} color="#475569">{`spread (sd) ${s.sd.toFixed(3)}`}</Label>
      <Label position={[2.5, 0.3, 0]} size={0.12} color="#0f172a">{`black arrow: true gradient / 2 (${g.gx.toFixed(2)}, ${g.gy.toFixed(2)})`}</Label>
      <Label position={[2.5, -0.05, 0]} size={0.12} color="#475569">coloured: each run's fitted (b_x, b_y)</Label>
      <Label position={[2.5, -0.6, 0]} size={0.12} color="#475569">green = model says yes, red = no</Label>
    </group>
  );
}
export function LimeMovie() {
  const [n, setN] = useState(20);
  return (
    <Movie3D key={n} duration={1.8} camera={[0, 0.2, 9.6]} caption={() => 'LIME: perturb around one instance, weight by distance, fit a line; repeat with new seeds'}
      controls={<Pills label="Samples" options={[20, 500]} value={n} onChange={setN} fmt={(v) => `${v} samples`} />}>
      <LimeScene n={n} />
    </Movie3D>
  );
}
