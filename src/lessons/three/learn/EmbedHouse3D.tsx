/** 6-feature neighbourhood houses drawn in 2-D (embedHouses.ts): PCA, and a real t-SNE run unfolding, with perplexity choice. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';
import { CCOL } from './ClusterHouse3D';
import { AREA, knnAgree, PCA_EXPLAINED, PCA2, tsne } from './embedHouses';

function Scatter({ Y }: { Y: [number, number][] }) {
  const xs = Y.map((y) => y[0]), ys = Y.map((y) => y[1]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const s = 3.4 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6);
  return <group>{Y.map((y, i) => <mesh key={i} position={[-1.6 + (y[0] - cx) * s, 0.1 + (y[1] - cy) * s, 0.05]}><circleGeometry args={[0.055, 10]} /><meshBasicMaterial color={CCOL[AREA[i]]} /></mesh>)}</group>;
}
function PcaScene() {
  return (
    <group>
      <Scatter Y={PCA2} />
      <DataCard position={[3.5, 0.6, 0]} title="PCA: 6 numbers → 2" tone="violet"
        rows={[`keeps ${Math.round(PCA_EXPLAINED * 100)}% of the variance`, 'straight-line projection', `5 nearest neighbours from the same`, `neighbourhood: ${Math.round(knnAgree(PCA2) * 100)}%`]} />
    </group>
  );
}
function TsneScene({ run }: { run: ReturnType<typeof tsne> }) {
  const t = useSceneTime();
  const k = Math.min(run.snaps.length - 1, Math.floor(seg(t, 0.2, 4.4) * run.snaps.length));
  return (
    <group>
      <Scatter Y={run.snaps[k]} />
      <DataCard position={[3.5, 0.6, 0]} title={`t-SNE, perplexity ${run.perplexity}`} tone="violet"
        rows={[`iteration ${(k + 1) * 40} of 400`, 'pulls neighbours together,', 'pushes the rest apart', `5-NN same neighbourhood: ${Math.round(knnAgree(run.snaps[k]) * 100)}%`]} />
    </group>
  );
}
export const PcaEmbedMovie = () => <Movie3D duration={1.2} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Colour = hidden neighbourhood (not used by the method)'}><PcaScene /></Movie3D>;
const PERPS = [5, 30] as const;
export function TsneMovie({ start = 30 }: { start?: number }) {
  const [p, setP] = useState<number>(start);
  const run = useMemo(() => tsne(p), [p]);
  return (
    <Movie3D key={p} duration={4.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'A real t-SNE run: 400 steps from a random start'}
      controls={<Pills label="Perplexity" opts={PERPS} value={p as (typeof PERPS)[number]} set={setP} name={(v) => `${v}`} />}>
      <TsneScene run={run} />
    </Movie3D>
  );
}
