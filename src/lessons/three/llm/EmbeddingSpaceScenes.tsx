/**
 * First-principles 3D scenes for "Meaning as Distance: Embedding Space".
 * Persistent world: 12 short sentences across pets (4), finance (4), and sport (4).
 * Every vector, norm, dot product, cosine similarity, L2 distance, anisotropy drift,
 * truncation accuracy, and nearest-neighbor ranking is computed directly from WORD_VECS.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { Euler, Vector3 } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { FlowArrow, PulseRing } from '../fx';
import { ArrayRow, Arrow, Ball, Bars, Label, Matrix, type Vec3 } from '../mech';

/* ---------- 1. Real miniature embedding table & 12-sentence world ---------- */
export type Topic = 'pets' | 'finance' | 'sport';

/** 3D token embeddings [pets, finance, sport]. Every sentence vector is mean-pooled from these rows. */
export const WORD_VECS: Record<string, Vec3> = {
  // Pets (+X dominant)
  puppy: [1.15, 0.34, -0.32],
  feed: [0.88, -0.10, 0.04],
  dog: [1.06, -0.26, 0.42],
  walk: [0.64, -0.12, 0.46],
  kitten: [1.02, 0.46, -0.38],
  adopt: [0.72, 0.34, -0.24],
  vet: [0.92, 0.24, 0.36],
  book: [0.24, 0.22, 0.10],
  visit: [0.48, 0.08, 0.26],
  hound: [1.05, 0.06, 0.14],
  hungry: [0.78, -0.02, 0.08],
  care: [0.76, 0.18, 0.06],
  // Finance (+Y dominant)
  rent: [0.34, 1.06, -0.26],
  pay: [0.24, 0.96, -0.10],
  monthly: [0.14, 0.78, -0.06],
  bank: [-0.28, 1.12, 0.32],
  balance: [-0.14, 0.92, 0.36],
  check: [0.04, 0.68, 0.22],
  invest: [-0.32, 1.18, -0.30],
  index: [-0.18, 0.94, -0.14],
  funds: [-0.12, 1.04, -0.26],
  save: [0.32, 0.90, 0.28],
  mortgage: [0.36, 1.08, 0.22],
  put: [-0.08, 0.56, 0.02],
  money: [-0.12, 1.06, 0.04],
  stocks: [-0.26, 1.12, -0.16],
  // Sport (+Z dominant)
  kick: [0.36, -0.22, 1.04],
  soccer: [0.24, -0.14, 1.16],
  ball: [0.38, -0.12, 0.94],
  score: [-0.28, 0.34, 1.02],
  winning: [-0.22, 0.32, 0.94],
  goal: [-0.24, 0.30, 1.06],
  run: [0.28, 0.36, 0.92],
  morning: [0.18, 0.28, 0.68],
  marathon: [0.08, 0.32, 1.12],
  serve: [-0.22, -0.24, 0.96],
  tennis: [-0.18, -0.28, 1.12],
  pass: [0.08, 0.06, 0.94],
  striker: [0.04, 0.04, 1.14],
  // Function words (near-zero neutral offset)
  the: [0.03, 0.03, 0.03],
  a: [0.03, 0.03, 0.03],
  in: [0.02, 0.02, 0.02],
  for: [0.02, 0.02, 0.02],
  to: [0.02, 0.02, 0.02],
  into: [0.02, 0.02, 0.02],
  your: [0.03, 0.03, 0.03],
};

export interface SentenceSpec {
  id: string;
  topic: Topic;
  text: string;
  label: string;
  labelOffset: Vec3;
  anchorX: 'center' | 'left' | 'right';
}

export const SENTENCES: SentenceSpec[] = [
  { id: 'P1', topic: 'pets', text: 'Feed the puppy', label: 'Feed the puppy', labelOffset: [0.22, -0.02, 0], anchorX: 'left' },
  { id: 'P2', topic: 'pets', text: 'Walk the dog', label: 'Walk the dog', labelOffset: [0.20, -0.18, 0], anchorX: 'left' },
  { id: 'P3', topic: 'pets', text: 'Adopt a kitten', label: 'Adopt a kitten', labelOffset: [0.22, 0.04, 0], anchorX: 'left' },
  { id: 'P4', topic: 'pets', text: 'Book a vet visit', label: 'Book a vet visit', labelOffset: [-0.14, 0.24, 0], anchorX: 'right' },
  { id: 'F1', topic: 'finance', text: 'Pay the monthly rent', label: 'Pay monthly rent', labelOffset: [0.22, 0.02, 0], anchorX: 'left' },
  { id: 'F2', topic: 'finance', text: 'Check your bank balance', label: 'Bank balance', labelOffset: [-0.22, 0.02, 0], anchorX: 'right' },
  { id: 'F3', topic: 'finance', text: 'Invest in index funds', label: 'Invest index funds', labelOffset: [0.0, 0.26, 0], anchorX: 'center' },
  { id: 'F4', topic: 'finance', text: 'Save for a mortgage', label: 'Save for mortgage', labelOffset: [-0.14, -0.20, 0], anchorX: 'right' },
  { id: 'S1', topic: 'sport', text: 'Kick the soccer ball', label: 'Kick soccer ball', labelOffset: [-0.08, -0.28, 0], anchorX: 'right' },
  { id: 'S2', topic: 'sport', text: 'Score the winning goal', label: 'Score winning goal', labelOffset: [-0.22, 0.22, 0], anchorX: 'right' },
  { id: 'S3', topic: 'sport', text: 'Run a morning marathon', label: 'Morning marathon', labelOffset: [-0.12, -0.22, 0], anchorX: 'right' },
  { id: 'S4', topic: 'sport', text: 'Serve the tennis ball', label: 'Serve tennis ball', labelOffset: [0.16, -0.02, 0], anchorX: 'left' },
];

export interface QuerySpec {
  id: string;
  topic: Topic | 'mixed';
  text: string;
  short: string;
  labelOffset: Vec3;
  anchorX: 'center' | 'left' | 'right';
}

export const QUERIES: QuerySpec[] = [
  { id: 'Q1', topic: 'pets', text: 'Care for a hungry hound', short: 'Care for hungry hound', labelOffset: [0.25, 0.34, 0.2], anchorX: 'left' },
  { id: 'Q2', topic: 'finance', text: 'Put money into stocks', short: 'Put money in stocks', labelOffset: [-0.72, 0.24, 0.2], anchorX: 'right' },
  { id: 'Q3', topic: 'sport', text: 'Pass to the striker', short: 'Pass to the striker', labelOffset: [0.26, 0.22, 0.2], anchorX: 'left' },
  { id: 'Q4', topic: 'mixed', text: 'Save for a puppy', short: 'Save for a puppy', labelOffset: [0.22, 0.16, 0.2], anchorX: 'left' },
];

export const TOPIC_COL: Record<Topic | 'mixed', string> = {
  pets: '#2563eb',
  finance: '#0d9488',
  sport: '#ea580c',
  mixed: '#7c3aed',
};

/* ---------- 2. Real vector arithmetic ---------- */
export const tokenize = (text: string) => text.toLowerCase().trim().split(/\s+/);

export function embedSentence(text: string): Vec3 {
  const toks = tokenize(text);
  let x = 0;
  let y = 0;
  let z = 0;
  for (const w of toks) {
    const v = WORD_VECS[w] ?? [0, 0, 0];
    x += v[0];
    y += v[1];
    z += v[2];
  }
  const n = Math.max(1, toks.length);
  return [x / n, y / n, z / n];
}

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const l2 = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const scaleVec = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const addVec = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerpVec = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export function normalize(a: Vec3): Vec3 {
  const n = norm(a);
  return n < 1e-9 ? [0, 0, 0] : [a[0] / n, a[1] / n, a[2] / n];
}

export function cosine(a: Vec3, b: Vec3): number {
  const d = norm(a) * norm(b);
  return d < 1e-9 ? 0 : dot(a, b) / d;
}

export function angleDeg(a: Vec3, b: Vec3): number {
  const c = Math.max(-1, Math.min(1, cosine(a, b)));
  return (Math.acos(c) * 180) / Math.PI;
}

/** Simulate pretrained-model anisotropy by pulling unit vectors toward a shared cone bias mu. */
export function anisotropicVec(u: Vec3, alpha: number): Vec3 {
  const bias = 1.65 * alpha;
  return normalize([u[0] + bias, u[1] + bias, u[2] + bias]);
}

export function truncateVec(v: Vec3, dims: 1 | 2 | 3): Vec3 {
  if (dims === 3) return v;
  if (dims === 2) return [v[0], v[1], 0];
  return [v[0], 0, 0];
}

/** Incompatible model B: axes permuted so Pets->Finance, Finance->Sport, Sport->Pets. */
export const rotateModelB = (v: Vec3): Vec3 => [v[2], v[0], v[1]];

export const SENT_RAW: Vec3[] = SENTENCES.map((s) => embedSentence(s.text));
export const SENT_UNIT: Vec3[] = SENT_RAW.map(normalize);

export function clusterStats(vecs: Vec3[]) {
  let wSum = 0;
  let wCnt = 0;
  let bSum = 0;
  let bCnt = 0;
  for (let i = 0; i < vecs.length; i++) {
    for (let j = i + 1; j < vecs.length; j++) {
      const c = cosine(vecs[i], vecs[j]);
      if (SENTENCES[i].topic === SENTENCES[j].topic) {
        wSum += c;
        wCnt++;
      } else {
        bSum += c;
        bCnt++;
      }
    }
  }
  const within = wSum / Math.max(1, wCnt);
  const between = bSum / Math.max(1, bCnt);
  return { within, between, gap: within - between };
}

export function oneNnAccuracy(dims: 1 | 2 | 3): number {
  const proj = SENT_RAW.map((v) => truncateVec(v, dims));
  let ok = 0;
  for (let i = 0; i < proj.length; i++) {
    let best = -1;
    let bestC = -Infinity;
    for (let j = 0; j < proj.length; j++) {
      if (i === j) continue;
      const c = cosine(proj[i], proj[j]);
      if (c > bestC) {
        bestC = c;
        best = j;
      }
    }
    if (best >= 0 && SENTENCES[best].topic === SENTENCES[i].topic) ok++;
  }
  return ok;
}

export function rankByCosine(q: Vec3, pool: Vec3[] = SENT_UNIT) {
  return SENTENCES.map((s, idx) => ({
    idx,
    spec: s,
    score: cosine(q, pool[idx]),
  })).sort((a, b) => b.score - a.score);
}

const f2 = (v: number) => v.toFixed(2);
const fmtVec = (v: Vec3) => `[${v.map(f2).join(', ')}]`;

/* ---------- 3. Shared 3D geometry primitives ---------- */
const SPACE_CENTER: Vec3 = [-1.45, -0.45, 0];
const SPACE_ROT: [number, number, number] = [0.24, -0.78, 0];
const SPACE_EULER = new Euler(...SPACE_ROT);
const SPACE_SCALE = 1.78;
const CAM: [number, number, number] = [0, 0.25, 9.6];

const spacePos = (v: Vec3, scale = SPACE_SCALE): Vec3 => [v[0] * scale, v[1] * scale, v[2] * scale];

/** Compute world-space position after the shared 3D group rotation so billboard labels offset cleanly in screen XY. */
function toWorld(local: Vec3, center: Vec3 = SPACE_CENTER, euler: Euler = SPACE_EULER): Vec3 {
  const p = new Vector3(local[0], local[1], local[2]).applyEuler(euler);
  return [center[0] + p.x, center[1] + p.y, center[2] + p.z];
}

function SpaceAxes({
  len = 1.18,
  scale = SPACE_SCALE,
  grow = 1,
  showLabels = true,
  dimZ = false,
  dimY = false,
}: {
  len?: number;
  scale?: number;
  grow?: number;
  showLabels?: boolean;
  dimZ?: boolean;
  dimY?: boolean;
}) {
  const g = ease(grow);
  const axes: { dir: Vec3; col: string; name: string; dim: boolean }[] = [
    { dir: [1, 0, 0], col: TOPIC_COL.pets, name: 'd₁ pets', dim: false },
    { dir: [0, 1, 0], col: TOPIC_COL.finance, name: 'd₂ finance', dim: dimY },
    { dir: [0, 0, 1], col: TOPIC_COL.sport, name: 'd₃ sport', dim: dimZ },
  ];
  return (
    <group>
      {axes.map((a) => {
        const l = len * scale * g;
        const tip = spacePos(scaleVec(a.dir, len * g), scale);
        const start = spacePos(scaleVec(a.dir, -0.25 * g), scale);
        const col = a.dim ? '#cbd5e1' : a.col;
        return (
          <group key={a.name}>
            {l > 0.05 && <Arrow from={start} to={tip} color={col} width={a.dim ? 1.4 : 2.4} head={0.18} />}
            {showLabels && g > 0.9 && (
              <Label position={spacePos(scaleVec(a.dir, len + 0.16), scale)} size={0.15} color={col}>
                {a.name}
              </Label>
            )}
          </group>
        );
      })}
    </group>
  );
}

function UnitSphere({ scale = SPACE_SCALE, opacity = 0.28 }: { scale?: number; opacity?: number }) {
  const rings = useMemo(() => {
    const N = 48;
    const mk = (fn: (th: number) => Vec3) => Array.from({ length: N + 1 }, (_, i) => fn((i / N) * Math.PI * 2));
    return [
      mk((th) => [Math.cos(th) * scale, Math.sin(th) * scale, 0]),
      mk((th) => [Math.cos(th) * scale, 0, Math.sin(th) * scale]),
      mk((th) => [0, Math.cos(th) * scale, Math.sin(th) * scale]),
    ];
  }, [scale]);
  return (
    <group>
      <mesh>
        <sphereGeometry args={[scale, 28, 24]} />
        <meshBasicMaterial color="#93c5fd" transparent opacity={0.07} depthWrite={false} />
      </mesh>
      {rings.map((pts, i) => (
        <Line key={i} points={pts} color="#94a3b8" lineWidth={1.1} transparent opacity={opacity} />
      ))}
    </group>
  );
}

function AngleArc({
  a,
  b,
  radius = 0.45,
  scale = SPACE_SCALE,
  color = '#7c3aed',
  label,
}: {
  a: Vec3;
  b: Vec3;
  radius?: number;
  scale?: number;
  color?: string;
  label?: string;
}) {
  const { pts, mid } = useMemo(() => {
    const ua = new Vector3(...normalize(a));
    const ub = new Vector3(...normalize(b));
    const d = Math.max(-0.999, Math.min(0.999, ua.dot(ub)));
    const omega = Math.acos(d);
    const out: Vec3[] = [];
    const steps = 20;
    const r = radius * scale;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      let v: Vector3;
      if (omega < 0.01) v = ua.clone();
      else {
        const s0 = Math.sin((1 - f) * omega) / Math.sin(omega);
        const s1 = Math.sin(f * omega) / Math.sin(omega);
        v = ua.clone().multiplyScalar(s0).add(ub.clone().multiplyScalar(s1)).normalize();
      }
      out.push([v.x * r, v.y * r, v.z * r]);
    }
    const m = out[Math.floor(steps / 2)];
    const mScaled: Vec3 = [m[0] * 1.28, m[1] * 1.28, m[2] * 1.28];
    return { pts: out, mid: mScaled };
  }, [a, b, radius, scale]);
  return (
    <group>
      <Line points={pts} color={color} lineWidth={2.8} />
      {label && (
        <Label position={mid} size={0.14} color={color}>
          {label}
        </Label>
      )}
    </group>
  );
}

/** Persistent 12-sentence points & optional origin arrows, with world-space billboard labels that never overlap. */
function SentenceCloud({
  vecs,
  show = 1,
  arrows = false,
  highlight,
  dimOthers = false,
  showLabels = true,
  labelIndices,
  scale = SPACE_SCALE,
  center = SPACE_CENTER,
  customLabel,
}: {
  vecs: Vec3[];
  show?: number;
  arrows?: boolean;
  highlight?: number[];
  dimOthers?: boolean;
  showLabels?: boolean;
  labelIndices?: number[];
  scale?: number;
  center?: Vec3;
  customLabel?: (idx: number) => string;
}) {
  const hiSet = useMemo(() => (highlight ? new Set(highlight) : null), [highlight]);
  const labSet = useMemo(() => (labelIndices ? new Set(labelIndices) : null), [labelIndices]);
  return (
    <group>
      <group position={center} rotation={SPACE_ROT}>
        {SENTENCES.map((s, i) => {
          const pop = ease(seg(show * SENTENCES.length, i * 0.72, i * 0.72 + 2.5));
          if (pop <= 0.01) return null;
          const v = scaleVec(vecs[i], pop);
          const pos = spacePos(v, scale);
          const isHi = hiSet ? hiSet.has(i) : true;
          const dimmed = dimOthers && !isHi;
          const col = dimmed ? '#cbd5e1' : TOPIC_COL[s.topic];
          return (
            <group key={s.id}>
              {arrows && (
                <Arrow from={[0, 0, 0]} to={pos} color={col} width={isHi && hiSet ? 2.6 : 1.7} head={0.13} />
              )}
              <Ball
                position={pos}
                r={isHi && hiSet ? 0.095 : dimmed ? 0.06 : 0.08}
                color={col}
                glow={isHi && hiSet ? 0.4 : 0}
              />
            </group>
          );
        })}
      </group>
      {showLabels &&
        SENTENCES.map((s, i) => {
          const pop = ease(seg(show * SENTENCES.length, i * 0.72, i * 0.72 + 2.5));
          if (pop <= 0.85) return null;
          const isHi = hiSet ? hiSet.has(i) : true;
          if (labSet && !labSet.has(i)) return null;
          if (dimOthers && !isHi && !labSet) return null;
          const w = toWorld(spacePos(vecs[i], scale), center);
          const lx = w[0] + s.labelOffset[0];
          const ly = w[1] + s.labelOffset[1];
          const lz = w[2] + s.labelOffset[2] + 0.1;
          return (
            <Label
              key={`lbl-${s.id}`}
              position={[lx, ly, lz]}
              size={isHi && hiSet ? 0.135 : 0.125}
              color={dimOthers && !isHi ? '#94a3b8' : TOPIC_COL[s.topic]}
              anchorX={s.anchorX}
              maxWidth={1.6}
            >
              {customLabel ? customLabel(i) : s.label}
            </Label>
          );
        })}
    </group>
  );
}

/* ---------- STEP 1: Bag-of-words breaks on synonyms ---------- */
const BOW_VOCAB = ['feed', 'puppy', 'care', 'hungry', 'hound', 'invest', 'funds'];
const BOW_ROWS: { label: string; vec: number[]; col: string }[] = [
  { label: 'Feed the puppy', vec: [1, 1, 0, 0, 0, 0, 0], col: '#93c5fd' },
  { label: 'Care for a hungry hound', vec: [0, 0, 1, 1, 1, 0, 0], col: '#fde68a' },
  { label: 'Invest in index funds', vec: [0, 0, 0, 0, 0, 1, 1], col: '#99f6e4' },
];

function bowCos(a: number[], b: number[]): number {
  let d = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    d += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return d / (Math.sqrt(na) * Math.sqrt(nb));
}

function BagOfWordsScene() {
  const t = useSceneTime();
  const scanCol = Math.min(BOW_VOCAB.length - 1, Math.floor(seg(t, 0.8, 4.2) * BOW_VOCAB.length));
  const reveal = ease(seg(t, 4.3, 5.6));
  const cHound = bowCos(BOW_ROWS[0].vec, BOW_ROWS[1].vec);
  const cFunds = bowCos(BOW_ROWS[0].vec, BOW_ROWS[2].vec);

  return (
    <group>
      <Label position={[-2.3, 1.65, 0]} size={0.17} color="#334155">
        bag-of-words: 1 if word appears, 0 if absent
      </Label>
      {BOW_VOCAB.map((w, c) => (
        <Label key={w} position={[-3.8 + c * 0.52, 1.25, 0]} size={0.12} color={c === scanCol ? '#b45309' : '#64748b'}>
          {w}
        </Label>
      ))}
      {BOW_ROWS.map((r, ri) => {
        const y = 0.65 - ri * 0.95;
        const marks: Record<number, string> = {};
        r.vec.forEach((v, ci) => {
          if (v === 1) marks[ci] = r.col;
        });
        return (
          <group key={r.label}>
            <Label position={[-4.06, y + 0.34, 0]} size={0.14} color="#1e293b" anchorX="left">
              {r.label}
            </Label>
            <ArrayRow values={r.vec} x={-2.24} y={y} cell={0.52} marks={marks} showIndex={false} />
          </group>
        );
      })}
      {/* Vertical column scanner */}
      <mesh position={[-3.8 + scanCol * 0.52, -0.3, -0.15]}>
        <boxGeometry args={[0.48, 2.55, 0.04]} />
        <meshBasicMaterial color="#fef08a" transparent opacity={0.45} />
      </mesh>
      <Label position={[-2.25, -2.05, 0]} size={0.15} color="#b91c1c">
        shared active slots = 0  (no word overlap)
      </Label>

      {/* Right side: orthogonal axes at 90 degrees */}
      <group position={[2.25, -0.85, 0]} rotation={[0.24, -0.78, 0]}>
        <Arrow from={[0, 0, 0]} to={[1.85, 0, 0]} color={TOPIC_COL.pets} width={3} head={0.2} />
        <Arrow from={[0, 0, 0]} to={[0, 1.85, 0]} color="#d97706" width={3} head={0.2} />
        <Arrow from={[0, 0, 0]} to={[0, 0, 1.85]} color={TOPIC_COL.finance} width={3} head={0.2} />
        <AngleArc a={[1, 0, 0]} b={[0, 1, 0]} radius={0.55} scale={1.1} color="#dc2626" label="90°" />
        <AngleArc a={[1, 0, 0]} b={[0, 0, 1]} radius={0.62} scale={1.1} color="#64748b" />
      </group>
      <Label position={[3.35, -1.35, 0.4]} size={0.135} color={TOPIC_COL.pets}>
        Feed the puppy
      </Label>
      <Label position={[2.25, 1.15, 0.2]} size={0.135} color="#b45309">
        Care for hungry hound
      </Label>
      <Label position={[1.15, -1.35, 0.4]} size={0.135} color={TOPIC_COL.finance}>
        Invest in index funds
      </Label>
      {reveal > 0.1 && (
        <Label position={[2.3, -2.02, 0]} size={0.145} color="#b91c1c">
          {`cos(puppy, hound) = ${f2(cHound)}   cos(puppy, funds) = ${f2(cFunds)}`}
        </Label>
      )}
    </group>
  );
}

export function BagOfWordsFailMovie() {
  return (
    <Movie3D
      duration={6.2}
      camera={CAM}
      caption={(t) =>
        t < 4.2
          ? 'Scan every word slot: "Feed the puppy" and "Care for a hungry hound" never share a 1'
          : 'Zero overlap puts synonyms 90° apart: cos = 0.00, identical to unrelated finance text'
      }
    >
      <BagOfWordsScene />
    </Movie3D>
  );
}

/* ---------- STEP 2: Embedding matrix lookup + mean pooling ---------- */
const STEP2_SENTS = [0, 3, 6, 8]; // P1 Feed puppy, P4 Book vet, F3 Invest funds, S1 Kick soccer

function LookupAndPoolScene({ sentIdx }: { sentIdx: number }) {
  const t = useSceneTime();
  const s = SENTENCES[sentIdx];
  const toks = useMemo(() => tokenize(s.text), [s.text]);
  const tokVecs = useMemo(() => toks.map((w) => WORD_VECS[w] ?? ([0, 0, 0] as Vec3)), [toks]);
  const pooled = useMemo(() => embedSentence(s.text), [s.text]);
  const activeRow = Math.min(toks.length - 1, Math.floor(seg(t, 0.4, 2.8) * toks.length));
  const poolProg = ease(seg(t, 2.9, 4.8));
  const finalShow = ease(seg(t, 4.5, 5.8));

  return (
    <group>
      <Label position={[-2.2, 1.65, 0]} size={0.16} color="#334155">
        {`token rows in embedding matrix E`}
      </Label>
      {['d₁ pets', 'd₂ fin', 'd₃ spt'].map((h, ci) => (
        <Label key={h} position={[-2.78 + ci * 0.62, 1.28, 0]} size={0.13} color={[TOPIC_COL.pets, TOPIC_COL.finance, TOPIC_COL.sport][ci]}>
          {h}
        </Label>
      ))}
      <Matrix data={tokVecs} x={-2.16} y={0.22} cell={0.62} heat highlight={{ r: activeRow }} />
      {toks.map((w, ri) => {
        const py = ((toks.length - 1) / 2 - ri) * 0.62 + 0.22;
        return (
          <Label key={`${w}-${ri}`} position={[-3.32, py, 0]} size={0.15} color={ri === activeRow ? '#b45309' : '#1e293b'} anchorX="right">
            {w}
          </Label>
        );
      })}
      <Label position={[-2.2, -1.65, 0]} size={0.14} color={TOPIC_COL[s.topic]}>
        {`mean pool (1/${toks.length}) = ${fmtVec(pooled)}   |v| = ${f2(norm(pooled))}`}
      </Label>

      <FlowArrow start={[-0.85, 0.22, 0]} end={[0.35, 0.22, 0]} bend={0.12} progress={poolProg} active={poolProg > 0 && poolProg < 1} glow={TOPIC_COL[s.topic]} />
      <Label position={[-0.25, 0.58, 0]} size={0.135} color="#475569">
        average
      </Label>

      {/* Right side: 3D axes + token rays + mean-pooled sentence ray */}
      <group position={[2.35, -0.55, 0]} rotation={SPACE_ROT}>
        <SpaceAxes len={1.15} scale={1.65} showLabels />
        {tokVecs.map((tv, ri) => {
          const g = ease(seg(t, 0.4 + ri * 0.5, 1.1 + ri * 0.5));
          if (g <= 0.02) return null;
          return <Arrow key={`tv-${ri}`} from={[0, 0, 0]} to={spacePos(scaleVec(tv, g), 1.65)} color="#94a3b8" width={1.4} head={0.1} />;
        })}
        {finalShow > 0.02 && (
          <group>
            <Arrow from={[0, 0, 0]} to={spacePos(scaleVec(pooled, finalShow), 1.65)} color={TOPIC_COL[s.topic]} width={3.6} head={0.18} />
            <Ball position={spacePos(scaleVec(pooled, finalShow), 1.65)} r={0.11} color={TOPIC_COL[s.topic]} glow={0.5} />
            {finalShow > 0.9 && <PulseRing position={spacePos(pooled, 1.65)} color={TOPIC_COL[s.topic]} radius={0.22} />}
          </group>
        )}
      </group>
      {finalShow > 0.9 && (
        <Label position={[2.4, 1.65, 0]} size={0.155} color={TOPIC_COL[s.topic]}>
          {`${s.text}  →  ${fmtVec(pooled)}`}
        </Label>
      )}
    </group>
  );
}

export function LookupAndPoolMovie() {
  const [idx, setIdx] = useState(0);
  const s = SENTENCES[idx];
  const toks = tokenize(s.text);
  const pooled = embedSentence(s.text);
  return (
    <Movie3D
      duration={6.2}
      camera={CAM}
      caption={(t) =>
        t < 2.9
          ? `Look up each token in matrix E for "${s.text}"`
          : `Average the ${toks.length} token vectors into one 3D sentence point: ${fmtVec(pooled)}`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Choose a sentence">
            {STEP2_SENTS.map((si) => (
              <button key={SENTENCES[si].id} type="button" aria-pressed={idx === si} onClick={() => setIdx(si)}>
                {SENTENCES[si].text}
              </button>
            ))}
          </div>
          <p className="m3d-controls__note">
            Mean pooling: ({toks.map((w) => fmtVec(WORD_VECS[w])).join(' + ')}) / {toks.length} = <b>{fmtVec(pooled)}</b>, length |v| = <b>{f2(norm(pooled))}</b>.
          </p>
        </div>
      }
    >
      <LookupAndPoolScene sentIdx={idx} />
    </Movie3D>
  );
}

/* ---------- STEP 3: 12 sentences fly into 3D space and cluster by meaning ---------- */
function ClusterSpaceScene({ filter, showArrows }: { filter: Topic | 'all'; showArrows: boolean }) {
  const t = useSceneTime();
  const fly = seg(t, 0.25, 5.2);
  const barGrow = seg(t, 3.0, 5.6);
  const hi = useMemo(
    () => (filter === 'all' ? undefined : SENTENCES.map((s, i) => (s.topic === filter ? i : -1)).filter((i) => i >= 0)),
    [filter],
  );
  const stats = useMemo(() => clusterStats(SENT_RAW), []);
  const filterWithin = useMemo(() => {
    if (filter === 'all') return stats.within;
    const idxs = SENTENCES.map((s, i) => (s.topic === filter ? i : -1)).filter((i) => i >= 0);
    let sum = 0;
    let cnt = 0;
    for (let a = 0; a < idxs.length; a++) {
      for (let b = a + 1; b < idxs.length; b++) {
        sum += cosine(SENT_RAW[idxs[a]], SENT_RAW[idxs[b]]);
        cnt++;
      }
    }
    return sum / Math.max(1, cnt);
  }, [filter, stats.within]);

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes grow={seg(t, 0, 1.0)} />
      </group>
      <SentenceCloud vecs={SENT_RAW} show={fly} arrows={showArrows} highlight={hi} dimOthers={filter !== 'all'} />

      {/* Right side: live cluster cohesion bars */}
      <group position={[0, 0, 0]}>
        <Label position={[2.85, 1.55, 0]} size={0.165} color="#334155">
          mean cosine similarity
        </Label>
        <Bars
          values={[filterWithin, stats.between]}
          labels={[filter === 'all' ? 'same topic' : `${filter} pairs`, 'other topics']}
          x={2.85}
          y={-1.15}
          width={0.78}
          gap={0.55}
          maxH={2.1}
          colors={[filter === 'all' ? '#16a34a' : TOPIC_COL[filter], '#94a3b8']}
          grow={barGrow}
        />
        <Label position={[2.85, -1.85, 0]} size={0.145} color="#15803d">
          {`topic separation gap = +${f2(filterWithin - stats.between)}`}
        </Label>
      </group>
    </group>
  );
}

export function ClusterSpaceMovie() {
  const [filter, setFilter] = useState<Topic | 'all'>('all');
  const [arrows, setArrows] = useState(false);
  const stats = useMemo(() => clusterStats(SENT_RAW), []);
  return (
    <Movie3D
      duration={6.2}
      camera={CAM}
      caption={(t) =>
        t < 4.5
          ? 'All 12 sentences embed into the same 3D space: similar meanings land in the same region'
          : 'Same-topic sentences share direction even with zero overlapping words. Drag to orbit'
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-row">
            <div className="lsn-pills" role="group" aria-label="Filter topic">
              {(['all', 'pets', 'finance', 'sport'] as const).map((tp) => (
                <button key={tp} type="button" aria-pressed={filter === tp} onClick={() => setFilter(tp)}>
                  {tp === 'all' ? 'All 12' : tp[0].toUpperCase() + tp.slice(1)}
                </button>
              ))}
            </div>
            <div className="lsn-pills" role="group" aria-label="Vector style">
              <button type="button" aria-pressed={!arrows} onClick={() => setArrows(false)}>
                Points
              </button>
              <button type="button" aria-pressed={arrows} onClick={() => setArrows(true)}>
                Vectors from origin
              </button>
            </div>
          </div>
          <p className="m3d-controls__note">
            Across all 12 sentences: avg within-topic cosine = <b>{stats.within.toFixed(3)}</b> vs between-topic = <b>{stats.between.toFixed(3)}</b> (gap <b>+{stats.gap.toFixed(3)}</b>).
          </p>
        </div>
      }
    >
      <ClusterSpaceScene filter={filter} showArrows={arrows} />
    </Movie3D>
  );
}

/* ---------- STEP 4: Why Euclidean distance fails — length vs direction ---------- */
function LengthVsDirectionScene({ lenMult, metric }: { lenMult: number; metric: 'l2' | 'cos' }) {
  const t = useSceneTime();
  const draw = ease(seg(t, 0.2, 1.4));
  const p1 = SENT_RAW[0]; // Feed the puppy
  const p2 = scaleVec(SENT_RAW[1], lenMult); // Walk the dog * alpha
  const f4 = SENT_RAW[7]; // Save for a mortgage
  const l2P2 = l2(p1, p2);
  const l2F4 = l2(p1, f4);
  const cP2 = cosine(p1, p2);
  const cF4 = cosine(p1, f4);
  const l2Wrong = l2P2 > l2F4;
  const sc = 1.42;

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes scale={sc} showLabels />
        {/* Faint background points for context */}
        {SENTENCES.map((s, i) => {
          if (i === 0 || i === 1 || i === 7) return null;
          return <Ball key={s.id} position={spacePos(SENT_RAW[i], sc)} r={0.055} color="#cbd5e1" />;
        })}
        {/* Three focal vectors */}
        <Arrow from={[0, 0, 0]} to={spacePos(p1, sc)} color={TOPIC_COL.pets} width={3.2} head={0.16} />
        <Ball position={spacePos(p1, sc)} r={0.095} color={TOPIC_COL.pets} glow={0.35} />

        <Arrow from={[0, 0, 0]} to={spacePos(scaleVec(p2, draw), sc)} color="#3b82f6" width={3.2} head={0.16} />
        <Ball position={spacePos(scaleVec(p2, draw), sc)} r={0.1} color="#3b82f6" glow={0.35} />

        <Arrow from={[0, 0, 0]} to={spacePos(f4, sc)} color={TOPIC_COL.finance} width={3.0} head={0.16} />
        <Ball position={spacePos(f4, sc)} r={0.095} color={TOPIC_COL.finance} glow={0.3} />

        {metric === 'l2' && draw > 0.3 && (
          <>
            <Line points={[spacePos(p1, sc), spacePos(p2, sc)]} color="#dc2626" lineWidth={3.2} dashed dashSize={0.09} gapSize={0.05} />
            <Line points={[spacePos(p1, sc), spacePos(f4, sc)]} color="#16a34a" lineWidth={2.8} dashed dashSize={0.09} gapSize={0.05} />
          </>
        )}
        {metric === 'cos' && (
          <>
            <AngleArc a={p1} b={p2} radius={0.55} scale={sc} color="#2563eb" label={`${Math.round(angleDeg(p1, p2))}°`} />
            <AngleArc a={p1} b={f4} radius={0.38} scale={sc} color="#0d9488" label={`${Math.round(angleDeg(p1, f4))}°`} />
          </>
        )}
      </group>

      {/* World-space labels for the 3 focal vectors */}
      <Label position={addVec(toWorld(spacePos(p1, sc)), [0.22, -0.02, 0.1])} size={0.135} color={TOPIC_COL.pets} anchorX="left">
        Feed the puppy (anchor)
      </Label>
      <Label position={addVec(toWorld(spacePos(p2, sc)), [0.05, -0.24, 0.1])} size={0.135} color="#1d4ed8">
        {`Walk the dog (×${lenMult.toFixed(1)})`}
      </Label>
      <Label position={addVec(toWorld(spacePos(f4, sc)), [0.18, 0.22, 0.1])} size={0.135} color={TOPIC_COL.finance} anchorX="left">
        Save for mortgage
      </Label>

      {/* Right side: metric bars */}
      <Label position={[2.85, 1.58, 0]} size={0.16} color="#334155">
        {metric === 'l2' ? 'Euclidean L2 distance (smaller = closer)' : 'Cosine similarity (larger = closer)'}
      </Label>
      <Bars
        values={metric === 'l2' ? [l2P2, l2F4] : [cP2, cF4]}
        labels={['Walk dog (Pets)', 'Mortgage (Finance)']}
        x={2.85}
        y={-1.1}
        width={0.82}
        gap={0.6}
        maxH={2.05}
        colors={metric === 'l2' ? [l2Wrong ? '#dc2626' : '#2563eb', l2Wrong ? '#16a34a' : '#0d9488'] : ['#2563eb', '#94a3b8']}
      />
      <Label position={[2.85, -1.85, 0]} size={0.145} color={metric === 'l2' && l2Wrong ? '#b91c1c' : '#15803d'}>
        {metric === 'l2'
          ? l2Wrong
            ? `L2 picks FINANCE (${f2(l2F4)} < ${f2(l2P2)})!`
            : `L2 picks Pets (${f2(l2P2)} <= ${f2(l2F4)})`
          : `Cosine picks PETS (${f2(cP2)} > ${f2(cF4)}) at any length`}
      </Label>
    </group>
  );
}

export function LengthVsDirectionMovie() {
  const [lenMult, setLenMult] = useState(2.4);
  const [metric, setMetric] = useState<'l2' | 'cos'>('l2');
  const p1 = SENT_RAW[0];
  const p2 = scaleVec(SENT_RAW[1], lenMult);
  const f4 = SENT_RAW[7];
  const l2P2 = l2(p1, p2);
  const l2F4 = l2(p1, f4);
  const cP2 = cosine(p1, p2);
  const cF4 = cosine(p1, f4);

  return (
    <Movie3D
      duration={4.2}
      camera={CAM}
      caption={() =>
        metric === 'l2'
          ? `Length = ${lenMult.toFixed(1)}×: Euclidean distance measures tip-to-tip gaps (${l2P2 > l2F4 ? 'wrong cluster wins!' : 'pets wins'})`
          : `Cosine ignores length (${lenMult.toFixed(1)}×) and locks onto angle (${Math.round(angleDeg(p1, p2))}° vs ${Math.round(angleDeg(p1, f4))}°)`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-row">
            <div className="lsn-pills" role="group" aria-label="Distance metric">
              <button type="button" aria-pressed={metric === 'l2'} onClick={() => setMetric('l2')}>
                Euclidean (L2)
              </button>
              <button type="button" aria-pressed={metric === 'cos'} onClick={() => setMetric('cos')}>
                Cosine similarity
              </button>
            </div>
          </div>
          <label className="m3d-range">
            Stretch "Walk the dog" length <b>{lenMult.toFixed(1)}×</b>
            <input type="range" min={0.5} max={3.0} step={0.1} value={lenMult} onChange={(e) => setLenMult(Number(e.target.value))} />
          </label>
          <p className="m3d-controls__note">
            To "Feed the puppy": L2(Walk dog) = <b>{f2(l2P2)}</b> vs L2(Mortgage) = <b>{f2(l2F4)}</b> · cos(Walk dog) = <b>{f2(cP2)}</b> vs cos(Mortgage) = <b>{f2(cF4)}</b>.
          </p>
        </div>
      }
    >
      <LengthVsDirectionScene lenMult={lenMult} metric={metric} />
    </Movie3D>
  );
}

/* ---------- STEP 5: Cosine similarity, dot product, and L2 normalization ---------- */
const PAIRS: { id: string; label: string; a: number; b: number }[] = [
  { id: 'p-vet', label: 'Feed puppy vs Book vet', a: 0, b: 3 },
  { id: 'p-fin', label: 'Feed puppy vs Invest funds', a: 0, b: 6 },
  { id: 's-ball', label: 'Kick ball vs Serve ball', a: 8, b: 11 },
  { id: 'p-rent', label: 'Adopt kitten vs Pay rent', a: 2, b: 4 },
];

function CosineAndNormalizeScene({ pairIdx, normalized }: { pairIdx: number; normalized: boolean }) {
  const t = useSceneTime();
  const normLerp = normalized ? 1 : ease(seg(t, 2.2, 4.0));
  const vecs = useMemo(() => SENT_RAW.map((v, i) => lerpVec(v, SENT_UNIT[i], normLerp)), [normLerp]);
  const pair = PAIRS[pairIdx];
  const va = vecs[pair.a];
  const vb = vecs[pair.b];
  const dVal = dot(va, vb);
  const na = norm(va);
  const nb = norm(vb);
  const cVal = cosine(va, vb);
  const deg = angleDeg(va, vb);
  const dist = l2(va, vb);
  const isUnit = normLerp > 0.98;

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes showLabels />
        <UnitSphere opacity={0.18 + normLerp * 0.25} />
        <Arrow from={[0, 0, 0]} to={spacePos(va)} color="#d97706" width={3.6} head={0.17} />
        <Arrow from={[0, 0, 0]} to={spacePos(vb)} color="#7c3aed" width={3.6} head={0.17} />
        <AngleArc a={va} b={vb} radius={0.48} color="#7c3aed" label={`${Math.round(deg)}°`} />
      </group>
      <SentenceCloud vecs={vecs} highlight={[pair.a, pair.b]} dimOthers labelIndices={[pair.a, pair.b]} />

      {/* Right side: live step-by-step math */}
      <group position={[2.85, 0.35, 0]}>
        <Label position={[0, 1.25, 0]} size={0.17} color="#1e293b">
          {isUnit ? 'On unit sphere (|v| = 1.00)' : 'Raw unnormalized vectors'}
        </Label>
        <Label position={[0, 0.72, 0]} size={0.16} color="#d97706">
          {`a·b = ${f2(dVal)}`}
        </Label>
        <Label position={[0, 0.32, 0]} size={0.15} color="#475569">
          {`|a| = ${f2(na)}   |b| = ${f2(nb)}`}
        </Label>
        <Label position={[0, -0.18, 0]} size={0.175} color="#7c3aed">
          {`cos(a, b) = (a·b)/(|a||b|) = ${f2(cVal)}`}
        </Label>
        <Label position={[0, -0.62, 0]} size={0.15} color="#475569">
          {`angle = ${deg.toFixed(1)}°   L2 = ${f2(dist)}`}
        </Label>
        <Label position={[0, -1.15, 0]} size={0.145} color={isUnit ? '#15803d' : '#64748b'}>
          {isUnit ? `|a|=|b|=1 -> dot equals cos (${f2(dVal)} = ${f2(cVal)})` : 'Press normalize to project onto sphere'}
        </Label>
        {isUnit && (
          <Label position={[0, -1.52, 0]} size={0.135} color="#15803d">
            {`L2² = 2 − 2·cos = ${f2(dist * dist)}`}
          </Label>
        )}
      </group>
    </group>
  );
}

export function CosineAndNormalizeMovie() {
  const [pairIdx, setPairIdx] = useState(0);
  const [normalized, setNormalized] = useState(false);
  const pair = PAIRS[pairIdx];
  const va = normalized ? SENT_UNIT[pair.a] : SENT_RAW[pair.a];
  const vb = normalized ? SENT_UNIT[pair.b] : SENT_RAW[pair.b];

  return (
    <Movie3D
      duration={4.8}
      camera={CAM}
      caption={(t) =>
        normalized || t > 2.4
          ? 'L2 normalization scales every vector to length 1: dot product and cosine become identical'
          : 'Measure dot product and lengths, then divide to isolate the pure cosine angle'
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-row">
            <div className="lsn-pills" role="group" aria-label="Sentence pair">
              {PAIRS.map((p, i) => (
                <button key={p.id} type="button" aria-pressed={pairIdx === i} onClick={() => setPairIdx(i)}>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="lsn-pills" role="group" aria-label="Normalization">
              <button type="button" aria-pressed={!normalized} onClick={() => setNormalized(false)}>
                Raw length
              </button>
              <button type="button" aria-pressed={normalized} onClick={() => setNormalized(true)}>
                L2-normalize (|v|=1)
              </button>
            </div>
          </div>
          <p className="m3d-controls__note">
            a·b = <b>{f2(dot(va, vb))}</b>, |a| = <b>{f2(norm(va))}</b>, |b| = <b>{f2(norm(vb))}</b> → cos = <b>{f2(cosine(va, vb))}</b> (<b>{angleDeg(va, vb).toFixed(1)}°</b>), L2 = <b>{f2(l2(va, vb))}</b>.
          </p>
        </div>
      }
    >
      <CosineAndNormalizeScene pairIdx={pairIdx} normalized={normalized} />
    </Movie3D>
  );
}

/* ---------- STEP 6: Nearest neighbours of a query ---------- */
function QueryNeighborsScene({ queryIdx, topK }: { queryIdx: number; topK: number }) {
  const t = useSceneTime();
  const shoot = ease(seg(t, 0.3, 1.8));
  const beam = ease(seg(t, 1.9, 3.3));
  const q = QUERIES[queryIdx];
  const qUnit = useMemo(() => normalize(embedSentence(q.text)), [q.text]);
  const ranked = useMemo(() => rankByCosine(qUnit, SENT_UNIT), [qUnit]);
  const topSet = useMemo(() => ranked.slice(0, topK).map((r) => r.idx), [ranked, topK]);
  const top6 = ranked.slice(0, 6);
  const qTip = toWorld(spacePos(qUnit));

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes showLabels />
        <UnitSphere opacity={0.22} />
        <Arrow from={[0, 0, 0]} to={spacePos(scaleVec(qUnit, shoot))} color="#f59e0b" width={3.8} head={0.2} />
        <Ball position={spacePos(scaleVec(qUnit, shoot))} r={0.115} color="#f59e0b" glow={0.7} />
        {shoot > 0.9 && <PulseRing position={spacePos(qUnit)} color="#f59e0b" radius={0.26} />}
        {beam > 0.05 &&
          ranked.slice(0, topK).map((r) => (
            <Line
              key={r.spec.id}
              points={[spacePos(qUnit), lerpVec(spacePos(qUnit), spacePos(SENT_UNIT[r.idx]), beam)]}
              color="#16a34a"
              lineWidth={2.8}
              dashed
              dashSize={0.09}
              gapSize={0.05}
            />
          ))}
      </group>

      {shoot > 0.85 && (
        <Label position={addVec(qTip, q.labelOffset)} size={0.14} color="#b45309" anchorX={q.anchorX}>
          {`Q: ${q.short}`}
        </Label>
      )}

      <SentenceCloud
        vecs={SENT_UNIT}
        highlight={topSet}
        dimOthers
        labelIndices={topSet}
        customLabel={(idx) => {
          const rank = ranked.findIndex((r) => r.idx === idx) + 1;
          return `#${rank} ${SENTENCES[idx].label}`;
        }}
      />

      {/* Right side: top-6 similarity bars */}
      <Label position={[2.85, 1.58, 0]} size={0.16} color="#334155">
        {`nearest neighbors (top-${topK} lit)`}
      </Label>
      <Bars
        values={top6.map((r) => Math.max(0, r.score))}
        labels={top6.map((r) => r.spec.id)}
        x={2.85}
        y={-1.15}
        width={0.44}
        gap={0.16}
        maxH={2.1}
        colors={top6.map((_, ri) => (ri < topK ? '#16a34a' : '#cbd5e1'))}
        grow={beam}
      />
      <Label position={[2.85, -1.85, 0]} size={0.135} color={q.topic === 'mixed' ? '#7c3aed' : '#15803d'}>
        {q.topic === 'mixed'
          ? 'Mixed query lands in the valley between Pets & Finance!'
          : `Top match: "${ranked[0].spec.text}" (${f2(ranked[0].score)})`}
      </Label>
    </group>
  );
}

export function QueryNeighborsMovie() {
  const [queryIdx, setQueryIdx] = useState(0);
  const [topK, setTopK] = useState(3);
  const q = QUERIES[queryIdx];
  const qUnit = normalize(embedSentence(q.text));
  const ranked = rankByCosine(qUnit, SENT_UNIT);

  return (
    <Movie3D
      duration={4.6}
      camera={CAM}
      caption={() =>
        q.topic === 'mixed'
          ? `"${q.text}" averages two topics and lands in the middle valley between Pets and Finance`
          : `Embed "${q.text}" and rank all 12 sentences by cosine similarity (top-${topK} highlighted)`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Query sentence">
            {QUERIES.map((item, i) => (
              <button key={item.id} type="button" aria-pressed={queryIdx === i} onClick={() => setQueryIdx(i)}>
                {item.text}
              </button>
            ))}
          </div>
          <label className="m3d-range">
            Return top-k neighbors <b>k = {topK}</b>
            <input type="range" min={1} max={6} step={1} value={topK} onChange={(e) => setTopK(Number(e.target.value))} />
          </label>
          <p className="m3d-controls__note">
            Top {topK}: {ranked.slice(0, topK).map((r, ri) => `#${ri + 1} ${r.spec.text} (${f2(r.score)})`).join(' · ')}.
          </p>
        </div>
      }
    >
      <QueryNeighborsScene queryIdx={queryIdx} topK={topK} />
    </Movie3D>
  );
}

/* ---------- STEP 7: Anisotropy cone trap (raw BERT vs contrastive SBERT) ---------- */
function AnisotropyTrapScene({ drift }: { drift: number }) {
  const drifted = useMemo(() => SENT_UNIT.map((u) => anisotropicVec(u, drift)), [drift]);
  const stats = useMemo(() => clusterStats(drifted), [drifted]);
  const collapsed = stats.gap < 0.25;

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes showLabels />
        <UnitSphere opacity={0.28} />
        <AngleArc a={drifted[0]} b={drifted[1]} radius={0.55} color="#16a34a" />
        <AngleArc a={drifted[0]} b={drifted[6]} radius={0.82} color="#dc2626" />
        {drifted.map((v, i) => (
          <Arrow key={SENTENCES[i].id} from={[0, 0, 0]} to={spacePos(v)} color={TOPIC_COL[SENTENCES[i].topic]} width={i === 0 || i === 1 || i === 6 ? 3.2 : 1.5} head={0.13} />
        ))}
      </group>
      <SentenceCloud vecs={drifted} highlight={[0, 1, 6]} dimOthers labelIndices={[0, 1, 6]} />

      <Label position={[2.85, 1.58, 0]} size={0.16} color="#334155">
        {drift > 0.5 ? 'Anisotropic cone: all vectors point near [1,1,1]' : 'Contrastive space: topics spread wide'}
      </Label>
      <Bars
        values={[Math.max(0, stats.within), Math.max(0, stats.between)]}
        labels={['same topic', 'unrelated']}
        x={2.85}
        y={-1.1}
        width={0.82}
        gap={0.6}
        maxH={2.05}
        colors={['#16a34a', collapsed ? '#dc2626' : '#64748b']}
      />
      <Label position={[2.85, -1.85, 0]} size={0.145} color={collapsed ? '#b91c1c' : '#15803d'}>
        {`separation gap = ${f2(stats.gap)}  ${collapsed ? '(collapsed!)' : '(clean separation)'}`}
      </Label>
    </group>
  );
}

export function AnisotropyTrapMovie() {
  const [drift, setDrift] = useState(0.85);
  const drifted = useMemo(() => SENT_UNIT.map((u) => anisotropicVec(u, drift)), [drift]);
  const stats = useMemo(() => clusterStats(drifted), [drifted]);

  return (
    <Movie3D
      duration={3.5}
      camera={CAM}
      caption={() =>
        drift > 0.5
          ? 'Raw pretrained encoders pack vectors into a narrow cone: unrelated sentences still score ~0.9'
          : 'Contrastive training spreads topics across the sphere so unrelated pairs drop near 0'
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Encoder objective">
            <button type="button" aria-pressed={drift >= 0.7} onClick={() => setDrift(0.85)}>
              Raw pretrained encoder (cone)
            </button>
            <button type="button" aria-pressed={drift <= 0.1} onClick={() => setDrift(0)}>
              Contrastive SBERT (spread)
            </button>
          </div>
          <label className="m3d-range">
            Anisotropy cone drift <b>{drift.toFixed(2)}</b>
            <input type="range" min={0} max={1} step={0.05} value={drift} onChange={(e) => setDrift(Number(e.target.value))} />
          </label>
          <p className="m3d-controls__note">
            Same-topic avg = <b>{f2(stats.within)}</b> vs unrelated avg = <b>{f2(stats.between)}</b> → separation gap = <b>{f2(stats.gap)}</b>.
          </p>
        </div>
      }
    >
      <AnisotropyTrapScene drift={drift} />
    </Movie3D>
  );
}

/* ---------- STEP 8: Dimensions, truncation & mixed models ---------- */
function DimensionsAndMismatchScene({ dims, mixed }: { dims: 1 | 2 | 3; mixed: boolean }) {
  const projVecs = useMemo(() => SENT_RAW.map((v) => truncateVec(v, dims)), [dims]);
  const qBase = useMemo(() => truncateVec(embedSentence(QUERIES[0].text), dims), [dims]); // Care for a hungry hound
  const qUsed = useMemo(() => (mixed ? rotateModelB(qBase) : qBase), [qBase, mixed]);
  const ranked = useMemo(() => rankByCosine(qUsed, projVecs), [qUsed, projVecs]);
  const top3Ids = ranked.slice(0, 3).map((r) => r.idx);
  const hits = ranked.slice(0, 3).filter((r) => r.spec.topic === 'pets').length;
  const acc = useMemo(() => oneNnAccuracy(dims), [dims]);

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes showLabels dimZ={dims < 3} dimY={dims < 2} />
        {/* Residual drop sticks when truncating dimensions */}
        {dims < 3 &&
          SENT_RAW.map((orig, i) => (
            <Line
              key={`err-${i}`}
              points={[spacePos(orig), spacePos(projVecs[i])]}
              color="#ef4444"
              lineWidth={1.6}
              dashed
              dashSize={0.08}
              gapSize={0.04}
            />
          ))}
        {/* Faint original ghosts when truncated */}
        {dims < 3 && SENT_RAW.map((orig, i) => <Ball key={`g-${i}`} position={spacePos(orig)} r={0.045} color="#cbd5e1" />)}
        {/* Active query */}
        <Arrow from={[0, 0, 0]} to={spacePos(normalize(qUsed))} color={mixed ? '#dc2626' : '#f59e0b'} width={3.6} head={0.18} />
        <Ball position={spacePos(normalize(qUsed))} r={0.11} color={mixed ? '#dc2626' : '#f59e0b'} glow={0.6} />
      </group>

      <SentenceCloud
        vecs={projVecs}
        highlight={top3Ids}
        dimOthers
        labelIndices={top3Ids}
        customLabel={(idx) => {
          const r = ranked.findIndex((x) => x.idx === idx) + 1;
          return `#${r} ${SENTENCES[idx].label}`;
        }}
      />

      <Label position={[2.85, 1.58, 0]} size={0.16} color="#334155">
        {mixed ? 'Query from Model B (rotated axes!)' : `Truncated to ${dims}D (kept ${dims}/3 dims)`}
      </Label>
      <Bars
        values={[acc / 12, hits / 3]}
        labels={['1-NN topic acc', 'query top-3 hits']}
        x={2.85}
        y={-1.1}
        width={0.85}
        gap={0.55}
        maxH={2.05}
        colors={[acc === 12 ? '#16a34a' : '#f59e0b', hits === 3 ? '#16a34a' : '#dc2626']}
        fmt={(v) => `${Math.round(v * 100)}%`}
      />
      <Label position={[2.85, -1.85, 0]} size={0.14} color={mixed || acc < 12 ? '#b91c1c' : '#15803d'}>
        {mixed
          ? `0/3 Pets hits! Top result: "${ranked[0].spec.text}"`
          : `1-NN accuracy: ${acc}/12 (${Math.round((acc / 12) * 100)}%) · query pets hits: ${hits}/3`}
      </Label>
    </group>
  );
}

export function DimensionsAndMismatchMovie() {
  const [dims, setDims] = useState<1 | 2 | 3>(3);
  const [mixed, setMixed] = useState(false);
  const acc = oneNnAccuracy(dims);
  const projVecs = SENT_RAW.map((v) => truncateVec(v, dims));
  const qBase = truncateVec(embedSentence(QUERIES[0].text), dims);
  const qUsed = mixed ? rotateModelB(qBase) : qBase;
  const ranked = rankByCosine(qUsed, projVecs);
  const hits = ranked.slice(0, 3).filter((r) => r.spec.topic === 'pets').length;

  return (
    <Movie3D
      duration={3.5}
      camera={CAM}
      caption={() =>
        mixed
          ? 'Model B rotates the coordinate system: the Pets query lands in the wrong topic (0/3 hits!)'
          : dims === 3
            ? 'All 3 dimensions keep Pets, Finance and Sport orthogonal (12/12 accurate)'
            : `Drop to ${dims}D: red sticks show lost info as unrelated topics collide (${acc}/12 accurate)`
      }
      controls={
        <div className="lsn-calc">
          <div className="lsn-row">
            <div className="lsn-pills" role="group" aria-label="Dimensions kept">
              {([3, 2, 1] as const).map((d) => (
                <button key={d} type="button" aria-pressed={dims === d} onClick={() => setDims(d)}>
                  {d === 3 ? '3D (all)' : d === 2 ? '2D (drop sport)' : '1D (pets only)'}
                </button>
              ))}
            </div>
            <div className="lsn-pills" role="group" aria-label="Embedding model">
              <button type="button" aria-pressed={!mixed} onClick={() => setMixed(false)}>
                Same model
              </button>
              <button type="button" aria-pressed={mixed} onClick={() => setMixed(true)}>
                Mixed model query
              </button>
            </div>
          </div>
          <p className="m3d-controls__note">
            1-NN cluster accuracy at {dims}D: <b>{acc}/12 ({Math.round((acc / 12) * 100)}%)</b> · Query "{QUERIES[0].text}" top-3 Pets hits: <b>{hits}/3</b> ({ranked.slice(0, 3).map((r) => r.spec.id).join(', ')}).
          </p>
        </div>
      }
    >
      <DimensionsAndMismatchScene dims={dims} mixed={mixed} />
    </Movie3D>
  );
}

/* ---------- STEP 9: Interview check visual proof selector ---------- */
const IQ_LABELS = ['Q1: Cosine vs L2', 'Q2: Unit sphere', 'Q3: Raw BERT cone', 'Q4: Pooling limit', 'Q5: Dims & models'];

export function InterviewCheckMovie() {
  const [q, setQ] = useState(0);
  return (
    <Movie3D
      duration={4.2}
      camera={CAM}
      caption={() => IQ_LABELS[q]}
      controls={
        <div className="lsn-pills" role="group" aria-label="Select interview question visual">
          {IQ_LABELS.map((lbl, idx) => (
            <button key={lbl} type="button" aria-pressed={q === idx} onClick={() => setQ(idx)}>
              {lbl}
            </button>
          ))}
        </div>
      }
    >
      {q === 0 && <LengthVsDirectionScene lenMult={2.4} metric="l2" />}
      {q === 1 && <CosineAndNormalizeScene pairIdx={0} normalized />}
      {q === 2 && <AnisotropyTrapScene drift={0.85} />}
      {q === 3 && <QueryNeighborsScene queryIdx={3} topK={3} />}
      {q === 4 && <DimensionsAndMismatchScene dims={2} mixed />}
    </Movie3D>
  );
}

/* ---------- STEP 10: Final recap — replay the whole story ---------- */
function EmbeddingRecapScene() {
  const t = useSceneTime();
  const poolP = ease(seg(t, 0.2, 2.2));
  const fly = seg(t, 2.2, 4.8);
  const normP = ease(seg(t, 5.0, 7.2));
  const queryP = ease(seg(t, 7.4, 9.4));
  const beamP = ease(seg(t, 9.2, 11.2));

  const vecs = useMemo(() => SENT_RAW.map((v, i) => lerpVec(v, SENT_UNIT[i], normP)), [normP]);
  const qUnit = useMemo(() => normalize(embedSentence(QUERIES[0].text)), []);
  const ranked = useMemo(() => rankByCosine(qUnit, SENT_UNIT), [qUnit]);
  const top3 = ranked.slice(0, 3);
  const stats = useMemo(() => clusterStats(vecs), [vecs]);

  return (
    <group>
      <group position={SPACE_CENTER} rotation={SPACE_ROT}>
        <SpaceAxes grow={poolP} showLabels />
        {normP > 0.05 && <UnitSphere opacity={normP * 0.28} />}
        {queryP > 0.02 && (
          <>
            <Arrow from={[0, 0, 0]} to={spacePos(scaleVec(qUnit, queryP))} color="#f59e0b" width={3.6} head={0.18} />
            <Ball position={spacePos(scaleVec(qUnit, queryP))} r={0.11} color="#f59e0b" glow={0.65} />
          </>
        )}
        {beamP > 0.05 &&
          top3.map((r) => (
            <Line
              key={r.spec.id}
              points={[spacePos(qUnit), lerpVec(spacePos(qUnit), spacePos(SENT_UNIT[r.idx]), beamP)]}
              color="#16a34a"
              lineWidth={2.8}
              dashed
              dashSize={0.09}
              gapSize={0.05}
            />
          ))}
      </group>

      <SentenceCloud
        vecs={vecs}
        show={fly}
        arrows={normP > 0.2 && queryP < 0.2}
        highlight={beamP > 0.2 ? top3.map((r) => r.idx) : undefined}
        dimOthers={beamP > 0.2}
        labelIndices={beamP > 0.2 ? top3.map((r) => r.idx) : undefined}
        customLabel={(idx) => {
          if (beamP <= 0.2) return SENTENCES[idx].label;
          const rank = ranked.findIndex((r) => r.idx === idx) + 1;
          return `#${rank} ${SENTENCES[idx].label}`;
        }}
      />

      {queryP > 0.85 && (
        <Label position={addVec(toWorld(spacePos(qUnit)), QUERIES[0].labelOffset)} size={0.14} color="#b45309" anchorX={QUERIES[0].anchorX}>
          {`Q: ${QUERIES[0].short}`}
        </Label>
      )}

      {/* Right side live summary metrics */}
      <Label position={[2.85, 1.58, 0]} size={0.16} color="#334155">
        {beamP > 0.2 ? 'Query top-3 cosines' : 'Within vs between cosine'}
      </Label>
      <Bars
        values={beamP > 0.2 ? top3.map((r) => r.score) : [stats.within, stats.between]}
        labels={beamP > 0.2 ? top3.map((r) => r.spec.id) : ['same topic', 'other']}
        x={2.85}
        y={-1.1}
        width={0.62}
        gap={0.35}
        maxH={2.05}
        colors={beamP > 0.2 ? '#16a34a' : ['#2563eb', '#94a3b8']}
        grow={Math.max(0.2, fly)}
      />
      <Label position={[2.85, -1.85, 0]} size={0.135} color="#15803d">
        {beamP > 0.2
          ? `3/3 Pets matched · |v|=1.00 · gap +${f2(stats.gap)}`
          : `12 sentences · gap +${f2(stats.gap)}`}
      </Label>
    </group>
  );
}

export function EmbeddingRecapMovie() {
  return (
    <Movie3D
      duration={12}
      camera={CAM}
      caption={(t) =>
        t < 2.2
          ? '1. Mean-pool token embeddings into one vector per sentence'
          : t < 5.0
            ? '2. Plot all 12 sentences: similar meanings land in the same cluster'
            : t < 7.4
              ? '3. L2-normalize onto the unit sphere so dot product equals cosine'
              : '4. Embed any query into the same space and return its nearest angles'
      }
    >
      <EmbeddingRecapScene />
    </Movie3D>
  );
}
