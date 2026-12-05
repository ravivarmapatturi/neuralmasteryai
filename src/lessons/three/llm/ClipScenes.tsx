/**
 * CLIP with 3-d toy embeddings: 4 images and 4 captions. Training = real gradient steps on the
 * symmetric InfoNCE loss (image->text and text->image row softmaxes); zero-shot = compare an image
 * with "a photo of a {label}" prompts.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const IMGS = ['🐶 dog on grass', '🐱 cat on sofa', '🚗 red car', '🍕 pizza slice'];
export const CAPS = ['"a dog playing outside"', '"a cat sleeping"', '"a car on a road"', '"a plate of food"'];
let s = 21;
const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
const I0 = IMGS.map(() => [r(), r(), r()]);
const T0 = CAPS.map(() => [r(), r(), r()]);
const norm = (v: number[]) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const dot = (a: number[], b: number[]) => a.reduce((x, y, i) => x + y * b[i], 0);
export const TAU = 0.1;
export function simMatrix(I: number[][], T: number[][]) { const In = I.map(norm), Tn = T.map(norm); return In.map((a) => Tn.map((b) => dot(a, b))); }
const lse = (v: number[]) => { const m = Math.max(...v); return m + Math.log(v.reduce((a, x) => a + Math.exp(x - m), 0)); };
export function clipLoss(I: number[][], T: number[][]) {
  const S = simMatrix(I, T).map((row) => row.map((x) => x / TAU));
  const li = S.reduce((a, row, i) => a - (row[i] - lse(row)), 0) / S.length;
  const lt = S[0].reduce((a, _, j) => { const col = S.map((row) => row[j]); return a - (col[j] - lse(col)); }, 0) / S.length;
  return (li + lt) / 2;
}
export function trainClip(steps = 80, lr = 0.05) {
  let I = I0.map((v) => [...v]), T = T0.map((v) => [...v]);
  const hist = [{ S: simMatrix(I, T), L: clipLoss(I, T) }];
  for (let t = 1; t <= steps; t++) {
    const gI = I.map((v, a) => v.map((_, k) => { const p = I.map((x) => [...x]), m = I.map((x) => [...x]); p[a][k] += 1e-4; m[a][k] -= 1e-4; return (clipLoss(p, T) - clipLoss(m, T)) / 2e-4; }));
    const gT = T.map((v, a) => v.map((_, k) => { const p = T.map((x) => [...x]), m = T.map((x) => [...x]); p[a][k] += 1e-4; m[a][k] -= 1e-4; return (clipLoss(I, p) - clipLoss(I, m)) / 2e-4; }));
    I = I.map((v, a) => v.map((x, k) => x - lr * gI[a][k]));
    T = T.map((v, a) => v.map((x, k) => x - lr * gT[a][k]));
    if (t % 4 === 0) hist.push({ S: simMatrix(I, T), L: clipLoss(I, T) });
  }
  return { hist, I, T };
}
export const TRAINED = trainClip();
const f2 = (v: number) => v.toFixed(2);
const heat = (v: number) => (v >= 0 ? `hsl(150, 60%, ${Math.round(95 - v * 45)}%)` : `hsl(0, 70%, ${Math.round(95 + v * 30)}%)`);

/* ---------- 1. similarity matrix training ---------- */
function MatrixScene() {
  const t = useSceneTime();
  const H = TRAINED.hist;
  const k = Math.min(H.length - 1, Math.floor(seg(t, 0.3, 5.5) * H.length));
  const S = H[k].S;
  return (
    <group>
      {CAPS.map((c, j) => <Label key={c} position={[-0.9 + j * 1.45, 1.95, 0]} size={0.11} color="#334155" maxWidth={1.4}>{c}</Label>)}
      {IMGS.map((im, i) => (
        <group key={im}>
          <Label position={[-1.75, 1.15 - i * 0.8, 0]} size={0.13} color="#334155" anchorX="right">{im}</Label>
          {S[i].map((v, j) => (
            <group key={j} position={[-0.9 + j * 1.45, 1.15 - i * 0.8, 0]}>
              <RoundedBox args={[1.3, 0.68, 0.1]} radius={0.05}><meshStandardMaterial color={heat(v)} /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.14} color={i === j ? '#065f46' : '#0f172a'}>{f2(v)}</Label>
            </group>
          ))}
        </group>
      ))}
      <Label position={[0.3, -2.1, 0]} size={0.14} color="#334155">{`step ${k * 4}: contrastive loss ${f2(H[k].L)} · diagonal = matching pairs, pushed up; off-diagonal pushed down`}</Label>
    </group>
  );
}
export function MatrixMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.1, 9.6]} caption={() => 'CLIP training: cosine similarity of every image with every caption in the batch (real gradient steps)'}>
      <MatrixScene />
    </Movie3D>
  );
}

/* ---------- 2. zero-shot ---------- */
export const LABELS = ['dog', 'cat', 'car', 'food'];
export function zeroShot(img: number) {
  // label prompt "a photo of a {label}" -> use the trained caption encoder outputs for the matching concept
  const In = norm(TRAINED.I[img]);
  const sims = TRAINED.T.map((t) => dot(In, norm(t)) / TAU);
  const m = Math.max(...sims); const e = sims.map((x) => Math.exp(x - m)); const z = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / z);
}
function ZeroScene({ img }: { img: number }) {
  const p = zeroShot(img);
  return (
    <group>
      <group position={[-3.2, 0.3, 0]}>
        <RoundedBox args={[2.0, 1.6, 0.2]} radius={0.12}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
        <Label position={[0, 0, 0.15]} size={0.2} color="#0f172a">{IMGS[img]}</Label>
        <Label position={[0, -1.1, 0]} size={0.12} color="#475569">toy: a training image; in real CLIP it is any new image</Label>
      </group>
      {LABELS.map((l, i) => {
        const w = Math.max(0.03, p[i] * 3.2);
        return (
          <group key={l} position={[0.2, 1.2 - i * 0.7, 0]}>
            <mesh position={[w / 2, 0, 0]}><boxGeometry args={[w, 0.42, 0.15]} /><meshStandardMaterial color={i === img ? '#16a34a' : '#94a3b8'} /></mesh>
            <Label position={[-0.12, 0, 0]} size={0.13} color="#334155" anchorX="right">{`"a photo of a ${l}"`}</Label>
            <Label position={[w + 0.1, 0, 0]} size={0.13} color="#0f172a" anchorX="left">{f2(p[i])}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.9, 0]} size={0.13} color="#475569">classes are just text prompts (here the toy reuses its 4 trained caption vectors as the prompts); a new class = a new sentence, no retraining</Label>
    </group>
  );
}
export function ZeroMovie() {
  const [img, setImg] = useState(0);
  return (
    <Movie3D key={img} duration={1} camera={[0, 0.1, 9.6]} caption={() => 'Zero-shot classification: softmax over image–prompt similarities'}
      controls={<div className="lsn-pills" role="group" aria-label="Image">{IMGS.map((im, i) => <button key={im} type="button" aria-pressed={img === i} onClick={() => setImg(i)}>{im.split(' ')[0]}</button>)}</div>}>
      <ZeroScene img={img} />
    </Movie3D>
  );
}

/* ---------- 3. two encoders ---------- */
function TwoScene() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 1.5), b = seg(t, 1.5, 2.7);
  const box = (x: number, y: number, w: number, fill: string, text: string, on: number) => on > 0 && (
    <group position={[x, y, 0]} scale={on}>
      <RoundedBox args={[w, 0.65, 0.15]} radius={0.08}><meshStandardMaterial color={fill} /></RoundedBox>
      <Label position={[0, 0, 0.1]} size={0.13} color="#0f172a">{text}</Label>
    </group>
  );
  const mid = useMemo(() => f2(TRAINED.hist.at(-1)!.S[0][0]), []);
  return (
    <group>
      {box(-3.4, 0.9, 2.2, '#fef3c7', 'image', 1)}
      {box(-0.6, 0.9, 2.6, '#ffedd5', 'image encoder (ViT)', a)}
      {box(-3.4, -0.6, 2.2, '#dbeafe', 'caption', 1)}
      {box(-0.6, -0.6, 2.6, '#e0e7ff', 'text encoder (transformer)', a)}
      {box(2.9, 0.15, 2.6, '#dcfce7', `cosine similarity ${mid}`, b)}
      <Label position={[0, -1.7, 0]} size={0.13} color="#475569">both map into one shared space; CLIP trained on 400 M image–caption pairs from the web</Label>
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">used for zero-shot labels, image search, and as the vision encoder of many multimodal LLMs and image generators</Label>
    </group>
  );
}
export function TwoMovie() {
  return (
    <Movie3D duration={3.2} camera={[0, 0, 9.6]} caption={() => 'Two encoders, one shared embedding space'}>
      <TwoScene />
    </Movie3D>
  );
}
