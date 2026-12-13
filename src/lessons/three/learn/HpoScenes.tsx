/** Hyperparameter optimization companion: grid vs random on a real loss surface, GP + expected-improvement BO, successive halving. */
import { useState, type ReactElement } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { BO, CONFIGS, curve, GRID, loss2, RAND, RUNGS, SH, TRUE_BEST, XS, f1 } from './hpoMath';

type V3 = [number, number, number];
type S = 'grid' | 'random';
const heat = (v: number) => `hsl(${Math.round(120 - Math.min(1, (v - 0.2) / 1.5) * 120)}, 65%, 78%)`;
function SearchScene({ s }: { s: S }) {
  const pts = s === 'grid' ? GRID : RAND;
  const x0 = -3.6, y0 = -1.3, W = 6.4, H = 3.0;
  const at = (p: [number, number]): V3 => [x0 + ((p[0] + 5) / 4) * W, y0 + (p[1] / 0.6) * H, 0.05];
  const bestP = pts.reduce((a, b) => (loss2(b[0], b[1]) < loss2(a[0], a[1]) ? b : a));
  const cells: ReactElement[] = [];
  for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) {
    const x = -5 + (i + 0.5) * 0.25, y = (j + 0.5) * 0.1;
    cells.push(<mesh key={`h${i}-${j}`} position={[x0 + ((x + 5) / 4) * W, y0 + (y / 0.6) * H, -0.05]}><planeGeometry args={[W / 16, H / 6]} /><meshBasicMaterial color={heat(loss2(x, y))} /></mesh>);
  }
  return (
    <group>
      {cells}
      {pts.map((p, i) => <mesh key={`p${i}`} position={at(p)}><sphereGeometry args={[p === bestP ? 0.13 : 0.09, 14, 12]} /><meshStandardMaterial color={p === bestP ? '#dc2626' : '#0f172a'} /></mesh>)}
      {pts.map((p, i) => <Seg key={`t${i}`} a={[at(p)[0], y0 - 0.05, 0]} b={[at(p)[0], y0 - 0.25, 0]} color="#0f172a" w={2} />)}
      <Label position={[x0 + W / 2, y0 - 0.5, 0]} size={0.12} color="#475569">log₁₀ learning rate −5 → −1 (matters)  ·  ticks = values tried</Label>
      <Label position={[x0 - 0.1, y0 + H / 2, 0]} size={0.12} color="#475569" anchorX="right">dropout</Label>
      <Title y={2.15}>{`${s} search, 9 trials: ${s === 'grid' ? 3 : 9} distinct learning rates, best loss ${loss2(bestP[0], bestP[1]).toFixed(3)} (optimum 0.200)`}</Title>
    </group>
  );
}
export function SearchMovie() {
  const [s, setS] = useState<S>('grid');
  return (
    <Movie3D key={s} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Validation loss (green = low): only the learning rate really matters here'}
      controls={<Pills value={s} options={['grid', 'random'] as S[]} set={setS} label="Search" />}>
      <SearchScene s={s} />
    </Movie3D>
  );
}

function BoScene() {
  const t = useSceneTime();
  const k = Math.min(BO.length - 1, Math.floor(t / 1.1));
  const b = BO[k];
  const x0 = -4.0, W = 8.0, top = 0.1, H = 2.0;
  const px = (x: number) => x0 + ((x + 2) / 4) * W;
  // scale to the real objective and observed trials; only the ±2σ band is clamped to the plot
  const yMax = Math.max(...XS.map((x) => f1(x)), ...b.Y) * 1.05;
  const py = (y: number) => top + (Math.max(-0.1 * yMax, Math.min(yMax, y)) / yMax) * H;
  const eiMax = Math.max(...b.ei) || 1;
  return (
    <group>
      <Poly pts={XS.map((x): V3 => [px(x), py(f1(x)), 0])} color="#cbd5e1" w={1.5} />
      <Poly pts={XS.map((x, i): V3 => [px(x), py(b.mu[i] + 2 * b.sd[i]), 0])} color="#93c5fd" w={1} />
      <Poly pts={XS.map((x, i): V3 => [px(x), py(b.mu[i] - 2 * b.sd[i]), 0])} color="#93c5fd" w={1} />
      <Poly pts={XS.map((x, i): V3 => [px(x), py(b.mu[i]), 0])} color="#2563eb" w={2.5} />
      {b.X.map((x, i) => <mesh key={`o${i}`} position={[px(x), py(b.Y[i]), 0.05]}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color="#0f172a" /></mesh>)}
      <Poly pts={XS.map((x, i): V3 => [px(x), -2.2 + (b.ei[i] / eiMax) * 0.9, 0])} color="#16a34a" w={2.5} />
      <Seg a={[px(b.next), -2.2, 0]} b={[px(b.next), py(1.4), 0]} color="#dc2626" dashed />
      <Label position={[-4.0, -1.0, 0]} size={0.12} color="#15803d" anchorX="left">expected improvement</Label>
      <Title y={2.2}>{`trial ${b.X.length + 1}: evaluate x = ${b.next.toFixed(2)} where EI peaks; best so far ${Math.min(...b.Y).toFixed(3)}`}</Title>
    </group>
  );
}
export function BoMovie() {
  return (
    <Movie3D duration={BO.length * 1.1 + 0.6} camera={[0, 0.2, 9.6]} caption={() => 'Bayesian optimization: GP mean ± 2σ (blue) of the hidden objective (grey); next trial where EI is highest'}>
      <BoScene />
    </Movie3D>
  );
}

function ShScene() {
  const t = useSceneTime();
  const ri = Math.min(SH.rounds.length - 1, Math.floor(t / 1.4));
  const rd = SH.rounds[ri];
  const x0 = -3.8, y0 = -1.8, W = 6.6, H = 3.6;
  const px = (e: number) => x0 + (Math.log(e) / Math.log(27)) * W;
  const py = (v: number) => y0 + ((v - 0.1) / 0.9) * H;
  return (
    <group>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="epochs (log scale): rungs at 1, 3, 9, 27" yl="validation loss" />
      {CONFIGS.map((c, i) => {
        let last = 0; SH.rounds.forEach((r, j) => { if (j <= ri && r.alive.includes(i)) last = r.budget; });
        if (!last) return null;
        const es = Array.from({ length: 20 }, (_, j) => 1 + (j / 19) * (last - 1));
        const alive = rd.alive.includes(i);
        return <Poly key={`c${i}`} pts={es.map((e): V3 => [px(e), py(curve(c, e)), 0])} color={i === SH.winner && ri === 3 ? '#16a34a' : alive ? '#2563eb' : '#cbd5e1'} w={alive ? 2 : 1} />;
      })}
      {RUNGS.map((e) => <Seg key={`r${e}`} a={[px(e), y0, 0]} b={[px(e), y0 + H, 0]} color="#e2e8f0" dashed />)}
      <Title y={2.2}>{`rung ${ri + 1}: ${rd.alive.length} configs trained to ${rd.budget} epochs${ri < 3 ? '; keep the best third' : ''}`}</Title>
      <Label position={[x0 + W + 0.1, 1.5, 0]} size={0.12} color="#475569" anchorX="left">{`${SH.epochs} epochs`}</Label>
      <Label position={[x0 + W + 0.1, 1.2, 0]} size={0.12} color="#475569" anchorX="left">{`vs ${27 * 27} for all`}</Label>
      <Label position={[x0 + W + 0.1, 0.9, 0]} size={0.12} color={SH.winner === TRUE_BEST.i ? '#16a34a' : '#dc2626'} anchorX="left">{SH.winner === TRUE_BEST.i ? 'winner = true best' : 'missed the best'}</Label>
    </group>
  );
}
export function ShMovie() {
  return (
    <Movie3D duration={SH.rounds.length * 1.4 + 0.6} camera={[0, 0.2, 9.6]} caption={() => 'Successive halving: spend little on everything, more on the survivors'}>
      <ShScene />
    </Movie3D>
  );
}
