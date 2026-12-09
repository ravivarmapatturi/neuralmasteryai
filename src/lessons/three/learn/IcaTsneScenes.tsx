/** ICA / t-SNE / UMAP companion: real whitening + kurtosis rotation for ICA, real t-SNE gradient descent on 10-D clusters. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { fitBox, type P2 } from './ml2Common';
import { colOf, Dots, Frame, Pills, Poly, Title } from './ml2Plot';
import { ANGLES, BEST_TH, GAPS, HY, MIXED, nonGauss, PCA2, PERPS, RECOVERED, rot, RUNS, SRC, T, WHITE } from './icaTsneMath';

type V3 = [number, number, number];
const trace = (v: number[], x0: number, y0: number, w: number, h: number): V3[] => { const m = Math.max(...v.map(Math.abs)) || 1; return v.map((s, i) => [x0 + (i / (T - 1)) * w, y0 + (s / m) * h, 0]); };

type Stage = 'sources' | 'mixed' | 'unmixed';
function IcaScene({ s }: { s: Stage }) {
  const t = useSceneTime();
  const sig: P2[] = s === 'sources' ? SRC : s === 'mixed' ? MIXED : RECOVERED;
  const scat: P2[] = s === 'unmixed' ? rot(BEST_TH * seg(t, 0.2, 2.5)) : sig;
  const map = fitBox(s === 'unmixed' ? WHITE : scat, 2.6, -0.1, 3.4, 3.4);
  return (
    <group>
      <Poly pts={trace(sig.map((p) => p[0]), -4.4, 0.9, 4.6, 0.7)} color="#2563eb" w={2} />
      <Poly pts={trace(sig.map((p) => p[1]), -4.4, -1.0, 4.6, 0.7)} color="#ea580c" w={2} />
      <Dots pts={scat.map(map)} colors="#64748b" r={0.04} />
      <Title y={2.15}>{s === 'sources' ? 'two independent sources: a sine and a sawtooth' : s === 'mixed' ? 'what the two microphones record: x = A s' : `whitened, then rotated ${(BEST_TH * 180 / Math.PI).toFixed(0)}° to maximize non-Gaussianity`}</Title>
      <Label position={[-2.1, -2.2, 0]} size={0.12} color="#475569">signals over time</Label>
      <Label position={[2.6, -2.2, 0]} size={0.12} color="#475569">joint scatter</Label>
    </group>
  );
}
export function IcaMovie() {
  const [s, setS] = useState<Stage>('mixed');
  return (
    <Movie3D key={s} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Cocktail party: recover the sources from their mixtures'}
      controls={<Pills value={s} options={['sources', 'mixed', 'unmixed'] as Stage[]} set={setS} label="Stage" />}>
      <IcaScene s={s} />
    </Movie3D>
  );
}

function KurtScene() {
  const t = useSceneTime();
  const vals = ANGLES.map(nonGauss); const mx = Math.max(...vals);
  const x0 = -3.6, y0 = -1.6, W = 7.2, H = 3.2;
  const k = Math.max(1, Math.floor(seg(t, 0.2, 3) * ANGLES.length));
  const pts = vals.slice(0, k).map((v, i): V3 => [x0 + (i / 90) * W, y0 + (v / mx) * H, 0]);
  const bx = x0 + (BEST_TH / (Math.PI / 2)) * W;
  return (
    <group>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="rotation angle of the whitened data, 0 → 90°" yl="|kurtosis| of output 1 + output 2" />
      <Poly pts={pts} color="#9333ea" w={2.5} />
      {k > 80 && <Label position={[bx, y0 + H + 0.05, 0]} size={0.13} color="#9333ea">{`peak at ${(BEST_TH * 180 / Math.PI).toFixed(0)}°`}</Label>}
    </group>
  );
}
export function KurtMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'After whitening only a rotation is left; mixtures look more Gaussian, so pick the least Gaussian rotation'}>
      <KurtScene />
    </Movie3D>
  );
}

type Emb = 'PCA' | 't-SNE p=3' | 't-SNE p=10' | 't-SNE p=30';
function TsneScene({ e }: { e: Emb }) {
  const t = useSceneTime();
  const idx = e === 'PCA' ? -1 : PERPS.indexOf(Number(e.split('=')[1]));
  const hist = idx >= 0 ? RUNS[idx] : null;
  const step = hist ? Math.min(hist.length - 1, Math.floor(seg(t, 0.2, 4.5) * hist.length)) : 0;
  const Y = hist ? hist[step] : PCA2;
  const map = fitBox(hist ? hist.at(-1)! : PCA2, 0, -0.2, 6.8, 3.6);
  const lim = (p: V3): V3 => [Math.max(-4.5, Math.min(4.5, p[0])), Math.max(-2.2, Math.min(1.9, p[1])), 0];
  return (
    <group>
      <Dots pts={Y.map((p) => lim(map(p)))} colors={HY.map(colOf)} r={0.07} />
      <Title y={2.15}>{hist ? `t-SNE, perplexity ${PERPS[idx]}: iteration ${step * 20}` : 'PCA of the same 60 points (linear, keeps global distances)'}</Title>
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">{`far/near cluster gap ratio: 10-D ${GAPS.orig.ratio.toFixed(1)}, PCA ${GAPS.pca.ratio.toFixed(1)}, t-SNE (p=30) ${GAPS.tsne.ratio.toFixed(1)}`}</Label>
    </group>
  );
}
export function TsneMovie() {
  const [e, setE] = useState<Emb>('t-SNE p=10');
  return (
    <Movie3D key={e} duration={5} camera={[0, 0.2, 9.6]} caption={() => '4 clusters in 10-D (blue and orange close, green and purple far away)'}
      controls={<Pills value={e} options={['PCA', 't-SNE p=3', 't-SNE p=10', 't-SNE p=30'] as Emb[]} set={setE} label="Embedding" />}>
      <TsneScene e={e} />
    </Movie3D>
  );
}
