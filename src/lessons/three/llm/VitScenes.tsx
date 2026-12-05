/**
 * Vision Transformer: an 8x8 grey image (a tiny "plus" sign) is cut into 4x4 patches,
 * each flattened (16 numbers) and projected to a 4-d token with a real weight matrix; position vectors are added;
 * a [CLS] token attends to all patch tokens (real dot-product softmax).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const IMG = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => ((r === 3 || r === 4) && c >= 1 && c <= 6) || ((c === 3 || c === 4) && r >= 1 && r <= 6) ? 1 : 0.1));
export const P = 4;
export const PATCHES = [0, 1, 2, 3].map((k) => { const r0 = Math.floor(k / 2) * P, c0 = (k % 2) * P; const v: number[] = []; for (let r = 0; r < P; r++) for (let c = 0; c < P; c++) v.push(IMG[r0 + r][c0 + c]); return v; });
let s = 13;
const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
export const WE = Array.from({ length: 4 }, () => Array.from({ length: 16 }, () => rnd() * 0.6));
export const POS = Array.from({ length: 5 }, (_, i) => [Math.sin(i), Math.cos(i), Math.sin(i / 2), Math.cos(i / 2)].map((x) => x * 0.3));
export const EMB = PATCHES.map((v, k) => WE.map((row, d) => row.reduce((a, w, j) => a + w * v[j], 0) + POS[k + 1][d]));
export const CLS = [0.2, -0.1, 0.3, 0.1].map((x, d) => x + POS[0][d]);
const dot = (a: number[], b: number[]) => a.reduce((x, y, i) => x + y * b[i], 0);
export const ATT = (() => { const sc = EMB.map((e) => dot(CLS, e) / 2); const m = Math.max(...sc); const ex = sc.map((x) => Math.exp(x - m)); const z = ex.reduce((a, b) => a + b, 0); return ex.map((x) => x / z); })();
const f2 = (v: number) => v.toFixed(2);
const grey = (v: number) => `hsl(220, 15%, ${Math.round(95 - v * 70)}%)`;

/* ---------- 1. patchify ---------- */
function PatchScene() {
  const t = useSceneTime();
  const a = seg(t, 0.4, 2.0), b = seg(t, 2.2, 4.0);
  const cell = 0.32;
  return (
    <group>
      {IMG.map((row, r) => row.map((v, c) => {
        const k = Math.floor(r / P) * 2 + Math.floor(c / P);
        const gap = a * 0.35;
        const x0 = -3.0 + (c - 3.5) * cell + (c >= P ? gap : -gap) / 2, y0 = 0.3 + (3.5 - r) * cell + (r >= P ? -gap : gap) / 2;
        // flatten: patch k row-major index j -> a row of 16 cells
        const j = (r % P) * P + (c % P);
        const x1 = 0.3 + j * 0.24, y1 = 1.5 - k * 0.75;
        return (
          <mesh key={`${r}-${c}`} position={[x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, 0]}>
            <boxGeometry args={[b > 0 ? 0.22 : cell * 0.92, b > 0 ? 0.22 : cell * 0.92, 0.05]} />
            <meshStandardMaterial color={grey(v)} />
          </mesh>
        );
      }))}
      {b > 0.9 && PATCHES.map((_, k) => <Label key={k} position={[0.1, 1.5 - k * 0.75, 0]} size={0.12} color="#334155" anchorX="right">{`patch ${k + 1}`}</Label>)}
      <Label position={[0, -1.6, 0]} size={0.15} color="#334155">{b > 0.9 ? 'each 4×4 patch is flattened into a row of 16 pixel values: one "word" of the image' : 'an 8×8 image is cut into four 4×4 patches'}</Label>
      <Label position={[0, -2.0, 0]} size={0.13} color="#475569">real ViT-B/16: a 224×224 image → 16×16 patches → (224/16)² = 196 tokens, each 16·16·3 = 768 numbers</Label>
    </group>
  );
}
export function PatchMovie() {
  return (
    <Movie3D duration={4.8} camera={[0, 0.1, 9.6]} caption={() => 'Patchify: an image becomes a sequence, just like words in a sentence'}>
      <PatchScene />
    </Movie3D>
  );
}

/* ---------- 2. embed + position + CLS ---------- */
function EmbedScene() {
  const toks = [CLS, ...EMB];
  return (
    <group>
      {toks.map((e, i) => (
        <group key={i} position={[-3.6 + i * 1.8, 0.3, 0]}>
          {e.map((v, d) => (
            <group key={d} position={[0, 0.75 - d * 0.5, 0]}>
              <RoundedBox args={[1.2, 0.42, 0.1]} radius={0.05}><meshStandardMaterial color={v >= 0 ? `hsl(18, 85%, ${Math.round(95 - Math.min(1, v / 1.2) * 40)}%)` : `hsl(220, 80%, ${Math.round(95 - Math.min(1, -v / 1.2) * 40)}%)`} /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.13} color="#0f172a">{f2(v)}</Label>
            </group>
          ))}
          <Label position={[0, 1.4, 0]} size={0.14} color={i === 0 ? '#b45309' : '#334155'}>{i === 0 ? '[CLS]' : `patch ${i}`}</Label>
        </group>
      ))}
      <Label position={[0, -1.7, 0]} size={0.14} color="#334155">token = W·(16 pixels) + position vector · W is a learned 4×16 matrix shared by all patches</Label>
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">a learned [CLS] token is prepended; after the encoder its output vector represents the whole image</Label>
    </group>
  );
}
export function EmbedMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Linear projection + position embedding: patches become d-dimensional tokens (here d = 4, ViT-B uses 768)'}>
      <EmbedScene />
    </Movie3D>
  );
}

/* ---------- 3. attention + classification ---------- */
function AttnScene({ cnn }: { cnn: boolean }) {
  return (
    <group>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} position={[-2.6 + (k % 2) * 1.5, 0.9 - Math.floor(k / 2) * 1.5, 0]}>
          <RoundedBox args={[1.3, 1.3, 0.1]} radius={0.06}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
          {PATCHES[k].map((v, j) => <mesh key={j} position={[((j % 4) - 1.5) * 0.28, (1.5 - Math.floor(j / 4)) * 0.28, 0.07]}><boxGeometry args={[0.25, 0.25, 0.03]} /><meshStandardMaterial color={grey(v)} /></mesh>)}
          {!cnn && <Line points={[[0.68, 0, 0.1], [1.4 - (-2.6 + (k % 2) * 1.5), 0.15 - (0.9 - Math.floor(k / 2) * 1.5), 0.1]]} color="#b45309" lineWidth={1 + ATT[k] * 10} transparent opacity={0.85} />}
          {!cnn && <Label position={[0, -0.85, 0]} size={0.13} color="#b45309">{`attention ${f2(ATT[k])}`}</Label>}
        </group>
      ))}
      {!cnn && <group position={[2.0, 0.15, 0]}>
        <RoundedBox args={[1.2, 0.6, 0.12]} radius={0.06}><meshStandardMaterial color="#fef3c7" /></RoundedBox>
        <Label position={[0, 0, 0.1]} size={0.14} color="#92400e">[CLS]</Label>
      </group>}
      <group position={[3.0, -1.5, 0]}>
        <Label position={[0, 0.3, 0]} size={0.14} color="#334155">{cnn ? 'a CNN mixes only neighbouring pixels per layer' : 'every patch can attend to every other patch from layer 1'}</Label>
        <Label position={[0, -0.1, 0]} size={0.12} color="#475569">{cnn ? 'built-in locality: data-efficient on small datasets' : 'global from the start: needs much more data (or pretraining)'}</Label>
      </group>
    </group>
  );
}
export function AttnMovie() {
  const [cnn, setCnn] = useState(false);
  return (
    <Movie3D key={String(cnn)} duration={1} camera={[0, 0.1, 9.6]} caption={() => 'Global attention over patches vs local convolutions'}
      controls={<div className="lsn-pills" role="group" aria-label="Model"><button type="button" aria-pressed={!cnn} onClick={() => setCnn(false)}>ViT</button><button type="button" aria-pressed={cnn} onClick={() => setCnn(true)}>CNN</button></div>}>
      <AttnScene cnn={cnn} />
    </Movie3D>
  );
}
