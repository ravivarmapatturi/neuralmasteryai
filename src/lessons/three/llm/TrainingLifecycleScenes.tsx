/**
 * Training & Fine-Tuning End-to-End Lifecycle on one persistent world:
 * 16 support tickets classified as urgent (1) vs normal (0) using 2 features:
 * x1 = urgency cue score (0..3), x2 = wait hours / 10 (0..3).
 * Every prediction, cross-entropy loss, gradient step, validation curve and shipped check
 * is computed live from the real 3-parameter logistic neuron z = w1*x1 + w2*x2 + b.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Curve, type Frame, fp, Label, Plot2D, type Vec3 } from '../mech';

export interface Ticket {
  id: string;
  x1: number;
  x2: number;
  y: 0 | 1;
  text: string;
  split: 'train' | 'val' | 'test';
}

export const TICKETS: Ticket[] = [
  // Train (10 tickets)
  { id: 'T1', x1: 0.4, x2: 0.5, y: 0, text: 'Reset password', split: 'train' },
  { id: 'T2', x1: 0.7, x2: 0.9, y: 0, text: 'Invoice copy', split: 'train' },
  { id: 'T3', x1: 1.0, x2: 0.6, y: 0, text: 'Change email', split: 'train' },
  { id: 'T4', x1: 1.25, x2: 1.1, y: 0, text: 'Export CSV', split: 'train' },
  { id: 'T5', x1: 0.9, x2: 1.4, y: 0, text: 'Theme spacing', split: 'train' },
  { id: 'T6', x1: 1.85, x2: 2.05, y: 1, text: 'Prod API 500s', split: 'train' },
  { id: 'T7', x1: 2.3, x2: 1.7, y: 1, text: 'Login outage', split: 'train' },
  { id: 'T8', x1: 2.6, x2: 2.45, y: 1, text: 'Data loss alert', split: 'train' },
  { id: 'T9', x1: 2.0, x2: 2.55, y: 1, text: 'Auth blocked', split: 'train' },
  { id: 'T10', x1: 2.75, x2: 1.95, y: 1, text: 'Billing down', split: 'train' },
  // Val (3 tickets, includes 1 ambiguous ticket where "urgent" appears in a normal invoice request)
  { id: 'V1', x1: 0.75, x2: 0.85, y: 0, text: 'Seat count', split: 'val' },
  { id: 'V2', x1: 2.35, x2: 2.2, y: 1, text: 'DB failover', split: 'val' },
  { id: 'V3', x1: 1.7, x2: 1.25, y: 0, text: 'Urgent invoice PDF', split: 'val' },
  // Test (3 held-out tickets)
  { id: 'E1', x1: 0.55, x2: 0.7, y: 0, text: 'Profile typo', split: 'test' },
  { id: 'E2', x1: 2.5, x2: 2.3, y: 1, text: 'Checkout down', split: 'test' },
  { id: 'E3', x1: 1.4, x2: 1.0, y: 0, text: 'Slow report', split: 'test' },
];

export const TRAIN_SET = TICKETS.filter((t) => t.split === 'train');
export const VAL_SET = TICKETS.filter((t) => t.split === 'val');
export const TEST_SET = TICKETS.filter((t) => t.split === 'test');

/** Dirty raw ingestion log before cleaning: 1 duplicate, 1 null label, 1 extreme outlier. */
export const RAW_RECORDS = [
  { label: '16 clean tickets', kind: 'clean', note: 'valid (x1, x2, y)' },
  { label: '1 exact duplicate', kind: 'dup', note: 'Prod API 500s ×2' },
  { label: '1 missing label', kind: 'null', note: 'y = null dropped' },
  { label: '1 corrupt outlier', kind: 'outlier', note: 'x1 = 9.5, y = 0' },
] as const;

export interface Params { w1: number; w2: number; b: number }
export const INIT_PARAMS: Params = { w1: -0.35, w2: -0.25, b: 0.65 };

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
export const predict = (p: Params, x1: number, x2: number) => sigmoid(p.w1 * x1 + p.w2 * x2 + p.b);
export const bceItem = (prob: number, y: 0 | 1) => {
  const c = Math.min(1 - 1e-7, Math.max(1e-7, prob));
  return -(y * Math.log(c) + (1 - y) * Math.log(1 - c));
};

export function evalSet(p: Params, rows: Ticket[], scaleX1 = 1, scaleX2 = 1) {
  let loss = 0;
  let right = 0;
  for (const r of rows) {
    const prob = predict(p, r.x1 * scaleX1, r.x2 * scaleX2);
    loss += bceItem(prob, r.y);
    if ((prob >= 0.5 ? 1 : 0) === r.y) right += 1;
  }
  return { loss: loss / rows.length, acc: right / rows.length, right, total: rows.length };
}

export interface EpochSnap {
  epoch: number;
  p: Params;
  trainLoss: number;
  valLoss: number;
  trainAcc: number;
  valAcc: number;
  gradNorm: number;
}

export function trainLifecycle(epochs = 80, lr = 0.55, dirty = false): EpochSnap[] {
  let p = { ...INIT_PARAMS };
  const rows: Ticket[] = dirty
    ? [...TRAIN_SET, { id: 'OUT', x1: 6.5, x2: 0.3, y: 0, text: 'Corrupt log', split: 'train' }]
    : TRAIN_SET;
  const snap = (epoch: number, gradNorm: number): EpochSnap => {
    const tr = evalSet(p, rows);
    const va = evalSet(p, VAL_SET);
    return { epoch, p: { ...p }, trainLoss: tr.loss, valLoss: va.loss, trainAcc: tr.acc, valAcc: va.acc, gradNorm };
  };
  const out: EpochSnap[] = [];
  for (let ep = 0; ep <= epochs; ep++) {
    let gw1 = 0;
    let gw2 = 0;
    let gb = 0;
    for (const r of rows) {
      const err = predict(p, r.x1, r.x2) - r.y;
      gw1 += err * r.x1;
      gw2 += err * r.x2;
      gb += err;
    }
    gw1 /= rows.length;
    gw2 /= rows.length;
    gb /= rows.length;
    const gn = Math.hypot(gw1, gw2, gb);
    out.push(snap(ep, gn));
    p = { w1: p.w1 - lr * gw1, w2: p.w2 - lr * gw2, b: p.b - lr * gb };
  }
  return out;
}

export const RUN_CLEAN = trainLifecycle(80, 0.55, false);
export const RUN_DIRTY = trainLifecycle(80, 0.55, true);
export const BEST_EPOCH = RUN_CLEAN.reduce((best, s) => (s.valLoss < best.valLoss ? s : best), RUN_CLEAN[0]).epoch;
export const BEST_SNAP = RUN_CLEAN[BEST_EPOCH];
export const FINAL_SNAP = RUN_CLEAN[RUN_CLEAN.length - 1];

/** Compute boundary endpoints inside [0, 3] x [0, 3] where w1*x1 + w2*x2 + b = 0. */
function boundarySegment(p: Params, f: Frame): [Vec3, Vec3] | null {
  const pts: [number, number][] = [];
  const pushIf = (x: number, y: number) => {
    if (x >= -0.02 && x <= 3.02 && y >= -0.02 && y <= 3.02) {
      pts.push([Math.max(0, Math.min(3, x)), Math.max(0, Math.min(3, y))]);
    }
  };
  if (Math.abs(p.w2) > 1e-4) {
    pushIf(0, -p.b / p.w2);
    pushIf(3, -(p.b + 3 * p.w1) / p.w2);
  }
  if (Math.abs(p.w1) > 1e-4) {
    pushIf(-p.b / p.w1, 0);
    pushIf(-(p.b + 3 * p.w2) / p.w1, 3);
  }
  if (pts.length < 2) return null;
  let best: [[number, number], [number, number]] = [pts[0], pts[1]];
  let maxD = -1;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (d > maxD) { maxD = d; best = [pts[i], pts[j]]; }
    }
  }
  if (maxD < 0.05) return null;
  return [fp(f, best[0][0], best[0][1], 0.06), fp(f, best[1][0], best[1][1], 0.06)];
}

const F_LEFT: Frame = { ox: -4.2, oy: -1.75, sx: 1.2, sy: 1.15, xMin: 0, xMax: 3, yMin: 0, yMax: 3 };
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;

function TicketPlot({
  f,
  rows,
  params,
  showSplitRing = false,
  highlightId,
}: {
  f: Frame;
  rows: Ticket[];
  params?: Params;
  showSplitRing?: boolean;
  highlightId?: string;
}) {
  const segLine = params ? boundarySegment(params, f) : null;
  return (
    <group>
      <Plot2D f={f} xLabel="urgency cues (x1)" yLabel="wait hrs / 10 (x2)" xTicks={[1, 2, 3]} yTicks={[1, 2, 3]} />
      {rows.map((r) => {
        const col = r.y === 1 ? '#dc2626' : '#2563eb';
        const ringCol = r.split === 'val' ? '#d97706' : r.split === 'test' ? '#7c3aed' : null;
        const pos = fp(f, Math.min(3, r.x1), Math.min(3, r.x2), 0.08);
        return (
          <group key={r.id} position={pos}>
            <mesh scale={r.id === highlightId ? 1.55 : 1}>
              <sphereGeometry args={[0.095, 18, 18]} />
              <meshPhysicalMaterial color={col} clearcoat={1} roughness={0.22} />
            </mesh>
            {showSplitRing && ringCol && (
              <mesh>
                <torusGeometry args={[0.15, 0.025, 10, 24]} />
                <meshBasicMaterial color={ringCol} />
              </mesh>
            )}
          </group>
        );
      })}
      {segLine && <Line points={segLine} color="#16a34a" lineWidth={3.2} />}
    </group>
  );
}

/* ---------- 1. Problem: random weights vs learned weights ---------- */
function InitVsTrainedScene({ trained }: { trained: boolean }) {
  const snap = trained ? BEST_SNAP : RUN_CLEAN[0];
  const tr = evalSet(snap.p, TRAIN_SET);
  const va = evalSet(snap.p, VAL_SET);
  return (
    <group>
      <TicketPlot f={F_LEFT} rows={TICKETS} params={snap.p} />
      <group position={[0.4, 1.55, 0]}>
        <Label position={[0, 0, 0]} size={0.2} color={trained ? '#15803d' : '#b91c1c'} anchorX="left">
          {trained ? `After training (epoch ${BEST_EPOCH})` : 'Before training (random init)'}
        </Label>
        <Label position={[0, -0.48, 0]} size={0.16} color="#0f172a" anchorX="left">
          {`w1 = ${f2(snap.p.w1)},  w2 = ${f2(snap.p.w2)},  b = ${f2(snap.p.b)}`}
        </Label>
        <Label position={[0, -0.92, 0]} size={0.16} color="#334155" anchorX="left">
          {`Train loss: ${f2(tr.loss)}   Train acc: ${pct(tr.acc)}`}
        </Label>
        <Label position={[0, -1.36, 0]} size={0.16} color="#334155" anchorX="left">
          {`Val loss:   ${f2(va.loss)}   Val acc:   ${pct(va.acc)}`}
        </Label>
        <Label position={[0, -1.9, 0]} size={0.15} color="#475569" anchorX="left">
          {trained
            ? 'Green line separates urgent (red) from normal (blue)'
            : 'Random weights put the boundary in the wrong place'}
        </Label>
        <Label position={[0, -2.35, 0]} size={0.14} color="#64748b" anchorX="left">
          World: 16 support tickets (2 features, 2 classes)
        </Label>
      </group>
    </group>
  );
}

export function InitVsTrainedMovie() {
  const [trained, setTrained] = useState(false);
  return (
    <Movie3D
      key={String(trained)}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        trained
          ? `Trained weights at epoch ${BEST_EPOCH}: train accuracy reaches ${pct(BEST_SNAP.trainAcc)} and loss falls to ${f2(BEST_SNAP.trainLoss)}`
          : 'At random initialization, the model knows nothing: wrong weights give wrong predictions and high loss'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Model state">
          <button type="button" aria-pressed={!trained} onClick={() => setTrained(false)}>Untrained (random)</button>
          <button type="button" aria-pressed={trained} onClick={() => setTrained(true)}>Trained (epoch {BEST_EPOCH})</button>
        </div>
      }
    >
      <InitVsTrainedScene trained={trained} />
    </Movie3D>
  );
}

/* ---------- 2. Data collection & cleaning ---------- */
function DataCleanScene({ dirty }: { dirty: boolean }) {
  const t = useSceneTime();
  const snap = dirty ? RUN_DIRTY[35] : RUN_CLEAN[35];
  const rows: Ticket[] = dirty
    ? [...TRAIN_SET, { id: 'OUT', x1: 3.0, x2: 0.3, y: 0, text: 'Outlier (x1=6.5)', split: 'train' }]
    : TRAIN_SET;
  const g = ease(seg(t, 0.2, 1.8));
  return (
    <group>
      <TicketPlot f={F_LEFT} rows={rows} params={snap.p} highlightId={dirty ? 'OUT' : undefined} />
      <group position={[0.45, 1.75, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color="#0f172a" anchorX="left">Raw ingestion log (19 rows)</Label>
        {RAW_RECORDS.map((r, i) => {
          const struck = !dirty && r.kind !== 'clean';
          const col = r.kind === 'clean' ? '#15803d' : struck ? '#94a3b8' : '#dc2626';
          return (
            <group key={r.label} position={[0, -0.45 - i * 0.42, 0]} scale={[1, Math.max(0.01, g), 1]}>
              <RoundedBox args={[0.22, 0.22, 0.08]} radius={0.04} position={[0.11, 0, 0]}>
                <meshStandardMaterial color={col} />
              </RoundedBox>
              <Label position={[0.35, 0, 0]} size={0.15} color={col} anchorX="left">
                {`${r.label} — ${r.note}`}
              </Label>
            </group>
          );
        })}
        <Label position={[0, -2.35, 0]} size={0.15} color={dirty ? '#b91c1c' : '#15803d'} anchorX="left">
          {dirty
            ? `Dirty outlier skews boundary: train loss ${f2(snap.trainLoss)}, w1=${f2(snap.p.w1)}`
            : `Cleaned 10 train tickets: train loss ${f2(snap.trainLoss)}, w1=${f2(snap.p.w1)}`}
        </Label>
      </group>
    </group>
  );
}

export function DataCleanMovie() {
  const [dirty, setDirty] = useState(true);
  return (
    <Movie3D
      key={String(dirty)}
      duration={2}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        dirty
          ? 'Unfiltered log: one corrupt outlier (x1 = 6.5, y = 0) drags the fitted boundary away from the real urgent tickets'
          : 'After deduplicating, dropping nulls and removing the outlier, the boundary aligns with the true tickets'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Dataset quality">
          <button type="button" aria-pressed={dirty} onClick={() => setDirty(true)}>Raw log (with outlier)</button>
          <button type="button" aria-pressed={!dirty} onClick={() => setDirty(false)}>Cleaned 16 tickets</button>
        </div>
      }
    >
      <DataCleanScene dirty={dirty} />
    </Movie3D>
  );
}

/* ---------- 3. Train / Val / Test split & leakage ---------- */
function SplitScene({ leaky }: { leaky: boolean }) {
  const t = useSceneTime();
  const k = seg(t, 0.2, 1.8);
  const splits = [
    { name: `Train (${TRAIN_SET.length})`, role: 'Updates weights via gradients', col: '#2563eb' },
    { name: `Val (${VAL_SET.length})`, role: 'Picks LR, stop epoch, best checkpoint', col: '#d97706' },
    { name: `Test (${TEST_SET.length})`, role: 'Touched ONCE at the very end', col: '#7c3aed' },
  ];
  const valOnlyMean = TRAIN_SET.reduce((s, r) => s + r.x1, 0) / TRAIN_SET.length;
  const leakyMean = TICKETS.reduce((s, r) => s + r.x1, 0) / TICKETS.length;
  return (
    <group>
      <TicketPlot f={F_LEFT} rows={TICKETS} showSplitRing />
      <group position={[0.45, 1.75, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color="#0f172a" anchorX="left">Strict 3-way split (10 / 3 / 3)</Label>
        {splits.map((s, i) => (
          <group key={s.name} position={[0, -0.52 - i * 0.62, 0]}>
            <RoundedBox args={[4.1 * k, 0.5, 0.1]} radius={0.05} position={[2.05 * k, 0, 0]}>
              <meshStandardMaterial color="#f8fafc" />
            </RoundedBox>
            <Label position={[0.14, 0.11, 0.08]} size={0.15} color={s.col} anchorX="left">{s.name}</Label>
            <Label position={[0.14, -0.13, 0.08]} size={0.14} color="#334155" anchorX="left">{s.role}</Label>
          </group>
        ))}
        <Label position={[0, -2.25, 0]} size={0.15} color={leaky ? '#b91c1c' : '#15803d'} anchorX="left">
          {leaky
            ? `Leaky scaler: mean(x1)=${f2(leakyMean)} uses test rows before split!`
            : `Clean scaler: mean(x1)=${f2(valOnlyMean)} fit on Train rows only`}
        </Label>
      </group>
    </group>
  );
}

export function SplitMovie() {
  const [leaky, setLeaky] = useState(false);
  return (
    <Movie3D
      key={String(leaky)}
      duration={2.2}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        leaky
          ? 'Data leakage: fitting normalization or oversampling before splitting leaks test answers into training'
          : 'Split first: Train updates weights, Val guides tuning, Test stays locked until the final check'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Split hygiene">
          <button type="button" aria-pressed={!leaky} onClick={() => setLeaky(false)}>Split before scaling (clean)</button>
          <button type="button" aria-pressed={leaky} onClick={() => setLeaky(true)}>Scale before split (leak)</button>
        </div>
      }
    >
      <SplitScene leaky={leaky} />
    </Movie3D>
  );
}

/* ---------- 4. Forward pass: features -> z -> sigmoid probability ---------- */
const SAMPLE_IDXS = [0, 3, 5, 7]; // T1, T4, T6, T8
function ForwardScene({ idx }: { idx: number }) {
  const t = useSceneTime();
  const tk = TRAIN_SET[idx];
  const p = BEST_SNAP.p;
  const z = p.w1 * tk.x1 + p.w2 * tk.x2 + p.b;
  const prob = sigmoid(z);
  const a1 = ease(seg(t, 0.2, 1.4));
  const a2 = ease(seg(t, 1.4, 2.8));
  const sigFrame: Frame = { ox: 1.0, oy: -1.75, sx: 0.42, sy: 2.3, xMin: -4, xMax: 4, yMin: 0, yMax: 1 };
  return (
    <group>
      {/* Left flow nodes */}
      <Ball position={[-4.0, 1.2, 0]} r={0.34} color="#2563eb" label="x1" />
      <Ball position={[-4.0, -0.4, 0]} r={0.34} color="#7c3aed" label="x2" />
      <Ball position={[-1.4, 0.4, 0]} r={0.4} color="#0f766e" label="z" />
      <Label position={[-4.0, 0.68, 0]} size={0.15} color="#1d4ed8">{`= ${tk.x1}`}</Label>
      <Label position={[-4.0, -0.92, 0]} size={0.15} color="#6d28d9">{`= ${tk.x2}`}</Label>
      <Label position={[-1.4, -0.16, 0]} size={0.16} color="#0f766e">{`= ${f2(z)}`}</Label>
      <Arrow from={[-3.6, 1.1, 0]} to={[-1.85, 0.55, 0]} color="#2563eb" />
      <Arrow from={[-3.6, -0.3, 0]} to={[-1.85, 0.25, 0]} color="#7c3aed" />
      <Label position={[-2.75, 1.18, 0]} size={0.14} color="#1d4ed8">{`× w1=${f2(p.w1)}`}</Label>
      <Label position={[-2.75, -0.42, 0]} size={0.14} color="#6d28d9">{`× w2=${f2(p.w2)}`}</Label>
      <Label position={[-1.4, 1.1, 0]} size={0.14} color="#475569">{`+ b=${f2(p.b)}`}</Label>
      {a1 > 0.2 && (
        <Label position={[-2.7, -1.35, 0]} size={0.15} color="#0f172a">
          {`z = ${f2(p.w1 * tk.x1)} + ${f2(p.w2 * tk.x2)} + (${f2(p.b)}) = ${f2(z)}`}
        </Label>
      )}
      <Label position={[-2.7, -1.85, 0]} size={0.15} color={tk.y === 1 ? '#dc2626' : '#2563eb'}>
        {`Ticket "${tk.text}" (true y = ${tk.y})`}
      </Label>

      {/* Right: sigmoid activation curve */}
      <Plot2D f={sigFrame} xLabel="logit z" yLabel="P(urgent)" xTicks={[-4, 0, 4]} yTicks={[0.5, 1]} />
      <Curve f={sigFrame} fn={sigmoid} color="#16a34a" draw={1} />
      {a2 > 0.05 && (
        <Ball
          position={fp(sigFrame, Math.max(-4, Math.min(4, z)), prob, 0.08)}
          r={0.12}
          color="#f59e0b"
          glow={0.5}
        />
      )}
      <Label position={[2.7, 1.35, 0]} size={0.17} color="#15803d">
        {`p = sigmoid(${f2(z)}) = ${f2(prob)}`}
      </Label>
    </group>
  );
}

export function ForwardMovie() {
  const [idx, setIdx] = useState(5);
  return (
    <Movie3D
      key={idx}
      duration={3.2}
      camera={[0, 0.2, 9.8]}
      caption={() => 'Forward pass: multiply features by weights, add bias to get logit z, then squash through sigmoid into [0, 1]'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Sample ticket">
          {SAMPLE_IDXS.map((i) => (
            <button key={i} type="button" aria-pressed={idx === i} onClick={() => setIdx(i)}>
              {TRAIN_SET[i].id}: {TRAIN_SET[i].text}
            </button>
          ))}
        </div>
      }
    >
      <ForwardScene idx={idx} />
    </Movie3D>
  );
}

/* ---------- 5. Loss: binary cross-entropy penalty bars ---------- */
function LossScene({ badModel }: { badModel: boolean }) {
  const t = useSceneTime();
  const p = badModel ? RUN_CLEAN[0].p : BEST_SNAP.p;
  const g = ease(seg(t, 0.2, 1.8));
  const losses = TRAIN_SET.map((r) => bceItem(predict(p, r.x1, r.x2), r.y));
  const avg = losses.reduce((a, b) => a + b, 0) / losses.length;
  const maxL = 2.6;
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.17} color="#0f172a">
        {`Binary Cross-Entropy per training ticket:  mean loss L = ${f2(avg)}`}
      </Label>
      {TRAIN_SET.map((r, i) => {
        const prob = predict(p, r.x1, r.x2);
        const L = losses[i];
        const h = Math.max(0.03, Math.min(1, L / maxL) * 2.2 * g);
        const x = -4.05 + i * 0.9;
        const col = L > 0.7 ? '#dc2626' : L > 0.3 ? '#f59e0b' : '#16a34a';
        return (
          <group key={r.id} position={[x, -1.25, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.48, h, 0.22]} />
              <meshStandardMaterial color={col} />
            </mesh>
            {g > 0.85 && (
              <Label position={[0, h + 0.22, 0]} size={0.14} color={col}>{f2(L)}</Label>
            )}
            <Label position={[0, -0.25, 0]} size={0.14} color="#334155">{r.id}</Label>
            <Label position={[0, -0.58, 0]} size={0.14} color="#64748b">{`p=${f2(prob)}`}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.25, 0]} size={0.14} color="#475569">
        {badModel
          ? 'Confident wrong guesses get huge -ln(p) penalties; averaging all 10 gives one target to minimize'
          : 'Right predictions near p=1 (or p=0) shrink each bar toward zero'}
      </Label>
    </group>
  );
}

export function LossMovie() {
  const [bad, setBad] = useState(true);
  return (
    <Movie3D
      key={String(bad)}
      duration={2.2}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        bad
          ? 'Cross-entropy punishes confident mistakes sharply: -ln(p) explodes as p approaches the wrong edge'
          : 'Trained weights push every bar down because p agrees with the true ticket labels'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Model weights">
          <button type="button" aria-pressed={bad} onClick={() => setBad(true)}>Untrained (wrong p)</button>
          <button type="button" aria-pressed={!bad} onClick={() => setBad(false)}>Trained (good p)</button>
        </div>
      }
    >
      <LossScene badModel={bad} />
    </Movie3D>
  );
}

/* ---------- 6. Live optimizer steps: watch loss fall & line move ---------- */
const LR_CHOICES = [0.08, 0.55, 1.4] as const;
function TrainStepScene({ lr }: { lr: number }) {
  const t = useSceneTime();
  const snaps = useMemo(() => trainLifecycle(50, lr, false), [lr]);
  const k = Math.min(snaps.length - 1, Math.floor(seg(t, 0.2, 5.8) * snaps.length));
  const cur = snaps[k];
  const fLoss: Frame = { ox: 0.6, oy: -1.55, sx: 3.8 / 50, sy: 2.05 / 1.4, xMin: 0, xMax: 50, yMin: 0, yMax: 1.4 };
  const pts: Vec3[] = snaps.slice(0, k + 1).map((s) => fp(fLoss, s.epoch, Math.min(1.4, s.trainLoss), 0.04));
  return (
    <group>
      <TicketPlot f={F_LEFT} rows={TRAIN_SET} params={cur.p} />
      <Plot2D f={fLoss} xLabel="optimizer step" yLabel="train loss" xTicks={[0, 25, 50]} yTicks={[0.5, 1.0]} />
      {pts.length > 1 && <Line points={pts} color="#dc2626" lineWidth={3} />}
      <Label position={[2.5, 1.8, 0]} size={0.17} color="#0f172a">
        {`Step ${cur.epoch}/50 · loss = ${f2(cur.trainLoss)} · acc = ${pct(cur.trainAcc)}`}
      </Label>
      <Label position={[2.5, 1.38, 0]} size={0.15} color="#475569">
        {`|grad| = ${f2(cur.gradNorm)} · w=[${f2(cur.p.w1)}, ${f2(cur.p.w2)}], b=${f2(cur.p.b)}`}
      </Label>
      <Label position={[0, -2.3, 0]} size={0.14} color="#334155">
        {`Update rule: w <- w - ${lr} * grad   (forward -> loss -> backward -> step)`}
      </Label>
    </group>
  );
}

export function TrainStepMovie() {
  const [lr, setLr] = useState<number>(0.55);
  return (
    <Movie3D
      key={lr}
      duration={6.2}
      camera={[0, 0.2, 9.8]}
      caption={() => `Live gradient descent at lr = ${lr}: each step moves the green boundary and drops the training loss`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Learning rate">
          {LR_CHOICES.map((v) => (
            <button key={v} type="button" aria-pressed={lr === v} onClick={() => setLr(v)}>
              {`lr = ${v}`}
            </button>
          ))}
        </div>
      }
    >
      <TrainStepScene lr={lr} />
    </Movie3D>
  );
}

/* ---------- 7. Validation curve & checkpointing ---------- */
function EvalCheckpointScene({ epoch }: { epoch: number }) {
  const snap = RUN_CLEAN[epoch];
  const fCurve: Frame = { ox: -4.1, oy: -1.65, sx: 4.8 / 80, sy: 2.8 / 1.2, xMin: 0, xMax: 80, yMin: 0, yMax: 1.2 };
  const trPts = RUN_CLEAN.map((s) => fp(fCurve, s.epoch, Math.min(1.2, s.trainLoss), 0.03));
  const vaPts = RUN_CLEAN.map((s) => fp(fCurve, s.epoch, Math.min(1.2, s.valLoss), 0.04));
  const bestPt = fp(fCurve, BEST_EPOCH, BEST_SNAP.valLoss, 0.08);
  const selX = fp(fCurve, epoch, 0, 0.02)[0];
  return (
    <group>
      <Plot2D f={fCurve} xLabel="epoch" yLabel="cross-entropy loss" xTicks={[0, 20, 40, 60, 80]} yTicks={[0.4, 0.8, 1.2]} />
      <Line points={trPts} color="#2563eb" lineWidth={2.6} />
      <Line points={vaPts} color="#d97706" lineWidth={2.8} />
      <Line points={[[selX, fCurve.oy, 0.05], [selX, fCurve.oy + 2.8, 0.05]]} color="#0f172a" lineWidth={2} dashed dashSize={0.08} gapSize={0.06} />
      <Ball position={bestPt} r={0.12} color="#16a34a" glow={0.4} />
      <Label position={[bestPt[0] + 0.18, bestPt[1] + 0.25, 0]} size={0.14} color="#15803d" anchorX="left">
        {`best ckpt (ep ${BEST_EPOCH})`}
      </Label>
      <group position={[1.35, 1.5, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color="#0f172a" anchorX="left">{`Selected epoch ${epoch}`}</Label>
        <Label position={[0, -0.45, 0]} size={0.16} color="#2563eb" anchorX="left">{`Train loss: ${f2(snap.trainLoss)}`}</Label>
        <Label position={[0, -0.88, 0]} size={0.16} color="#d97706" anchorX="left">{`Val loss:   ${f2(snap.valLoss)}`}</Label>
        <Label position={[0, -1.38, 0]} size={0.15} color="#15803d" anchorX="left">
          {`Best val loss: ${f2(BEST_SNAP.valLoss)} at ep ${BEST_EPOCH}`}
        </Label>
        <Label position={[0, -1.86, 0]} size={0.14} color="#475569" anchorX="left">
          {epoch > BEST_EPOCH ? 'Past peak: weights over-sharpen!' : 'Stop & save lowest val loss'}
        </Label>
      </group>
    </group>
  );
}

export function EvalCheckpointMovie() {
  const [epoch, setEpoch] = useState(BEST_EPOCH);
  return (
    <Movie3D
      key={epoch}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        `Save checkpoints during training and pick lowest validation loss (epoch ${BEST_EPOCH}: ${f2(BEST_SNAP.valLoss)}), not the last epoch (${f2(FINAL_SNAP.valLoss)})`
      }
      controls={
        <div className="lsn-calc">
          <label className="m3d-range">
            inspect checkpoint epoch <b>{epoch}</b>
            <input type="range" min={0} max={80} step={2} value={epoch} onChange={(e) => setEpoch(Number(e.target.value))} />
          </label>
          <div className="lsn-pills" role="group" aria-label="Quick checkpoints">
            <button type="button" aria-pressed={epoch === 0} onClick={() => setEpoch(0)}>Epoch 0</button>
            <button type="button" aria-pressed={epoch === BEST_EPOCH} onClick={() => setEpoch(BEST_EPOCH)}>Best (Epoch {BEST_EPOCH})</button>
            <button type="button" aria-pressed={epoch === 80} onClick={() => setEpoch(80)}>Last (Epoch 80)</button>
          </div>
        </div>
      }
    >
      <EvalCheckpointScene epoch={epoch} />
    </Movie3D>
  );
}

/* ---------- 8. Held-out test eval & shipping artifact ---------- */
function ShipScene({ matchedScaler }: { matchedScaler: boolean }) {
  const scaleFactor = matchedScaler ? 1 : 0.45;
  const res = evalSet(BEST_SNAP.p, TEST_SET, scaleFactor, scaleFactor);
  const items = [
    { name: 'weights.safetensors', detail: `w=[${f2(BEST_SNAP.p.w1)}, ${f2(BEST_SNAP.p.w2)}], b=${f2(BEST_SNAP.p.b)}`, col: '#2563eb' },
    { name: 'scaler_params.json', detail: matchedScaler ? 'train scale = 1.00 (matched)' : 'MISSING -> prod skewed 0.45x!', col: matchedScaler ? '#16a34a' : '#dc2626' },
    { name: 'eval_card.json', detail: `test loss ${f2(res.loss)} · acc ${res.right}/${res.total} (${pct(res.acc)})`, col: res.right === 3 ? '#15803d' : '#b91c1c' },
  ];
  return (
    <group>
      <TicketPlot f={F_LEFT} rows={TEST_SET} params={BEST_SNAP.p} showSplitRing />
      <group position={[0.45, 1.82, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color="#0f172a" anchorX="left">Ship bundle (tested once on 3 held-out tickets)</Label>
        {items.map((it, i) => (
          <group key={it.name} position={[0, -0.52 - i * 0.66, 0]}>
            <RoundedBox args={[4.0, 0.54, 0.14]} radius={0.07} position={[2.0, 0, 0]}>
              <meshStandardMaterial color="#f8fafc" />
            </RoundedBox>
            <Label position={[0.15, 0.1, 0.1]} size={0.15} color={it.col} anchorX="left">{it.name}</Label>
            <Label position={[0.15, -0.14, 0.1]} size={0.14} color="#334155" anchorX="left">{it.detail}</Label>
          </group>
        ))}
        <Label position={[0, -2.56, 0]} size={0.15} color={res.right === 3 ? '#15803d' : '#b91c1c'} anchorX="left">
          {matchedScaler
            ? `Ready to ship: ${res.right}/${res.total} test tickets right`
            : `Training-serving skew! Test acc drops to ${res.right}/${res.total}`}
        </Label>
      </group>
    </group>
  );
}

export function ShipMovie() {
  const [matched, setMatched] = useState(true);
  return (
    <Movie3D
      key={String(matched)}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() =>
        matched
          ? 'Ship weights + preprocessing config + eval report together; test set is touched only once to verify generalization'
          : 'Training-serving skew: shipping model weights without the exact train-time preprocessing breaks predictions in production'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Deployment bundle">
          <button type="button" aria-pressed={matched} onClick={() => setMatched(true)}>Matched preprocessing</button>
          <button type="button" aria-pressed={!matched} onClick={() => setMatched(false)}>Forgot scaler (skew)</button>
        </div>
      }
    >
      <ShipScene matchedScaler={matched} />
    </Movie3D>
  );
}

/* ---------- 9. Interview check ---------- */
const INTERVIEW_VIEWS = [
  { id: 'leak', label: 'Split & Leakage' },
  { id: 'loss', label: 'Cross-Entropy' },
  { id: 'ckpt', label: 'Best Checkpoint' },
  { id: 'skew', label: 'Train-Serve Skew' },
] as const;

function LifecycleInterviewScene({ focus }: { focus: (typeof INTERVIEW_VIEWS)[number]['id'] }) {
  const tr0 = evalSet(RUN_CLEAN[0].p, TRAIN_SET);
  const trB = evalSet(BEST_SNAP.p, TRAIN_SET);
  const teOk = evalSet(BEST_SNAP.p, TEST_SET, 1, 1);
  const teSkew = evalSet(BEST_SNAP.p, TEST_SET, 0.45, 0.45);
  const lines: [string, string][] =
    focus === 'leak'
      ? [
          ['Split BEFORE preprocessing', '#1d4ed8'],
          [`Clean train-only mean(x1) = ${f2(TRAIN_SET.reduce((s, r) => s + r.x1, 0) / TRAIN_SET.length)}`, '#15803d'],
          ['Test set stays unseen until final release check', '#334155'],
          ['Val set selects LR, batch size and stop epoch', '#475569'],
        ]
      : focus === 'loss'
      ? [
          ['Loss = mean(-y*ln(p) - (1-y)*ln(1-p))', '#dc2626'],
          [`Random init loss ${f2(tr0.loss)} -> trained ${f2(trB.loss)}`, '#15803d'],
          ['Accuracy is stepped & flat; cross-entropy is smooth', '#334155'],
          ['Gradients (p - y) push confident errors hardest', '#475569'],
        ]
      : focus === 'ckpt'
      ? [
          [`Best val loss ${f2(BEST_SNAP.valLoss)} at epoch ${BEST_EPOCH}`, '#15803d'],
          [`Final epoch 80 val loss rises to ${f2(FINAL_SNAP.valLoss)}`, '#b91c1c'],
          ['Weights grow past best generalization without early stop', '#334155'],
          ['Save optimizer + RNG + step state for safe resume', '#475569'],
        ]
      : [
          [`Matched test accuracy: ${teOk.right}/${teOk.total} (loss ${f2(teOk.loss)})`, '#15803d'],
          [`Skewed scaler (0.45x): ${teSkew.right}/${teSkew.total} (loss ${f2(teSkew.loss)})`, '#b91c1c'],
          ['Ship weights + exact tokenizer/scaler together', '#334155'],
          ['Monitor drift & golden evals after deploy', '#475569'],
        ];
  return (
    <group>
      <TicketPlot f={F_LEFT} rows={TICKETS} params={BEST_SNAP.p} showSplitRing />
      <group position={[0.45, 1.5, 0]}>
        {lines.map(([txt, col], i) => (
          <Label key={txt} position={[0, -i * 0.56, 0]} size={i === 0 ? 0.19 : 0.15} color={col} anchorX="left">
            {txt}
          </Label>
        ))}
      </group>
    </group>
  );
}

export function LifecycleInterviewMovie() {
  const [focus, setFocus] = useState<(typeof INTERVIEW_VIEWS)[number]['id']>('ckpt');
  return (
    <Movie3D
      key={focus}
      duration={1}
      camera={[0, 0.2, 9.8]}
      caption={() => 'Interview check: pick a failure mode to inspect its exact numbers on the 16-ticket model'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Interview topic">
          {INTERVIEW_VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={focus === v.id} onClick={() => setFocus(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      }
    >
      <LifecycleInterviewScene focus={focus} />
    </Movie3D>
  );
}

/* ---------- 10. Recap: all 8 lifecycle stages replayed ---------- */
const STAGES = [
  '1 Data',
  '2 Split',
  '3 Model',
  '4 Loss',
  '5 Step',
  '6 Eval',
  '7 Ckpt',
  '8 Ship',
];

function LifecycleRecapScene() {
  const t = useSceneTime();
  const active = Math.min(7, Math.floor(seg(t, 0.1, 7.2) * 8));
  const snap = active < 4 ? RUN_CLEAN[0] : active === 4 ? RUN_CLEAN[15] : BEST_SNAP;
  const te = evalSet(BEST_SNAP.p, TEST_SET);
  const cols = ['#475569', '#2563eb', '#0f766e', '#dc2626', '#c2410c', '#d97706', '#16a34a', '#7c3aed'];
  return (
    <group>
      {STAGES.map((s, i) => {
        const x = -4.05 + i * 1.15;
        const on = i === active;
        const done = i < active;
        return (
          <group key={s} position={[x, 1.85, 0]}>
            <RoundedBox args={[1.05, 0.44, 0.12]} radius={0.06}>
              <meshStandardMaterial color={on ? cols[i] : done ? '#dcfce7' : '#f1f5f9'} />
            </RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.14} color={on ? '#ffffff' : '#0f172a'}>{s}</Label>
          </group>
        );
      })}
      <TicketPlot f={{ ...F_LEFT, oy: -1.95, sy: 0.95 }} rows={TICKETS} params={snap.p} showSplitRing />
      <group position={[0.45, 0.55, 0]}>
        <Label position={[0, 0, 0]} size={0.18} color={cols[active]} anchorX="left">
          {`Stage: ${STAGES[active]}`}
        </Label>
        <Label position={[0, -0.48, 0]} size={0.15} color="#0f172a" anchorX="left">
          {`Train loss ${f2(snap.trainLoss)} · Val loss ${f2(snap.valLoss)}`}
        </Label>
        <Label position={[0, -0.95, 0]} size={0.15} color="#334155" anchorX="left">
          {active >= 7
            ? `Test pass: ${te.right}/${te.total} (${pct(te.acc)}) shipped!`
            : `Weights: [${f2(snap.p.w1)}, ${f2(snap.p.w2)}], b=${f2(snap.p.b)}`}
        </Label>
      </group>
    </group>
  );
}

export function LifecycleRecapMovie() {
  return (
    <Movie3D
      duration={8}
      camera={[0, 0.2, 9.8]}
      caption={(t) => {
        const i = Math.min(7, Math.floor(seg(t, 0.1, 7.2) * 8));
        return `Recap (${STAGES[i]}): one continuous loop from clean tickets to verified deployment`;
      }}
    >
      <LifecycleRecapScene />
    </Movie3D>
  );
}
