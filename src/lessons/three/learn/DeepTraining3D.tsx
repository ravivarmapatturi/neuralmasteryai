/**
 * Training a deep neural network, end to end, on one dataset (deepTraining.ts): two moons + a 2-8-8-1 MLP.
 * One view per step of the flow: data → mini-batches → forward → loss → backward → optimizer step → epochs → evaluate.
 * The decision regions, losses and gradient sizes are the real values from training in deepTraining.ts.
 */
import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { DataTexture, RGBAFormat, LinearFilter } from 'three';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, NeuralNet, type Vec3 } from '../mech';
import { BATCH, EPOCHS, FLOW, forward, POINTS, prob, RUN, SIZES, SNAP_AT, STEPS_PER_EPOCH, TRAIN, VAL } from './deepTraining';

const RED = '#dc2626', BLUE = '#2563eb', INK = '#0f172a', SOFT = '#475569';
const DOM = { x0: -1.3, x1: 2.3, y0: -0.9, y1: 1.4 };
const PC: Vec3 = [-1.6, -0.1, 0], PW = 4.6, PH = (PW * (DOM.y1 - DOM.y0)) / (DOM.x1 - DOM.x0);
const at2d = (x: number, y: number): Vec3 => [PC[0] - PW / 2 + ((x - DOM.x0) / (DOM.x1 - DOM.x0)) * PW, PC[1] - PH / 2 + ((y - DOM.y0) / (DOM.y1 - DOM.y0)) * PH, 0];
const pct = (v: number) => `${Math.round(v * 100)}%`;
type Net = typeof RUN.final;
const EX = TRAIN[3]; // the example we follow through one forward/backward pass
const exNorm = [(POINTS[EX].x - 0.5) / 0.9, (POINTS[EX].y - 0.25) / 0.6];

function useRegion(net: Net | null) {
  return useMemo(() => {
    if (!net) return null;
    const R = 56, data = new Uint8Array(R * R * 4);
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
      const x = DOM.x0 + ((i + 0.5) / R) * (DOM.x1 - DOM.x0), y = DOM.y0 + ((j + 0.5) / R) * (DOM.y1 - DOM.y0);
      const p = prob(net, x, y), k = (j * R + i) * 4;
      data[k] = Math.round(255 - p * (255 - 191)); data[k + 1] = Math.round(226 - p * (226 - 219)); data[k + 2] = Math.round(226 + p * (254 - 226)); data[k + 3] = 255;
    }
    const tex = new DataTexture(data, R, R, RGBAFormat); tex.magFilter = LinearFilter; tex.minFilter = LinearFilter; tex.needsUpdate = true;
    return tex;
  }, [net]);
}

function Region({ net }: { net: Net | null }) {
  const tex = useRegion(net);
  if (!tex) return null;
  return <mesh position={[PC[0], PC[1], -0.05]}><planeGeometry args={[PW, PH]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

function Dots({ ids, val = false, lit }: { ids: number[]; val?: boolean; lit?: Set<number> }) {
  return (
    <group>
      {ids.map((i) => {
        const p = POINTS[i], on = !lit || lit.has(i);
        return (
          <mesh key={i} position={at2d(p.x, p.y)} rotation={val ? [0, 0, Math.PI / 4] : [0, 0, 0]} scale={on ? 1 : 0.6}>
            {val ? <boxGeometry args={[0.11, 0.11, 0.11]} /> : <sphereGeometry args={[0.065, 14, 14]} />}
            <meshStandardMaterial color={p.label ? BLUE : RED} transparent opacity={on ? 1 : 0.25} />
          </mesh>
        );
      })}
    </group>
  );
}

function LossCurves({ upto }: { upto: number }) {
  const W = 3.0, H = 1.9, O: Vec3 = [2.35, -1.6, 0];
  const mx = Math.max(...RUN.hist.map((h) => Math.max(h.train, h.val)));
  const pts = (key: 'train' | 'val') => RUN.hist.slice(0, Math.max(2, upto + 1)).map((h, e) => [O[0] + (e / (EPOCHS - 1)) * W, O[1] + (h[key] / mx) * H, 0] as Vec3);
  return (
    <group>
      <Line points={[[O[0], O[1], 0], [O[0] + W, O[1], 0]]} color="#94a3b8" lineWidth={1} />
      <Line points={[[O[0], O[1], 0], [O[0], O[1] + H, 0]]} color="#94a3b8" lineWidth={1} />
      <Line points={pts('train')} color="#7c3aed" lineWidth={2.5} />
      <Line points={pts('val')} color="#0f766e" lineWidth={2.5} />
      <Label position={[O[0] + W / 2, O[1] + H + 0.25, 0]} size={0.13} color={INK}>{`loss per epoch · purple train, teal validation`}</Label>
      <Label position={[O[0] + W / 2, O[1] - 0.24, 0]} size={0.12} color={SOFT}>{`epoch ${upto + 1} of ${EPOCHS}`}</Label>
    </group>
  );
}

function View({ at }: { at: number }) {
  const t = useSceneTime();
  const W = SIZES.length;
  const netW = (net: Net) => net.W.map((L) => L[0].map((_, k) => L.map((row) => row[k]))); // to mech's [from][to]
  if (at === 0) return (
    <group>
      <Region net={null} />
      <Dots ids={TRAIN} /><Dots ids={VAL} val />
      <Label position={[2.6, 1.3, 0]} size={0.14} color={INK}>{`${POINTS.length} points, 2 classes`}</Label>
      <Label position={[2.6, 0.95, 0]} size={0.12} color={SOFT}>{`${TRAIN.length} for training (dots), ${VAL.length} for validation (diamonds)`}</Label>
      <Label position={[2.6, 0.5, 0]} size={0.12} color={RED}>no straight line separates them</Label>
    </group>
  );
  if (at === 1) {
    const b = Math.min(STEPS_PER_EPOCH - 1, Math.floor(seg(t, 0.2, 4.6) * STEPS_PER_EPOCH));
    const lit = new Set(TRAIN.slice(b * BATCH, b * BATCH + BATCH));
    return (
      <group>
        <Dots ids={TRAIN} lit={lit} />
        <Label position={[2.6, 1.3, 0]} size={0.14} color={INK}>{`mini-batch ${b + 1} of ${STEPS_PER_EPOCH}`}</Label>
        <Label position={[2.6, 0.95, 0]} size={0.12} color={SOFT}>{`${BATCH} points per batch · one weight update per batch`}</Label>
        <Label position={[2.6, 0.6, 0]} size={0.12} color={SOFT}>{`${STEPS_PER_EPOCH} batches = 1 epoch (every point seen once)`}</Label>
      </group>
    );
  }
  if (at === 2 || at === 3 || at === 4) {
    const acts = forward(RUN.initial, exNorm);
    const shown = at === 2 ? acts.map((L, l) => (seg(t, 0.3 + l * 0.6, 0.9 + l * 0.6) > 0 ? L.map((a) => Math.abs(a)) : L.map(() => 0))) : acts.map((L) => L.map((a) => Math.abs(a)));
    const p = acts[W - 1][0], y = POINTS[EX].label, loss = -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
    return (
      <group>
        <NeuralNet sizes={SIZES} weights={netW(RUN.initial)} acts={shown} x0={-4.2} x1={0.4} height={3.4} />
        <Label position={[-4.2, -2.25, 0]} size={0.11} color={SOFT}>{`x = (${POINTS[EX].x.toFixed(2)}, ${POINTS[EX].y.toFixed(2)})`}</Label>
        <Label position={[0.4, -2.25, 0]} size={0.11} color={SOFT}>{`p = ${p.toFixed(3)}`}</Label>
        {at === 2 && <Label position={[3, 1.2, 0]} size={0.13} color={INK}>{`each layer: weighted sum + tanh → next layer`}</Label>}
        {at >= 3 && (
          <group>
            <Label position={[3, 1.3, 0]} size={0.14} color={INK}>{`true label y = ${y} (${y ? 'blue' : 'red'})`}</Label>
            <Label position={[3, 0.9, 0]} size={0.14} color="#7c3aed">{`loss = −log(${y ? 'p' : '1 − p'}) = ${loss.toFixed(3)}`}</Label>
            <Label position={[3, 0.5, 0]} size={0.11} color={SOFT}>binary cross-entropy: big when the prediction is confidently wrong</Label>
          </group>
        )}
        {at === 4 && RUN.firstStep.gnorm.map((g, l) => {
          const x = -4.2 + ((l + 0.5) / (W - 1)) * 4.6;
          const on = seg(t, 0.4 + (W - 2 - l) * 0.5, 0.9 + (W - 2 - l) * 0.5);
          return on > 0 ? (
            <group key={l}>
              <Line points={[[x + 0.5, 2.05, 0], [x - 0.5, 2.05, 0]]} color="#f97316" lineWidth={2 + Math.min(6, g * 20)} />
              <Label position={[x, 2.32, 0]} size={0.1} color="#c2410c">{`‖∂L/∂W${l + 1}‖ = ${g.toFixed(3)}`}</Label>
            </group>
          ) : null;
        })}
        {at === 4 && <Label position={[3, -0.2, 0]} size={0.12} color="#c2410c">backpropagation: the chain rule sends the error back, layer by layer</Label>}
      </group>
    );
  }
  if (at === 5) {
    const u = seg(t, 1, 2.6);
    return (
      <group>
        <Region net={u < 0.5 ? RUN.initial : RUN.snaps[1]} />
        <Dots ids={TRAIN} />
        <Label position={[2.6, 1.3, 0]} size={0.14} color={INK}>{u < 0.5 ? 'before: random weights' : `after ${SNAP_AT[1] + 1} epochs of updates`}</Label>
        <Label position={[2.6, 0.9, 0]} size={0.13} color="#7c3aed">w ← w − learning rate × gradient</Label>
        <Label position={[2.6, 0.5, 0]} size={0.11} color={SOFT}>SGD with momentum, learning rate 0.15</Label>
      </group>
    );
  }
  if (at === 6) {
    const k = Math.min(RUN.snaps.length - 1, Math.floor(seg(t, 0.3, 5) * RUN.snaps.length));
    const e = SNAP_AT[k];
    return (
      <group>
        <Region net={RUN.snaps[k]} />
        <Dots ids={TRAIN} /><Dots ids={VAL} val />
        <LossCurves upto={e} />
        <Label position={[3.85, 1.45, 0]} size={0.15} color={INK}>{`epoch ${e + 1}: train ${pct(RUN.hist[e].trainAcc)}, val ${pct(RUN.hist[e].valAcc)}`}</Label>
      </group>
    );
  }
  const last = RUN.hist[RUN.hist.length - 1];
  return (
    <group>
      <Region net={RUN.final} />
      <Dots ids={TRAIN} /><Dots ids={VAL} val />
      <Label position={[2.7, 1.3, 0]} size={0.14} color={INK}>{`after ${EPOCHS} epochs`}</Label>
      <Label position={[2.7, 0.9, 0]} size={0.14} color="#0f766e">{`validation accuracy ${pct(last.valAcc)}`}</Label>
      <Label position={[2.7, 0.5, 0]} size={0.12} color={SOFT}>{`train ${pct(last.trainAcc)} · a curved boundary a line could not draw`}</Label>
    </group>
  );
}

const CAPTIONS = [
  'Data: two interleaved moons, impossible to split with one straight line',
  'Mini-batches: training reads 16 points at a time, not the whole dataset',
  'Forward pass: one example flows through the layers to a probability',
  'Loss: cross-entropy scores how wrong that probability is',
  'Backward pass: backpropagation computes every weight’s gradient',
  'Optimizer step: weights move against the gradient and the boundary shifts',
  'Epochs: repeat over all batches; the boundary bends to fit the moons',
  'Evaluate: accuracy on validation points the network never trained on',
];

export default function DeepTraining3D({ at }: { at: number }) {
  const caption = useMemo(() => () => CAPTIONS[at], [at]);
  return (
    <div className="lsn-flow">
      <ol className="lsn-rail" aria-label="Training flow">
        {FLOW.map((f, i) => <li key={f} data-state={i < at ? 'done' : i === at ? 'now' : 'todo'}><span>{i + 1}</span>{f}</li>)}
      </ol>
      <Movie3D duration={at === 1 || at === 6 ? 5.4 : 3.2} camera={[0, 0.1, 10]} caption={caption} fit={5.4}>
        <View at={at} />
      </Movie3D>
    </div>
  );
}
