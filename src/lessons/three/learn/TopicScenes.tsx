/** Topic modeling companion: LDA's generative story with real Dirichlet draws, and real collapsed Gibbs sampling. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Bar, Pills, Title } from './ml2Plot';
import { ALPHAS, CORPUS, GEN, GIBBS, VOCAB } from './topicMath';

const TC = ['#2563eb', '#ea580c'];

function GenScene({ k }: { k: number }) {
  const docs = GEN[k];
  return (
    <group>
      {docs.map((d, i) => (
        <group key={`doc${i}`} position={[-3.9 + i * 1.55, 0, 0]}>
          <mesh position={[-0.35, -0.6 + d.theta[0] * 1.2, 0]}><boxGeometry args={[0.22, Math.max(0.02, d.theta[0] * 2.4), 0.15]} /><meshStandardMaterial color={TC[0]} /></mesh>
          <mesh position={[-0.35, 1.8 - d.theta[1] * 1.2, 0]}><boxGeometry args={[0.22, Math.max(0.02, d.theta[1] * 2.4), 0.15]} /><meshStandardMaterial color={TC[1]} /></mesh>
          {d.w.map((w, j) => <Label key={`w${j}`} position={[0.3, 1.6 - j * 0.34, 0]} size={0.12} color={TC[d.z[j]]}>{VOCAB[w]}</Label>)}
          <Label position={[0, -1.95, 0]} size={0.12} color="#475569">{`doc ${i + 1}: θ = ${d.theta[0].toFixed(2)}`}</Label>
        </group>
      ))}
      <Title y={2.2}>{`α = ${ALPHAS[k]}: θ ~ Dirichlet(α); each word picks a topic z ~ θ, then a word ~ φ_z`}</Title>
      <Label position={[0, -2.4, 0]} size={0.12} color="#475569">bar = the document's topic mix (blue sports, orange politics); word colour = the topic it came from</Label>
    </group>
  );
}
export function GenMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'LDA as a story of how documents are written: small α = few topics per document'}
      controls={<Pills value={k} options={[0, 1, 2]} set={setK} label="Alpha" fmt={(v) => `α = ${ALPHAS[v]}`} />}>
      <GenScene k={k} />
    </Movie3D>
  );
}

function GibbsScene() {
  const t = useSceneTime();
  const s = Math.min(GIBBS.length - 1, Math.floor(t / 0.15));
  const g = GIBBS[s];
  return (
    <group>
      {CORPUS.slice(0, 9).map((d, i) => (
        <group key={`c${i}`} position={[-4.4, 1.75 - i * 0.42, 0]}>
          {d.map((w, j) => <Label key={`t${j}`} position={[j * 0.86, 0, 0]} size={0.105} color={TC[g.z[i][j]]} anchorX="left">{VOCAB[w]}</Label>)}
        </group>
      ))}
      {VOCAB.map((w, v) => (
        <group key={`v${v}`}>
          <Bar x={0.6 + v * 0.5} y0={-1.9} h={g.nkw[0][v] * 0.14} w={0.18} color={TC[0]} />
          <Bar x={0.8 + v * 0.5} y0={-1.9} h={g.nkw[1][v] * 0.14} w={0.18} color={TC[1]} />
          <Label position={[0.7 + v * 0.5, -2.1 - (v % 2) * 0.2, 0]} size={0.11} color="#475569">{w}</Label>
        </group>
      ))}
      <Title y={2.2}>{`sweep ${s}: every token resampled from p(z | all other assignments); log-likelihood ${g.ll.toFixed(1)}`}</Title>
      <Label position={[2.5, 1.6, 0]} size={0.12} color="#475569">word counts per topic</Label>
    </group>
  );
}
export function GibbsMovie() {
  return (
    <Movie3D duration={GIBBS.length * 0.15 + 0.6} camera={[0, 0.2, 9.6]} caption={() => 'Collapsed Gibbs sampling on 12 tiny documents (first 9 shown): random topics sort themselves out'}>
      <GibbsScene />
    </Movie3D>
  );
}
