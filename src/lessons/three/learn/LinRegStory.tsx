/**
 * Linear regression as ONE continuous story (linregData.ts). Every lesson step plays one phase, and each phase
 * starts exactly where the previous one ended, so moving to the next step continues the motion:
 *  0 data  → 1 split → 2 houses fly onto the plot as (size, price) points → 3 gradient descent, epoch by epoch
 *  → 4 residual arrows and MSE → 5 predict a new house, check validation/test.
 */
import { Edges, Line } from '@react-three/drei';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Frame, type Box } from './ml1Plot';
import { EPOCHS, LERR, LGD, LHOUSES, LR, lpredict, NEW_PRED, NEW_SIZE, type LHouse } from './linregData';

const TONE = { train: '#93c5fd', val: '#fcd34d', test: '#86efac' } as const;
const EDGE = { train: '#1d4ed8', val: '#b45309', test: '#15803d' } as const;
const INK = '#0f172a';
const B: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [30, 120] };

/* where each house sits in each phase */
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (h: LHouse) => LHOUSES.filter((x) => x.part === h.part).indexOf(h);
const splitP = (h: LHouse): Vec3 => {
  const k = partIdx(h);
  if (h.part === 'train') return [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0];
  return [h.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0];
};
const asideP = (h: LHouse): Vec3 => [h.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(h) * 0.5, 0];
const plotP = (h: LHouse): Vec3 => at(B, h.size, h.price, 0.05) as Vec3;
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function House({ p, h, scale = 1, dot = 0, label = true, dim = false }: { p: Vec3; h: LHouse; scale?: number; dot?: number; label?: boolean; dim?: boolean }) {
  const s = (0.32 + (h.size / 176) * 0.28) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={TONE[h.part]} transparent opacity={dim ? 0.35 : 1} /><Edges color={EDGE[h.part]} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={EDGE[h.part]} /></mesh>}
      {label && dot < 0.5 && <Label position={[0, -0.22, 0.05]} size={0.095} color={INK}>{`${h.size} m² · ₹${h.price}L`}</Label>}
    </group>
  );
}

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const u = ease(seg(t, 0.3, 2.3)); // main motion of this phase
  const showPlot = phase >= 2;
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  // gradient descent progress
  const ep = phase === 3 ? Math.min(EPOCHS, Math.floor(seg(t, 0.4, 5.4) * (EPOCHS + 0.99))) : phase > 3 ? EPOCHS : 0;
  const g = LGD[ep];
  const lineOn = phase >= 3;
  const resid = phase === 4 ? seg(t, 0.4, 2.4) : phase > 4 ? 1 : 0;
  const pred = phase === 5 ? seg(t, 0.4, 2.0) : 0, held = phase === 5 ? seg(t, 2.4, 3.6) : 0;

  return (
    <group>
      {showPlot && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}>
          <Frame b={B} title="training houses: size → price" xl="size (m²)" yl="price (₹ lakh)">
            {[50, 100, 150].map((v) => <Label key={`x${v}`} position={[at(B, v, 30)[0], B.y0 - 0.42, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
            {[40, 80, 120].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.1, at(B, 40, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
          </Frame>
        </group>
      )}
      {LHOUSES.map((h, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(h), u);
        if (phase >= 2) {
          if (h.part === 'train') {
            const v = phase === 2 ? u : 1;
            p = mix(splitP(h), plotP(h), v); dot = v; label = v < 0.5;
          } else {
            p = phase === 2 ? mix(splitP(h), asideP(h), u) : asideP(h); dim = !(phase === 5 && held > 0); label = false;
            if (phase === 5 && held > 0) { p = mix(asideP(h), plotP(h), ease(held)); dot = ease(held); }
          }
        }
        return <House key={h.id} p={p} h={h} dot={dot} dim={dim} label={label} scale={phase >= 2 && h.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={EDGE.train}>training: 16 houses (learn from these)</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color={EDGE.val}>validation: 4</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color={EDGE.test}>test: 4</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}
      {phase === 2 && u > 0.5 && <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>each house becomes one point: x = its size, y = its price</Label>}

      {/* the model line: price = w·size + b */}
      {lineOn && (() => {
        const a = at(B, 40, lpredict(40, g.w, g.b), 0.04), c = at(B, 190, lpredict(190, g.w, g.b), 0.04);
        return <Line points={[a, c]} color="#dc2626" lineWidth={3} />;
      })()}
      {lineOn && (
        <group position={[-4.7, -0.6, 0]}>
          <Label position={[0, 0.3, 0]} size={0.13} color={INK} anchorX="left">{`epoch ${ep} / ${EPOCHS}   (learning rate ${LR})`}</Label>
          <Label position={[0, 0.0, 0]} size={0.13} color="#dc2626" anchorX="left">{`price = ${g.w.toFixed(3)} · size + ${g.b.toFixed(2)}`}</Label>
          <Label position={[0, -0.3, 0]} size={0.13} color={INK} anchorX="left">{`training MSE = ${g.mse.toFixed(1)}`}</Label>
        </group>
      )}
      {/* loss curve during training */}
      {phase === 3 && (
        <group>
          <Line points={LGD.slice(0, ep + 1).map((s, k) => [-4.7 + (k / EPOCHS) * 2.6, -1.9 + Math.min(1, Math.log10(s.mse) / Math.log10(LGD[0].mse)) * 0.8, 0] as Vec3)} color="#7c3aed" lineWidth={2} />
          <Label position={[-4.7, -2.15, 0]} size={0.1} color="#7c3aed" anchorX="left">MSE per epoch (log scale)</Label>
        </group>
      )}
      {/* residuals: arrows from each training point to the line */}
      {resid > 0 && LHOUSES.filter((h) => h.part === 'train').map((h, k) => {
        if (k / 16 > resid) return null;
        const yhat = lpredict(h.size, g.w, g.b), e = h.price - yhat;
        const p0 = at(B, h.size, yhat, 0.06), p1 = at(B, h.size, h.price, 0.06);
        return <Arrow key={h.id} from={p0 as Vec3} to={[p1[0], p1[1] - Math.sign(e) * 0.08, 0.06]} color={e >= 0 ? '#16a34a' : '#ea580c'} width={1.6} head={0.06} />;
      })}
      {phase === 4 && resid >= 1 && <>
        <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>{`MSE = average of the 16 squared arrow lengths = ${LERR.trainMse.toFixed(1)}  (RMSE ${Math.sqrt(LERR.trainMse).toFixed(1)} lakh)`}</Label>
        <Label position={[1.7, 2.25, 0]} size={0.11} color="#475569">green: real price above the line · orange: below</Label>
      </>}
      {/* prediction for a new house, then validation / test points */}
      {pred > 0 && (() => {
        const base = at(B, NEW_SIZE, 30, 0.07), hit = at(B, NEW_SIZE, NEW_PRED, 0.07), axis = at(B, 40, NEW_PRED, 0.07);
        return (
          <group>
            <Arrow from={base as Vec3} to={mix(base as Vec3, hit as Vec3, Math.min(1, pred * 1.6))} color="#7c3aed" width={2} head={0.08} />
            {pred > 0.65 && <Arrow from={hit as Vec3} to={axis as Vec3} color="#7c3aed" width={2} head={0.08} />}
            {pred > 0.65 && <Label position={[hit[0] + 0.15, hit[1] + 0.3, 0]} size={0.13} color="#7c3aed" anchorX="left">{`new ${NEW_SIZE} m² house → ₹${NEW_PRED.toFixed(1)} lakh`}</Label>}
          </group>
        );
      })()}
      {phase === 5 && held >= 1 && <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>{`unseen houses: validation RMSE ${LERR.valRmse.toFixed(1)}, test RMSE ${LERR.testRmse.toFixed(1)} lakh (training ${Math.sqrt(LERR.trainMse).toFixed(1)})`}</Label>}
    </group>
  );
}

const CAPS = ['24 houses: size and price', 'Split before training', 'Houses become points', 'Training: adjust w and b each epoch', 'Error: how far points are from the line', 'Predict new houses, check unseen ones'];
const DUR = [2.6, 2.8, 2.8, 6.0, 3.0, 4.0];
export function LinRegStoryMovie({ phase }: { phase: number }) {
  return (
    <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}>
      <Story phase={phase} />
    </Movie3D>
  );
}
