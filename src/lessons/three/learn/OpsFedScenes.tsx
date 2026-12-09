/** Scenes for lc-federated-learning: FedAvg rounds on non-IID clients, secure aggregation masks. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { CLIENTS, DATA, UPDATES, fedAvg, pooled, secureAgg } from './OpsFedSim';

const CC = ['#2563eb', '#16a34a', '#d97706', '#db2777', '#7c3aed'];
const FF: Frame = { ox: -3.4, oy: -1.9, sx: 5.0 / 5, sy: 3.8 / 11, xMin: -2.5, xMax: 2.5, yMin: -4, yMax: 7 };

function FedScene({ local }: { local: number }) {
  const t = useSceneTime();
  const hist = useMemo(() => fedAvg(local), [local]);
  const k = Math.min(hist.length - 1, Math.floor(seg(t, 0.3, 5.5) * hist.length));
  const h = hist[k];
  const P = pooled();
  return (
    <group>
      <Plot2D f={FF} xTicks={[-2, -1, 0, 1, 2]} yTicks={[-2, 0, 2, 4, 6]} xLabel="feature x" yLabel="y" grid={false} />
      {DATA.map((pts, c) => pts.filter((_, i) => i % 4 === 0).map((p, i) => <Ball key={`d${c}-${i}`} position={fp(FF, p.x, p.y)} r={0.04} color={CC[c]} />))}
      {k > 0 && h.locals.map((l, c) => <Curve key={`l${c}`} f={FF} fn={(x) => l.w * x + l.b} color={CC[c]} width={1.2} dashed />)}
      <Curve f={FF} fn={(x) => P.w * x + P.b} color="#94a3b8" width={2} />
      <Curve f={FF} fn={(x) => h.w * x + h.b} color="#0f172a" width={3.5} />
      <Label position={[3.3, 1.9, 0]} size={0.15} color="#334155">{`round ${k} of 30`}</Label>
      <Label position={[3.3, 1.5, 0]} size={0.14} color="#0f172a">{`global MSE ${h.loss.toFixed(3)}`}</Label>
      <Label position={[3.3, 1.15, 0]} size={0.13} color="#64748b">{`pooled data: ${P.w.toFixed(2)}x + ${P.b.toFixed(2)}`}</Label>
      <Label position={[3.3, 0.8, 0]} size={0.12} color="#64748b">black = global, grey = centralised fit</Label>
      <Label position={[3.3, 0.5, 0]} size={0.12} color="#64748b">dashed = each client after local training</Label>
    </group>
  );
}
export function FedMovie() {
  const [e, setE] = useState(5);
  return (
    <Movie3D key={e} duration={6} camera={[0, 0.2, 9.6]} caption={() => `FedAvg: 5 clients with different data, ${e} local gradient step${e > 1 ? 's' : ''} per round, weighted average on the server`}
      controls={<Pills label="Local steps" options={[1, 5, 100]} value={e} onChange={setE} fmt={(v) => `E = ${v}`} />}>
      <FedScene local={e} />
    </Movie3D>
  );
}

/* ---------- secure aggregation ---------- */
export const SA = secureAgg();
function SecScene() {
  const t = useSceneTime();
  const a = seg(t, 0.5, 2), b = seg(t, 2.5, 4);
  const xs = [-2.8, 0, 2.8];
  return (
    <group>
      {UPDATES.map((u, i) => {
        const add = SA.mask[i].map((m, j) => (j > i ? `+${m.toFixed(2)}` : '')).filter(Boolean);
        const sub = SA.mask.map((row, j) => (j < i ? `−(${row[i].toFixed(2)})` : '')).filter(Boolean);
        return (
          <group key={`c${i}`} position={[xs[i], 0.9, 0]}>
            <Ball position={[0, 0.6, 0]} r={0.25} color={CC[i]} label={String(i + 1)} />
            <Label position={[0, 0.1, 0]} size={0.15} color="#334155">{`true update ${u.toFixed(2)}`}</Label>
            {a > 0 && <Label position={[0, -0.25, 0]} size={0.12} color="#64748b">{[...add, ...sub].join(' ')}</Label>}
            {a >= 1 && <Label position={[0, -0.6, 0]} size={0.15} color="#dc2626">{`sends ${SA.masked[i].toFixed(2)}`}</Label>}
          </group>
        );
      })}
      {b > 0 && <Label position={[0, -0.9, 0]} size={0.17} color="#15803d">{`server sums: ${SA.masked.map((v) => v.toFixed(2)).join(' + ')} = ${SA.sum.toFixed(2)}`}</Label>}
      {b >= 1 && <Label position={[0, -1.35, 0]} size={0.14} color="#475569">{`= ${UPDATES.join(' + ')}: masks cancel, no single update is visible`}</Label>}
    </group>
  );
}
export function SecAggMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'Secure aggregation: each pair shares a random mask; one adds it, the other subtracts it'}>
      <SecScene />
    </Movie3D>
  );
}
export const CLIENT_SIZES = CLIENTS.map((c) => c.n);
