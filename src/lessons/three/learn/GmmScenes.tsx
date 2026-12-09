/** GMM + spectral clustering companion: real EM iterations with covariance ellipses, BIC, and spectral clustering of two rings. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { fitBox } from './ml2Common';
import { Bar, colOf, Dots, Pills, Poly, Title, PAL } from './ml2Plot';
import { BIC, EM_RUN, ellipse, EMB, GX, RING_ARI, RING_KM, RX, SPEC_LAB } from './gmmMath';

const map = fitBox(GX, -0.4, -0.15, 6.6, 3.8);
const mix = (p: number[]) => {
  const c = PAL.slice(0, 3).map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const rgb = [0, 1, 2].map((d) => Math.round(p.reduce((s, w, k) => s + w * c[k][d], 0)));
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
};
function EmScene() {
  const t = useSceneTime();
  const steps = [0, 1, 2, 3, 5, 8, 12, 20, 30, 40, 60];
  const k = steps[Math.min(steps.length - 1, Math.floor(t / 0.6))];
  const s = EM_RUN[k];
  return (
    <group>
      <Dots pts={GX.map(map)} colors={s.resp.map(mix)} />
      {s.comps.map((g, j) => <Poly key={`el${j}`} pts={ellipse(g).map((p) => map(p))} color={PAL[j]} w={2.5} />)}
      <Title y={2.15}>{`EM iteration ${k}: colour = responsibility mix (E-step), ellipses = 2σ of each Gaussian (M-step)`}</Title>
      <Label position={[3.6, 1.3, 0]} size={0.14} color="#0f172a">{`log-likelihood`}</Label>
      <Label position={[3.6, 1.0, 0]} size={0.16} color="#16a34a">{s.ll.toFixed(1)}</Label>
      <Label position={[3.6, 0.55, 0]} size={0.12} color="#475569">{`weights ${s.comps.map((g) => g.w.toFixed(2)).join(' / ')}`}</Label>
    </group>
  );
}
export function EmMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={() => 'EM on 110 points from two thin parallel stripes and one round blob'}>
      <EmScene />
    </Movie3D>
  );
}

function BicScene() {
  const mx = Math.max(...BIC.map((b) => b.bic)), mn = Math.min(...BIC.map((b) => b.bic)) - 60;
  const best = BIC.reduce((a, b) => (b.bic < a.bic ? b : a));
  return (
    <group>
      {BIC.map((b, i) => <Bar key={`b${b.k}`} x={-3 + i * 1.5} y0={-1.8} h={((b.bic - mn) / (mx - mn)) * 3.2} w={0.8} color={b.k === best.k ? '#16a34a' : '#93c5fd'} top={b.bic.toFixed(0)} label={`k = ${b.k}`} />)}
      <Title y={2.1}>{`BIC = −2 log L + p log n, lower is better: minimum at k = ${best.k}`}</Title>
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">{`log L by k: ${BIC.map((b) => b.ll.toFixed(0)).join(', ')} (k=4 hit a worse local optimum)`}</Label>
    </group>
  );
}
export function BicMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Choosing k for a mixture: full-covariance GMMs fitted by EM for k = 1 … 5'}>
      <BicScene />
    </Movie3D>
  );
}

type Sp = 'k-means' | 'spectral' | 'embedding';
const rmap = fitBox(RX, 0, -0.2, 4.2, 4.0);
const emap = fitBox(EMB, 0, -0.2, 3.6, 3.6);
function SpecScene({ m }: { m: Sp }) {
  const lab = m === 'k-means' ? RING_KM : SPEC_LAB;
  const pts = m === 'embedding' ? EMB.map(emap) : RX.map(rmap);
  const title = m === 'k-means' ? `k-means on the raw points: ARI ${RING_ARI.km.toFixed(2)}` : m === 'spectral' ? `spectral clustering: ARI ${RING_ARI.spec.toFixed(2)}` : 'each point in the space of the 2 smallest Laplacian eigenvectors';
  return (
    <group>
      <Dots pts={pts as [number, number, number][]} colors={lab.map(colOf)} />
      <Title y={2.15}>{title}</Title>
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">{`similarity graph w = exp(−d²/2σ²), σ = 0.3; Laplacian eigenvalues ${RING_ARI.vals.map((v) => v.toFixed(3)).join(', ')}`}</Label>
    </group>
  );
}
export function SpectralMovie() {
  const [m, setM] = useState<Sp>('k-means');
  return (
    <Movie3D key={m} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Two concentric rings: no centroid can separate them, a graph cut can'}
      controls={<Pills value={m} options={['k-means', 'spectral', 'embedding'] as Sp[]} set={setM} label="Method" />}>
      <SpecScene m={m} />
    </Movie3D>
  );
}
