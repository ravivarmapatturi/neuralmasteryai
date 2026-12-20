/**
 * The CNN, built up for real (cnnArch.ts): an RGB image split into R, G and B, a 3×3×3 edge filter sliding
 * over it to make a feature map, 2×2 max pooling, and the whole network: conv → ReLU → pool → flatten →
 * linear → softmax. Every number on the stage is computed.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { CLASSES, conv3, FILTERS, IMAGES, maxPool, relu, runCnn, type ImgName, type Map2 } from './cnnArch';

const INK = '#0f172a', MUTED = '#475569';
const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const heat = (v: number, mx: number) => { const k = mx > 0 ? Math.max(0, v) / mx : 0; return hex(0.95 - 0.0 * k, 0.96 - 0.34 * k, 0.98 - 0.94 * k); };
const fmt = (v: number) => (Math.abs(v) < 0.05 ? '0' : v.toFixed(1));
const tint = (c: number, v: number) => (c === 0 ? hex(1, 1 - v, 1 - v) : c === 1 ? hex(1 - v, 1, 1 - v) : hex(1 - v, 1 - v, 1));

function Grid({ n, cell, x, y, color, values, show = n * n, z = 0 }: { n: number; cell: number; x: number; y: number; color: (i: number, j: number) => string; values?: (i: number, j: number) => string; show?: number; z?: number }) {
  const o = ((n - 1) * cell) / 2;
  return (
    <group position={[x, y, z]}>
      {Array.from({ length: n * n }, (_, k) => {
        const i = Math.floor(k / n), j = k % n, on = k < show;
        return (
          <group key={k} position={[j * cell - o, o - i * cell, 0]}>
            <mesh><planeGeometry args={[cell * 0.92, cell * 0.92]} /><meshBasicMaterial color={on ? color(i, j) : '#f8fafc'} /></mesh>
            {on && values && <Label position={[0, 0, 0.01]} size={cell * 0.34} color={INK}>{values(i, j)}</Label>}
          </group>
        );
      })}
    </group>
  );
}
/** an outline square around rows r..r+h-1, cols c..c+w-1 of a grid */
function Frame({ n, cell, x, y, r, c, w = 3, color = '#dc2626' }: { n: number; cell: number; x: number; y: number; r: number; c: number; w?: number; color?: string }) {
  const o = ((n - 1) * cell) / 2, l = x + c * cell - o - cell / 2, t = y + o - r * cell + cell / 2, s = w * cell;
  return <Line points={[[l, t, 0.03], [l + s, t, 0.03], [l + s, t - s, 0.03], [l, t - s, 0.03], [l, t, 0.03]]} color={color} lineWidth={3} />;
}
function Pills<T extends string>({ label, opts, val, set }: { label: string; opts: [T, string][]; val: T; set: (v: T) => void }) {
  return <div className="lsn-pills" role="group" aria-label={label}>{opts.map(([v, l]) => <button key={v} type="button" aria-pressed={val === v} onClick={() => set(v)}>{l}</button>)}</div>;
}
const IMG_OPTS: [ImgName, string][] = [['wall', 'wall + window'], ['horizon', 'sky + grass']];

/* ---------- 1. RGB image, a 3×3×3 filter, a feature map ---------- */
function ConvScene({ name, fi }: { name: ImgName; fi: number }) {
  const t = useSceneTime(), img = IMAGES[name], f = FILTERS[fi], out = conv3(img, f.k), mx = Math.max(1e-9, ...out.flat().map(Math.abs));
  const pos = Math.min(35, Math.floor(seg(t, 0.8, 6.8) * 36)), r = Math.floor(pos / 6), c = pos % 6, filled = t < 0.8 ? 0 : pos + 1;
  const v = out[r][c];
  return (
    <group>
      <Label position={[-4.0, 1.55, 0]} size={0.14} color={INK}>input image 8×8×3</Label>
      <Grid n={8} cell={0.26} x={-4.0} y={0.2} color={(i, j) => hex(img[0][i][j], img[1][i][j], img[2][i][j])} />
      {t >= 0.8 && <Frame n={8} cell={0.26} x={-4.0} y={0.2} r={r} c={c} />}
      {[0, 1, 2].map((ch) => (
        <group key={ch}>
          <Grid n={8} cell={0.13} x={-2.05} y={1.15 - ch * 1.2} color={(i, j) => tint(ch, img[ch][i][j])} />
          {t >= 0.8 && <Frame n={8} cell={0.13} x={-2.05} y={1.15 - ch * 1.2} r={r} c={c} />}
          <Label position={[-2.7, 1.15 - ch * 1.2, 0]} size={0.14} color={['#dc2626', '#16a34a', '#2563eb'][ch]}>{'RGB'[ch]}</Label>
        </group>
      ))}
      <Label position={[0.0, 1.25, 0]} size={0.13} color={INK}>{f.name}</Label>
      <Label position={[0.0, 0.92, 0]} size={0.11} color={MUTED}>3×3 on each of R, G, B</Label>
      <Grid n={3} cell={0.38} x={0.0} y={0.25} color={(i, j) => (f.k[i][j] > 0 ? '#fde68a' : f.k[i][j] < 0 ? '#bfdbfe' : '#f1f5f9')} values={(i, j) => String(f.k[i][j])} />
      <Label position={[3.15, 1.6, 0]} size={0.14} color={INK}>feature map 6×6</Label>
      <Grid n={6} cell={0.42} x={3.15} y={0.2} color={(i, j) => heat(out[i][j], mx)} values={(i, j) => fmt(out[i][j])} show={filled} />
      {t >= 0.8 && <Frame n={6} cell={0.42} x={3.15} y={0.2} r={r} c={c} w={1} />}
      {t >= 0.8 && <Label position={[0, -1.85, 0]} size={0.14} color={INK}>{`window at row ${r + 1}, col ${c + 1}: sum of 27 pixel × weight products = ${v.toFixed(1)}`}</Label>}
      <Label position={[0, -2.2, 0]} size={0.12} color={MUTED}>{fi === 0 ? 'big where the left side is brighter: a vertical edge' : 'big where the top is brighter: a horizontal edge'}</Label>
    </group>
  );
}
export function RgbConvMovie() {
  const [name, setName] = useState<ImgName>('wall');
  const [fi, setFi] = useState(0);
  return (
    <Movie3D key={name + fi} duration={7.6} camera={[0, 0, 10.4]} caption={() => 'Slide one filter over all three colours'}
      controls={<><Pills label="Image" opts={IMG_OPTS} val={name} set={(v) => setName(v as ImgName)} /><Pills label="Filter" opts={[['0', 'vertical edge'], ['1', 'horizontal edge']]} val={String(fi) as '0' | '1'} set={(v) => setFi(Number(v))} /></>}>
      <ConvScene name={name} fi={fi} />
    </Movie3D>
  );
}

/* ---------- 2. ReLU and 2×2 max pooling ---------- */
function PoolScene({ name }: { name: ImgName }) {
  const t = useSceneTime(), fi = name === 'wall' ? 0 : 1;
  const raw: Map2 = conv3(IMAGES[name], FILTERS[fi].k), act = relu(raw), pooled = maxPool(act), mx = Math.max(1e-9, ...act.flat());
  const k = Math.min(8, Math.floor(seg(t, 0.6, 5.0) * 9)), r = Math.floor(k / 3), c = k % 3, win = [act[2 * r][2 * c], act[2 * r][2 * c + 1], act[2 * r + 1][2 * c], act[2 * r + 1][2 * c + 1]];
  return (
    <group>
      <Label position={[-2.0, 1.75, 0]} size={0.14} color={INK}>{`after ReLU (${FILTERS[fi].name}): 6×6`}</Label>
      <Grid n={6} cell={0.48} x={-2.0} y={0.25} color={(i, j) => heat(act[i][j], mx)} values={(i, j) => fmt(act[i][j])} />
      {t >= 0.6 && <Frame n={6} cell={0.48} x={-2.0} y={0.25} r={2 * r} c={2 * c} w={2} />}
      <Label position={[2.4, 1.75, 0]} size={0.14} color={INK}>max-pooled: 3×3</Label>
      <Grid n={3} cell={0.62} x={2.4} y={0.25} color={(i, j) => heat(pooled[i][j], mx)} values={(i, j) => fmt(pooled[i][j])} show={t < 0.6 ? 0 : k + 1} />
      {t >= 0.6 && <Frame n={3} cell={0.62} x={2.4} y={0.25} r={r} c={c} w={1} />}
      {t >= 0.6 && <Label position={[0.2, -1.6, 0]} size={0.14} color={INK}>{`max(${win.map((v) => v.toFixed(1)).join(', ')}) = ${pooled[r][c].toFixed(1)}`}</Label>}
      <Label position={[0.2, -1.95, 0]} size={0.12} color={MUTED}>ReLU sets negatives to 0; each 2×2 block keeps only its strongest response</Label>
      <Label position={[0.2, -2.25, 0]} size={0.12} color={MUTED}>36 numbers → 9: smaller, and a small shift of the edge barely changes it</Label>
    </group>
  );
}
export function MaxPoolMovie() {
  const [name, setName] = useState<ImgName>('wall');
  return (
    <Movie3D key={name} duration={5.8} camera={[0, 0, 10.4]} caption={() => '2×2 max pooling: keep the strongest'} controls={<Pills label="Image" opts={IMG_OPTS} val={name} set={(v) => setName(v as ImgName)} />}>
      <PoolScene name={name} />
    </Movie3D>
  );
}

/* ---------- 3. the whole network ---------- */
function PipelineScene({ name }: { name: ImgName }) {
  const t = useSceneTime(), R = runCnn(name), mx = Math.max(1e-9, ...R.act.flatMap((m) => m.flat()));
  const st = [0.3, 1.2, 2.1, 3.0, 3.9, 4.8].map((a) => seg(t, a, a + 0.8)); // input, conv, pool, flatten, linear, softmax
  const X = [-4.3, -2.75, -1.3, 0.05, 1.55, 3.3];
  const FY = (k: number) => 1.15 - k * 0.135;
  const stage = (k: number, label: string, shape: string) => (
    <group key={label}>
      <Label position={[X[k], 1.75, 0]} size={0.13} color={st[k] > 0 ? INK : '#94a3b8'}>{label}</Label>
      <Label position={[X[k], -1.95, 0]} size={0.12} color={MUTED}>{shape}</Label>
    </group>
  );
  return (
    <group scale={1.18}>
      {stage(0, 'input', '8×8×3')}{stage(1, 'conv + ReLU', '2 filters → 6×6×2')}{stage(2, 'max pool', '3×3×2')}{stage(3, 'flatten', '18 numbers')}{stage(4, 'linear', '18 → 2')}{stage(5, 'softmax', 'probabilities')}
      {[2, 1, 0].map((ch) => <Grid key={ch} n={8} cell={0.12} x={X[0] + ch * 0.12} y={0.2 - ch * 0.12} z={-ch * 0.05} color={(i, j) => (ch === 0 ? hex(R.img[0][i][j], R.img[1][i][j], R.img[2][i][j]) : tint(ch, R.img[ch][i][j]))} />)}
      {st[1] > 0 && R.act.map((m, f) => <Grid key={f} n={6} cell={0.14} x={X[1]} y={0.7 - f * 1.05} color={(i, j) => heat(m[i][j], mx)} show={Math.ceil(st[1] * 36)} />)}
      {st[1] > 0 && ['vertical', 'horizontal'].map((s, f) => <Label key={s} position={[X[1], 0.18 - f * 1.05, 0]} size={0.1} color={MUTED}>{s}</Label>)}
      {st[2] > 0 && R.pooled.map((m, f) => <Grid key={f} n={3} cell={0.28} x={X[2]} y={0.7 - f * 1.05} color={(i, j) => heat(m[i][j], mx)} values={(i, j) => fmt(m[i][j])} show={Math.ceil(st[2] * 9)} />)}
      {st[3] > 0 && R.flat.map((v, k) => k < Math.ceil(st[3] * 18) && (
        <mesh key={k} position={[X[3], FY(k), 0]}><boxGeometry args={[0.24, 0.11, 0.06]} /><meshStandardMaterial color={heat(v, mx)} /></mesh>
      ))}
      {st[4] > 0 && R.flat.map((v, k) => <Line key={k} points={[[X[3] + 0.13, FY(k), 0], [X[4] - 0.22, k < 9 ? 0.55 : -0.55, 0]]} color={k < 9 ? '#d97706' : '#2563eb'} lineWidth={v > 0 ? 1.6 : 0.5} transparent opacity={v > 0 ? 0.9 : 0.25} />)}
      {st[4] > 0 && [0, 1].map((c) => (
        <group key={c} position={[X[4], c === 0 ? 0.55 : -0.55, 0]}>
          <mesh><sphereGeometry args={[0.2, 20, 20]} /><meshStandardMaterial color={c === 0 ? '#d97706' : '#2563eb'} /></mesh>
          <Label position={[0, 0.36, 0]} size={0.11} color={INK}>{`z = ${R.logits[c].toFixed(2)}`}</Label>
        </group>
      ))}
      {st[5] > 0 && [0, 1].map((c) => {
        const h = Math.max(0.02, R.probs[c] * 1.4 * st[5]), y0 = c === 0 ? 0.2 : -1.2;
        return (
          <group key={c}>
            <mesh position={[X[5] - 0.5, y0 + h / 2, 0]}><boxGeometry args={[0.32, h, 0.12]} /><meshStandardMaterial color={c === 0 ? '#d97706' : '#2563eb'} /></mesh>
            <Label position={[X[5] - 0.25, y0 + 0.12, 0]} size={0.12} color={INK} anchorX="left">{`${(R.probs[c] * 100).toFixed(1)}% ${CLASSES[c]}`}</Label>
          </group>
        );
      })}
    </group>
  );
}
export function CnnPipelineMovie() {
  const [name, setName] = useState<ImgName>('wall');
  return (
    <Movie3D key={name} duration={6.4} camera={[0, 0, 10.4]} caption={() => 'Conv → pool → flatten → linear → softmax'} controls={<Pills label="Image" opts={IMG_OPTS} val={name} set={(v) => setName(v as ImgName)} />}>
      <PipelineScene name={name} />
    </Movie3D>
  );
}
