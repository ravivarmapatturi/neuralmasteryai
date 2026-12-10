/** Vision fundamentals: Sobel sliding over an edge, morphology on a noisy mask, normalisation and CutMix. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Matrix } from '../mech';
import { Label } from '../parts';
import { Pills, Tile } from './CsxKit';
import { cutmixLambda, morph, normalise, sobel, type EdgeImg, type Morph } from './CsxVisionSim';

function SobelScene({ kind }: { kind: EdgeImg }) {
  const t = useSceneTime();
  const s = sobel(kind);
  const k = Math.min(15, Math.floor(t * 4));
  const i = Math.floor(k / 4), j = k % 4;
  const cell = 0.42;
  return (
    <group>
      <Matrix data={s.img} x={-2.9} y={0.1} cell={cell} heat title="image (6×6)" fmt={(v) => String(v)} />
      <Tile x={-2.9 + (j + 1 - 2.5) * cell} y={0.1 - (i + 1 - 2.5) * cell} w={cell * 3} h={cell * 3} color="#7c3aed" z={-0.1} />
      <Matrix data={s.gx.map((r, a) => r.map((v, b) => (a * 4 + b <= k ? v : 0)))} x={0.7} y={0.1} cell={0.5} heat title="Gx (Sobel x)" fmt={(v) => String(v)} />
      <Matrix data={s.gy.map((r, a) => r.map((v, b) => (a * 4 + b <= k ? v : 0)))} x={3.25} y={0.1} cell={0.5} heat title="Gy (Sobel y)" fmt={(v) => String(v)} />
      <Label position={[0, -1.85, 0]} size={0.14} color="#1e293b">{`window at (${i}, ${j}): Gx = ${s.gx[i][j]}, Gy = ${s.gy[i][j]}, magnitude = ${s.mag[i][j]}`}</Label>
      <Label position={[0, -2.25, 0]} size={0.12} color="#475569">kernel columns (−1, −2, −1), (0, 0, 0), (1, 2, 1): right minus left, centre row weighted twice</Label>
    </group>
  );
}
export function SobelMovie() {
  const [kind, setKind] = useState<EdgeImg>('vertical edge');
  return (
    <Movie3D key={kind} duration={4.2} camera={[0, 0.2, 9.6]} caption={() => 'A 3×3 kernel slides over the image; each output is a weighted sum'}
      controls={<Pills label="Image" options={['vertical edge', 'horizontal edge'] as EdgeImg[]} value={kind} onChange={setKind} />}>
      <SobelScene kind={kind} />
    </Movie3D>
  );
}

function MorphScene({ op }: { op: Morph }) {
  const t = useSceneTime();
  const before = morph('original'), after = morph(op);
  const g = seg(t, 0.3, 1.0);
  const grid = (m: number[][], x0: number, key: string) => m.flatMap((row, i) => row.map((v, j) => (
    <Tile key={`${key}${i}-${j}`} x={x0 + j * 0.36} y={1.4 - i * 0.36} w={0.32} h={0.32} color={v ? '#1e293b' : '#f1f5f9'} />
  )));
  return (
    <group>
      {grid(before.mask, -4.1, 'b')}
      <Label position={[-2.85, 1.85, 0]} size={0.13} color="#334155">{`original: ${before.on} pixels`}</Label>
      {g > 0 && <group scale={g}>{grid(after.mask, 0.9, 'a')}</group>}
      <Label position={[2.15, 1.85, 0]} size={0.13} color="#334155">{`${op}: ${after.on} pixels`}</Label>
      <Label position={[0, -1.85, 0]} size={0.13} color="#475569">3×3 structuring element; erode = all neighbours on, dilate = any on</Label>
      <Label position={[0, -2.25, 0]} size={0.13} color="#475569">open = erode then dilate; close = dilate then erode</Label>
    </group>
  );
}
export function MorphMovie() {
  const [op, setOp] = useState<Morph>('open');
  return (
    <Movie3D key={op} duration={1.4} camera={[0, 0.2, 9.6]} caption={() => 'A 4×4 object and two one-pixel specks, cleaned with morphology'}
      controls={<Pills label="Operation" options={['erode', 'open', 'close'] as Morph[]} value={op} onChange={setOp} />}>
      <MorphScene op={op} />
    </Movie3D>
  );
}

type Prep = 'RGB (correct)' | 'BGR by mistake' | 'CutMix 4×4 patch';
function PrepScene({ p }: { p: Prep }) {
  const t = useSceneTime();
  if (p === 'CutMix 4×4 patch') {
    const lam = cutmixLambda(4);
    return (
      <group>
        {Array.from({ length: 64 }, (_, k) => {
          const i = Math.floor(k / 8), j = k % 8, inPatch = i >= 2 && i < 6 && j >= 1 && j < 5 && t > 0.5;
          return <Tile key={`c${k}`} x={-3.6 + j * 0.4} y={1.4 - i * 0.4} w={0.36} h={0.36} color={inPatch ? '#f59e0b' : '#3b82f6'} />;
        })}
        <Label position={[2.2, 1.0, 0]} size={0.15} color="#1e293b">{`label = ${lam} · cat + ${1 - lam} · dog`}</Label>
        <Label position={[2.2, 0.6, 0]} size={0.13} color="#475569">patch area 16 of 64 pixels</Label>
      </group>
    );
  }
  const rgb = p === 'RGB (correct)' ? [200, 120, 30] : [30, 120, 200];
  const n = normalise(rgb);
  return (
    <group>
      <Bars values={n.map((v) => v + 2)} labels={['R', 'G', 'B']} x={-1.5} y={-1.3} width={0.7} gap={0.4} maxH={2.8} scaleMax={4} colors={['#dc2626', '#16a34a', '#2563eb']} grow={Math.min(1, t * 1.4)} fmt={(_, i) => n[i].toFixed(3)} />
      <Label position={[-1.5, -1.9, 0]} size={0.12} color="#475569">normalised value (bars offset by +2 so negatives show)</Label>
      <Label position={[2.4, 1.0, 0]} size={0.14} color="#1e293b">{`pixel fed as (${rgb.join(', ')})`}</Label>
      <Label position={[2.4, 0.6, 0]} size={0.13} color="#475569">(v / 255 − mean) / std per channel</Label>
      <Label position={[2.4, 0.2, 0]} size={0.13} color={p === 'RGB (correct)' ? '#15803d' : '#dc2626'}>{p === 'RGB (correct)' ? 'matches what the model was trained on' : 'no error raised, but red and blue are swapped'}</Label>
    </group>
  );
}
export function PrepMovie() {
  const [p, setP] = useState<Prep>('RGB (correct)');
  return (
    <Movie3D key={p} duration={1.2} camera={[0, 0.2, 9.6]} caption={() => 'Preprocessing an orange pixel (200, 120, 30) for an ImageNet model'}
      controls={<Pills label="Input" options={['RGB (correct)', 'BGR by mistake', 'CutMix 4×4 patch'] as Prep[]} value={p} onChange={setP} />}>
      <PrepScene p={p} />
    </Movie3D>
  );
}
